/**
 * reranker.js - Sắp xếp lại mã hóa chéo (SiliconFlow bge-reranker-v2-m3)
 * Tối ưu hóa vector hóa 2 · 3.5 Sắp xếp lại (Rerank)
 *
 * Công dụng: Sau khi xếp hạng sơ bộ hai luồng RRF ở L2 và trước khi truy chuỗi nhân quả / gắn kết,
 *            tinh lọc các sự kiện ứng cử L2, lấy top-N sự kiện tinh chọn rồi mới truy nguyên nhân quả và gắn kết.
 *
 * - Mô hình: BAAI/bge-reranker-v2-m3, SiliconFlow /rerank (chuẩn OpenAI documents/query)
 * - Một key (hiện dự án chưa có cơ chế đa key): dùng chung endpoint/apiKey của embeddingService
 * - Quá thời gian / thất bại → quay về thứ tự xếp hạng sơ bộ RRF (không chặn luồng chính)
 *
 * Phụ thuộc: embeddingService (lấy endpoint/apiKey)
 */

var reranker = (function() {

    var DEFAULT_MODEL = 'BAAI/bge-reranker-v2-m3';
    var DEFAULT_TIMEOUT = 15000;

    /**
     * Lấy một key (apiKey của embeddingService có thể phân tách nhiều key, ở đây chỉ lấy key đầu tiên)
     */
    function _getKey() {
        if (typeof embeddingService === 'undefined') return null;
        var cfg = embeddingService.getConfig();
        var raw = String(cfg.apiKey || '');
        var keys = raw.split(/[,;|\n]+/).map(function(k) { return k.trim(); }).filter(function(k) { return k.length > 0; });
        return keys.length > 0 ? keys[0] : null;
    }

    function _getBaseUrl() {
        var cfg = (typeof embeddingService !== 'undefined') ? embeddingService.getConfig() : {};
        return (cfg.endpoint || 'https://api.siliconflow.cn/v1').replace(/\/+$/, '');
    }

    function _getModel() {
        var cfg = (typeof embeddingService !== 'undefined') ? embeddingService.getConfig() : {};
        return cfg.rerankModel || DEFAULT_MODEL;
    }

    /**
     * Sắp xếp lại danh sách ứng cử.
     * @param {string} query - Truy vấn ngôn ngữ tự nhiên (tiêu điểm đặt trước)
     * @param {Array} candidates - [{ id, text, ... }], text là văn bản đọc được
     * @param {object} [options] - { topN=10, minScore=0.10, timeout }
     * @returns {Promise<Array>} Tập con ứng cử sau khi sắp xếp lại (giữ nguyên đối tượng gốc, gắn thêm rerankScore).
     *          Thất bại/quá thời gian trả về candidates gốc (fallback, không cắt bớt).
     */
    async function rerankEvents(query, candidates, options) {
        options = options || {};
        var topN = typeof options.topN === 'number' ? options.topN : 10;
        var minScore = typeof options.minScore === 'number' ? options.minScore : 0.10;
        var timeout = options.timeout || DEFAULT_TIMEOUT;

        if (!Array.isArray(candidates) || candidates.length === 0) return [];
        if (!query || !query.trim()) return candidates.slice(0, topN);
        // Không cần tinh chọn khi số ứng cử <= 1
        if (candidates.length <= 1) return candidates.slice(0, topN);

        var key = _getKey();
        if (!key) {
            console.warn('[Reranker] Chưa cấu hình API Key, bỏ qua sắp xếp lại, quay về thứ tự RRF');
            return candidates.slice(0, topN);
        }

        var documents = candidates.map(function(c) { return c.text || ''; });
        var controller = new AbortController();
        var timeoutId = setTimeout(function() { controller.abort(); }, timeout);

        try {
            var response = await fetch(_getBaseUrl() + '/rerank', {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + key,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: _getModel(),
                    query: query,
                    documents: documents,
                    top_n: Math.min(documents.length, Math.max(topN, 1)),
                    return_documents: false
                }),
                signal: controller.signal
            });

            if (!response.ok) {
                var errText = '';
                try { errText = await response.text(); } catch (_) {}
                throw new Error('HTTP ' + response.status + ': ' + errText.slice(0, 200));
            }

            var data = await response.json();
            if (!data || !Array.isArray(data.results)) {
                throw new Error('Định dạng phản hồi bất thường: thiếu trường results');
            }

            // results: [{ index, relevance_score }], sắp xếp giảm dần theo relevance_score
            var ranked = data.results.slice().sort(function(a, b) {
                return (b.relevance_score || 0) - (a.relevance_score || 0);
            });

            var out = [];
            for (var i = 0; i < ranked.length && out.length < topN; i++) {
                var idx = ranked[i].index;
                var score = ranked[i].relevance_score || 0;
                if (idx == null || idx < 0 || idx >= candidates.length) continue;
                if (score < minScore) continue;
                var item = candidates[idx];
                item.rerankScore = score;
                out.push(item);
            }

            console.log('[Reranker] Tinh chọn ' + candidates.length + ' → ' + out.length + ' mục (topN=' + topN + ', minScore=' + minScore + ')');
            // Khi toàn bộ bị lọc bởi minScore, giữ tối thiểu 1 mục đầu từ xếp hạng sơ bộ để tránh triệu hồi rỗng
            if (out.length === 0 && candidates.length > 0) {
                return candidates.slice(0, 1);
            }
            return out;

        } catch (e) {
            if (e.name === 'AbortError') {
                console.warn('[Reranker] Sắp xếp lại quá thời gian (>' + timeout + 'ms), quay về thứ tự RRF');
            } else {
                console.warn('[Reranker] Sắp xếp lại thất bại, quay về thứ tự RRF:', e && e.message || e);
            }
            return candidates.slice(0, topN);
        } finally {
            clearTimeout(timeoutId);
        }
    }

    return {
        rerankEvents: rerankEvents
    };
})();
