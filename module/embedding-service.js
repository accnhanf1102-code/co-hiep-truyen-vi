/**
 * embedding-service.js - Dịch vụ Embedding API (SiliconFlow bge-m3)
 * Phase 3: Quản lý lịch sử bằng vector hóa
 *
 * Chức năng:
 * - Gọi SiliconFlow /v1/embeddings (định dạng tương thích OpenAI)
 * - Xoay vòng đa Key (phân cách bằng dấu phẩy / chấm phẩy / gạch đứng / xuống dòng để chia sẻ hạn mức QPS của Key miễn phí)
 * - Ngắt quá thời gian bằng AbortController (mặc định 15 giây)
 * - Engine Fingerprint (định danh mô hình, dùng để kiểm tra vector cũ có cần dựng lại không)
 * - Tiết lưu thông báo lỗi lưu trữ (thời gian hồi 10 giây, tránh bật thông báo liên tục)
 *
 * Phụ thuộc: không (thuần fetch, không phụ thuộc mô-đun nào khác)
 */

var embeddingService = (function() {
    // --- Lưu trữ cấu hình ---
    var LS_KEY = 'jxz_embeddingConfig';
    var DEFAULT_CONFIG = {
        enabled: false,
        endpoint: 'https://api.siliconflow.cn/v1',
        apiKey: '',
        model: 'BAAI/bge-m3',
        rerankModel: 'BAAI/bge-reranker-v2-m3'
    };

    // --- Trạng thái xoay vòng đa Key ---
    var _keyIndex = 0;

    // --- Trạng thái tiết lưu thông báo ---
    var _lastStoreFailAt = 0;
    var STORE_FAIL_COOLDOWN = 10000; // 10 giây

    // =========================================================================
    // Quản lý cấu hình
    // =========================================================================

    function getConfig() {
        try {
            var raw = localStorage.getItem(LS_KEY);
            if (!raw) return Object.assign({}, DEFAULT_CONFIG);
            return Object.assign({}, DEFAULT_CONFIG, JSON.parse(raw));
        } catch (e) {
            return Object.assign({}, DEFAULT_CONFIG);
        }
    }

    function updateConfig(cfg) {
        try {
            var merged = Object.assign({}, getConfig(), cfg);
            localStorage.setItem(LS_KEY, JSON.stringify(merged));
        } catch (e) {
            console.warn('[EmbeddingService] Lưu cấu hình thất bại:', e.message);
        }
    }

    /**
     * Đã bật hay chưa (enabled=true và apiKey không rỗng)
     */
    function isEnabled() {
        var cfg = getConfig();
        return !!(cfg.enabled && cfg.apiKey && cfg.apiKey.trim().length > 0);
    }

    // =========================================================================
    // Xoay vòng đa Key
    // =========================================================================

    function _parseKeys(rawKey) {
        return String(rawKey || '')
            .split(/[,;|\n]+/)
            .map(function(k) { return k.trim(); })
            .filter(function(k) { return k.length > 0; });
    }

    function _getNextKey(rawKey) {
        var keys = _parseKeys(rawKey);
        if (!keys.length) return null;
        if (keys.length === 1) return keys[0];
        var key = keys[_keyIndex % keys.length];
        _keyIndex = (_keyIndex + 1) % keys.length;
        return key;
    }

    // =========================================================================
    // Engine Fingerprint
    // =========================================================================

    /**
     * Trả về định danh mô hình embedding hiện tại, định dạng: model@siliconflow
     * Dùng để kiểm tra vector lịch sử có khớp với mô hình hiện tại không
     */
    function getFingerprint() {
        var cfg = getConfig();
        return (cfg.model || 'BAAI/bge-m3') + '@siliconflow';
    }

    // =========================================================================
    // Giao diện Embedding cốt lõi
    // =========================================================================

    /**
     * Tính vector embedding cho danh sách văn bản
     * @param {string[]} texts - Danh sách văn bản đầu vào
     * @param {object} [options]
     * @param {number} [options.timeout=15000] - Số mili-giây quá thời gian
     * @returns {Promise<Float32Array[]|null>} - Thành công trả về mảng vector, thất bại trả về null
     */
    async function embed(texts, options) {
        options = options || {};
        if (!Array.isArray(texts) || texts.length === 0) return null;

        var cfg = getConfig();
        var key = _getNextKey(cfg.apiKey);
        if (!key) {
            console.warn('[EmbeddingService] Chưa cấu hình API Key');
            return null;
        }

        var timeout = options.timeout || 15000;
        var controller = new AbortController();
        var timeoutId = setTimeout(function() { controller.abort(); }, timeout);

        try {
            var baseUrl = (cfg.endpoint || 'https://api.siliconflow.cn/v1').replace(/\/+$/, '');
            var response = await fetch(baseUrl + '/embeddings', {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + key,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: cfg.model || 'BAAI/bge-m3',
                    input: texts,
                    encoding_format: 'float'
                }),
                signal: controller.signal
            });

            if (!response.ok) {
                var errText = '';
                try { errText = await response.text(); } catch (_) {}
                throw new Error('HTTP ' + response.status + ': ' + errText.slice(0, 200));
            }

            var data = await response.json();
            if (!data || !data.data || !Array.isArray(data.data)) {
                throw new Error('Định dạng phản hồi bất thường: thiếu trường data');
            }

            // Sắp xếp theo index (đảm bảo thứ tự khớp với đầu vào)
            var sorted = data.data.slice().sort(function(a, b) { return a.index - b.index; });
            return sorted.map(function(item) {
                return new Float32Array(item.embedding);
            });

        } catch (e) {
            if (e.name === 'AbortError') {
                console.warn('[EmbeddingService] embed quá thời gian (>' + timeout + 'ms)');
            } else {
                console.warn('[EmbeddingService] embed thất bại:', e.message);
            }
            return null;
        } finally {
            clearTimeout(timeoutId);
        }
    }

    // =========================================================================
    // Tiết lưu thông báo
    // =========================================================================

    /**
     * Có thể bật thông báo lỗi lưu trữ không (thời gian hồi 10 giây)
     * @returns {boolean}
     */
    function canNotifyStoreFail() {
        var now = Date.now();
        if (now - _lastStoreFailAt < STORE_FAIL_COOLDOWN) return false;
        _lastStoreFailAt = now;
        return true;
    }

    // =========================================================================
    // Kiểm tra kết nối
    // =========================================================================

    /**
     * Kiểm tra kết nối embedding có khả dụng không
     * @param {object} [tempCfg] - Cấu hình tạm thời ghi đè (truyền vào khi biểu mẫu chưa lưu, không ghi localStorage)
     * @returns {Promise<{ok: boolean, dims: number, error: string}>}
     */
    async function testConnection(tempCfg) {
        // Nếu có cấu hình tạm, lưu dự phòng rồi khôi phục lại để tránh ảnh hưởng cấu hình chính thức
        var backup = null;
        if (tempCfg) {
            backup = getConfig();
            try { localStorage.setItem(LS_KEY, JSON.stringify(Object.assign({}, backup, tempCfg))); } catch (_) {}
        }
        try {
            var result = await embed(['Kiểm tra kết nối'], { timeout: 20000 });
            if (!result || !result[0] || !result[0].length) {
                return { ok: false, dims: 0, error: 'API Key không hợp lệ hoặc kết quả trả về rỗng' };
            }
            return { ok: true, dims: result[0].length, error: '' };
        } catch (e) {
            return { ok: false, dims: 0, error: e.message };
        } finally {
            // Khôi phục cấu hình chính thức
            if (backup !== null) {
                try { localStorage.setItem(LS_KEY, JSON.stringify(backup)); } catch (_) {}
            }
        }
    }

    // =========================================================================
    // Giao diện công khai
    // =========================================================================

    return {
        getConfig: getConfig,
        updateConfig: updateConfig,
        isEnabled: isEnabled,
        getFingerprint: getFingerprint,
        embed: embed,
        canNotifyStoreFail: canNotifyStoreFail,
        testConnection: testConnection
    };
})();
