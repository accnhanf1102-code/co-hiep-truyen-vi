/**
 * config-modal.js - API 配置弹窗（增强版）
 * 支持连接测试、模型列表、测试消息
 * 主 API（id 前缀 api）+ 可折叠的副 API（id 前缀 api2）：两者参数完全一致，
 * 副 API 额外可勾选「使用副API的后台请求」；提示词预设（ny/夏瑾）也在此按主/副分别配置。
 * 使用 CSS class 驱动样式，适配暗色/亮色主题
 * 依赖：api-service.js
 */

// Shared presentation layer for configuration and nested prompt editors (also on the start screen).
(function () {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('settings-dialogs.css', document.currentScript.src).href;
    document.head.appendChild(link);
})();

var _CFG_PRIMARY = 'api';
var _CFG_SECONDARY = 'api2';

// Danh sách tác vụ nền (fallback khi api-service chưa tải, đồng bộ với apiService.BACKGROUND_TASKS)
var _CFG_BACKGROUND_TASKS_FALLBACK = [
    { key: 'summary',        label: 'Tổng Kết Tuần' },
    { key: 'event',          label: 'Trích Xuất Sự Kiện Cốt Truyện' },
    { key: 'location',       label: 'Cập Nhật Thông Tin Địa Điểm' },
    { key: 'sideQuestRumor', label: 'Sinh Tin Đồn Nhiệm Vụ Phụ' },
    { key: 'sideQuestTree',  label: 'Sinh Cây Cốt Truyện Phụ' },
    { key: 'sideQuestJudge', label: 'Phán Định Giai Đoạn Nhiệm Vụ Phụ' },
    { key: 'bounty',         label: 'Sinh Nhiệm Vụ Treo Thưởng' }
];

var _CFG_TASK_LABELS_VI = {
    summary:        'Tổng Kết Tuần',
    event:          'Trích Xuất Sự Kiện Cốt Truyện',
    location:       'Cập Nhật Thông Tin Địa Điểm',
    sideQuestRumor: 'Sinh Tin Đồn Nhiệm Vụ Phụ',
    sideQuestTree:  'Sinh Cây Cốt Truyện Phụ',
    sideQuestJudge: 'Phán Định Giai Đoạn Nhiệm Vụ Phụ',
    bounty:         'Sinh Nhiệm Vụ Treo Thưởng'
};

function _cfgBackgroundTasks() {
    return (typeof apiService !== 'undefined' && apiService.BACKGROUND_TASKS) || _CFG_BACKGROUND_TASKS_FALLBACK;
}

function _cfgEl(p, suffix) {
    return document.getElementById((p || _CFG_PRIMARY) + '-' + suffix);
}

// Tham số số kèm ô chọn «Bật» (Top P / Top K / Penalty)
function _cfgToggleNumber(p, label, suffix, min, max, step, value, enabled) {
    return '<div style="flex:1"><label class="cfg-label">' + label + '</label>' +
        '<div class="cfg-row" style="align-items:center;gap:6px">' +
        '<input id="' + p + '-' + suffix + '-input" type="number" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '" class="cfg-input" style="flex:1">' +
        '<label style="display:flex;align-items:center;gap:4px;white-space:nowrap;cursor:pointer;font-size:12px">' +
        '<input type="checkbox" id="' + p + '-' + suffix + '-enabled"' + (enabled ? ' checked' : '') + '>Bật</label></div></div>';
}

/**
 * Tạo nhóm trường thiết lập API (dùng chung cho API Chính / Phụ). p là tiền tố id: 'api' / 'api2'.
 */
