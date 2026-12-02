/**
 * prompt-manager-modal.js - 提示词管理面板（系统设置-游戏设置-提示词管理）
 *
 * 按当前提示词预设（主 API 配置的 promptPreset，AI 配置弹窗下拉框）展示对应结构与条目：
 *   - ny 预设（默认）：6 条消息结构，见 _renderNy
 *   - 夏瑾预设：4 条消息结构，见 _renderXiajin
 * 条目规则（两套预设共用）：
 *   - 可调条目：编辑后保存为 promptOverrides（全局配置，不随存档走）
 *   - 不可调条目：仅供查看原始内容
 *   - 下拉框条目（主要NPC信息/行动指导/思维链）：任选一项单独编辑，存 promptOverrides
 *   - 地点信息（v0.6 更新）：不再走 promptOverrides，直接读/写 locationMemory（随存档走），
 *     编辑器是独立的结构化表单（危险度/友善度/行动建议/子场景分开填写），不是自由文本框
 *   - CORE_010/020/040/105/110、世界书、NPC、行动指导为两套预设共享条目，覆盖 key 相同
 *
 * 依赖：prompt-overrides.js, prompt-data-core.js, prompt-data-npc.js,
 *        prompt-data-actions.js, prompt-data-extra.js, prompt-builder.js（LOCATION_REGISTRY/renderLocationText/parseLocationText/getPromptLocationDefault）,
 *        storage-service.js（loadLocationMemory/saveLocationMemory）
 */

