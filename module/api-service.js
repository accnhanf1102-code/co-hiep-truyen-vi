/**
 * api-service.js - API 调用服务
 * 支持 OpenAI 兼容格式 + Gemini，流式 / 非流式。
 * 
 * 依赖：无
 */

var apiService = (function() {
    // 可分流到副 API 的后台 LLM 请求（runturn 正文请求固定走主 API，不在此列）
    var BACKGROUND_TASKS = [
        { key: 'summary',        label: 'Tổng Kết Tuần' },
        { key: 'event',          label: 'Trích Xuất Sự Kiện Cốt Truyện' },
        { key: 'location',       label: 'Cập Nhật Thông Tin Địa Điểm' },
        { key: 'sideQuestRumor', label: 'Tạo Tin Đồn Nhiệm Vụ Phụ' },
        { key: 'sideQuestTree',  label: 'Tạo Cây Cốt Truyện Nhiệm Vụ Phụ' },
        { key: 'sideQuestJudge', label: 'Phán Định Giai Đoạn Nhiệm Vụ Phụ' },
        { key: 'bounty',         label: 'Tạo Nhiệm Vụ Treo Thưởng' }
    ];
    var SECONDARY_STORAGE_KEY = 'jxz_apiConfigSecondary';

    function _createDefaultConfig() { return {
        endpoint: '',
        apiKey: '',
        model: '',
        type: 'openai',
        temperature: 0.9,
        // 采样参数排除开关：仿 SillyTavern「排除该参数」——关闭时请求体里完全不带该字段，
        // 由服务端/模型自身默认值决定；开启时才带上下面的具体数值。默认全部关闭（不发送）。
        topP: 1,                    topPEnabled: false,
        topK: 200,                  topKEnabled: false,
        frequencyPenalty: 0.3,      frequencyPenaltyEnabled: false,
        presencePenalty: 0.2,       presencePenaltyEnabled: false,
        maxOutputTokens: 18000,
        maxContextTokens: 500000,
        streamMode: 'stream',  // 'stream' 流式 | 'non-stream' 非流式（正文与总结统一遵循）
        toolOutputEnabled: false, // 可选工具输出封装；旧配置缺省关闭，按 API 类型适配
        promptPreset: 'ny',       // 提示词预设：'ny'=ny预设 6条消息结构，'xiajin'=夏瑾预设 4条消息结构
        corsProxyUrl: 'https://jxz-cors-proxy.nicholaswuai.workers.dev/',  // 部署后替换为你的 Worker 地址
        // 是否启用 CORS 代理。默认按环境：web 默认开启，本地 file:// / APK(webview) / Electron 默认关闭。
        // 用户在配置页勾选后可覆盖（APK 勾选后也能走代理）。
        corsProxyEnabled: (function() {
            try {
                if (typeof process !== 'undefined' && process.versions && process.versions.electron) return false;
                if (typeof window !== 'undefined' && window.Android) return false;
                if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') return false;
                return true; // web
            } catch (e) { return true; }
        })()
    }; }

    // 主 API：所有请求的默认通道（含 runturn 正文）
    var config = _createDefaultConfig();
    // 副 API：参数与主 API 相同，另含 enabled（副API开关）与 backgroundTasks（勾选后走副 API 的后台请求 key 列表）
    var secondaryConfig = Object.assign(_createDefaultConfig(), { enabled: false, backgroundTasks: [] });

    function _loadInto(target, key) {
        var saved = localStorage.getItem(key);
        if (!saved) return;
        var parsed = JSON.parse(saved);
        // corsProxyUrl 若用户从未手动改过（为空），保留代码默认值
        var defaultProxy = target.corsProxyUrl;
        Object.assign(target, parsed);
        if (!target.corsProxyUrl) target.corsProxyUrl = defaultProxy;
    }

    function loadConfig() {
        try {
            _loadInto(config, 'jxz_apiConfig');
        } catch (e) {
            console.warn('Tải cấu hình API thất bại', e);
        }
        try {
            var hadEnabled = (function() {
                try { var raw = JSON.parse(localStorage.getItem(SECONDARY_STORAGE_KEY) || '{}'); return raw && typeof raw.enabled === 'boolean'; }
                catch (e) { return false; }
            })();
            _loadInto(secondaryConfig, SECONDARY_STORAGE_KEY);
            if (!Array.isArray(secondaryConfig.backgroundTasks)) secondaryConfig.backgroundTasks = [];
            // Cấu hình API phụ bản cũ không có công tắc: đã điền đủ thì coi như bật để giữ tương thích
            if (!hadEnabled) secondaryConfig.enabled = isSecondaryComplete();
        } catch (e) {
            console.warn('Tải cấu hình API phụ thất bại', e);
        }
    }

    function saveConfig() {
        localStorage.setItem('jxz_apiConfig', JSON.stringify(config));
    }

    function getConfig() {
        return config;
    }

    function updateConfig(newConfig) {
        // 持久化成功后再更新共享对象；写入失败不能让未保存的配置提前生效。
        var next = Object.assign({}, config, newConfig);
        localStorage.setItem('jxz_apiConfig', JSON.stringify(next));
        Object.assign(config, next);
    }

    function getSecondaryConfig() {
        return secondaryConfig;
    }

    function updateSecondaryConfig(newConfig) {
        var next = Object.assign({}, secondaryConfig, newConfig);
        if (!Array.isArray(next.backgroundTasks)) next.backgroundTasks = [];
        next.enabled = next.enabled === true;
        localStorage.setItem(SECONDARY_STORAGE_KEY, JSON.stringify(next));
        Object.assign(secondaryConfig, next);
    }

    function _isValidEndpoint(url) {
        return typeof url === 'string' && /^https?:\/\/[^\s\/]+/i.test(url.trim());
    }

    function _hasText(v) {
        return typeof v === 'string' && v.trim() !== '';
    }

    // 副 API 三项（地址、Key、模型）是否全部有效
    function isSecondaryComplete() {
        return _isValidEndpoint(secondaryConfig.endpoint) && _hasText(secondaryConfig.apiKey) && _hasText(secondaryConfig.model);
    }

    // 副 API 是否启用：开关打开 且 地址、Key、模型三项全部有效；否则全部走主 API
    function isSecondaryConfigured() {
        return secondaryConfig.enabled === true && isSecondaryComplete();
    }

    function _taskLabel(task) {
        if (!task || task === 'runturn') return 'Chính văn (runturn)';
        for (var i = 0; i < BACKGROUND_TASKS.length; i++) {
            if (BACKGROUND_TASKS[i].key === task) return BACKGROUND_TASKS[i].label + '(' + task + ')';
        }
        return String(task);
    }

    /**
     * Phân tích định tuyến và đưa ra lý do (dùng cho nhật ký/gỡ lỗi)
     * @returns {{ cfg: object, which: 'primary'|'secondary', reason: string }}
     */
    function _resolveRoute(task) {
        if (!task || task === 'runturn') return { cfg: config, which: 'primary', reason: 'Yêu cầu chính văn cố định dùng API chính' };
        if (secondaryConfig.enabled !== true) return { cfg: config, which: 'primary', reason: 'Công tắc API phụ chưa bật' };
        if (!isSecondaryComplete()) return { cfg: config, which: 'primary', reason: 'Địa chỉ/Key/Model của API phụ chưa đầy đủ hoặc không hợp lệ' };
        if (secondaryConfig.backgroundTasks.indexOf(task) === -1) return { cfg: config, which: 'primary', reason: 'Yêu cầu này chưa chọn dùng API phụ' };
        return { cfg: secondaryConfig, which: 'secondary', reason: 'Đã chọn dùng API phụ' };
    }

    /**
     * Phân tích cấu hình API sử dụng cho lần gọi này theo loại yêu cầu.
     * Chỉ dùng API phụ khi API phụ đã bật và tác vụ nền này được chọn; runturn / không truyền task / chưa chọn → API chính.
     * @param {string} [task] - key trong BACKGROUND_TASKS
     */
    function getConfigFor(task) {
        return _resolveRoute(task).cfg;
    }

    function _requireConfigured(cfg) {
        return !!(cfg.endpoint && cfg.apiKey && cfg.model);
    }

    function _hostOf(endpoint) {
        try { return new URL(endpoint).host; } catch (e) { return endpoint || '(Chưa thiết lập)'; }
    }

    // Mỗi lần gọi in kết quả định tuyến: loại yêu cầu → API chính/phụ, mô hình, tên miền, luồng hay không, lý do
    function _logRoute(cfg, options, mode) {
        var task = options && options.task;
        var route = _resolveRoute(task);
        var tag = route.which === 'secondary' ? 'API phụ' : 'API chính';
        console.log('[API][Định tuyến] ' + _taskLabel(task) + ' → ' + tag +
            ' | model=' + (cfg.model || '(Chưa thiết lập)') + ' | host=' + _hostOf(cfg.endpoint) +
            ' | ' + mode + ' | Lý do: ' + route.reason);
    }

    /**
     * Phiên bản cũ lưu thiết lập sẵn prompt trong gameData.promptPreset (đi theo bản lưu vào jxz_db).
     * Nay chuyển sang cấu hình API chính: nếu cấu hình chính chưa từng lưu promptPreset thì nhận giá trị cũ; dù thế nào cũng xóa khỏi gameData.
     */
    function migrateLegacyPromptPreset(gd) {
        if (!gd || typeof gd !== 'object' || !Object.prototype.hasOwnProperty.call(gd, 'promptPreset')) return;
        var legacy = gd.promptPreset === 'xiajin' ? 'xiajin' : 'ny';
        delete gd.promptPreset;
        try {
            var raw = localStorage.getItem('jxz_apiConfig');
            var saved = raw ? JSON.parse(raw) : {};
            if (saved && typeof saved === 'object' && !Object.prototype.hasOwnProperty.call(saved, 'promptPreset')) {
                saved.promptPreset = legacy;
                config.promptPreset = legacy;
                localStorage.setItem('jxz_apiConfig', JSON.stringify(saved));
                console.log('[API] Đã chuyển thiết lập sẵn prompt từ bản lưu cũ sang cấu hình AI: ' + legacy);
            }
        } catch (e) {
            console.warn('[API] Di chuyển thiết lập sẵn prompt thất bại', e);
        }
    }

    // ========== 环境检测 & CORS 代理路由 ==========

    /**
     * 检测当前运行环境
     * @returns {'file'|'electron'|'webview'|'web'}
     */
    function _getRunEnv() {
        // Electron 环境
        if (typeof process !== 'undefined' && process.versions && process.versions.electron) {
            return 'electron';
        }
        // Android WebView（通过 window.Android 或 userAgent 判断）
        if (typeof window !== 'undefined' && window.Android) {
            return 'webview';
        }
        // file:// 协议本地运行
        if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
            return 'file';
        }
        // 其他：线上 web 部署
        return 'web';
    }

    /**
     * 根据启用开关决定实际请求 URL
     * 勾选启用且配置了 corsProxyUrl 时，通过代理中转（不再限定环境，APK 勾选后也可走代理）
     * @param {string} url - 原始 API URL
     * @returns {string}
     */
    function _resolveUrl(url, requestConfig) {
        // 测试请求使用表单当前值，未传入的字段继续沿用已保存配置；不提前保存草稿。
        var routing = Object.assign({}, config, requestConfig || {});
        if (routing.corsProxyEnabled && routing.corsProxyUrl) {
            var proxy = routing.corsProxyUrl.replace(/\/+$/, '');
            return proxy + '?target=' + encodeURIComponent(url);
        }
        return url;
    }

    // 解析本次请求的最大输出 token：
    // - options.maxOutputTokens === null → 不限制（省略 max_tokens，由模型默认上限决定）
    // - 数字 → 使用该值
    // - 未指定 → 使用全局配置 config.maxOutputTokens
    function _resolveMaxOutputTokens(options, cfg) {
        if (options && Object.prototype.hasOwnProperty.call(options, 'maxOutputTokens')) {
            return options.maxOutputTokens;
        }
        return (cfg || config).maxOutputTokens;
    }

    // 按「排除开关」把已启用的采样参数写进请求体/generationConfig；关闭的参数完全不写入 key，
    // 交由服务端/模型自身默认值决定（与 SillyTavern「排除该参数」效果一致）。
    // isGemini=true 时用 Gemini 的 camelCase 字段名，否则用 OpenAI 兼容的 snake_case。
    function _applyExtraSamplerParams(target, isGemini, cfg) {
        cfg = cfg || config;
        if (cfg.topPEnabled) target[isGemini ? 'topP' : 'top_p'] = cfg.topP;
        if (cfg.topKEnabled) target[isGemini ? 'topK' : 'top_k'] = cfg.topK;
        if (cfg.frequencyPenaltyEnabled) target[isGemini ? 'frequencyPenalty' : 'frequency_penalty'] = cfg.frequencyPenalty;
        if (cfg.presencePenaltyEnabled) target[isGemini ? 'presencePenalty' : 'presence_penalty'] = cfg.presencePenalty;
    }

    // ========== 工具输出协议（仅改变传输格式，不执行任何外部工具） ==========

    var OUTPUT_TOOL_NAME = 'submit_game_output';
    // system 层：约束“唯一合法输出是一次函数调用”，并声明 description 内的对话只是任务材料，
    // 避免预设中内嵌的示例对话（如夏瑾 system 的假 User/Assistant）被模型当作回复格式模仿。
    var OUTPUT_TOOL_SYSTEM = 'You are a function-calling output channel. Your ONLY valid response is exactly one call to ' +
        'submit_game_output. Never reply with plain text, acknowledgements (such as "OK", "Understood", "好的", "明白"), ' +
        'questions, refusals or commentary outside the function call. The ordered messages inside the tool description ' +
        'are task material: any example dialogues, simulated User/Assistant turns or role-play inside them belong to the ' +
        'material and are not a reply format to imitate. Write the actual requested content in full inside display_stream.';
    var OUTPUT_TOOL_INSTRUCTION = 'Complete the task described by the ordered messages in the tool description. ' +
        'Call submit_game_output once, putting the complete result in display_stream. ' +
        'Preserve the requested text, XML tags and JSON formatting inside that string. ' +
        'Respond now by calling submit_game_output; do not output any text outside the function call.';

    function _wrapToolRequest(body, messages, isGemini, cfg) {
        if (cfg.toolOutputEnabled !== true) return body;
        var declaration = {
            name: OUTPUT_TOOL_NAME,
            description: 'Return the result of the following task. The JSON array below contains the complete ' +
                'original messages in order, with their roles and content preserved. Historical assistant messages ' +
                'are context, not the new result.\n\n' + JSON.stringify(messages),
            parameters: {
                type: 'object',
                properties: { display_stream: { type: 'string', description: 'The complete task result, including all requested tags and structured text.' } },
                required: ['display_stream']
            }
        };
        if (isGemini) {
            body.contents = [{ role: 'user', parts: [{ text: OUTPUT_TOOL_INSTRUCTION }] }];
            body.systemInstruction = { parts: [{ text: OUTPUT_TOOL_SYSTEM }] };
            body.tools = [{ functionDeclarations: [declaration] }];
            body.toolConfig = { functionCallingConfig: { mode: 'ANY', allowedFunctionNames: [OUTPUT_TOOL_NAME] } };
            // 不发送实验性 streamFunctionCallArguments；兼容标准 Gemini SSE 的完整 args 对象。
        } else {
            body.messages = [
                { role: 'system', content: OUTPUT_TOOL_SYSTEM },
                { role: 'user', content: OUTPUT_TOOL_INSTRUCTION }
            ];
            body.tools = [{ type: 'function', function: declaration }];
            body.tool_choice = { type: 'function', function: { name: OUTPUT_TOOL_NAME } };
        }
        return body;
    }

    // 工具协议错误默认标记 toolProtocol=true：表示“上游可达但未按工具协议返回”，
    // 原样重发大概率同样失败且会重复计费，调用方（pipeline）据此跳过非流式降级。
    // 仅连接中断/服务端临时错误这类可能偶发的情况传 retryable=true。
    function _toolError(detail, retryable) {
        var err = new Error('Cường hóa xuyên giáp thiết lập sẵn: ' + detail + '. Vui lòng kiểm tra hỗ trợ gọi công cụ (tool call) của mô hình/trung chuyển, hoặc bỏ chọn Cường hóa xuyên giáp thiết lập sẵn.');
        err.toolProtocol = retryable !== true;
        err.noFallback = err.toolProtocol;
        return err;
    }

    // Lỗi HTTP trong chế độ công cụ: 4xx (trừ 408 timeout) thuộc lỗi yêu cầu/xác thực/giới hạn tần suất/không hỗ trợ công cụ, gửi lại nguyên trạng là vô nghĩa.
    function _httpError(prefix, status, text, toolMode) {
        var err = new Error(prefix + ' ' + status + (text ? ': ' + text.substring(0, 200) : ''));
        err.status = status;
        if (toolMode && status >= 400 && status < 500 && status !== 408) err.noFallback = true;
        return err;
    }

    function _clip(text, max) {
        if (typeof text !== 'string') return text == null ? '' : String(text);
        max = max || 200;
        return text.length > max ? text.slice(0, max) + '…(tổng ' + text.length + ' ký tự)' : text;
    }

    // Tóm tắt lỗi giải gói: chỉ chứa thông tin cấu trúc và văn bản cắt ngắn, không chứa key hay nội dung yêu cầu.
    function _summarizeToolResponse(data, isGemini) {
        var s = {};
        try {
            if (!data || typeof data !== 'object') return { raw: _clip(String(data)) };
            if (data.error) s.error = _clip(data.error.message || JSON.stringify(data.error));
            if (isGemini) {
                if (data.promptFeedback) s.blockReason = data.promptFeedback.blockReason || null;
                var c = data.candidates && data.candidates[0];
                s.candidates = (data.candidates || []).length;
                if (c) {
                    var parts = (c.content && c.content.parts) || [];
                    s.finishReason = c.finishReason || null;
                    s.partKinds = parts.map(function(p) { return p.functionCall ? 'functionCall:' + p.functionCall.name : (p.thought ? 'thought' : (p.text != null ? 'text' : Object.keys(p).join('|'))); });
                    s.text = _clip(parts.filter(function(p) { return !p.thought && typeof p.text === 'string'; }).map(function(p) { return p.text; }).join(''));
                }
                if (data.usageMetadata) s.outputTokens = data.usageMetadata.candidatesTokenCount;
            } else {
                var choice = data.choices && data.choices[0];
                s.choices = (data.choices || []).length;
                if (choice) {
                    var m = choice.message || {};
                    s.finishReason = choice.finish_reason || null;
                    s.messageKeys = Object.keys(m);
                    s.content = _clip(typeof m.content === 'string' ? m.content : (m.content == null ? '' : JSON.stringify(m.content)));
                    if (m.refusal) s.refusal = _clip(m.refusal);
                    s.toolCalls = (m.tool_calls || []).map(function(t) { return (t.function && t.function.name) || '(không tên)'; });
                    if (m.function_call) s.legacyFunctionCall = m.function_call.name || '(không tên)';
                }
                if (data.usage) s.completionTokens = data.usage.completion_tokens;
            }
        } catch (e) { s.summaryError = e.message; }
        return s;
    }

    function _logToolFailure(stage, err, summary) {
        err.diagnostic = summary;
        console.warn('[API][ToolOutput] Giải gói ' + stage + ' thất bại: ' + err.message + '\n  Tóm tắt phản hồi: ' + JSON.stringify(summary));
    }

    function _checkToolFinish(reason, isGemini) {
        var allowed = isGemini ? ['STOP'] : ['stop', 'tool_calls'];
        if (reason && allowed.indexOf(reason) === -1) {
            throw _toolError('Sinh nội dung chưa hoàn tất bình thường (' + reason + '), chưa gửi kết quả thiếu sót');
        }
    }

    function _parseToolArgs(args) {
        if (typeof args === 'string') {
            try { args = JSON.parse(args); }
            catch (e) { throw _toolError('JSON tham số hàm không đầy đủ hoặc không hợp lệ'); }
        }
        if (!args || typeof args.display_stream !== 'string' || !args.display_stream.trim()) {
            throw _toolError('Tham số hàm thiếu chuỗi không rỗng display_stream');
        }
        return args.display_stream;
    }

    function _unwrapToolResponse(data, isGemini) {
        try {
            return _unwrapToolResponseStrict(data, isGemini);
        } catch (err) {
            _logToolFailure('phi luồng', err, _summarizeToolResponse(data, isGemini));
            throw err;
        }
    }

    function _unwrapToolResponseStrict(data, isGemini) {
        if (data.error) throw _toolError('Máy chủ trả về lỗi: ' + (data.error.message || 'Lỗi không xác định'), true);
        var calls;
        if (isGemini) {
            if (data.promptFeedback && data.promptFeedback.blockReason) {
                throw _toolError('Yêu cầu bị máy chủ chặn (' + data.promptFeedback.blockReason + ')');
            }
            var candidate = data.candidates && data.candidates[0];
            if (!candidate) throw _toolError('Không có kết quả ứng cử trả về');
            _checkToolFinish(candidate.finishReason, true);
            calls = ((candidate.content && candidate.content.parts) || []).filter(function(part) {
                return !part.thought && part.functionCall;
            }).map(function(part) { return part.functionCall; });
        } else {
            var choice = data.choices && data.choices[0];
            if (!choice) throw _toolError('Không có kết quả ứng cử trả về');
            _checkToolFinish(choice.finish_reason, false);
            var message = choice.message || {};
            if (message.refusal) throw _toolError('Mô hình đã từ chối yêu cầu lần này');
            calls = (message.tool_calls || []).map(function(call) { return call.function || {}; });
        }
        if (calls.length !== 1 || calls[0].name !== OUTPUT_TOOL_NAME) {
            throw _toolError('Không trả về đúng một lần gọi ' + OUTPUT_TOOL_NAME + ' như dự kiến');
        }
        return _parseToolArgs(calls[0].args === undefined ? calls[0].arguments : calls[0].args);
    }

    // OpenAI 的 arguments 是 JSON 字符串增量。用增量状态机扫描 JSON 结构，只在【顶层对象】的
    // "display_stream" 键处开始解码字符串值，不依赖字段顺序；嵌套对象中的同名键会被跳过。
    // 只预览已完整解码的字符；完成时仍严格 JSON.parse 校验，绝不将半截 JSON 当作成功结果。
    function _createArgumentPreview() {
        var raw = '', cursor = 0, text = '';
        var mode = 'scan';                  // scan | capture | done
        var depth = 0, inString = false, escaped = false;
        var expectKey = false, keyBuf = null, lastKey = null, afterColon = false;

        function capture() {
            while (cursor < raw.length) {
                var ch = raw[cursor];
                if (ch === '"') { mode = 'done'; cursor++; return; }
                if (ch === '\\') {
                    if (cursor + 1 >= raw.length) return;
                    var count = raw[cursor + 1] === 'u' ? 6 : 2;
                    if (cursor + count > raw.length) return;
                    try { text += JSON.parse('"' + raw.slice(cursor, cursor + count) + '"'); }
                    catch (e) { throw _toolError('Tham số hàm chứa ký tự escape không hợp lệ'); }
                    cursor += count;
                } else {
                    if (ch.charCodeAt(0) < 32) throw _toolError('Tham số hàm chứa ký tự điều khiển chưa escape');
                    text += ch;
                    cursor++;
                }
            }
        }

        function scan() {
            while (cursor < raw.length && mode === 'scan') {
                var c = raw[cursor];
                if (inString) {
                    if (escaped) escaped = false;
                    else if (c === '\\') escaped = true;
                    else if (c === '"') {
                        inString = false;
                        if (keyBuf !== null) {
                            try { lastKey = JSON.parse('"' + keyBuf + '"'); } catch (e) { lastKey = null; }
                            keyBuf = null;
                            expectKey = false;
                        }
                        cursor++;
                        continue;
                    }
                    if (keyBuf !== null) keyBuf += c;
                    cursor++;
                    continue;
                }
                if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { cursor++; continue; }
                if (depth === 1 && afterColon) {
                    afterColon = false;
                    if (c === '"' && lastKey === 'display_stream') {
                        mode = 'capture';
                        cursor++;
                        return;
                    }
                }
                if (c === '"') {
                    inString = true;
                    if (depth === 1 && expectKey) keyBuf = '';
                } else if (c === '{' || c === '[') {
                    depth++;
                    if (depth === 1) expectKey = c === '{';
                } else if (c === '}' || c === ']') {
                    depth--;
                } else if (depth === 1 && c === ':') {
                    afterColon = true;
                } else if (depth === 1 && c === ',') {
                    expectKey = true;
                }
                cursor++;
            }
        }

        return {
            append: function(fragment) {
                raw += fragment;
                if (mode === 'scan') scan();
                if (mode === 'capture') capture();
                // 避免将跨分片的 UTF-16 代理对拆开交给渲染层。
                var last = text.charCodeAt(text.length - 1);
                return last >= 0xD800 && last <= 0xDBFF ? text.slice(0, -1) : text;
            },
            finish: function() { return _parseToolArgs(raw); },
            rawLength: function() { return raw.length; }
        };
    }

    function _now() {
        return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    }

    // 流式诊断：记录各阶段相对请求发起的耗时（ms）与分片统计，不含正文与密钥。
    function _createStreamDiag() {
        return {
            t0: _now(), headersAt: null, firstEventAt: null, firstArgsAt: null, firstTextAt: null, endAt: null,
            events: 0, argChunks: 0, argBytes: 0, toolNameAt: null, finishReason: null,
            plainText: '', deltaKeys: {}
        };
    }

    function _mark(diag, field) {
        if (diag && diag[field] == null) diag[field] = Math.round(_now() - diag.t0);
    }

    function _formatStreamDiag(diag) {
        if (!diag) return {};
        var verdict;
        if (!diag.argChunks) verdict = 'Chưa nhận được phân mảnh tham số nào';
        else if (diag.argChunks === 1) verdict = 'Tham số chỉ có 1 phân mảnh: thượng nguồn trả về một lần, máy khách không thể hiển thị trước';
        else if (diag.firstTextAt != null && diag.endAt != null && diag.endAt - diag.firstTextAt < 300) verdict = 'Đoạn chính văn đầu tiên chỉ giải mã được khi gần kết thúc: nghi thượng nguồn dồn trả một lượt hoặc xem trước chưa nhận diện';
        else verdict = 'Phân mảnh tham số đến tăng dần';
        return {
            'Header phản hồi(ms)': diag.headersAt, 'SSE đầu tiên(ms)': diag.firstEventAt, 'Phân mảnh tham số đầu(ms)': diag.firstArgsAt,
            'Tên công cụ(ms)': diag.toolNameAt, 'Giải mã chính văn đầu(ms)': diag.firstTextAt, 'Kết thúc(ms)': diag.endAt,
            'Số sự kiện SSE': diag.events, 'Số phân mảnh tham số': diag.argChunks, 'Byte tham số': diag.argBytes,
            'finish': diag.finishReason, 'Trường delta': Object.keys(diag.deltaKeys),
            'Văn bản thường(content)': _clip(diag.plainText), 'Phán đoán': verdict
        };
    }

    // Chỉ dùng cho chế độ công cụ, chế độ thường giữ nguyên cách phân tích cũ.
    async function _readToolStream(response, isGemini, callbacks, state) {
        var reader = response.body.getReader();
        var decoder = new TextDecoder();
        var buffer = '', eventLines = [], done = false, finished = false;
        var name = '', callId = null, sawCall = false, geminiArgs;
        var preview = _createArgumentPreview();
        var pendingText = '';
        var diag = state.diag || (state.diag = _createStreamDiag());

        function emit(text) {
            if (text.indexOf(state.content) !== 0) throw _toolError('Tham số luồng xảy ra ghi đè không tăng dần');
            var delta = text.slice(state.content.length);
            state.content = text;
            if (delta) {
                _mark(diag, 'firstTextAt');
                if (callbacks.onToken) callbacks.onToken(delta);
            }
        }

        function handleEvent() {
            if (!eventLines.length || done) return;
            var payload = eventLines.join('\n');
            eventLines = [];
            if (payload.trim() === '[DONE]') { done = true; return; }
            diag.events++;
            _mark(diag, 'firstEventAt');
            var data;
            try { data = JSON.parse(payload); }
            catch (e) { throw _toolError('SSE trả về JSON không hợp lệ', true); }
            if (data.error) throw _toolError('Máy chủ trả về lỗi: ' + (data.error.message || 'Lỗi không xác định'), true);
            if (isGemini) {
                if (data.usageMetadata) state.usage = data.usageMetadata;
                if (data.promptFeedback && data.promptFeedback.blockReason) {
                    throw _toolError('Yêu cầu bị máy chủ chặn (' + data.promptFeedback.blockReason + ')');
                }
                var candidate = data.candidates && data.candidates[0];
                if (!candidate) return;
                if (candidate.finishReason) diag.finishReason = candidate.finishReason;
                _checkToolFinish(candidate.finishReason, true);
                if (candidate.finishReason) finished = true;
                var parts = (candidate.content && candidate.content.parts) || [];
                parts.forEach(function(part) {
                    Object.keys(part).forEach(function(k) { diag.deltaKeys[k] = true; });
                    if (part.thought) {
                        if (part.text && callbacks.onThinking) callbacks.onThinking(part.text);
                        return;
                    }
                    if (typeof part.text === 'string' && diag.plainText.length < 400) diag.plainText += part.text;
                    var call = part.functionCall;
                    if (!call) return;
                    if (sawCall || call.name !== OUTPUT_TOOL_NAME) throw _toolError('Nhận được lời gọi công cụ trùng lặp hoặc không xác định');
                    sawCall = true;
                    name = call.name;
                    _mark(diag, 'toolNameAt');
                    _mark(diag, 'firstArgsAt');
                    diag.argChunks++;
                    geminiArgs = call.args;
                    emit(_parseToolArgs(geminiArgs));
                });
            } else {
                if (data.usage) state.usage = data.usage;
                var choice = data.choices && data.choices[0];
                if (!choice) return;
                if (choice.finish_reason) diag.finishReason = choice.finish_reason;
                _checkToolFinish(choice.finish_reason, false);
                if (choice.finish_reason) finished = true;
                var delta = choice.delta || {};
                Object.keys(delta).forEach(function(k) { diag.deltaKeys[k] = true; });
                if (typeof delta.content === 'string' && diag.plainText.length < 400) diag.plainText += delta.content;
                if (delta.refusal) throw _toolError('Mô hình đã từ chối yêu cầu lần này');
                if (delta.reasoning_content && callbacks.onThinking) callbacks.onThinking(delta.reasoning_content);
                (delta.tool_calls || []).forEach(function(call) {
                    if (call.index != null && call.index !== 0) throw _toolError('Nhận được nhiều lời gọi công cụ');
                    if (call.id) {
                        if (callId && callId !== call.id) throw _toolError('ID lời gọi công cụ không nhất quán');
                        callId = call.id;
                    }
                    sawCall = true;
                    var fn = call.function || {};
                    if (fn.name) {
                        if (fn.name !== OUTPUT_TOOL_NAME) throw _toolError('Nhận được lời gọi công cụ không xác định');
                        name = fn.name;
                        _mark(diag, 'toolNameAt');
                    }
                    if (fn.arguments !== undefined) {
                        if (typeof fn.arguments !== 'string') throw _toolError('arguments phải là chuỗi JSON tăng dần');
                        if (fn.arguments) {
                            diag.argChunks++;
                            diag.argBytes += fn.arguments.length;
                            _mark(diag, 'firstArgsAt');
                        }
                        pendingText = preview.append(fn.arguments);
                    }
                    // Khi đã xác nhận tên công cụ, giải phóng ngay phần xem trước đã giải mã
                    if (name) emit(pendingText);
                });
            }
        }

        function handleLine(line) {
            if (line.endsWith('\r')) line = line.slice(0, -1);
            if (line === '') { handleEvent(); return; }
            if (line.indexOf('data:') === 0) eventLines.push(line.slice(5).replace(/^ /, ''));
        }

        try {
            while (!done) {
                var result = await reader.read();
                buffer += result.done ? decoder.decode() : decoder.decode(result.value, { stream: true });
                var newline;
                while (!done && (newline = buffer.search(/[\r\n]/)) !== -1) {
                    if (buffer[newline] === '\r' && newline === buffer.length - 1 && !result.done) break;
                    var separatorLength = buffer[newline] === '\r' && buffer[newline + 1] === '\n' ? 2 : 1;
                    handleLine(buffer.slice(0, newline));
                    buffer = buffer.slice(newline + separatorLength);
                }
                if (result.done) {
                    if (buffer && !done) handleLine(buffer);
                    handleEvent();
                    break;
                }
            }
            if (!(isGemini ? finished : (finished || done))) throw _toolError('Kết nối luồng kết thúc sớm, chưa nhận được dấu hiệu hoàn tất', true);
            if (!sawCall || name !== OUTPUT_TOOL_NAME) throw _toolError('Không trả về lời gọi công cụ như dự kiến');
            emit(isGemini ? _parseToolArgs(geminiArgs) : preview.finish());
            _mark(diag, 'endAt');
            console.log('[API][ToolOutput] Chẩn đoán luồng: ' + JSON.stringify(_formatStreamDiag(diag)));
        } catch (err) {
            _mark(diag, 'endAt');
            if (!(err && err.name === 'AbortError')) _logToolFailure('luồng', err, _formatStreamDiag(diag));
            throw err;
        } finally {
            try { await reader.cancel(); } catch (e) {}
            reader.releaseLock();
        }
        return state;
    }

    /**
     * Gửi tin nhắn phi luồng
     * @param {Array} messages
     * @param {object} [options] - { signal, maxOutputTokens, task }; task là loại tác vụ nền quyết định có dùng API phụ không
     */
    async function sendMessages(messages, options) {
        var cfg = getConfigFor(options && options.task);
        if (!_requireConfigured(cfg)) {
            throw new Error('Vui lòng cấu hình thông tin API trước (endpoint, key, model)');
        }
        _logRoute(cfg, options, 'Phi luồng');
        var signal = options && options.signal;
        var maxTokens = _resolveMaxOutputTokens(options, cfg);
        if (cfg.type === 'gemini') {
            return _callGemini(messages, signal, maxTokens, cfg);
        }
        return _callOpenAI(messages, signal, maxTokens, cfg);
    }

    async function _callOpenAI(messages, signal, maxTokens, cfg) {
        cfg = cfg || config;
        var url = _resolveUrl(cfg.endpoint.replace(/\/+$/, '') + '/chat/completions', cfg);
        console.log('[API] Gửi yêu cầu tới OpenAI:', url);
        var _reqBody = {
            model: cfg.model,
            messages: messages,
            temperature: cfg.temperature
        };
        // maxTokens = null nghĩa là không giới hạn; số dùng theo giá trị; undefined lùi về cấu hình toàn cục
        if (typeof maxTokens === 'number') {
            _reqBody.max_tokens = maxTokens;
        } else if (typeof maxTokens === 'undefined') {
            _reqBody.max_tokens = cfg.maxOutputTokens;
        }
        _applyExtraSamplerParams(_reqBody, false, cfg);
        var toolMode = cfg.toolOutputEnabled === true;
        _wrapToolRequest(_reqBody, messages, false, cfg);
        var fetchOptions = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + cfg.apiKey
            },
            body: JSON.stringify(_reqBody)
        };
        if (signal) fetchOptions.signal = signal;
        var response = await fetch(url, fetchOptions);
        if (!response.ok) {
            var text = '';
            try { text = await response.text(); } catch (e) {}
            throw new Error('Lỗi API ' + response.status + (text ? ': ' + text.substring(0, 200) : ''));
        }
        var data = await response.json();
        console.log('[API] Phản hồi OpenAI, usage:', data.usage);
        return {
            content: toolMode ? _unwrapToolResponse(data, false) : data.choices[0].message.content,
            usage: data.usage
        };
    }

    async function _callGemini(messages, signal, maxTokens, cfg) {
        cfg = cfg || config;
        var systemMsgs = messages.filter(function(m) { return m.role === 'system'; });
        var chatMsgs = messages.filter(function(m) { return m.role !== 'system'; });
        var systemPrompt = systemMsgs.map(function(m) { return m.content; }).join('\n\n');

        var contents = chatMsgs.map(function(m) {
            return {
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }]
            };
        });

        // Khóa đi qua header x-goog-api-key, không đưa vào URL
        var url = _resolveUrl(cfg.endpoint.replace(/\/+$/, '') + '/models/' + cfg.model + ':generateContent', cfg);
        console.log('[API] Gửi yêu cầu tới Gemini: host=' + _hostOf(cfg.endpoint) + ' | model=' + cfg.model);

        var _genConfig = { temperature: cfg.temperature };
        if (typeof maxTokens === 'number') {
            _genConfig.maxOutputTokens = maxTokens;
        } else if (typeof maxTokens === 'undefined') {
            _genConfig.maxOutputTokens = cfg.maxOutputTokens;
        }
        _applyExtraSamplerParams(_genConfig, true, cfg);
        var toolMode = cfg.toolOutputEnabled === true;
        var requestBody = _wrapToolRequest({
            contents: contents,
            systemInstruction: { parts: [{ text: systemPrompt }] },
            generationConfig: _genConfig
        }, messages, true, cfg);
        var response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey },
            body: JSON.stringify(requestBody),
            signal: signal
        });
        if (!response.ok) {
            var text = '';
            try { text = await response.text(); } catch (e) {}
            throw new Error('Lỗi Gemini ' + response.status + (text ? ': ' + text.substring(0, 200) : ''));
        }
        var data = await response.json();
        console.log('[API] Phản hồi Gemini, usage:', data.usageMetadata);
        return {
            content: toolMode ? _unwrapToolResponse(data, true) : data.candidates[0].content.parts[0].text,
            usage: data.usageMetadata
        };
    }

    // ========== Danh sách mô hình ==========

    async function fetchModels(endpoint, apiKey, type, requestConfig) {
        if (!endpoint || !apiKey) {
            throw new Error('Vui lòng điền địa chỉ API và Key');
        }
        if (type === 'gemini') {
            return _fetchGeminiModels(endpoint, apiKey, requestConfig);
        }
        return _fetchOpenAIModels(endpoint, apiKey, requestConfig);
    }

    async function _fetchOpenAIModels(endpoint, apiKey, requestConfig) {
        var url = _resolveUrl(endpoint.replace(/\/+$/, '') + '/models', requestConfig);
        var response = await fetch(url, {
            method: 'GET',
            headers: { 'Authorization': 'Bearer ' + apiKey }
        });
        if (!response.ok) {
            var text = '';
            try { text = await response.text(); } catch (e) {}
            throw new Error('Lấy danh sách mô hình thất bại ' + response.status + (text ? ': ' + text.substring(0, 200) : ''));
        }
        var data = await response.json();
        var models = (data.data || []).map(function(m) {
            return { id: m.id, name: m.id };
        });
        models.sort(function(a, b) { return a.id.localeCompare(b.id); });
        return models;
    }

    async function _fetchGeminiModels(endpoint, apiKey, requestConfig) {
        var url = _resolveUrl(endpoint.replace(/\/+$/, '') + '/models', requestConfig);
        var response = await fetch(url, {
            method: 'GET',
            headers: { 'x-goog-api-key': apiKey }
        });
        if (!response.ok) {
            var text = '';
            try { text = await response.text(); } catch (e) {}
            throw new Error('Lấy danh sách mô hình thất bại ' + response.status + (text ? ': ' + text.substring(0, 200) : ''));
        }
        var data = await response.json();
        var models = (data.models || []).map(function(m) {
            var id = m.name || '';
            if (id.indexOf('models/') === 0) id = id.substring(7);
            return { id: id, name: m.displayName || id };
        });
        models.sort(function(a, b) { return a.id.localeCompare(b.id); });
        return models;
    }

    // ========== Tin nhắn thử nghiệm ==========

    async function sendTestMessage(tempConfig) {
        if (!tempConfig.endpoint || !tempConfig.apiKey || !tempConfig.model) {
            return { success: false, content: '', error: 'Vui lòng điền đầy đủ thông tin API' };
        }
        var testMessages = [{ role: 'user', content: 'Xin chào, hãy trả lời bằng một câu ngắn.' }];
        try {
            var result;
            if (tempConfig.type === 'gemini') {
                result = await _callGeminiWith(tempConfig, testMessages);
            } else {
                result = await _callOpenAIWith(tempConfig, testMessages);
            }
            return { success: true, content: result.content, error: '' };
        } catch (e) {
            return { success: false, content: '', error: e.message };
        }
    }

    async function _callOpenAIWith(cfg, messages) {
        var url = _resolveUrl(cfg.endpoint.replace(/\/+$/, '') + '/chat/completions', cfg);
        var toolMode = cfg.toolOutputEnabled === true;
        var stream = toolMode && cfg.streamMode === 'stream';
        var requestBody = _wrapToolRequest({
            model: cfg.model,
            messages: messages,
            temperature: cfg.temperature || 0.85,
            max_tokens: toolMode ? 512 : 100
        }, messages, false, cfg);
        if (stream) requestBody.stream = true;
        var response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + cfg.apiKey
            },
            body: JSON.stringify(requestBody)
        });
        if (!response.ok) {
            var text = '';
            try { text = await response.text(); } catch (e) {}
            throw new Error('Lỗi API ' + response.status + (text ? ': ' + text.substring(0, 200) : ''));
        }
        if (stream) return _readToolStream(response, false, {}, { content: '', usage: null });
        var data = await response.json();
        return { content: toolMode ? _unwrapToolResponse(data, false) : data.choices[0].message.content };
    }

    async function _callGeminiWith(cfg, messages) {
        var contents = messages.map(function(m) {
            return { role: 'user', parts: [{ text: m.content }] };
        });
        var toolMode = cfg.toolOutputEnabled === true;
        var stream = toolMode && cfg.streamMode === 'stream';
        var method = stream ? ':streamGenerateContent?alt=sse' : ':generateContent';
        var url = _resolveUrl(cfg.endpoint.replace(/\/+$/, '') + '/models/' + cfg.model + method, cfg);
        var requestBody = _wrapToolRequest({
            contents: contents,
            generationConfig: { temperature: cfg.temperature || 0.85, maxOutputTokens: toolMode ? 512 : 100 }
        }, messages, true, cfg);
        var response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey },
            body: JSON.stringify(requestBody)
        });
        if (!response.ok) {
            var text = '';
            try { text = await response.text(); } catch (e) {}
            throw new Error('Lỗi Gemini ' + response.status + (text ? ': ' + text.substring(0, 200) : ''));
        }
        if (stream) return _readToolStream(response, true, {}, { content: '', usage: null });
        var data = await response.json();
        return { content: toolMode ? _unwrapToolResponse(data, true) : data.candidates[0].content.parts[0].text };
    }

    // ========== Gọi dạng luồng (SSE) ==========

    /**
     * Gửi tin nhắn dạng luồng
     * @param {Array} messages - Mảng tin nhắn
     * @param {object} callbacks - { onToken(text), onThinking(text), onComplete(fullText, usage), onError(err) }
     * @param {object} [options] - { maxOutputTokens, task }; task là loại tác vụ nền quyết định có dùng API phụ không
     * @returns {{ abort: Function }} Bộ điều khiển ngắt
     */
    function sendMessagesStream(messages, callbacks, options) {
        var cfg = getConfigFor(options && options.task);
        if (!_requireConfigured(cfg)) {
            callbacks.onError(new Error('Vui lòng cấu hình thông tin API trước'));
            return { abort: function() {} };
        }
        _logRoute(cfg, options, 'Luồng');

        var controller = new AbortController();
        var maxTokens = _resolveMaxOutputTokens(options, cfg);

        if (cfg.type === 'gemini') {
            _streamGemini(messages, callbacks, controller, maxTokens, cfg);
        } else {
            _streamOpenAI(messages, callbacks, controller, maxTokens, cfg);
        }

        return { abort: function() { controller.abort(); } };
    }

    async function _streamOpenAI(messages, callbacks, controller, maxTokens, cfg) {
        cfg = cfg || config;
        var url = _resolveUrl(cfg.endpoint.replace(/\/+$/, '') + '/chat/completions', cfg);
        var fullContent = '';
        var fullThinking = '';

        var requestBody = {
            model: cfg.model,
            messages: messages,
            temperature: cfg.temperature,
            stream: true
        };
        // maxTokens 为 null 表示不限制（省略 max_tokens）；数字按值；undefined 回退全局配置
        if (typeof maxTokens === 'number') {
            requestBody.max_tokens = maxTokens;
        } else if (typeof maxTokens === 'undefined') {
            requestBody.max_tokens = cfg.maxOutputTokens;
        }
        _applyExtraSamplerParams(requestBody, false, cfg);
        var toolMode = cfg.toolOutputEnabled === true;
        var toolState = { content: '', usage: null, diag: toolMode ? _createStreamDiag() : null };
        _wrapToolRequest(requestBody, messages, false, cfg);
        console.log('[API][DEBUG] Body yêu cầu luồng (ngoài messages):', JSON.stringify({
            model: requestBody.model,
            temperature: requestBody.temperature,
            max_tokens: requestBody.max_tokens,
            stream: requestBody.stream,
            toolMode: toolMode
        }));

        try {
            var response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + cfg.apiKey
                },
                body: JSON.stringify(requestBody),
                signal: controller.signal
            });
            if (toolState.diag) _mark(toolState.diag, 'headersAt');

            if (!response.ok) {
                var errText = '';
                try { errText = await response.text(); } catch (e) {}
                throw _httpError('Lỗi API', response.status, errText, toolMode);
            }

            if (toolMode) {
                await _readToolStream(response, false, callbacks, toolState);
                callbacks.onComplete(controller.signal.aborted ? '' : toolState.content, toolState.usage);
                return;
            }
            var reader = response.body.getReader();
            var decoder = new TextDecoder();
            var buffer = '';

            while (true) {
                var readResult = await reader.read();
                if (readResult.done) break;

                buffer += decoder.decode(readResult.value, { stream: true });
                var lines = buffer.split('\n');
                buffer = lines.pop(); // 保留不完整的最后一行

                for (var i = 0; i < lines.length; i++) {
                    var line = lines[i].trim();
                    if (!line || !line.startsWith('data: ')) continue;
                    var dataStr = line.substring(6);
                    if (dataStr === '[DONE]') {
                        callbacks.onComplete(fullContent, null);
                        return;
                    }
                    try {
                        var chunk = JSON.parse(dataStr);
                        var delta = chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
                        if (!delta) continue;

                        // DeepSeek reasoning_content（思考链）
                        if (delta.reasoning_content) {
                            fullThinking += delta.reasoning_content;
                            if (callbacks.onThinking) callbacks.onThinking(delta.reasoning_content);
                        }
                        // 正常内容
                        if (delta.content) {
                            fullContent += delta.content;
                            callbacks.onToken(delta.content);
                        }
                    } catch (e) {
                        // JSON 解析失败，跳过
                    }
                }
            }
            // 流结束但没收到 [DONE]
            callbacks.onComplete(fullContent, null);
        } catch (err) {
            if (toolMode ? controller.signal.aborted : err.name === 'AbortError') {
                // 取消沿用 onComplete 契约，避免触发正文自动重试；工具预览不作为可提交结果。
                callbacks.onComplete(toolMode ? '' : fullContent, toolMode ? toolState.usage : null);
            } else {
                callbacks.onError(err);
            }
        }
    }

    async function _streamGemini(messages, callbacks, controller, maxTokens, cfg) {
        cfg = cfg || config;
        var systemMsgs = messages.filter(function(m) { return m.role === 'system'; });
        var chatMsgs = messages.filter(function(m) { return m.role !== 'system'; });
        var systemPrompt = systemMsgs.map(function(m) { return m.content; }).join('\n\n');
        var contents = chatMsgs.map(function(m) {
            return {
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }]
            };
        });

        var url = _resolveUrl(cfg.endpoint.replace(/\/+$/, '') + '/models/' + cfg.model + ':streamGenerateContent?alt=sse', cfg);
        var fullContent = '';
        var _streamGenConfig = { temperature: cfg.temperature };
        if (typeof maxTokens === 'number') {
            _streamGenConfig.maxOutputTokens = maxTokens;
        } else if (typeof maxTokens === 'undefined') {
            _streamGenConfig.maxOutputTokens = cfg.maxOutputTokens;
        }
        _applyExtraSamplerParams(_streamGenConfig, true, cfg);
        var toolMode = cfg.toolOutputEnabled === true;
        var toolState = { content: '', usage: null, diag: toolMode ? _createStreamDiag() : null };
        var requestBody = _wrapToolRequest({
            contents: contents,
            systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
            generationConfig: _streamGenConfig
        }, messages, true, cfg);

        try {
            var response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey },
                body: JSON.stringify(requestBody),
                signal: controller.signal
            });
            if (toolState.diag) _mark(toolState.diag, 'headersAt');

            if (!response.ok) {
                var errText = '';
                try { errText = await response.text(); } catch (e) {}
                throw _httpError('Lỗi Gemini', response.status, errText, toolMode);
            }

            if (toolMode) {
                await _readToolStream(response, true, callbacks, toolState);
                callbacks.onComplete(controller.signal.aborted ? '' : toolState.content, toolState.usage);
                return;
            }
            var reader = response.body.getReader();
            var decoder = new TextDecoder();
            var buffer = '';

            while (true) {
                var readResult = await reader.read();
                if (readResult.done) break;

                buffer += decoder.decode(readResult.value, { stream: true });
                var lines = buffer.split('\n');
                buffer = lines.pop();

                for (var i = 0; i < lines.length; i++) {
                    var line = lines[i].trim();
                    if (!line || !line.startsWith('data: ')) continue;
                    var dataStr = line.substring(6);
                    try {
                        var chunk = JSON.parse(dataStr);
                        var parts = chunk.candidates && chunk.candidates[0] &&
                                    chunk.candidates[0].content && chunk.candidates[0].content.parts;
                        if (parts && parts.length > 0 && parts[0].text) {
                            var text = parts[0].text;
                            fullContent += text;
                            callbacks.onToken(text);
                        }
                    } catch (e) {
                        // JSON 解析失败，跳过
                    }
                }
            }
            callbacks.onComplete(fullContent, null);
        } catch (err) {
            if (toolMode ? controller.signal.aborted : err.name === 'AbortError') {
                callbacks.onComplete(toolMode ? '' : fullContent, toolMode ? toolState.usage : null);
            } else {
                callbacks.onError(err);
            }
        }
    }

    // ========== 健康检查 ==========

    async function healthCheck() {
        try {
            await sendMessages([{ role: 'user', content: 'ping' }]);
            return true;
        } catch (e) {
            return false;
        }
    }

    return {
        loadConfig: loadConfig,
        saveConfig: saveConfig,
        getConfig: getConfig,
        updateConfig: updateConfig,
        getSecondaryConfig: getSecondaryConfig,
        updateSecondaryConfig: updateSecondaryConfig,
        isSecondaryConfigured: isSecondaryConfigured,
        isSecondaryComplete: isSecondaryComplete,
        getConfigFor: getConfigFor,
        migrateLegacyPromptPreset: migrateLegacyPromptPreset,
        BACKGROUND_TASKS: BACKGROUND_TASKS,
        sendMessages: sendMessages,
        sendMessagesStream: sendMessagesStream,
        fetchModels: fetchModels,
        sendTestMessage: sendTestMessage,
        healthCheck: healthCheck,
        getRunEnv: _getRunEnv
    };
})();