function _apiFieldsHtml(p, config) {
    var corsFieldId = p === _CFG_PRIMARY ? 'cors-proxy-field' : p + '-cors-proxy-field';
    var preset = config.promptPreset === 'xiajin' ? 'xiajin' : 'ny';
    return '' +
        // Loại API
        '<div class="cfg-field"><label class="cfg-label">Loại API</label>' +
        '<select id="' + p + '-type-select" class="cfg-input">' +
        '<option value="openai"' + (config.type === 'openai' ? ' selected' : '') + '>Tương thích OpenAI</option>' +
        '<option value="gemini"' + (config.type === 'gemini' ? ' selected' : '') + '>Gemini</option></select></div>' +

        // Địa chỉ API
        '<div class="cfg-field"><label class="cfg-label">Địa chỉ API (Endpoint)</label>' +
        '<input id="' + p + '-endpoint-input" type="text" placeholder="Ví dụ: https://api.openai.com/v1" value="' + _escapeHtml(config.endpoint) + '" class="cfg-input"></div>' +

        // API Key
        '<div class="cfg-field"><label class="cfg-label">API Key</label>' +
        '<input id="' + p + '-key-input" type="password" placeholder="sk-..." value="' + _escapeHtml(config.apiKey) + '" class="cfg-input"></div>' +

        // Nút kiểm tra kết nối + nút đổi cấu hình đã lưu
        '<div class="cfg-field cfg-row">' +
        '<button id="' + p + '-connect-btn" onclick="_doConnectTest(\'' + p + '\')" class="cfg-btn cfg-btn-blue">🔗 Kiểm Tra Kết Nối</button>' +
        '<button onclick="_togglePresetDropdown(\'' + p + '\')" class="cfg-btn cfg-btn-subtle">⚙ Đổi Cấu Hình</button>' +
        '</div>' +
        '<div id="' + p + '-preset-container" class="cfg-history-container" style="display:none;margin-top:-4px;margin-bottom:4px"></div>' +
        // Trạng thái kết nối + đường phân cách
        '<div class="cfg-field" style="padding-top:0;margin-top:-4px">' +
        '<span id="' + p + '-connect-status" class="cfg-status">Chưa kết nối</span></div>' +
        '<hr style="margin:6px 0 10px;border:none;border-top:1px solid rgba(128,128,128,0.2)">' +

        // Khu vực chọn mô hình
        '<div class="cfg-field">' +
        '<label class="cfg-label">Chọn Mô Hình</label>' +
        '<div class="cfg-row" style="margin-bottom:6px">' +
        '<select id="' + p + '-model-select" class="cfg-input" style="flex:1" onchange="_onModelSelected(\'' + p + '\')" disabled>' +
        '<option value="">-- Vui lòng kiểm tra kết nối trước --</option></select>' +
        '<button onclick="_toggleManualModel(\'' + p + '\')" class="cfg-btn cfg-btn-subtle">✎ Nhập Thủ Công</button></div>' +
        '<input id="' + p + '-model-input" type="text" placeholder="Ví dụ: gpt-4o-mini" value="' + _escapeHtml(config.model) + '" class="cfg-input"></div>' +

        // Temperature + Token xuất tối đa
        '<div class="cfg-field cfg-row">' +
        '<div style="flex:1"><label class="cfg-label">Temperature</label>' +
        '<input id="' + p + '-temp-input" type="number" min="0" max="2" step="0.05" value="' + config.temperature + '" class="cfg-input"></div>' +
        '<div style="flex:1"><label class="cfg-label">Token Xuất Tối Đa</label>' +
        '<input id="' + p + '-max-tokens-input" type="number" min="100" max="128000" step="100" value="' + config.maxOutputTokens + '" class="cfg-input"></div></div>' +

        // Top P + Top K
        '<div class="cfg-field cfg-row">' +
        _cfgToggleNumber(p, 'Top P', 'top-p', 0, 1, 0.01, config.topP, config.topPEnabled) +
        _cfgToggleNumber(p, 'Top K', 'top-k', 0, 500, 1, config.topK, config.topKEnabled) + '</div>' +

        // Frequency Penalty + Presence Penalty
        '<div class="cfg-field cfg-row">' +
        _cfgToggleNumber(p, 'Frequency Penalty', 'freq-penalty', -2, 2, 0.05, config.frequencyPenalty, config.frequencyPenaltyEnabled) +
        _cfgToggleNumber(p, 'Presence Penalty', 'pres-penalty', -2, 2, 0.05, config.presencePenalty, config.presencePenaltyEnabled) + '</div>' +

        // Cửa sổ ngữ cảnh + phương thức gửi
        '<div class="cfg-field cfg-row">' +
        '<div style="flex:1"><label class="cfg-label">Cửa Sổ Ngữ Cảnh (Token)</label>' +
        '<input id="' + p + '-ctx-tokens-input" type="number" min="1000" max="2000000" step="1000" value="' + config.maxContextTokens + '" class="cfg-input"></div>' +
        '<div style="flex:1"><label class="cfg-label">Phương Thức Gửi</label>' +
        '<select id="' + p + '-stream-mode-select" class="cfg-input">' +
        '<option value="stream"' + (config.streamMode !== 'non-stream' ? ' selected' : '') + '>Truyền luồng (Stream)</option>' +
        '<option value="non-stream"' + (config.streamMode === 'non-stream' ? ' selected' : '') + '>Phi truyền luồng</option>' +
        '</select></div></div>' +

        // Bộ thiết lập Prompt (ny / xiajin)
        '<div class="cfg-field"><label class="cfg-label">Bộ Thiết Lập Prompt</label>' +
        '<select id="' + p + '-prompt-preset-select" class="cfg-input">' +
        '<option value="ny"' + (preset === 'ny' ? ' selected' : '') + '>Bộ thiết lập NY</option>' +
        '<option value="xiajin"' + (preset === 'xiajin' ? ' selected' : '') + '>Bộ thiết lập Hạ Cẩn</option>' +
        '</select></div>' +

        // Cường hóa xuyên giáp / Xuất công cụ (Tool Output)
        '<div class="cfg-field">' +
        '<label class="cfg-label" for="' + p + '-tool-output-enabled" style="display:flex;align-items:center;gap:6px;cursor:pointer">' +
        '<input type="checkbox" id="' + p + '-tool-output-enabled"' + (config.toolOutputEnabled ? ' checked' : '') + '>Cường Hóa Xuất Công Cụ (Tool Output)</label>' +
        '</div>' +

        // Proxy CORS
        '<div class="cfg-field" id="' + corsFieldId + '"><label class="cfg-label">Proxy CORS</label>' +
        '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;margin-bottom:6px">' +
        '<input type="checkbox" id="' + p + '-cors-proxy-enabled"' + (config.corsProxyEnabled ? ' checked' : '') + '>' +
        '<span style="font-size:12px;color:rgba(55,55,55,0.7)">Bật Proxy CORS (chọn để chuyển tiếp yêu cầu API qua proxy)</span></label>' +
        '<input id="' + p + '-cors-proxy-input" type="text" placeholder="https://your-worker.your-name.workers.dev" value="' + _escapeHtml(config.corsProxyUrl || '') + '" class="cfg-input">' +
        '</div>' +

        // Tin nhắn thử nghiệm
        '<div class="cfg-field">' +
        '<button id="' + p + '-test-btn" onclick="_doSendTest(\'' + p + '\')" class="cfg-btn cfg-btn-green">📨 Gửi Tin Thử Nghiệm</button>' +
        '<div id="' + p + '-test-result" class="cfg-test-result"></div></div>';
}

// Danh sách tác vụ nền dùng API Phụ
function _secondaryTasksHtml(secondary) {
    var selected = Array.isArray(secondary.backgroundTasks) ? secondary.backgroundTasks : [];
    var tasks = _cfgBackgroundTasks();
    var html = '<div class="cfg-field"><label class="cfg-label">Yêu cầu nền dùng API Phụ</label>' +
        '<div class="cfg-task-list" style="display:flex;flex-wrap:wrap;gap:6px 16px">';
    for (var i = 0; i < tasks.length; i++) {
        var id = _CFG_SECONDARY + '-task-' + tasks[i].key;
        var label = _CFG_TASK_LABELS_VI[tasks[i].key] || tasks[i].label;
        html += '<label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:13px">' +
            '<input type="checkbox" class="cfg-secondary-task" id="' + id + '" data-task="' + tasks[i].key + '"' +
            (selected.indexOf(tasks[i].key) !== -1 ? ' checked' : '') + '>' + _escapeHtml(label) + '</label>';
    }
    html += '</div><div class="cfg-hint" style="margin:6px 0 0">Các yêu cầu nền được chọn sẽ chạy qua API Phụ; mục không chọn vẫn dùng API Chính. Tạo chính văn (runturn) luôn dùng API Chính. Chỉ có hiệu lực khi bật API Phụ và địa chỉ, Key, mô hình đều hợp lệ.</div></div>';
    return html;
}