var promptManagerModal = (function() {

    var _locState = null; // Trạng thái biểu mẫu hiện tại của trình chỉnh sửa địa điểm có cấu trúc

    function _locLabel(name) {
        if (!name) return '';
        if (typeof getWorldLocationLabelVI === 'function') {
            var v = getWorldLocationLabelVI(name);
            if (v && v !== name) return v;
        }
        if (typeof getSectLocationDisplayName === 'function') return getSectLocationDisplayName(name);
        return name;
    }

    function _npcLabel(name) {
        return (typeof getNpcDisplayName === 'function') ? getNpcDisplayName(name) : name;
    }

    function _dangerLabel(lv) {
        return (typeof getDangerLevelLabelVI === 'function') ? getDangerLevelLabelVI(lv) : lv;
    }

    // --- Hướng dẫn hành động: suy tên hiển thị từ key đầu tiên của ACTION_REGISTRY ---
    function _actionDisplayName(entry) {
        var k = (entry.keys && entry.keys[0]) || entry.varName;
        var raw = k.replace(/^行动选择[:：]\s*/, '');
        if (raw === '新的一周开始了') raw = '跳过一周';
        return (typeof getActionLabelVI === 'function') ? getActionLabelVI(raw) : raw;
    }

    function _npcOverrideKey(varName) { return varName.replace(/^PROMPT_/, ''); }
    function _actionOverrideKey(varName) { return varName.replace(/^PROMPT_/, ''); }

    // --- Kết xuất toàn bộ bảng quản lý (rẽ nhánh theo bộ thiết lập hiện tại) ---
    function render(root) {
        if (!root) return;
        var _apiCfg = (typeof apiService !== 'undefined' && apiService.getConfig) ? apiService.getConfig() : {};
        var preset = (_apiCfg.promptPreset === 'xiajin') ? 'xiajin' : 'ny';
        if (preset === 'xiajin') {
            _renderXiajin(root);
        } else {
            _renderNy(root);
        }
    }

    // --- Bộ thiết lập NY (cấu trúc 6 thông điệp) ---
    function _renderNy(root) {
        var html = '';
        html += '<style>.pm-section > .gs-switch-row:last-child { border-bottom: none; }</style>';

        // Nhóm 1: Phần đầu Prompt
        html += _pmSection([
            _pmBtn('OPENING', 'Phần Đầu Prompt', false)
        ]);

        // Nhóm 2: Âm điệu tự sự / Bối cảnh cốt truyện
        html += _pmSection([
            _pmBtn('INFO_TONE', 'Âm Điệu Tự Sự', true),
            _pmBtn('CORE_010', 'Bối Cảnh Cốt Truyện', true)
        ]);

        // Nhóm 3: Thông tin địa điểm
        html += _pmSection([
            _pmLocationDropdown()
        ]);

        // Thế Giới Thư mục 1
        html += _pmWorldbookCategory('1');

        // Nhóm 4a: Văn phong tự sự / Lịch sử hội thoại / NPC chính / Nhân vật chính / Phản hồi gần nhất
        html += _pmSection([
            _pmBtn('WRITING_STYLE', 'Văn Phong Tự Sự', true),
            _pmDisabledBtn('Lịch Sử Hội Thoại'),
            _pmNpcDropdown(),
            _pmBtn('CORE_040', 'Thông Tin Nhân Vật Chính', true),
            _pmDisabledBtn('Phản Hồi Gần Nhất')
        ]);

        // Thế Giới Thư mục 2
        html += _pmWorldbookCategory('2');

        // Nhóm 4b: Tránh lặp lại / Nhập liệu người chơi / Hướng dẫn hành động / Danh sách thông tin
        html += _pmSection([
            _pmBtn('FRESH', 'Yêu Cầu Tránh Lặp Lại', false),
            _pmDisabledBtn('Nhập Liệu Của Người Chơi'),
            _pmActionDropdown(),
            _pmBtn('CORE_105', 'Danh Sách Thông Tin', false)
        ]);

        // Nhóm 5: Yêu cầu tạo cốt truyện / Quy chuẩn định dạng xuất / Chuỗi tư duy
        html += _pmSection([
            _pmBtn('ORDER', 'Yêu Cầu Tạo Cốt Truyện', true),
            _pmBtn('CORE_110', 'Quy Chuẩn Định Dạng Xuất', false),
            _pmBtn('THINK_GUIDANCE', 'Chuỗi Tư Duy (CoT)', true)
        ]);

        // Nhóm 6: Yêu cầu xuất phần cuối / Tiền tố trợ lý / Chỉ thị cuối cùng
        html += _pmSection([
            _pmBtn('NY_USER_TAIL', 'Yêu Cầu Xuất Phần Cuối', false),
            _pmBtn('NY_ASSISTANT_PREFILL', 'Tiền Tố Trợ Lý', false),
            _pmBtn('FINAL_INSTRUCTION', 'Chỉ Thị Cuối Cùng', false)
        ]);

        // Nhóm 7: Hệ thống Nhiệm Vụ Phụ
        html += _pmSection([
            _pmBtn('SQ_RUMOR', 'Nhiệm Vụ Phụ · Sinh Tin Đồn', true),
            _pmBtn('SQ_TREE', 'Nhiệm Vụ Phụ · Sinh Cây Cốt Truyện', true),
            _pmBtn('SQ_JUDGE', 'Nhiệm Vụ Phụ · Phán Định Giai Đoạn', true),
            _pmBtn('SQ_GUIDE', 'Nhiệm Vụ Phụ · Hướng Dẫn Giai Đoạn', true)
        ]);

        root.innerHTML = html;
    }

    // --- Bộ thiết lập Hạ Cẩn (cấu trúc 4 thông điệp) ---
    function _renderXiajin(root) {
        var html = '';
        html += '<style>.pm-section > .gs-switch-row:last-child { border-bottom: none; }</style>';

        // Nhóm 1: Phần đầu hệ thống
        html += _pmSection([
            _pmBtn('XJ_SYSTEM', 'Phần Đầu Hệ Thống', false)
        ]);

        // Nhóm 2: Giới thiệu nhiệm vụ / Hướng dẫn viết thứ nhất
        html += _pmSection([
            _pmBtn('XJ_TASK_INTRO', 'Giới Thiệu Nhiệm Vụ', false),
            _pmBtn('XJ_WRITING_GUIDE', 'Hướng Dẫn Viết Thứ Nhất', true)
        ]);

        // Nhóm 3: Tư liệu liên quan
        html += _pmSection([
            _pmBtn('XJ_USER_ROLE', 'Thiết Lập Nhân Vật Chính', false),
            _pmBtn('CORE_010', 'Bối Cảnh Cốt Truyện', true)
        ]);

        // Nhóm 4: Thông tin địa điểm
        html += _pmSection([
            _pmLocationDropdown()
        ]);

        // Thế Giới Thư mục 1
        html += _pmWorldbookCategory('1');

        // Nhóm 5: Lịch sử tương tác / NPC chính / Nhân vật chính / Phản hồi gần nhất
        html += _pmSection([
            _pmDisabledBtn('Lịch Sử Tương Tác'),
            _pmNpcDropdown(),
            _pmBtn('CORE_040', 'Thông Tin Nhân Vật Chính', true),
            _pmDisabledBtn('Phản Hồi Gần Nhất')
        ]);

        // Thế Giới Thư mục 2
        html += _pmWorldbookCategory('2');

        // Nhóm 6: Nhập liệu người chơi / Hướng dẫn hành động / Danh sách thông tin
        html += _pmSection([
            _pmDisabledBtn('Nhập Liệu Của Người Chơi'),
            _pmActionDropdown(),
            _pmBtn('CORE_105', 'Danh Sách Thông Tin', false)
        ]);

        // Nhóm 7: Hướng dẫn cốt lõi / Quy chuẩn định dạng xuất / Thuyết minh mẫu xuất
        html += _pmSection([
            _pmBtn('XJ_CORE_GUIDE', 'Hướng Dẫn Cốt Lõi', true),
            _pmBtn('CORE_110', 'Quy Chuẩn Định Dạng Xuất', false),
            _pmBtn('XJ_OUTPUT_NOTE', 'Thuyết Minh Mẫu Xuất', false)
        ]);

        // Nhóm 8: Chuỗi nhiệm vụ
        html += _pmSection([
            _pmBtn('XJ_TASK_CHAIN', 'Chuỗi Nhiệm Vụ', false)
        ]);

        // Nhóm 9: Hệ thống Nhiệm Vụ Phụ
        html += _pmSection([
            _pmBtn('SQ_RUMOR', 'Nhiệm Vụ Phụ · Sinh Tin Đồn', true),
            _pmBtn('SQ_TREE', 'Nhiệm Vụ Phụ · Sinh Cây Cốt Truyện', true),
            _pmBtn('SQ_JUDGE', 'Nhiệm Vụ Phụ · Phán Định Giai Đoạn', true),
            _pmBtn('SQ_GUIDE', 'Nhiệm Vụ Phụ · Hướng Dẫn Giai Đoạn', true)
        ]);

        root.innerHTML = html;
    }

    function _pmSection(rowsHtml) {
        return '<div class="pm-section">' + rowsHtml.join('') + '</div><div style="height:3px;background:#000;margin:14px 0;border:none;"></div>';
    }

    function _hasOverrideBadge(key, editable) {
        if (!editable) return '';
        var has = (typeof promptOverrides !== 'undefined') && promptOverrides.has(key);
        return has ? ' <span style="font-size:12px;color:#4CAF50">(Đã tùy chỉnh)</span>' : '';
    }

    function _pmBtn(key, label, editable) {
        var badge = _hasOverrideBadge(key, editable);
        return '<div class="gs-switch-row">' +
            '<span class="gs-switch-label">' + label + badge + '</span>' +
            '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal.open(\'' + key + '\')">' + (editable ? 'Chỉnh sửa' : 'Xem') + '</button>' +
            '</div>';
    }

    function _pmDisabledBtn(label) {
        return '<div class="gs-switch-row">' +
            '<span class="gs-switch-label" style="opacity:0.6">' + label + '</span>' +
            '<button class="cfg-btn cfg-btn-subtle" disabled style="opacity:0.4;cursor:not-allowed">Cố định</button>' +
            '</div>';
    }

    function _pmLocationDropdown() {
        var opts = '<option value="">-- Chọn địa điểm --</option>';
        var reg = window.LOCATION_REGISTRY || [];
        var memory = (typeof storageService !== 'undefined' && storageService.loadLocationMemory) ? storageService.loadLocationMemory() : {};
        for (var i = 0; i < reg.length; i++) {
            var overridden = !!memory[reg[i]];
            opts += '<option value="' + _escapeHtml(reg[i]) + '">' + _escapeHtml(_locLabel(reg[i])) + (overridden ? ' (AI đã cập nhật)' : '') + '</option>';
        }
        return '<div class="gs-switch-row">' +
            '<span class="gs-switch-label">Thông Tin Địa Điểm</span>' +
            '<select class="cfg-input" style="flex:1 1 160px;max-width:220px;min-width:0" onchange="promptManagerModal._openLocation(this)">' + opts + '</select>' +
            '</div>';
    }

    function _pmNpcDropdown() {
        var opts = '<option value="">-- Chọn NPC --</option>';
        var reg = window.NPC_REGISTRY || [];
        for (var i = 0; i < reg.length; i++) {
            var key = _npcOverrideKey(reg[i].varName);
            var overridden = (typeof promptOverrides !== 'undefined') && promptOverrides.has(key);
            opts += '<option value="' + _escapeHtml(reg[i].varName) + '">' + _escapeHtml(_npcLabel(reg[i].name)) + (overridden ? ' (Đã tùy chỉnh)' : '') + '</option>';
        }
        return '<div class="gs-switch-row">' +
            '<span class="gs-switch-label">Thông Tin NPC Chính</span>' +
            '<select class="cfg-input" style="flex:1 1 160px;max-width:220px;min-width:0" onchange="promptManagerModal._openNpc(this)">' + opts + '</select>' +
            '</div>';
    }

    function _pmActionDropdown() {
        var opts = '<option value="">-- Chọn hành động --</option>';
        var reg = window.ACTION_REGISTRY || [];
        for (var i = 0; i < reg.length; i++) {
            var key = _actionOverrideKey(reg[i].varName);
            var overridden = (typeof promptOverrides !== 'undefined') && promptOverrides.has(key);
            opts += '<option value="' + _escapeHtml(reg[i].varName) + '">' + _escapeHtml(_actionDisplayName(reg[i])) + (overridden ? ' (Đã tùy chỉnh)' : '') + '</option>';
        }
        return '<div class="gs-switch-row">' +
            '<span class="gs-switch-label">Hướng Dẫn Hành Động</span>' +
            '<select class="cfg-input" style="flex:1 1 160px;max-width:220px;min-width:0" onchange="promptManagerModal._openAction(this)">' + opts + '</select>' +
            '</div>';
    }

    // --- Mở cửa sổ chỉnh sửa sau khi chọn từ danh sách thả xuống ---
    function _openLocation(sel) {
        var name = sel.value;
        if (!name) return;
        _openLocationStructured(name);
        sel.selectedIndex = 0;
    }

    function _openNpc(sel) {
        var varName = sel.value;
        if (!varName) return;
        var key = _npcOverrideKey(varName);
        var reg = window.NPC_REGISTRY || [];
        var label = varName;
        for (var i = 0; i < reg.length; i++) { if (reg[i].varName === varName) { label = _npcLabel(reg[i].name); break; } }
        open(key, 'Thông Tin NPC Chính - ' + label, true, window[varName] || '');
        sel.selectedIndex = 0;
    }

    function _openAction(sel) {
        var varName = sel.value;
        if (!varName) return;
        var key = _actionOverrideKey(varName);
        var reg = window.ACTION_REGISTRY || [];
        var label = varName;
        for (var i = 0; i < reg.length; i++) { if (reg[i].varName === varName) { label = _actionDisplayName(reg[i]); break; } }
        open(key, 'Hướng Dẫn Hành Động - ' + label, true, window[varName] || '');
        sel.selectedIndex = 0;
    }

    // --- Ánh xạ key cố định -> hằng số mặc định / tên hiển thị ---
    var _FIXED_MAP = {
        OPENING:            { title: 'Phần Đầu Prompt',                      editable: false, get: function() { return typeof PROMPT_OPENING !== 'undefined' ? PROMPT_OPENING : ''; } },
        INFO_TONE:          { title: 'Âm Điệu Tự Sự',                        editable: true,  get: function() { return typeof PROMPT_INFO_TONE !== 'undefined' ? PROMPT_INFO_TONE : ''; } },
        CORE_010:           { title: 'Bối Cảnh Cốt Truyện',                  editable: true,  get: function() { return typeof PROMPT_CORE_010 !== 'undefined' ? PROMPT_CORE_010 : ''; } },
        CORE_040:           { title: 'Thông Tin Nhân Vật Chính',             editable: true,  get: function() { return typeof PROMPT_CORE_040 !== 'undefined' ? PROMPT_CORE_040 : ''; } },
        WRITING_STYLE:      { title: 'Văn Phong Tự Sự',                      editable: true,  get: function() { return typeof PROMPT_WRITING_STYLE !== 'undefined' ? PROMPT_WRITING_STYLE : ''; } },
        FRESH:              { title: 'Yêu Cầu Tránh Lặp Lại',                editable: false, get: function() { return typeof PROMPT_FRESH !== 'undefined' ? PROMPT_FRESH : ''; } },
        CORE_105:           { title: 'Danh Sách Thông Tin',                  editable: false, get: function() { return typeof PROMPT_CORE_105 !== 'undefined' ? PROMPT_CORE_105 : ''; } },
        CORE_110:           { title: 'Quy Chuẩn Định Dạng Xuất',             editable: false, get: function() { return typeof PROMPT_CORE_110 !== 'undefined' ? PROMPT_CORE_110 : ''; } },
        ORDER:              { title: 'Yêu Cầu Tạo Cốt Truyện',               editable: true,  get: function() { return typeof PROMPT_ORDER !== 'undefined' ? PROMPT_ORDER : ''; } },
        THINK_GUIDANCE:     { title: 'Chuỗi Tư Duy (CoT)',                   editable: true,  get: function() { return typeof PROMPT_THINK_GUIDANCE !== 'undefined' ? PROMPT_THINK_GUIDANCE : ''; } },
        NY_USER_TAIL:       { title: 'Yêu Cầu Xuất Phần Cuối',               editable: false, get: function() { return typeof PROMPT_NY_USER_TAIL !== 'undefined' ? PROMPT_NY_USER_TAIL : ''; } },
        NY_ASSISTANT_PREFILL: { title: 'Tiền Tố Trợ Lý',                     editable: false, get: function() { return typeof PROMPT_NY_ASSISTANT_PREFILL !== 'undefined' ? PROMPT_NY_ASSISTANT_PREFILL : ''; } },
        FINAL_INSTRUCTION:  { title: 'Chỉ Thị Cuối Cùng',                    editable: false, get: function() { return typeof PROMPT_FINAL_INSTRUCTION !== 'undefined' ? PROMPT_FINAL_INSTRUCTION : ''; } },
        XJ_SYSTEM:          { title: 'Phần Đầu Hệ Thống (Bộ Hạ Cẩn)',       editable: false, get: function() { return typeof PROMPT_XJ_SYSTEM !== 'undefined' ? PROMPT_XJ_SYSTEM : ''; } },
        XJ_TASK_INTRO:      { title: 'Giới Thiệu Nhiệm Vụ (Bộ Hạ Cẩn)',      editable: false, get: function() { return typeof PROMPT_XJ_TASK_INTRO !== 'undefined' ? PROMPT_XJ_TASK_INTRO : ''; } },
        XJ_WRITING_GUIDE:   { title: 'Hướng Dẫn Viết Thứ Nhất (Bộ Hạ Cẩn)',  editable: true,  get: function() { return typeof PROMPT_XJ_WRITING_GUIDE !== 'undefined' ? PROMPT_XJ_WRITING_GUIDE : ''; } },
        XJ_USER_ROLE:       { title: 'Thiết Lập Nhân Vật Chính (Bộ Hạ Cẩn)', editable: false, get: function() { return typeof PROMPT_XJ_USER_ROLE !== 'undefined' ? PROMPT_XJ_USER_ROLE : ''; } },
        XJ_CORE_GUIDE:      { title: 'Hướng Dẫn Cốt Lõi (Bộ Hạ Cẩn)',        editable: true,  get: function() { return typeof PROMPT_XJ_CORE_GUIDE !== 'undefined' ? PROMPT_XJ_CORE_GUIDE : ''; } },
        XJ_OUTPUT_NOTE:     { title: 'Thuyết Minh Mẫu Xuất (Bộ Hạ Cẩn)',     editable: false, get: function() { return typeof PROMPT_XJ_OUTPUT_NOTE !== 'undefined' ? PROMPT_XJ_OUTPUT_NOTE : ''; } },
        XJ_TASK_CHAIN:      { title: 'Chuỗi Nhiệm Vụ (Bộ Hạ Cẩn)',           editable: false, get: function() { return typeof PROMPT_XJ_TASK_CHAIN !== 'undefined' ? PROMPT_XJ_TASK_CHAIN : ''; } },
        SQ_RUMOR:           { title: 'Nhiệm Vụ Phụ · Sinh Tin Đồn',          editable: true,  get: function() { return typeof PROMPT_SQ_RUMOR !== 'undefined' ? PROMPT_SQ_RUMOR : ''; } },
        SQ_TREE:            { title: 'Nhiệm Vụ Phụ · Sinh Cây Cốt Truyện',   editable: true,  get: function() { return typeof PROMPT_SQ_TREE !== 'undefined' ? PROMPT_SQ_TREE : ''; } },
        SQ_JUDGE:           { title: 'Nhiệm Vụ Phụ · Phán Định Giai Đoạn',   editable: true,  get: function() { return typeof PROMPT_SQ_JUDGE !== 'undefined' ? PROMPT_SQ_JUDGE : ''; } },
        SQ_GUIDE:           { title: 'Nhiệm Vụ Phụ · Hướng Dẫn Giai Đoạn',   editable: true,  get: function() { return typeof PROMPT_SQ_GUIDE !== 'undefined' ? PROMPT_SQ_GUIDE : ''; } }
    };

    /**
     * Mở cửa sổ chỉnh sửa/xem
     * @param {string} key - Key ghi đè
     * @param {string} titleOverride - Tùy chọn ghi đè tiêu đề
     * @param {boolean} editableOverride - Tùy chọn cho phép chỉnh sửa
     * @param {string} defaultTextOverride - Tùy chọn nội dung mặc định
     */
    function open(key, titleOverride, editableOverride, defaultTextOverride) {
        var title, editable, defaultText;
        if (typeof titleOverride !== 'undefined') {
            title = titleOverride;
            editable = !!editableOverride;
            defaultText = defaultTextOverride || '';
        } else {
            var fixed = _FIXED_MAP[key];
            if (!fixed) return;
            title = fixed.title;
            editable = fixed.editable;
            defaultText = fixed.get();
        }

        var existing = document.getElementById('prompt-editor-modal');
        if (existing) existing.remove();

        var current = editable ? ((typeof promptOverrides !== 'undefined') ? promptOverrides.get(key, defaultText) : defaultText) : defaultText;
        var hasOverride = editable && (typeof promptOverrides !== 'undefined') && promptOverrides.has(key);

        var innerHtml =
            '<h3 class="cfg-title">' + _escapeHtml(title) + (hasOverride ? ' <span style="font-size:13px;color:#4CAF50">(Đã tùy chỉnh)</span>' : '') + '</h3>' +
            (editable
                ? '<p class="cfg-hint">Sau khi chỉnh sửa, nhấn "Lưu" để áp dụng (cấu hình toàn cục, dùng chung cho mọi bản lưu). Nhấn "Khôi Phục Mặc Định" để hoàn tác tùy chỉnh về nội dung gốc.</p>'
                : '<p class="cfg-hint">Mục này chỉ đọc, không thể chỉnh sửa.</p>') +
            '<textarea id="prompt-editor-textarea" class="cfg-input" style="width:100%;height:50vh;min-height:260px;font-family:monospace;font-size:12px;white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word;box-sizing:border-box;resize:vertical"' +
            (editable ? '' : ' readonly') + '>' + _escapeHtml(current) + '</textarea>' +
            '<div class="modal-buttons" style="margin-top:12px">' +
            (editable
                ? '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._resetDefault(\'' + key + '\')">Khôi Phục Mặc Định</button>' +
                  '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._close()">Hủy</button>' +
                  '<button class="cfg-btn cfg-btn-green" onclick="promptManagerModal._save(\'' + key + '\')">Lưu</button>'
                : '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._close()">Đóng</button>') +
            '</div>';

        var html;
        if (typeof fitModalToViewport === 'function') {
            html = '<div id="prompt-editor-modal" class="modal viewport-overlay" style="z-index:5000">' +
                '<div class="modal-content" style="display:flex;justify-content:flex-start;align-items:center;background:transparent;border:none;box-shadow:none;padding:3% 16px;box-sizing:border-box;overflow-y:auto">' +
                '<div class="cfg-panel" style="max-width:720px;width:100%;box-sizing:border-box">' + innerHtml + '</div>' +
                '</div></div>';
        } else {
            html = '<div id="prompt-editor-modal" class="cfg-overlay" style="z-index:5000">' +
                '<div class="cfg-panel" style="max-width:720px;width:100%;box-sizing:border-box">' + innerHtml + '</div>' +
                '</div>';
        }

        document.body.insertAdjacentHTML('beforeend', html);
        var modal = document.getElementById('prompt-editor-modal');
        if (typeof fitModalToViewport === 'function') {
            modal.style.display = 'block';
            requestAnimationFrame(function() {
                fitModalToViewport(modal);
                if (typeof bindModalAutoFit === 'function') bindModalAutoFit(modal);
            });
        } else {
            modal.style.display = 'flex';
        }
    }

    function _close() {
        var modal = document.getElementById('prompt-editor-modal');
        if (modal) modal.remove();
    }

    function _refreshRoot() {
        var root = document.getElementById('gs-prompt-manager-root');
        if (root) render(root);
    }

    function _save(key) {
        var ta = document.getElementById('prompt-editor-textarea');
        if (!ta || typeof promptOverrides === 'undefined') { _close(); return; }
        promptOverrides.set(key, ta.value);
        _close();
        _refreshRoot();
        if (typeof showModal === 'function') showModal('Đã lưu Prompt tùy chỉnh');
    }

    function _resetDefault(key) {
        if (typeof promptOverrides !== 'undefined') promptOverrides.reset(key);
        _close();
        _refreshRoot();
        if (typeof showModal === 'function') showModal('Đã khôi phục Prompt mặc định');
    }

    // ========== Trình chỉnh sửa thông tin địa điểm có cấu trúc (v0.6: đọc/ghi trực tiếp locationMemory) ==========

    var _LOC_LEVEL_OPTIONS = ['低', '较低', '中', '较高', '高'];

    // Chuyển đối tượng cấu trúc từ locationMemory[name] hoặc parseLocationText() sang trạng thái biểu mẫu
    function _locBuildStateFromData(name, data) {
        data = data || {};
        var danger = data['危险度'] || {};
        var friendly = data['友善度'] || {};
        var advice = Array.isArray(data['行动建议']) ? data['行动建议'] : [];
        var scenesObj = data['子场景'] || {};
        var scenes = [];
        Object.keys(scenesObj).forEach(function(sceneName) {
            var s = scenesObj[sceneName] || {};
            var labels = [];
            Object.keys(s).forEach(function(k) {
                if (k === '介绍' || k === '备注') return;
                var v = s[k];
                var valStr = Array.isArray(v) ? v.join('\n') : (typeof v === 'string' ? v : '');
                labels.push({ label: k, value: valStr });
            });
            scenes.push({
                name: sceneName,
                intro: (typeof s['介绍'] === 'string') ? s['介绍'] : '',
                note: (typeof s['备注'] === 'string') ? s['备注'] : '',
                labels: labels
            });
        });
        return {
            name: name,
            dangerLevel: danger['评级'] || '',
            dangerDesc: danger['说明'] || '',
            friendlyLevel: friendly['评级'] || '',
            friendlyDesc: friendly['说明'] || '',
            advice: advice.join('\n'),
            scenes: scenes
        };
    }

    function _locLevelSelectHtml(id, current) {
        var html = '<select id="' + id + '" class="cfg-input" style="width:120px">';
        html += '<option value=""' + (current ? '' : ' selected') + '>--</option>';
        _LOC_LEVEL_OPTIONS.forEach(function(lv) {
            html += '<option value="' + lv + '"' + (lv === current ? ' selected' : '') + '>' + _escapeHtml(_dangerLabel(lv)) + '</option>';
        });
        html += '</select>';
        return html;
    }

    function _locRenderSceneBlock(scene, sceneIdx) {
        var html = '<div class="loc-scene-block" style="border:1px solid rgba(128,128,128,0.35);border-radius:8px;padding:10px;margin-bottom:10px;">';
        html += '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">';
        html += '<input type="text" class="cfg-input loc-scene-name" data-scene-idx="' + sceneIdx + '" value="' + _escapeHtml(scene.name) + '" placeholder="Tên tiểu cảnh" style="flex:1">';
        html += '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._locRemoveScene(' + sceneIdx + ')">Xóa tiểu cảnh này</button>';
        html += '</div>';
        html += '<div style="margin-bottom:6px;"><label style="font-size:12px;opacity:0.7;">Giới thiệu</label><textarea class="cfg-input loc-scene-intro" data-scene-idx="' + sceneIdx + '" style="width:100%;min-height:50px;box-sizing:border-box;">' + _escapeHtml(scene.intro) + '</textarea></div>';
        scene.labels.forEach(function(lb, labelIdx) {
            html += '<div class="pm-wb-row" style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">' +
                '<button class="cfg-btn cfg-btn-subtle" style="flex:1;min-width:0;text-align:left" onclick="promptManagerModal._locOpenLabelEditor(' + sceneIdx + ',' + labelIdx + ')">' +
                _escapeHtml(lb.label || '(Nhãn chưa đặt tên)') +
                '</button>' +
                '<button onclick="promptManagerModal._locRemoveLabel(' + sceneIdx + ',' + labelIdx + ')" ' +
                'style="background:none;border:none;color:#c0392b;font-size:18px;line-height:1;cursor:pointer;padding:2px 8px;" title="Xóa nhãn">×</button>' +
                '</div>';
        });
        html += '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._locAddLabel(' + sceneIdx + ')" style="margin-bottom:6px;">+ Thêm nhãn</button>';
        html += '<div><label style="font-size:12px;opacity:0.7;">Ghi chú</label><textarea class="cfg-input loc-scene-note" data-scene-idx="' + sceneIdx + '" style="width:100%;min-height:40px;box-sizing:border-box;">' + _escapeHtml(scene.note) + '</textarea></div>';
        html += '</div>';
        return html;
    }

    function _locRenderFormHtml() {
        var st = _locState;
        var html = '';
        html += '<div style="display:flex;gap:12px;margin-bottom:10px;flex-wrap:wrap;">';
        html += '<div><label style="font-size:12px;opacity:0.7;display:block;">Mức độ nguy hiểm</label>' + _locLevelSelectHtml('loc-danger-level', st.dangerLevel) + '</div>';
        html += '<div style="flex:1;min-width:160px;"><label style="font-size:12px;opacity:0.7;display:block;">Mô tả nguy hiểm</label><input type="text" id="loc-danger-desc" class="cfg-input" style="width:100%;box-sizing:border-box;" value="' + _escapeHtml(st.dangerDesc) + '"></div>';
        html += '</div>';
        html += '<div style="display:flex;gap:12px;margin-bottom:10px;flex-wrap:wrap;">';
        html += '<div><label style="font-size:12px;opacity:0.7;display:block;">Mức độ thân thiện</label>' + _locLevelSelectHtml('loc-friendly-level', st.friendlyLevel) + '</div>';
        html += '<div style="flex:1;min-width:160px;"><label style="font-size:12px;opacity:0.7;display:block;">Mô tả thân thiện</label><input type="text" id="loc-friendly-desc" class="cfg-input" style="width:100%;box-sizing:border-box;" value="' + _escapeHtml(st.friendlyDesc) + '"></div>';
        html += '</div>';
        html += '<div style="margin-bottom:10px;"><label style="font-size:12px;opacity:0.7;display:block;">Gợi ý hành động (mỗi dòng một mục)</label><textarea id="loc-advice" class="cfg-input" style="width:100%;min-height:70px;box-sizing:border-box;">' + _escapeHtml(st.advice) + '</textarea></div>';
        html += '<h4 style="margin:10px 0 6px;">Tiểu Cảnh</h4>';
        html += '<div id="loc-scenes-container">';
        st.scenes.forEach(function(scene, idx) { html += _locRenderSceneBlock(scene, idx); });
        html += '</div>';
        html += '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._locAddScene()" style="margin-bottom:10px;">+ Thêm tiểu cảnh</button>';
        return html;
    }

    // Đồng bộ dữ liệu từ DOM về _locState trước khi thay đổi cấu trúc
    function _locSyncFromDom() {
        var st = _locState;
        if (!st) return;
        var dl = document.getElementById('loc-danger-level'); if (dl) st.dangerLevel = dl.value;
        var dd = document.getElementById('loc-danger-desc'); if (dd) st.dangerDesc = dd.value;
        var fl = document.getElementById('loc-friendly-level'); if (fl) st.friendlyLevel = fl.value;
        var fd = document.getElementById('loc-friendly-desc'); if (fd) st.friendlyDesc = fd.value;
        var adv = document.getElementById('loc-advice'); if (adv) st.advice = adv.value;
        document.querySelectorAll('.loc-scene-name').forEach(function(el) {
            var idx = parseInt(el.getAttribute('data-scene-idx'), 10);
            if (st.scenes[idx]) st.scenes[idx].name = el.value;
        });
        document.querySelectorAll('.loc-scene-intro').forEach(function(el) {
            var idx = parseInt(el.getAttribute('data-scene-idx'), 10);
            if (st.scenes[idx]) st.scenes[idx].intro = el.value;
        });
        document.querySelectorAll('.loc-scene-note').forEach(function(el) {
            var idx = parseInt(el.getAttribute('data-scene-idx'), 10);
            if (st.scenes[idx]) st.scenes[idx].note = el.value;
        });
    }

    function _locRefreshFormArea() {
        var container = document.getElementById('loc-editor-body');
        if (container) container.innerHTML = _locRenderFormHtml();
    }

    function _locAddScene() {
        _locSyncFromDom();
        _locState.scenes.push({ name: '', intro: '', note: '', labels: [] });
        _locRefreshFormArea();
    }

    function _locRemoveScene(idx) {
        _locSyncFromDom();
        _locState.scenes.splice(idx, 1);
        _locRefreshFormArea();
    }

    function _locAddLabel(sceneIdx) {
        _locSyncFromDom();
        _locState.scenes[sceneIdx].labels.push({ label: '', value: '' });
        _locRefreshFormArea();
        _locOpenLabelEditor(sceneIdx, _locState.scenes[sceneIdx].labels.length - 1);
    }

    function _locRemoveLabel(sceneIdx, labelIdx) {
        _locSyncFromDom();
        _locState.scenes[sceneIdx].labels.splice(labelIdx, 1);
        _locRefreshFormArea();
    }

    // Hộp thoại chỉnh sửa nhãn
    function _locOpenLabelEditor(sceneIdx, labelIdx) {
        _locSyncFromDom();
        var scene = _locState && _locState.scenes[sceneIdx];
        var lb = scene && scene.labels[labelIdx];
        if (!lb) return;

        var existing = document.getElementById('loc-label-editor-modal');
        if (existing) existing.remove();

        var innerHtml =
            '<h3 class="cfg-title">Chỉnh Sửa Nhãn</h3>' +
            '<div class="cfg-field"><label class="cfg-label">Tên nhãn</label>' +
            '<input id="loc-label-editor-name" type="text" class="cfg-input" value="' + _escapeHtml(lb.label) + '" placeholder="Ví dụ: Đặc sắc kiến trúc"></div>' +
            '<div class="cfg-field"><label class="cfg-label">Mô tả chi tiết (mỗi dòng một mục)</label>' +
            '<textarea id="loc-label-editor-value" class="cfg-input" style="width:100%;height:32vh;min-height:160px;white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word;box-sizing:border-box;resize:vertical">' + _escapeHtml(lb.value) + '</textarea></div>' +
            '<div class="modal-buttons" style="margin-top:12px">' +
            '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._locCloseLabelEditor()">Hủy</button>' +
            '<button class="cfg-btn cfg-btn-green" onclick="promptManagerModal._locSaveLabelEditor(' + sceneIdx + ',' + labelIdx + ')">Lưu</button>' +
            '</div>';

        var html;
        if (typeof fitModalToViewport === 'function') {
            html = '<div id="loc-label-editor-modal" class="modal viewport-overlay" style="z-index:5100">' +
                '<div class="modal-content" style="display:flex;justify-content:flex-start;align-items:center;background:transparent;border:none;box-shadow:none;padding:3% 16px;box-sizing:border-box;overflow-y:auto">' +
                '<div class="cfg-panel" style="max-width:560px;width:100%;box-sizing:border-box">' + innerHtml + '</div>' +
                '</div></div>';
        } else {
            html = '<div id="loc-label-editor-modal" class="cfg-overlay" style="z-index:5100">' +
                '<div class="cfg-panel" style="max-width:560px;width:100%;box-sizing:border-box">' + innerHtml + '</div>' +
                '</div>';
        }
        document.body.insertAdjacentHTML('beforeend', html);
        var modal = document.getElementById('loc-label-editor-modal');
        if (typeof fitModalToViewport === 'function') {
            modal.style.display = 'block';
            requestAnimationFrame(function() {
                fitModalToViewport(modal);
                if (typeof bindModalAutoFit === 'function') bindModalAutoFit(modal);
            });
        } else {
            modal.style.display = 'flex';
        }
    }

    function _locCloseLabelEditor() {
        var modal = document.getElementById('loc-label-editor-modal');
        if (modal) modal.remove();
    }

    function _locSaveLabelEditor(sceneIdx, labelIdx) {
        var nameEl = document.getElementById('loc-label-editor-name');
        var valueEl = document.getElementById('loc-label-editor-value');
        var scene = _locState && _locState.scenes[sceneIdx];
        var lb = scene && scene.labels[labelIdx];
        if (!lb) { _locCloseLabelEditor(); return; }
        if (nameEl) lb.label = nameEl.value;
        if (valueEl) lb.value = valueEl.value;
        _locCloseLabelEditor();
        _locRefreshFormArea();
    }

    function _openLocationStructured(name) {
        var memory = (typeof storageService !== 'undefined' && storageService.loadLocationMemory) ? storageService.loadLocationMemory() : {};
        var existing = memory[name];
        var data;
        if (existing) {
            data = existing;
        } else {
            var raw = (typeof getPromptLocationDefault === 'function') ? getPromptLocationDefault(name) : '';
            data = (typeof parseLocationText === 'function') ? parseLocationText(raw) : {};
        }
        _locState = _locBuildStateFromData(name, data);

        var existingModal = document.getElementById('prompt-editor-modal');
        if (existingModal) existingModal.remove();

        var innerHtml =
            '<h3 class="cfg-title">Thông Tin Địa Điểm - ' + _escapeHtml(_locLabel(name)) + (existing ? ' <span style="font-size:13px;color:#4CAF50">(Đã được AI cập nhật)</span>' : '') + '</h3>' +
            '<p class="cfg-hint">Sau khi chỉnh sửa, nhấn "Lưu" để ghi trực tiếp vào locationMemory của địa điểm này trong bản lưu hiện tại. Nhấn "Khôi Phục Mặc Định" để xóa bản ghi locationMemory của địa điểm này và dùng lại nội dung mặc định.</p>' +
            '<div id="loc-editor-body" style="max-height:55vh;overflow-y:auto;padding-right:4px;">' + _locRenderFormHtml() + '</div>' +
            '<div class="modal-buttons" style="margin-top:12px">' +
                '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._locResetDefault()">Khôi Phục Mặc Định</button>' +
                '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._close()">Hủy</button>' +
                '<button class="cfg-btn cfg-btn-green" onclick="promptManagerModal._locSave()">Lưu</button>' +
            '</div>';

        var html;
        if (typeof fitModalToViewport === 'function') {
            html = '<div id="prompt-editor-modal" class="modal viewport-overlay" style="z-index:5000">' +
                '<div class="modal-content" style="display:flex;justify-content:flex-start;align-items:center;background:transparent;border:none;box-shadow:none;padding:3% 16px;box-sizing:border-box;overflow-y:auto">' +
                '<div class="cfg-panel" style="max-width:720px;width:100%;box-sizing:border-box">' + innerHtml + '</div>' +
                '</div></div>';
        } else {
            html = '<div id="prompt-editor-modal" class="cfg-overlay" style="z-index:5000">' +
                '<div class="cfg-panel" style="max-width:720px;width:100%;box-sizing:border-box">' + innerHtml + '</div>' +
                '</div>';
        }

        document.body.insertAdjacentHTML('beforeend', html);
        var modal = document.getElementById('prompt-editor-modal');
        if (typeof fitModalToViewport === 'function') {
            modal.style.display = 'block';
            requestAnimationFrame(function() {
                fitModalToViewport(modal);
                if (typeof bindModalAutoFit === 'function') bindModalAutoFit(modal);
            });
        } else {
            modal.style.display = 'flex';
        }
    }

    function _locSave() {
        _locSyncFromDom();
        var st = _locState;
        if (!st || !st.name || typeof storageService === 'undefined') { _close(); return; }

        var memory = storageService.loadLocationMemory();
        var oldEntry = memory[st.name];
        var oldVersion = (oldEntry && oldEntry.version) || 0;

        var scenesObj = {};
        st.scenes.forEach(function(scene) {
            var sceneName = (scene.name || '').trim();
            if (!sceneName) return;
            var entry = {};
            if (scene.intro && scene.intro.trim()) entry['介绍'] = scene.intro.trim();
            scene.labels.forEach(function(lb) {
                var labelName = (lb.label || '').trim();
                if (!labelName) return;
                var items = (lb.value || '').split('\n').map(function(s) { return s.trim(); }).filter(Boolean);
                if (items.length > 0) entry[labelName] = items;
            });
            if (scene.note && scene.note.trim()) entry['备注'] = scene.note.trim();
            scenesObj[sceneName] = entry;
        });

        var adviceArr = (st.advice || '').split('\n').map(function(s) { return s.trim(); }).filter(Boolean);

        memory[st.name] = {
            危险度: st.dangerLevel ? { 评级: st.dangerLevel, 说明: st.dangerDesc || '' } : null,
            友善度: st.friendlyLevel ? { 评级: st.friendlyLevel, 说明: st.friendlyDesc || '' } : null,
            行动建议: adviceArr,
            子场景: scenesObj,
            version: oldVersion + 1,
            lastUpdatedWeek: (typeof currentWeek !== 'undefined') ? currentWeek : 0,
            lastUpdatedAt: Date.now()
        };
        storageService.saveLocationMemory(memory);
        _close();
        _refreshRoot();
        if (typeof showModal === 'function') showModal('Đã lưu thông tin địa điểm');
    }

    function _locResetDefault() {
        if (typeof storageService === 'undefined' || !_locState || !_locState.name) { _close(); return; }
        var memory = storageService.loadLocationMemory();
        delete memory[_locState.name];
        storageService.saveLocationMemory(memory);
        _close();
        _refreshRoot();
        if (typeof showModal === 'function') showModal('Đã khôi phục thông tin địa điểm mặc định');
    }

    // ========== Thế Giới Thư Tùy Chỉnh ==========

    var _pendingConfirmYes = null;

    /**
     * Khối đầy đủ cho một mục Thế Giới Thư
     * @param {string} slot - '1' hoặc '2'
     */
    function _pmWorldbookCategory(slot) {
        var list = (typeof customWorldbook !== 'undefined') ? customWorldbook.getAll(slot) : [];

        var insertRow = '<div style="text-align:center;padding:12px 0 4px;">' +
            '<button class="cfg-btn cfg-btn-blue" onclick="promptManagerModal._openWorldbookEditor(\'' + slot + '\')">➕ Chèn Thế Giới Thư</button>' +
            '</div>';

        var rows = '';
        for (var i = 0; i < list.length; i++) {
            var e = list[i];
            var offBadge = (e.enabled === false) ? ' <span style="font-size:12px;color:#999">(Đã tắt)</span>' : '';
            var upDisabled = (i === 0) ? ' disabled style="opacity:0.3;cursor:not-allowed"' : ' style="cursor:pointer"';
            var downDisabled = (i === list.length - 1) ? ' disabled style="opacity:0.3;cursor:not-allowed"' : ' style="cursor:pointer"';
            rows += '<div class="pm-wb-row" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:10px 0;border-bottom:1px solid #f0f0f0;">' +
                '<button class="cfg-btn cfg-btn-subtle" style="flex:1 1 120px;min-width:0;text-align:left" onclick="promptManagerModal._openWorldbookEditor(\'' + slot + '\', \'' + _escapeHtml(e.id) + '\')">' +
                _escapeHtml(e.name || '(Thế giới thư chưa đặt tên)') + offBadge +
                '</button>' +
                '<button onclick="promptManagerModal._wbMoveUp(\'' + slot + '\', \'' + _escapeHtml(e.id) + '\')"' + upDisabled + ' title="Chuyển lên" ' +
                'class="cfg-btn cfg-btn-subtle" style="padding:2px 8px;font-size:12px;line-height:1;">▲</button>' +
                '<button onclick="promptManagerModal._wbMoveDown(\'' + slot + '\', \'' + _escapeHtml(e.id) + '\')"' + downDisabled + ' title="Chuyển xuống" ' +
                'class="cfg-btn cfg-btn-subtle" style="padding:2px 8px;font-size:12px;line-height:1;">▼</button>' +
                '<button onclick="promptManagerModal._confirmDeleteWorldbook(\'' + slot + '\', \'' + _escapeHtml(e.id) + '\')" ' +
                'style="background:none;border:none;color:#c0392b;font-size:18px;line-height:1;cursor:pointer;padding:2px 8px;" title="Xóa thế giới thư">×</button>' +
                '</div>';
        }
        return '<div class="pm-section">' + insertRow + rows + '</div><div style="height:3px;background:#000;margin:14px 0;border:none;"></div>';
    }

    function _wbMoveUp(slot, id) {
        if (typeof customWorldbook === 'undefined') return;
        var list = customWorldbook.getAll(slot);
        var ids = list.map(function(x) { return x.id; });
        var idx = ids.indexOf(id);
        if (idx <= 0) return;
        var tmp = ids[idx - 1];
        ids[idx - 1] = ids[idx];
        ids[idx] = tmp;
        customWorldbook.reorder(slot, ids);
        _refreshRoot();
    }

    function _wbMoveDown(slot, id) {
        if (typeof customWorldbook === 'undefined') return;
        var list = customWorldbook.getAll(slot);
        var ids = list.map(function(x) { return x.id; });
        var idx = ids.indexOf(id);
        if (idx === -1 || idx >= ids.length - 1) return;
        var tmp = ids[idx + 1];
        ids[idx + 1] = ids[idx];
        ids[idx] = tmp;
        customWorldbook.reorder(slot, ids);
        _refreshRoot();
    }

    function _onWbToggle(chk) {
        var hint = chk.parentElement.querySelector('.gs-toggle-hint');
        if (hint) hint.textContent = chk.checked ? 'Bật' : 'Tắt';
    }

    function _openWorldbookEditor(slot, id) {
        var existing = document.getElementById('wb-editor-modal');
        if (existing) existing.remove();

        var entry = null;
        if (id && typeof customWorldbook !== 'undefined') {
            var list = customWorldbook.getAll(slot);
            for (var i = 0; i < list.length; i++) { if (list[i].id === id) { entry = list[i]; break; } }
        }
        var isNew = !entry;
        var name = entry ? entry.name : '';
        var keywords = entry ? entry.keywords : '';
        var content = entry ? entry.content : '';
        var enabled = entry ? entry.enabled !== false : true;

        var innerHtml =
            '<h3 class="cfg-title">' + (isNew ? 'Chèn Thế Giới Thư' : 'Chỉnh Sửa Thế Giới Thư') + '</h3>' +
            '<div class="cfg-field"><label class="cfg-label">Tên Thế Giới Thư</label>' +
            '<input id="wb-name-input" type="text" class="cfg-input" value="' + _escapeHtml(name) + '" placeholder="Ví dụ: Thiết lập địa lý Tây Vực"></div>' +
            '<div class="cfg-field"><label class="cfg-label">Từ Khóa</label>' +
            '<input id="wb-keywords-input" type="text" class="cfg-input" value="' + _escapeHtml(keywords) + '" placeholder="Nhiều từ khóa phân cách bằng dấu phẩy hoặc xuống dòng; bỏ trống sẽ chèn theo công tắc"></div>' +
            '<div class="cfg-field"><label class="cfg-label">Nội Dung Thế Giới Thư</label>' +
            '<textarea id="wb-content-textarea" class="cfg-input" style="width:100%;height:32vh;min-height:180px;white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word;box-sizing:border-box;resize:vertical">' + _escapeHtml(content) + '</textarea></div>' +
            '<div class="gs-switch-row" style="border-bottom:none">' +
            '<span class="gs-switch-label">Kích Hoạt Thế Giới Thư</span>' +
            '<label class="gs-toggle-wrap">' +
            '<input type="checkbox" id="wb-enabled-toggle" onchange="promptManagerModal._onWbToggle(this)"' + (enabled ? ' checked' : '') + '>' +
            '<span class="gs-toggle-track"><span class="gs-toggle-thumb"></span></span>' +
            '<span class="gs-toggle-hint">' + (enabled ? 'Bật' : 'Tắt') + '</span>' +
            '</label></div>' +
            '<div class="modal-buttons" style="margin-top:12px">' +
            '<button class="cfg-btn cfg-btn-subtle" onclick="promptManagerModal._closeWorldbookEditor()">Hủy</button>' +
            '<button class="cfg-btn cfg-btn-green" onclick="promptManagerModal._saveWorldbookEntry(\'' + slot + '\', \'' + (isNew ? '' : _escapeHtml(id)) + '\')">' +
            (isNew ? 'Tạo Thế Giới Thư' : 'Cập Nhật Thế Giới Thư') + '</button>' +
            '</div>';

        var html;
        if (typeof fitModalToViewport === 'function') {
            html = '<div id="wb-editor-modal" class="modal viewport-overlay" style="z-index:5100">' +
                '<div class="modal-content" style="display:flex;justify-content:flex-start;align-items:center;background:transparent;border:none;box-shadow:none;padding:3% 16px;box-sizing:border-box;overflow-y:auto">' +
                '<div class="cfg-panel" style="max-width:640px;width:100%;box-sizing:border-box">' + innerHtml + '</div>' +
                '</div></div>';
        } else {
            html = '<div id="wb-editor-modal" class="cfg-overlay" style="z-index:5100">' +
                '<div class="cfg-panel" style="max-width:640px;width:100%;box-sizing:border-box">' + innerHtml + '</div>' +
                '</div>';
        }

        document.body.insertAdjacentHTML('beforeend', html);
        var modal = document.getElementById('wb-editor-modal');
        if (typeof fitModalToViewport === 'function') {
            modal.style.display = 'block';
            requestAnimationFrame(function() {
                fitModalToViewport(modal);
                if (typeof bindModalAutoFit === 'function') bindModalAutoFit(modal);
            });
        } else {
            modal.style.display = 'flex';
        }
    }

    function _closeWorldbookEditor() {
        var modal = document.getElementById('wb-editor-modal');
        if (modal) modal.remove();
    }

    function _saveWorldbookEntry(slot, id) {
        var nameEl = document.getElementById('wb-name-input');
        var keywordsEl = document.getElementById('wb-keywords-input');
        var contentEl = document.getElementById('wb-content-textarea');
        var enabledEl = document.getElementById('wb-enabled-toggle');
        if (!nameEl || !contentEl || typeof customWorldbook === 'undefined') { _closeWorldbookEditor(); return; }

        customWorldbook.upsert(slot, {
            id: id || null,
            name: nameEl.value.trim(),
            keywords: keywordsEl ? keywordsEl.value.trim() : '',
            content: contentEl.value,
            enabled: !!(enabledEl && enabledEl.checked)
        });
        _closeWorldbookEditor();
        _refreshRoot();
        if (typeof showModal === 'function') showModal(id ? 'Đã cập nhật Thế Giới Thư' : 'Đã tạo Thế Giới Thư');
    }

    function _confirmDeleteWorldbook(slot, id) {
        var name = id;
        if (typeof customWorldbook !== 'undefined') {
            var list = customWorldbook.getAll(slot);
            for (var i = 0; i < list.length; i++) { if (list[i].id === id) { name = list[i].name || '(Thế giới thư chưa đặt tên)'; break; } }
        }
        _confirm('Xác nhận xóa Thế Giới Thư "' + name + '"? Thao tác này không thể hoàn tác.', function() {
            if (typeof customWorldbook !== 'undefined') customWorldbook.remove(slot, id);
            _refreshRoot();
        });
    }

    function _confirm(message, onYes) {
        var existing = document.getElementById('pm-confirm-modal');
        if (existing) existing.remove();
        var html = '<div id="pm-confirm-modal" style="position:fixed;left:0;top:0;width:100%;height:100%;background:rgba(0,0,0,0.55);z-index:6000;display:flex;align-items:center;justify-content:center;">' +
            '<div class="cfg-panel" style="max-width:420px;width:90%;box-sizing:border-box;">' +
            '<p style="margin:0 0 16px;">' + _escapeHtml(message) + '</p>' +
            '<div class="modal-buttons">' +
            '<button class="cfg-btn cfg-btn-subtle" onclick="document.getElementById(\'pm-confirm-modal\').remove()">Hủy</button>' +
            '<button class="cfg-btn" style="background:rgba(220,80,80,0.25);border-color:rgba(220,80,80,0.5);color:#ffb3b3" onclick="promptManagerModal._confirmYes()">Xác Nhận</button>' +
            '</div></div></div>';
        document.body.insertAdjacentHTML('beforeend', html);
        _pendingConfirmYes = onYes;
    }

    function _confirmYes() {
        var modal = document.getElementById('pm-confirm-modal');
        if (modal) modal.remove();
        if (typeof _pendingConfirmYes === 'function') {
            var fn = _pendingConfirmYes;
            _pendingConfirmYes = null;
            fn();
        }
    }

    return {
        render: render,
        open: open,
        _openLocation: _openLocation,
        _locAddScene: _locAddScene,
        _locRemoveScene: _locRemoveScene,
        _locAddLabel: _locAddLabel,
        _locRemoveLabel: _locRemoveLabel,
        _locOpenLabelEditor: _locOpenLabelEditor,
        _locCloseLabelEditor: _locCloseLabelEditor,
        _locSaveLabelEditor: _locSaveLabelEditor,
        _locSave: _locSave,
        _locResetDefault: _locResetDefault,
        _openNpc: _openNpc,
        _openAction: _openAction,
        _save: _save,
        _resetDefault: _resetDefault,
        _close: _close,
        _wbMoveUp: _wbMoveUp,
        _wbMoveDown: _wbMoveDown,
        _onWbToggle: _onWbToggle,
        _openWorldbookEditor: _openWorldbookEditor,
        _closeWorldbookEditor: _closeWorldbookEditor,
        _saveWorldbookEntry: _saveWorldbookEntry,
        _confirmDeleteWorldbook: _confirmDeleteWorldbook,
        _confirmYes: _confirmYes
    };
})();