function showConfigModal() {
    var existing = document.getElementById('api-config-modal');
    if (existing) closeConfigModal();

    var config = apiService.getConfig();
    var secondary = (apiService.getSecondaryConfig ? apiService.getSecondaryConfig() : null) ||
        Object.assign({}, config, { endpoint: '', apiKey: '', model: '', enabled: false, backgroundTasks: [] });
    var secondaryEnabled = secondary.enabled === true;
    var _emb = (typeof embeddingService !== 'undefined') ? embeddingService : null;
    var innerHtml =
        '<h3 class="cfg-title" id="api-config-title">Cấu Hình API</h3>' +
        '<div class="cfg-scroll-body">' +
        '<p class="cfg-hint">Vui lòng nhập thông tin API của ngươi. Hỗ trợ định dạng tương thích OpenAI và Gemini API. Khóa API chỉ lưu cục bộ trên trình duyệt. API Chính, API Phụ và Bộ Nhớ Vector lưu riêng biệt, không ảnh hưởng lẫn nhau.</p>' +

        // ===== API Chính =====
        '<div id="cfg-primary-section" class="cfg-section" oninput="_cfgMarkDirty(\'primary\')" onchange="_cfgMarkDirty(\'primary\')">' +
        '<div class="cfg-section-title">🧠 API Chính (Tạo chính văn và yêu cầu nền mặc định)</div>' +
        _apiFieldsHtml(_CFG_PRIMARY, config) +
        _cfgSectionActions('primary', 'API Chính') +
        '</div>' +

        // ===== API Phụ =====
        '<div id="api2-section" class="cfg-collapsible' + (secondaryEnabled ? ' is-open' : '') + '"' +
        ' oninput="_cfgMarkDirty(\'secondary\')" onchange="_cfgMarkDirty(\'secondary\')">' +
        '<label class="cfg-collapsible-summary" for="api2-enabled">' +
        '<input type="checkbox" id="api2-enabled"' + (secondaryEnabled ? ' checked' : '') + ' onchange="_onSecondaryToggle()">' +
        '<span>🔀 API Phụ</span>' +
        '<span id="api2-summary-state" class="cfg-collapsible-state"></span></label>' +
        '<div id="api2-body" class="cfg-collapsible-body"' + (secondaryEnabled ? '' : ' style="display:none"') +
        ' oninput="_updateSecondaryState()" onchange="_updateSecondaryState()">' +
        _apiFieldsHtml(_CFG_SECONDARY, secondary) +
        _secondaryTasksHtml(secondary) +
        '</div>' +
        _cfgSectionActions('secondary', 'API Phụ') +
        '</div>' +

        // ===== Cấu hình Embedding =====
        '<hr style="margin:12px 0;border-color:rgba(255,255,255,0.15)">' +
        '<div id="cfg-embedding-section" class="cfg-section" oninput="_cfgMarkDirty(\'embedding\')" onchange="_cfgMarkDirty(\'embedding\')">' +
        '<div class="cfg-section-title" style="font-size:13px;font-weight:600;margin-bottom:8px">🔍 Bộ Nhớ Vector Hóa (Tùy chọn)</div>' +
        '<div class="cfg-field"><label class="cfg-label">Bật Gợi Nhớ Vector</label>' +
        '<label style="display:flex;align-items:center;gap:6px;cursor:pointer">' +
        '<input type="checkbox" id="emb-enabled-input"' + (_emb && _emb.isEnabled() ? ' checked' : '') + '>' +
        '<span style="font-size:12px;color:rgba(55,55,55,0.6)">Khi bật sẽ truy hồi tóm tắt lịch sử có ngữ nghĩa liên quan</span></label></div>' +
        '<div class="cfg-field"><label class="cfg-label">Địa chỉ Embedding</label>' +
        '<input id="emb-endpoint-input" type="text" class="cfg-input" placeholder="https://api.siliconflow.cn/v1/embeddings" value="' +
        _escapeHtml((_emb && _emb.getConfig().endpoint) || '') + '"></div>' +
        '<div class="cfg-field"><label class="cfg-label">Embedding Key</label>' +
        '<input id="emb-key-input" type="password" class="cfg-input" placeholder="Key riêng biệt, không dùng chung Key của API Chính" value="' +
        _escapeHtml((_emb && _emb.getConfig().apiKey) || '') + '"></div>' +
        '<div class="cfg-field"><label class="cfg-label">Tên Mô Hình</label>' +
        '<input id="emb-model-input" type="text" class="cfg-input" placeholder="BAAI/bge-m3" value="' +
        _escapeHtml((_emb && _emb.getConfig().model) || 'BAAI/bge-m3') + '"></div>' +
        '<div class="cfg-field"><label class="cfg-label">Mô Hình Xếp Hạng Lại (Rerank)</label>' +
        '<input id="emb-rerank-model-input" type="text" class="cfg-input" placeholder="BAAI/bge-reranker-v2-m3" value="' +
        _escapeHtml((_emb && _emb.getConfig().rerankModel) || 'BAAI/bge-reranker-v2-m3') + '"></div>' +
        '<div class="cfg-field">' +
        '<button class="cfg-btn" onclick="_doEmbeddingTest()">🔌 Kiểm Tra Kết Nối</button>&nbsp;' +
        '<button class="cfg-btn" onclick="_doRebuildEmbeddingIndex()">🔄 Tạo Lại Chỉ Mục</button>' +
        '<div id="emb-status" style="font-size:12px;margin-top:6px;color:rgba(255,255,255,0.6)"></div>' +
        '<div id="emb-progress" style="font-size:12px;margin-top:4px;color:rgba(255,255,255,0.5)"></div>' +
        '</div>' +
        _cfgSectionActions('embedding', 'Thiết Lập Vector') +
        '</div>' +

        // Lưu ý bảo mật
        '<div class="cfg-notice">⚠️ API Key được lưu cục bộ trên trình duyệt và chỉ gửi tới dịch vụ API khi gọi; nếu bật Proxy thì yêu cầu cũng đi qua Proxy đó. Chỉ sử dụng dịch vụ đáng tin cậy, khuyến nghị HTTPS vì HTTP truyền khóa và nội dung ở dạng văn bản thuần.</div>' +

        // Nút đóng ở đáy
        '</div><div class="cfg-footer">' +
        '<button class="cfg-btn cfg-btn-subtle" onclick="_requestCloseConfigModal()">Đóng</button></div>';

    _cfgDirty = { primary: false, secondary: false, embedding: false };

    var html;
    if (typeof fitModalToViewport === 'function') {
        // index.html 环境：用 modal viewport-overlay 结构，交给 fitModalToViewport 定位
        // cfg-panel 在 modal-content 内居中，上下留 3% 边距
        html = '<div id="api-config-modal" class="modal viewport-overlay">' +
            '<div class="modal-content" style="display:flex;align-items:center;justify-content:center;background:transparent;border:none;box-shadow:none;padding:3% 16px">' +
            '<div class="cfg-panel">' + innerHtml + '</div>' +
            '</div></div>';
    } else {
        // start-screen 等独立环境：用 cfg-overlay 自己的定位
        html = '<div id="api-config-modal" class="cfg-overlay">' +
            '<div class="cfg-panel">' + innerHtml + '</div>' +
            '</div>';
    }

    document.body.insertAdjacentHTML('beforeend', html);
    _updateSecondaryState();

    var modal = document.getElementById('api-config-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'api-config-title');
    if (typeof fitModalToViewport === 'function') {
        modal.style.display = 'block';
        requestAnimationFrame(function() {
            if (!modal.isConnected) return;
            fitModalToViewport(modal);
            if (typeof bindModalAutoFit === 'function') bindModalAutoFit(modal);
        });
    } else {
        modal.style.display = 'flex';
    }
}

function closeConfigModal() {
    var modal = document.getElementById('api-config-modal');
    if (modal) {
        if (modal._unbindFit) modal._unbindFit();
        modal.remove();
    }
}

function _cfgChecked(p, suffix) {
    var el = _cfgEl(p, suffix);
    return !!(el && el.checked);
}

function _cfgVal(p, suffix, fallback) {
    var el = _cfgEl(p, suffix);
    return (el && el.value != null) ? String(el.value) : (fallback == null ? '' : String(fallback));
}

/**
 * 读取一组 API 表单（主/副共用）为配置对象；缺失的控件回退到对应已保存配置的值
 */
function _readApiForm(p) {
    var base = (p === _CFG_SECONDARY && apiService.getSecondaryConfig) ? apiService.getSecondaryConfig() : apiService.getConfig();
    base = base || {};
    var cfg = {
        type: _cfgVal(p, 'type-select', base.type || 'openai'),
        endpoint: _cfgVal(p, 'endpoint-input', base.endpoint).trim(),
        apiKey: _cfgVal(p, 'key-input', base.apiKey).trim(),
        model: _cfgVal(p, 'model-input', base.model).trim(),
        temperature: parseFloat(_cfgVal(p, 'temp-input', base.temperature)) || 0.85,
        maxOutputTokens: parseInt(_cfgVal(p, 'max-tokens-input', base.maxOutputTokens)) || 8192,
        maxContextTokens: parseInt(_cfgVal(p, 'ctx-tokens-input', base.maxContextTokens)) || 128000,
        streamMode: _cfgVal(p, 'stream-mode-select', base.streamMode) || 'stream',
        promptPreset: _cfgVal(p, 'prompt-preset-select', base.promptPreset) === 'xiajin' ? 'xiajin' : 'ny',
        toolOutputEnabled: _cfgChecked(p, 'tool-output-enabled'),
        topP: parseFloat(_cfgVal(p, 'top-p-input', base.topP)),
        topPEnabled: _cfgChecked(p, 'top-p-enabled'),
        topK: parseInt(_cfgVal(p, 'top-k-input', base.topK), 10),
        topKEnabled: _cfgChecked(p, 'top-k-enabled'),
        frequencyPenalty: parseFloat(_cfgVal(p, 'freq-penalty-input', base.frequencyPenalty)),
        frequencyPenaltyEnabled: _cfgChecked(p, 'freq-penalty-enabled'),
        presencePenalty: parseFloat(_cfgVal(p, 'pres-penalty-input', base.presencePenalty)),
        presencePenaltyEnabled: _cfgChecked(p, 'pres-penalty-enabled')
    };
    // CORS 代理（网页与 APK 均有此输入框与勾选框）
    var corsInput = _cfgEl(p, 'cors-proxy-input');
    if (corsInput) cfg.corsProxyUrl = corsInput.value.trim();
    var corsEnabledInput = _cfgEl(p, 'cors-proxy-enabled');
    if (corsEnabledInput) cfg.corsProxyEnabled = !!corsEnabledInput.checked;
    return cfg;
}

// Trả về mô tả lỗi 3 mục bắt buộc của API Phụ; hợp lệ hết trả về chuỗi rỗng
function _secondaryProblem(cfg) {
    var missing = [];
    if (!/^https?:\/\/[^\s\/]+/i.test((cfg.endpoint || '').trim())) missing.push('Địa chỉ');
    if (!(cfg.apiKey || '').trim()) missing.push('Key');
    if (!(cfg.model || '').trim()) missing.push('Mô hình');
    return missing.length ? missing.join(', ') + ' không hợp lệ hoặc chưa điền' : '';
}

function _setSecondaryOpen(open) {
    var section = document.getElementById('api2-section');
    var body = document.getElementById('api2-body');
    var toggle = _cfgEl(_CFG_SECONDARY, 'enabled');
    if (toggle) toggle.checked = !!open;
    if (body) body.style.display = open ? '' : 'none';
    if (section && section.classList) section.classList.toggle('is-open', !!open);
    _updateSecondaryState();
}

// Công tắc: mở thì tự bung cấu hình chi tiết, đóng thì thu gọn (giữ lại nháp, chỉ không kích hoạt)
function _onSecondaryToggle() {
    _setSecondaryOpen(_cfgChecked(_CFG_SECONDARY, 'enabled'));
}

// Trạng thái thời gian thực cạnh tiêu đề
function _updateSecondaryState() {
    var state = document.getElementById('api2-summary-state');
    if (!state) return;
    if (!_cfgChecked(_CFG_SECONDARY, 'enabled')) {
        state.textContent = ' (Đang tắt, tất cả dùng API Chính)';
        return;
    }
    var problem = _secondaryProblem({
        endpoint: _cfgVal(_CFG_SECONDARY, 'endpoint-input'),
        apiKey: _cfgVal(_CFG_SECONDARY, 'key-input'),
        model: _cfgVal(_CFG_SECONDARY, 'model-input')
    });
    state.textContent = problem ? ' (' + problem + ', tạm chưa có hiệu lực)' : ' (Đã bật)';
}

function _readSecondaryTasks() {
    var tasks = _cfgBackgroundTasks();
    var picked = [];
    for (var i = 0; i < tasks.length; i++) {
        var el = document.getElementById(_CFG_SECONDARY + '-task-' + tasks[i].key);
        if (el && el.checked) picked.push(tasks[i].key);
    }
    return picked;
}

// ========== Lưu từng phần ==========

var _cfgDirty = { primary: false, secondary: false, embedding: false };
var _CFG_SECTION_NAMES = { primary: 'API Chính', secondary: 'API Phụ', embedding: 'Thiết Lập Vector' };

function _cfgSectionActions(section, label) {
    return '<div class="cfg-section-actions">' +
        '<span id="cfg-' + section + '-save-status" class="cfg-save-status" role="status" aria-live="polite"></span>' +
        '<button id="cfg-' + section + '-save-btn" class="cfg-btn cfg-btn-green" onclick="_cfgSaveSection(\'' + section + '\')">💾 Lưu ' + label + '</button>' +
        '</div>';
}

function _cfgSetStatus(section, text, kind) {
    var el = document.getElementById('cfg-' + section + '-save-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'cfg-save-status' + (kind ? ' is-' + kind : '');
}

function _cfgMarkDirty(section) {
    if (!_cfgDirty[section]) {
        _cfgDirty[section] = true;
    }
    _cfgSetStatus(section, '● Có thay đổi chưa lưu', 'dirty');
}

// Lưu API Chính; trả về thông báo lỗi (thành công trả về chuỗi rỗng)
function _savePrimaryConfig() {
    var newConfig = _readApiForm(_CFG_PRIMARY);
    if (!newConfig.endpoint || !newConfig.apiKey || !newConfig.model) {
        return 'Vui lòng điền đầy đủ thông tin API Chính (Địa chỉ, Key, Tên mô hình)';
    }
    apiService.updateConfig(newConfig);
    _saveConfigHistory(newConfig);
    return '';
}

// Lưu API Phụ
function _saveSecondaryConfig() {
    if (!_cfgEl(_CFG_SECONDARY, 'endpoint-input') || !apiService.updateSecondaryConfig) return '';
    var secondaryConfig = _readApiForm(_CFG_SECONDARY);
    secondaryConfig.backgroundTasks = _readSecondaryTasks();
    secondaryConfig.enabled = _cfgChecked(_CFG_SECONDARY, 'enabled');
    var problem = secondaryConfig.enabled ? _secondaryProblem(secondaryConfig) : '';
    if (problem) {
        _setSecondaryOpen(true);
        return 'API Phụ đang bật nhưng ' + problem + ': hãy bổ sung đầy đủ trước khi lưu, hoặc tắt công tắc API Phụ';
    }
    apiService.updateSecondaryConfig(secondaryConfig);
    if (secondaryConfig.endpoint) _saveConfigHistory(secondaryConfig);
    return '';
}

// Lưu thiết lập Bộ Nhớ Vector Hóa
function _saveEmbeddingConfig() {
    if (typeof embeddingService === 'undefined') return '';
    var embEnabled = !!(document.getElementById('emb-enabled-input') && document.getElementById('emb-enabled-input').checked);
    var embEndpoint = (document.getElementById('emb-endpoint-input') || {}).value || '';
    var embKey = (document.getElementById('emb-key-input') || {}).value || '';
    var embModel = (document.getElementById('emb-model-input') || {}).value || '';
    var embRerankModel = (document.getElementById('emb-rerank-model-input') || {}).value || '';
    var _wasEnabled = embeddingService.isEnabled();
    embeddingService.updateConfig({
        enabled: embEnabled,
        endpoint: embEndpoint.trim(),
        apiKey: embKey.trim(),
        model: embModel.trim(),
        rerankModel: embRerankModel.trim() || 'BAAI/bge-reranker-v2-m3'
    });
    if (!_wasEnabled && embEnabled && typeof eventRunner !== 'undefined') {
        eventRunner.resumeOnLoad();
    }
    return '';
}

var _CFG_SAVERS = { primary: _savePrimaryConfig, secondary: _saveSecondaryConfig, embedding: _saveEmbeddingConfig };

function _cfgSaveErrorCode(error) {
    if (error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error.code === 22 || error.code === 1014)) return 'QuotaExceededError';
    if (error && error.name === 'SecurityError') return 'SecurityError';
    if (error && error.name === 'TypeError') return 'TypeError';
    return 'Error';
}

/**
 * Lưu riêng từng phần (không đóng hộp thoại, không ảnh hưởng phần khác)
 * @param {'primary'|'secondary'|'embedding'} section
 */
function _cfgSaveSection(section) {
    var error;
    try {
        error = _CFG_SAVERS[section]();
    } catch (cause) {
        var code = _cfgSaveErrorCode(cause);
        if (code === 'QuotaExceededError') {
            error = 'Chưa lưu được cấu hình: Bộ nhớ cục bộ trình duyệt đã đầy (QuotaExceededError). Vui lòng xuất bản lưu dự phòng trước, đừng xóa trực tiếp dữ liệu trang web.';
        } else if (code === 'SecurityError') {
            error = 'Chưa lưu được cấu hình: Trình duyệt chặn ghi vào bộ nhớ cục bộ (SecurityError). Vui lòng kiểm tra quyền lưu trữ hoặc cài đặt riêng tư.';
        } else {
            error = 'Lưu thất bại (' + code + '), vui lòng tải lại trang và thử lại; trước khi tải lại hãy tự sao lưu các nội dung đã chỉnh.';
        }
        _cfgDirty[section] = true;
        console.error('[ConfigModal] ' + _CFG_SECTION_NAMES[section] + ' lưu thất bại [' + code + ']');
    }
    if (error) {
        _cfgSetStatus(section, '✖ ' + error, 'error');
        alert(error);
        return false;
    }
    _cfgDirty[section] = false;
    var t = new Date();
    var pad = function(n) { return (n < 10 ? '0' : '') + n; };
    _cfgSetStatus(section, '✔ Đã lưu ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) + ':' + pad(t.getSeconds()), 'ok');
    console.log('[ConfigModal] Đã lưu ' + _CFG_SECTION_NAMES[section]);
    return true;
}

// Đóng: xác nhận nếu còn phần chưa lưu
function _requestCloseConfigModal() {
    var pending = [];
    for (var key in _cfgDirty) {
        if (_cfgDirty[key]) pending.push(_CFG_SECTION_NAMES[key]);
    }
    if (pending.length && typeof confirm === 'function' &&
        !confirm(pending.join(', ') + ' có thay đổi chưa lưu, ngươi có chắc muốn hủy bỏ và đóng không?')) {
        return;
    }
    closeConfigModal();
}

/**
 * Tương thích điểm vào cũ: lần lượt lưu cả ba phần rồi đóng
 */
function saveConfigAndClose() {
    var sections = ['primary', 'secondary', 'embedding'];
    for (var i = 0; i < sections.length; i++) {
        if (!_cfgSaveSection(sections[i])) return;
    }
    closeConfigModal();
    if (typeof showModal === 'function') showModal('Đã lưu cấu hình API!');
}

// ========== Kiểm Tra Kết Nối ==========

function _apiConnectionError(message, endpoint, proxyEnabled, proxyUrl) {
    message = String(message || 'Lỗi không xác định');
    if (message.indexOf('Only HTTPS targets are allowed') !== -1) {
        return message + '; Proxy CORS hiện tại chỉ chấp nhận API HTTPS, vui lòng liên hệ nhà cung cấp dịch vụ để lấy địa chỉ HTTPS.';
    }
    if (/^http:\/\//i.test(endpoint) && !(proxyEnabled && proxyUrl) &&
        window.location.protocol === 'https:') {
        return message + '; Trang trò chơi HTTPS không thể kết nối trực tiếp tới API HTTP, vui lòng dùng API HTTPS hoặc máy chủ trung chuyển HTTPS đáng tin cậy.';
    }
    if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
        return message + '; Vui lòng kiểm tra mạng, khả năng truy cập Proxy và CORS phía máy chủ. Khi kết nối trực tiếp cần cho phép rõ ràng header Authorization, không thể chỉ dùng Allow-Headers: *.';
    }
    return message;
}

async function _doConnectTest(p) {
    p = p || _CFG_PRIMARY;
    var btn = _cfgEl(p, 'connect-btn');
    var status = _cfgEl(p, 'connect-status');
    var select = _cfgEl(p, 'model-select');

    btn.disabled = true;
    btn.textContent = '⏳ Đang kết nối...';
    status.textContent = 'Đang kết nối...';
    status.style.color = '#888';

    var endpoint = _cfgEl(p, 'endpoint-input').value.trim();
    var apiKey = _cfgEl(p, 'key-input').value.trim();
    var type = _cfgEl(p, 'type-select').value;

    var corsProxyUrl = (_cfgEl(p, 'cors-proxy-input') || {}).value || '';
    var corsProxyEnabled = _cfgChecked(p, 'cors-proxy-enabled');

    try {
        var models = await apiService.fetchModels(endpoint, apiKey, type, {
            corsProxyUrl: corsProxyUrl.trim(),
            corsProxyEnabled: corsProxyEnabled
        });
        status.textContent = models.length ? '🟢 Đã kết nối (' + models.length + ' mô hình)' : '🟡 API không trả về danh sách mô hình khả dụng; vui lòng kiểm tra quyền mô hình của Key, hoặc nhập thủ công ID mô hình rồi gửi tin thử nghiệm.';
        status.style.color = models.length ? '#4CAF50' : '#b7791f';

        // Điền danh sách mô hình
        select.innerHTML = models.length ? '<option value="">-- Vui lòng chọn mô hình --</option>' : '<option value="">-- Không có mô hình khả dụng, hãy nhập thủ công --</option>';
        for (var i = 0; i < models.length; i++) {
            var opt = document.createElement('option');
            opt.value = models[i].id;
            opt.textContent = models[i].name || models[i].id;
            select.appendChild(opt);
        }
        select.disabled = false;

        // Tự động chọn nếu đã có tên mô hình
        var currentModel = _cfgEl(p, 'model-input').value.trim();
        if (currentModel) {
            for (var j = 0; j < select.options.length; j++) {
                if (select.options[j].value === currentModel) {
                    select.selectedIndex = j;
                    break;
                }
            }
        }
    } catch (e) {
        status.textContent = '🔴 Lấy danh sách mô hình thất bại: ' + _apiConnectionError(e.message, endpoint, corsProxyEnabled, corsProxyUrl.trim()) + ' (Nếu dịch vụ không cung cấp danh sách mô hình, có thể nhập thủ công ID mô hình rồi gửi tin thử nghiệm; nhập thủ công không thể vượt qua hạn chế mạng)';
        status.style.color = '#f44336';
        select.innerHTML = '<option value="">-- Kết nối thất bại --</option>';
        select.disabled = true;
    }

    btn.disabled = false;
    btn.textContent = '🔗 Kiểm Tra Kết Nối';
}

function _onModelSelected(p) {
    var select = _cfgEl(p, 'model-select');
    var input = _cfgEl(p, 'model-input');
    if (select.value) {
        input.value = select.value;
    }
}

function _toggleManualModel(p) {
    var input = _cfgEl(p, 'model-input');
    input.focus();
    input.select();
}

// ========== Tin Nhắn Thử Nghiệm ==========

async function _doSendTest(p) {
    p = p || _CFG_PRIMARY;
    var btn = _cfgEl(p, 'test-btn');
    var resultDiv = _cfgEl(p, 'test-result');

    btn.disabled = true;
    btn.textContent = '⏳ Đang gửi...';
    resultDiv.style.display = 'block';
    resultDiv.className = 'cfg-test-result cfg-test-loading';
    resultDiv.textContent = 'Đang gửi tin nhắn thử nghiệm...';

    // Dùng bản nháp biểu mẫu để thử nghiệm (không lưu, không ảnh hưởng config toàn cục)
    var tempConfig = _readApiForm(p);
    tempConfig.corsProxyUrl = tempConfig.corsProxyUrl || '';

    var result = await apiService.sendTestMessage(tempConfig);

    if (result.success) {
        var preview = result.content.length > 100 ? result.content.substring(0, 100) + '...' : result.content;
        resultDiv.className = 'cfg-test-result cfg-test-ok';
        resultDiv.textContent = '✅ Thử nghiệm thành công! Phản hồi AI: ' + preview;
    } else {
        resultDiv.className = 'cfg-test-result cfg-test-fail';
        resultDiv.textContent = '❌ Thử nghiệm thất bại: ' + _apiConnectionError(result.error, tempConfig.endpoint, tempConfig.corsProxyEnabled, tempConfig.corsProxyUrl);
    }

    btn.disabled = false;
    btn.textContent = '📨 Gửi Tin Thử Nghiệm';
}

function _escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ========== Chuyển Đổi Cấu Hình Lịch Sử ==========

function _loadConfigHistory() {
    try {
        var raw = localStorage.getItem('jxz_apiConfigHistory');
        var history = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(history)) return [];
        return history.filter(function(entry) {
            return entry && typeof entry === 'object' && !Array.isArray(entry) &&
                typeof entry.endpoint === 'string' && typeof entry.model === 'string' &&
                (entry.apiKey === undefined || typeof entry.apiKey === 'string');
        }).map(function(entry) {
            var clean = Object.assign({}, entry);
            if (typeof clean._label !== 'string') clean._label = clean.model;
            return clean;
        });
    } catch (e) {
        return [];
    }
}

function _saveConfigHistory(cfg) {
    try {
        var history = _loadConfigHistory();
        var domain = '';
        try {
            domain = cfg.type === 'gemini' ? 'Gemini' : new URL(cfg.endpoint).hostname.replace(/^www\./, '');
        } catch (e) {
            domain = cfg.type || 'OpenAI';
        }
        var now = new Date();
        var pad = function(n) { return (n < 10 ? '0' : '') + n; };
        var timeStr = (now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
        var label = (cfg.model || 'Mô hình chưa rõ') + ' · ' + domain + ' · ' + timeStr;
        history = history.filter(function(h) {
            return !(h.endpoint === cfg.endpoint && h.model === cfg.model);
        });
        var entry = Object.assign({}, cfg, { _label: label });
        delete entry.backgroundTasks;
        history.unshift(entry);
        if (history.length > 3) history = history.slice(0, 3);
        localStorage.setItem('jxz_apiConfigHistory', JSON.stringify(history));
    } catch (e) {
        console.warn('[ConfigModal] Đã lưu cấu hình, nhưng cập nhật lịch sử thất bại [' + _cfgSaveErrorCode(e) + ']');
    }
}

function _togglePresetDropdown(p) {
    p = p || _CFG_PRIMARY;
    var container = _cfgEl(p, 'preset-container');
    if (!container) return;
    var isVisible = container.style.display !== 'none';
    if (isVisible) {
        container.style.display = 'none';
        return;
    }
    var history = _loadConfigHistory();
    if (history.length === 0) {
        container.innerHTML = '<div style="padding:5px 2px;color:#999;font-size:12px">Chưa có cấu hình lịch sử, hệ thống sẽ tự ghi nhận sau khi lưu</div>';
    } else {
        var html = '<select class="cfg-input" onchange="_applyPreset(this.value, \'' + p + '\');this.value=\'\'"><option value="">-- Chọn cấu hình đã lưu để điền lại --</option>';
        for (var i = 0; i < history.length; i++) {
            html += '<option value="' + i + '">' + _escapeHtml(history[i]._label) + '</option>';
        }
        html += '</select>';
        container.innerHTML = html;
    }
    container.style.display = 'block';
}

function _applyPreset(indexStr, p) {
    p = p || _CFG_PRIMARY;
    var idx = parseInt(indexStr, 10);
    if (isNaN(idx)) return;
    var history = _loadConfigHistory();
    var preset = history[idx];
    if (!preset) return;
    var el;
    el = _cfgEl(p, 'type-select');        if (el) el.value = preset.type || 'openai';
    el = _cfgEl(p, 'endpoint-input');     if (el) el.value = preset.endpoint || '';
    el = _cfgEl(p, 'key-input');          if (el) el.value = preset.apiKey || '';
    el = _cfgEl(p, 'model-input');        if (el) el.value = preset.model || '';
    el = _cfgEl(p, 'temp-input');         if (el) el.value = preset.temperature != null ? preset.temperature : 0.9;
    el = _cfgEl(p, 'max-tokens-input');   if (el) el.value = preset.maxOutputTokens || 18000;
    el = _cfgEl(p, 'ctx-tokens-input');   if (el) el.value = preset.maxContextTokens || 500000;
    el = _cfgEl(p, 'stream-mode-select'); if (el) el.value = preset.streamMode === 'non-stream' ? 'non-stream' : 'stream';
    el = _cfgEl(p, 'prompt-preset-select'); if (el && preset.promptPreset) el.value = preset.promptPreset === 'xiajin' ? 'xiajin' : 'ny';
    el = _cfgEl(p, 'tool-output-enabled'); if (el) el.checked = !!preset.toolOutputEnabled;
    el = _cfgEl(p, 'top-p-input');          if (el) el.value = preset.topP != null ? preset.topP : 1;
    el = _cfgEl(p, 'top-p-enabled');        if (el) el.checked = !!preset.topPEnabled;
    el = _cfgEl(p, 'top-k-input');          if (el) el.value = preset.topK != null ? preset.topK : 200;
    el = _cfgEl(p, 'top-k-enabled');        if (el) el.checked = !!preset.topKEnabled;
    el = _cfgEl(p, 'freq-penalty-input');   if (el) el.value = preset.frequencyPenalty != null ? preset.frequencyPenalty : 0.3;
    el = _cfgEl(p, 'freq-penalty-enabled'); if (el) el.checked = !!preset.frequencyPenaltyEnabled;
    el = _cfgEl(p, 'pres-penalty-input');   if (el) el.value = preset.presencePenalty != null ? preset.presencePenalty : 0.2;
    el = _cfgEl(p, 'pres-penalty-enabled'); if (el) el.checked = !!preset.presencePenaltyEnabled;
    el = _cfgEl(p, 'cors-proxy-input'); if (el && preset.corsProxyUrl) el.value = preset.corsProxyUrl;
    el = _cfgEl(p, 'cors-proxy-enabled'); if (el && typeof preset.corsProxyEnabled === 'boolean') el.checked = preset.corsProxyEnabled;
    var container = _cfgEl(p, 'preset-container');
    if (container) container.style.display = 'none';
    _cfgMarkDirty(p === _CFG_SECONDARY ? 'secondary' : 'primary');
    if (p === _CFG_SECONDARY) _updateSecondaryState();
}

// ========== Phase 3: Hàm Hỗ Trợ Embedding ==========

async function _doEmbeddingTest() {
    var status = document.getElementById('emb-status');
    if (!status) return;
    status.textContent = '⏳ Đang kiểm tra...';
    status.style.color = 'rgba(255,255,255,0.6)';
    try {
        if (typeof embeddingService === 'undefined') {
            status.textContent = '🔴 embeddingService chưa được tải';
            status.style.color = '#f44336';
            return;
        }
        var tempCfg = {
            enabled: true,
            endpoint: (document.getElementById('emb-endpoint-input') || {}).value || '',
            apiKey: (document.getElementById('emb-key-input') || {}).value || '',
            model: (document.getElementById('emb-model-input') || {}).value || ''
        };
        var result = await embeddingService.testConnection(tempCfg);
        if (result.ok) {
            status.textContent = '🟢 Kết nối thành công! Số chiều: ' + (result.dims || '?');
            status.style.color = '#4caf50';
        } else {
            status.textContent = '🔴 Kết nối thất bại: ' + (result.error || 'Lỗi không xác định');
            status.style.color = '#f44336';
        }
    } catch (e) {
        status.textContent = '🔴 Kiểm tra gặp lỗi: ' + (e.message || e);
        status.style.color = '#f44336';
    }
}

async function _doRebuildEmbeddingIndex() {
    var status = document.getElementById('emb-status');
    var progress = document.getElementById('emb-progress');
    if (!status || !progress) return;
    if (typeof embeddingService === 'undefined' || typeof memoryRecall === 'undefined' || typeof summaryHistoryService === 'undefined') {
        status.textContent = '🔴 Dịch vụ liên quan chưa tải, không thể tạo lại chỉ mục';
        status.style.color = '#f44336';
        return;
    }
    status.textContent = '⏳ Đang tạo lại chỉ mục...';
    status.style.color = 'rgba(255,255,255,0.6)';
    progress.textContent = '';

    var all = summaryHistoryService.getAll();
    if (!all || all.length === 0) {
        status.textContent = '📭 Chưa có bản tóm tắt nào, không cần tạo lại chỉ mục';
        return;
    }

    // Tìm các mục chưa có vector
    var stats = memoryRecall.getStats();
    var cachedIds = {};
    var cached = stats && stats.entries ? stats.entries : [];
    for (var ci = 0; ci < cached.length; ci++) {
        cachedIds[cached[ci].id] = true;
    }
    var todo = all.filter(function(s) { return !cachedIds[s.id]; });

    if (todo.length === 0) {
        status.textContent = '✅ Tất cả tóm tắt đều đã có vector, không cần tạo lại';
        return;
    }

    var batchSize = 10;
    var done = 0;
    var fp = embeddingService.getFingerprint();

    try {
        for (var i = 0; i < todo.length; i += batchSize) {
            var batch = todo.slice(i, i + batchSize);
            var texts = batch.map(function(s) { return s.summaryText; });
            progress.textContent = 'Tiến độ: ' + done + '/' + todo.length;
            var vectors = await embeddingService.embed(texts);
            for (var vi = 0; vi < batch.length; vi++) {
                if (!vectors[vi]) continue;
                var vec = new Float32Array(vectors[vi]);
                var meta = { text: batch[vi].summaryText, week: batch[vi].week || 0, fingerprint: fp, createdAt: Date.now() };
                storageService.saveEmbedding(batch[vi].id, vec, meta);
                memoryRecall.addToCache({ id: batch[vi].id, vector: vec, text: meta.text, week: meta.week, fingerprint: fp, createdAt: meta.createdAt });
            }
            done += batch.length;
        }
        progress.textContent = 'Tiến độ: ' + done + '/' + todo.length;
        status.textContent = '✅ Tạo lại chỉ mục hoàn tất, đã xử lý ' + done + ' mục';
        status.style.color = '#4caf50';
    } catch (e) {
        status.textContent = '🔴 Tạo lại chỉ mục thất bại: ' + (e.message || e);
        status.style.color = '#f44336';
        progress.textContent = 'Đã hoàn thành: ' + done + '/' + todo.length;
    }
}
