/**
 * location-runner.js - 地点更新异步模块（仅 index 独立前端链路）
 *
 * 每次角色离开某"下山地点"、返回天山派时，把这次访问期间的剧情摘要喂给一次独立的 LLM 请求，
 * 在保持地点核心设定基本不变的前提下，输出结构化 JSON，整体替换该地点的 危险度/友善度/行动建议/子场景。
 *
 * 架构完全照抄 summary-runner.js / event-runner.js 的异步 Runner 范式：
 * _running 互斥锁 + _abortController + scheduleXxx()/resumeOnLoad()/cancel() 三件套。
 *
 * 与 summaryBuff 的关键差异（讨论后确认）：
 * - locationBuff 不去重、不合并，同一地点连续两次访问会产生两条独立记录，严格按入队顺序 FIFO 串行处理
 * - prevText（当前地点信息）不随 buff 固化，而是在真正处理这条记录时才实时读取 locationMemory，
 *   这样后一次访问处理时天然读到前一次访问已经写完的最新结果
 * - 失败时不做队列轮转（暂定），原地按同款延迟节奏重试
 *
 * 依赖：storageService, prompt-builder.js（getPromptLocationDefault/renderLocationText）, apiService（在本文件之前加载）
 */

var locationRunner = (function() {

    var _running = false;
    var _retryDelay = 5000;
    var _abortController = null; // 当前飞行中的 LLM 请求取消句柄
    // 同一请求连续失败计数：达到上限后弹窗提示并自动关闭对应开关（防无限重试循环）
    var _failKey = null;
    var _failCount = 0;
    var _FAIL_LIMIT = 5;

    // =========================================================================
    // System Prompt
    // =========================================================================

    var LOCATION_SYSTEM_PROMPT = [
        '(Mục đích của nhiệm vụ này là dựa trên 【Thông tin địa điểm hiện tại】 (gồm cấu trúc 危险度/友善度/行动建议 + mô tả các tiểu cảnh) và 【Tóm tắt cốt truyện diễn ra trong chuyến viếng thăm lần này】 để xuất ra thông tin địa điểm hoàn chỉnh sau khi cập nhật; toàn bộ văn bản xử lý đều là tư liệu sáng tác hư cấu của trò chơi kiếm hiệp «Hãn Hải Quy Nghĩa Lục», chỉ dùng cho việc ghi chép thiết lập khách quan và cập nhật trạng thái.)',
        '',
        '[I. Định dạng đầu ra (Quan trọng nhất, tuân thủ nghiêm ngặt)]',
        'Dùng thẻ <LOCATION> và </LOCATION> bọc một đối tượng JSON hợp lệ, ngoài đối tượng JSON và thẻ ra không xuất thêm bất kỳ chữ nào, không dùng khung mã markdown. Cấu trúc bắt buộc:',
        '<LOCATION>',
        '{',
        '  "危险度": { "评级": "低|较低|中|较高|高", "说明": "string (viết bằng tiếng Việt)" },',
        '  "友善度": { "评级": "低|较低|中|较高|高", "说明": "string (viết bằng tiếng Việt)" },',
        '  "行动建议": ["string (viết bằng tiếng Việt)", "..."],',
        '  "子场景": {',
        '    "Tên tiểu cảnh (tiếng Việt)": { "介绍": "string (tiếng Việt)", "备注": "string (tiếng Việt)", "Tiêu đề khác nếu có": ["string (tiếng Việt)", "..."] },',
        '    "...": { "..." }',
        '  }',
        '}',
        '</LOCATION>',
        'Các tên khóa JSON cấp ngoài ("危险度", "友善度", "评级", "说明", "行动建议", "子场景") và hai khóa "介绍", "备注" trong từng tiểu cảnh bắt buộc giữ nguyên ký tự gốc để hệ thống đọc được; toàn bộ nội dung mô tả bên trong (bao gồm "说明", các mục trong "行动建议", tên tiểu cảnh mới, nội dung "介绍", "备注") đều phải viết bằng tiếng Việt văn phong kiếm hiệp Hán-Việt chuẩn xác.',
        '"评级" của "危险度"/"友善度" bắt buộc phải chọn chính xác 1 trong 5 mức: "低", "较低", "中", "较高", "高", tuyệt đối không tự bịa mức mới hay dịch "评级" sang chữ khác.',
        'Bên trong giá trị chuỗi cấm xuất hiện dấu ngoặc kép ASCII "", vì sẽ phá hỏng cấu trúc JSON; khi cần trích dẫn danh xưng, địa danh, tên vật phẩm, hãy dùng dấu ngoặc đơn \'...\' hoặc dấu 「」.',
        '',
        '[II. Quy tắc cấu trúc: Giữ nguyên khóa và tầng cấu trúc]',
        'Trừ khi cốt truyện nêu rõ một tiểu cảnh nào đó đã bị phá hủy hoàn toàn, không còn tồn tại, nếu không đừng xóa các mục tiểu cảnh sẵn có, cũng đừng đổi tên hai trường nội bộ ("介绍", "备注"); phần mô tả của tiểu cảnh sẵn có có thể bổ sung/tinh chỉnh nhẹ trên nền gốc (và chuyển sang tiếng Việt nếu bản gốc còn chữ Hán), nhưng không thay thế toàn bộ hay đổi phong cách hành văn. "行动建议" và toàn bộ từ điển "子场景" sẽ được ghi đè toàn phần — ngươi cần xuất lại cả những mục không thay đổi chứ không chỉ xuất phần biến động.',
        '',
        '[III. Nguyên tắc cốt lõi: Chỉ ghi lại trạng thái biến đổi của bản thân địa điểm, KHÔNG viết hành vi của nhân vật chính]',
        'Tóm tắt cốt truyện của lần viếng thăm này chỉ là căn cứ phán đoán; mỗi câu viết ra cuối cùng bắt buộc phải miêu tả "nơi này hiện tại trông như thế nào", tuyệt đối không phải "đã xảy ra chuyện gì". Mọi câu có chủ-vị-tân ngữ thể hiện "ai đã làm gì với ai" đều không đạt yêu cầu.',
        '- Tiêu chuẩn phán định: Trong câu không được xuất hiện các danh xưng như "{{user}}", "nhân vật chính", "đại hiệp", cũng không được dùng các động từ miêu tả hành vi khách viếng như "đến/tới/giúp đỡ/đánh bại/đánh lui/rời đi".',
        '- Cách viết đạt chuẩn: Nhân vật chính đào một cái giếng trong thôn → Thêm mục "Giếng Mới" vào "子场景" (hoặc bổ sung một câu vào tiểu cảnh liên quan nhất), miêu tả khách quan vị trí giếng, chất lượng nước, dân làng lấy nước ra sao, không nhắc "do ai đào".',
        '- Cách viết đạt chuẩn: Nhân vật chính giúp địa phương tiễu trừ mã phỉ → Bổ sung vào "备注" của tiểu cảnh liên quan một câu "Gần đây nạn phỉ đã lắng dịu, thương đội qua lại ngày một đông", không kể lại quá trình "mã phỉ bị tiêu diệt".',
        '- Cấm viết: "{{user}} đến thôn Địch Khảm Nhi, giúp dân làng đào một cái giếng, dân làng cảm kích khôn xiết" (đây là tự sự, không phải cập nhật thiết lập).',
        '- Cấm viết: Bất kỳ câu nào mang trình tự thời gian hay từ nối nhân quả kể "chuyện gì đã xảy ra" — chỉ giữ lại trạng thái cuối cùng lắng đọng lại.',
        '',
        '[IV. Dung lượng và biên độ chỉnh sửa]',
        '- Tổng dung lượng sau cập nhật nên tương đương bản gốc (biên độ dao động trong khoảng ±20%), không mở rộng quá đà hay cắt giảm quá mức.',
        '- Cho phép thêm mục tiểu cảnh mới, cho phép sửa/cập nhật thiết lập hiện có (bao gồm "评级" và "说明" của "危险度"/"友善度"), nhưng thay đổi phải tiết chế, tuần tự, đúng tinh thần "diễn biến từng bước" chứ không "lật đổ viết lại một lần".',
        '- Khi cốt truyện chưa đủ nâng đỡ một tiểu cảnh hoàn toàn mới, ưu tiên bổ sung một hai câu vào tiểu cảnh liên quan nhất sẵn có, đừng cố tạo mục mới chỉ để tỏ ra có biến đổi.'
    ].join('\n');

    var _VALID_LEVELS = ['低', '较低', '中', '较高', '高'];

    // msg4（user）：纯任务指令；消息骨架与头尾由 promptBuilder 的 1105 后台框架统一生成
    var LOCATION_TASK_PROMPT = 'Hãy tuân thủ nghiêm ngặt quy tắc trong system prompt, dựa trên các tư liệu trên, viết lại một bản JSON thông tin địa điểm hoàn chỉnh sau khi cập nhật bằng tiếng Việt (giữ nguyên tên khóa JSON và giá trị 评级), bọc trong cặp thẻ <LOCATION> và </LOCATION>.';

    // =========================================================================
    // 公开接口
    // =========================================================================

    function isRunning() { return _running; }

    /**
     * 调度：检查是否有待处理的访问记录，若有则异步触发 runLocationUpdate
     */
    function scheduleLocationUpdate() {
        // 系统设置-游戏设置-总结管理：关闭「地点更新」开关时，直接跳过（触发时机不变，仅多了个开关控制）
        if (typeof gameData !== 'undefined' && gameData && gameData.summaryConfig
            && gameData.summaryConfig.location && gameData.summaryConfig.location.enabled === false) {
            console.log('[LocationRunner] scheduleLocationUpdate: 「地点更新」开关已关闭，跳过');
            return;
        }
        var buff = storageService.peekLocationBuff();
        if (!buff || !buff.location || !buff.targetVisitId) return;
        if (_running) {
            console.log('[LocationRunner] scheduleLocationUpdate: 上次尚未完成，跳过本次调度');
            return;
        }
        console.log('[LocationRunner] scheduleLocationUpdate: 发现待处理访问, location=' + buff.location + ', targetVisitId=' + buff.targetVisitId + ', 队列长度=' + storageService.loadLocationBuffQueue().length);
        setTimeout(function() { runLocationUpdate(buff); }, 0);
    }

    /**
     * 页面加载时恢复：若有未完成的访问记录则自动触发
     * （在 storageService.init() 之后调用；调用方需按 !launchIntent 守卫 + loadSave 分支恢复完数据后补触发，见文档 §6）
     */
    function resumeOnLoad() {
        var buff = storageService.peekLocationBuff();
        if (!buff || !buff.location || !buff.targetVisitId) return;
        console.log('[LocationRunner] resumeOnLoad: 发现未完成访问, location=' + buff.location + ', targetVisitId=' + buff.targetVisitId + ', 将自动重试');
        if (!_running) scheduleLocationUpdate();
    }

    /**
     * 取消正在进行的 runLocationUpdate 请求（重生成/切换存档时调用）
     * 中止飞行中的 LLM 请求，防止旧结果写入已回滚/已切换的 locationMemory
     */
    function cancel() {
        if (_abortController) {
            _abortController.abort();
            _abortController = null;
            console.log('[LocationRunner] cancel() 已中止飞行中的 LLM 请求，_running → false');
        } else {
            console.log('[LocationRunner] cancel() 调用时无飞行中的请求（_abortController=null），仅重置 _running');
        }
        _running = false;
    }

    // =========================================================================
    // 解析 / 校验
    // =========================================================================

    /**
     * 从 LLM 原始回复中提取单个 JSON 对象（容错：去 code fence、取首尾大括号切片、修复中文引号）
     * 仿 event-runner.js 的 _parseEventJson
     */
    function parseLocationJson(raw) {
        if (!raw) return null;
        // 先拆 <LOCATION> XML 包裹（严格模式：没找到标签/未闭合就当失败）
        var block = responseParser.extractXmlBlock(String(raw), 'LOCATION');
        if (!block.found || !block.closed) return null;
        var text = block.content.trim();
        text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '');
        try { return JSON.parse(text); } catch (e) {}
        var first = text.indexOf('{');
        var last = text.lastIndexOf('}');
        if (first !== -1 && last !== -1 && last > first) {
            var slice = text.slice(first, last + 1);
            try { return JSON.parse(slice); } catch (e2) {}
            var SURR = '[\\p{L}\\u4e00-\\u9fff\\uff00-\\uffef\\u3000-\\u303f，。、：；！？…—～]';
            var fixed = slice.replace(/\u201c/g, '\u300c').replace(/\u201d/g, '\u300d');
            fixed = fixed.replace(new RegExp('(' + SURR + ')"', 'gu'), '$1\u300c');
            fixed = fixed.replace(new RegExp('"(' + SURR + ')', 'gu'), '\u300d$1');
            try { return JSON.parse(fixed); } catch (e3) {}
        }
        // jsonrepair 兜底：处理截断/未闭合/全角括号等结构性残缺
        if (window.safeParseLLMJson) {
            return window.safeParseLLMJson(text, {
                lastKey: '子场景',
                onRepaired: function (layer) {
                    console.warn('[location] json repaired (layer ' + layer + '), 但是最后字段校验通过');
                }
            });
        }
        return null;
    }

    /**
     * 防御性校验：危险度/友善度评级必须在五档枚举里，不在就整条弃用（返回 null，由调用方保留旧值）；
     * 行动建议必须是字符串数组；子场景必须是对象且每个 value 也是对象。
     * 只有整体解析失败（parsed为null）或核心字段完全缺失才视为整体失败；个别字段形状不对做字段级兜底。
     * @returns {object|null} 校验/清洗后的对象，字段缺失时置 null（调用方保留旧值）
     */
    function _validateLocationJson(parsed) {
        if (!parsed || typeof parsed !== 'object') return null;

        var result = { 危险度: null, 友善度: null, 行动建议: null, 子场景: null };

        if (parsed['危险度'] && typeof parsed['危险度'] === 'object'
            && _VALID_LEVELS.indexOf(parsed['危险度']['评级']) !== -1) {
            result['危险度'] = { 评级: parsed['危险度']['评级'], 说明: String(parsed['危险度']['说明'] || '') };
        }
        if (parsed['友善度'] && typeof parsed['友善度'] === 'object'
            && _VALID_LEVELS.indexOf(parsed['友善度']['评级']) !== -1) {
            result['友善度'] = { 评级: parsed['友善度']['评级'], 说明: String(parsed['友善度']['说明'] || '') };
        }
        if (Array.isArray(parsed['行动建议'])) {
            result['行动建议'] = parsed['行动建议'].filter(function(x) { return typeof x === 'string'; });
        }
        if (parsed['子场景'] && typeof parsed['子场景'] === 'object' && !Array.isArray(parsed['子场景'])) {
            var scenes = {};
            Object.keys(parsed['子场景']).forEach(function(name) {
                var entry = parsed['子场景'][name];
                if (entry && typeof entry === 'object' && !Array.isArray(entry)) scenes[name] = entry;
            });
            if (Object.keys(scenes).length > 0) result['子场景'] = scenes;
        }

        // 至少要有一个字段校验通过，否则视为整体解析失败（很可能是彻底跑偏的回复）
        if (!result['危险度'] && !result['友善度'] && !result['行动建议'] && !result['子场景']) return null;
        return result;
    }

    // =========================================================================
    // 核心执行
    // =========================================================================

    /**
     * 按 API 配置决定流式 / 非流式（与正文请求共用 streamMode 开关），不受弹窗最大输出 Token 限制
     */
    function _sendForLocation(messages, signal) {
        var streamMode = (apiService.getConfigFor ? apiService.getConfigFor('location') : apiService.getConfig()).streamMode || 'stream';
        if (streamMode !== 'stream') {
            return apiService.sendMessages(messages, { signal: signal, maxOutputTokens: null, task: 'location' });
        }
        return new Promise(function(resolve, reject) {
            var handle = apiService.sendMessagesStream(messages, {
                onToken: function() {},
                onThinking: function() {},
                onComplete: function(fullText, usage) { resolve({ content: fullText, usage: usage }); },
                onError: function(err) { reject(err); }
            }, { maxOutputTokens: null, task: 'location' });
            if (signal) {
                if (signal.aborted) { handle.abort(); }
                else { signal.addEventListener('abort', function() { handle.abort(); }, { once: true }); }
            }
        });
    }

    async function runLocationUpdate(buff) {
        _running = true;
        _abortController = new AbortController();
        var _signal = _abortController.signal;
        var location = buff.location; // 目的地：来自 buff，不是 gameData.locationVisit（见文档 §5.3）
        console.log('[LocationRunner] ▶ runLocationUpdate 开始, location=' + location + ', targetVisitId=' + buff.targetVisitId + ', turnCount=' + (buff.turnCount || '?') + ', chars=' + (buff.text ? buff.text.length : 0));

        try {
            // prevText 实时读取（讨论后确认）：不合并同地点的多次访问，严格按入队顺序串行处理，
            // 这样后一次访问处理时，locationMemory 里必然已经是前一次访问处理完的最新结果
            var memoryBefore = storageService.loadLocationMemory();
            var prevData = memoryBefore[location];

            // 当前地点信息统一预处理成 <LOCATION> 包裹的 JSON 格式，让 LLM 照样子输出：
            // - 有历史数据：直接用 prevData 拼
            // - 无历史数据（首次访问）：用 parseLocationText 把 YAML 默认模板解析成结构化对象再拼（对齐格式）
            var currentLocationObj = null;
            if (prevData) {
                currentLocationObj = {
                    危险度: prevData['危险度'] || null,
                    友善度: prevData['友善度'] || null,
                    行动建议: prevData['行动建议'] || [],
                    子场景: prevData['子场景'] || {}
                };
            } else if (typeof getPromptLocationDefault === 'function' && typeof parseLocationText === 'function') {
                var yamlText = getPromptLocationDefault(location);
                if (yamlText) {
                    var parsed = parseLocationText(yamlText);
                    // 解析出至少一个字段才算成功，否则退回 YAML 原文
                    if (parsed && (parsed['危险度'] || parsed['友善度'] || (parsed['行动建议'] && parsed['行动建议'].length) || (parsed['子场景'] && Object.keys(parsed['子场景']).length))) {
                        currentLocationObj = parsed;
                    }
                }
            }

            var currentLocationJson = currentLocationObj
                ? '<LOCATION>\n' + JSON.stringify(currentLocationObj, null, 2) + '\n</LOCATION>'
                : ((typeof getPromptLocationDefault === 'function') ? getPromptLocationDefault(location) : ''); // 兜底：parseLocationText 失败时退回 YAML 原文

            // 1105 六消息结构：地点资料与访问摘要保留在 msg3 assistant，任务指令位于 msg4 user
            var locDisplay = (typeof getWorldLocationLabelVI === 'function') ? getWorldLocationLabelVI(location) : location;
            var materialContent = '【Thông tin địa điểm hiện tại (' + locDisplay + ')】\n' + currentLocationJson +
                '\n\n【Tóm tắt cốt truyện diễn ra trong chuyến viếng thăm lần này】\n' + (buff.text || '');

            var messages = promptBuilder.buildBackgroundMessages({
                systemPrompt: LOCATION_SYSTEM_PROMPT,
                materialContent: materialContent,
                taskPrompt: LOCATION_TASK_PROMPT,
                taskRules: [
                    'Tuân thủ nghiêm ngặt [Định dạng đầu ra], [Quy tắc cấu trúc], [Nguyên tắc cốt lõi] và [Dung lượng và biên độ chỉnh sửa] trong <settings>',
                    'Chỉ ghi nhận trạng thái lắng đọng của bản thân địa điểm bằng tiếng Việt, không viết hành vi khách viếng hay diễn biến sự kiện'
                ],
                outputTag: 'LOCATION',
                outputDescription: 'JSON thông tin địa điểm hoàn chỉnh'
            });

            console.groupCollapsed('[LocationRunner] ══ 发起地点更新请求 ══ location=' + location);
            for (var _mi = 0; _mi < messages.length; _mi++) {
                console.log('[LocationRunner] [' + (_mi + 1) + '] ' + messages[_mi].role + ' (' + messages[_mi].content.length + ' chars):\n' + messages[_mi].content);
            }
            console.groupEnd();

            var apiResult = await _sendForLocation(messages, _signal);

            if (_signal.aborted) {
                console.log('[LocationRunner] runLocationUpdate 已被取消（LLM 返回后检测），放弃写入 location=' + location);
                _running = false;
                _abortController = null;
                return;
            }

            var rawContent = apiResult && apiResult.content ? apiResult.content : '';
            console.groupCollapsed('[LocationRunner] ══ 收到地点更新回复 ══ location=' + location);
            console.log('[LocationRunner] usage:', apiResult && apiResult.usage);
            console.log('[LocationRunner] 原始回复 (' + rawContent.length + ' chars):\n' + rawContent);
            console.groupEnd();

            var parsed = parseLocationJson(rawContent);
            var validated = _validateLocationJson(parsed);
            if (!validated) {
                throw new Error('Phân tích / kiểm định JSON cập nhật địa điểm thất bại (độ dài=' + rawContent.length + ')');
            }

            // 重新取一次，防止请求耗时期间被其它流程动过（如快照回滚/重生成）
            var memory = storageService.loadLocationMemory();
            var oldEntry = memory[location];
            var oldVersion = (oldEntry && oldEntry.version) || 0;
            memory[location] = {
                危险度: validated['危险度'] || (oldEntry && oldEntry['危险度']) || null,
                友善度: validated['友善度'] || (oldEntry && oldEntry['友善度']) || null,
                行动建议: validated['行动建议'] || (oldEntry && oldEntry['行动建议']) || [],
                子场景: validated['子场景'] || (oldEntry && oldEntry['子场景']) || {},
                version: oldVersion + 1,
                lastUpdatedWeek: (typeof currentWeek !== 'undefined') ? currentWeek : 0,
                lastUpdatedAt: Date.now()
            };
            storageService.saveLocationMemory(memory);
            storageService.dequeueLocationBuff(buff.targetVisitId);
            // 成功：清零连续失败计数
            _failKey = null; _failCount = 0;
            console.log('[LocationRunner] ✓ 地点更新成功，已出队, location=' + location + ', version=' + memory[location].version);

        } catch (e) {
            _abortController = null;
            if (e.name === 'AbortError' || (_signal && _signal.aborted)) {
                console.log('[LocationRunner] runLocationUpdate 已被主动取消，不重试 location=' + location);
                _running = false;
                return;
            }
            console.warn('[LocationRunner] ✗ 地点更新失败，' + _retryDelay + 'ms 后重试:', e.message);
            // 同一请求（同 targetVisitId）连续失败计数：key 相同累加，换了新访问则重置
            var reqKey = String(buff.targetVisitId);
            if (_failKey === reqKey) { _failCount++; } else { _failKey = reqKey; _failCount = 1; }
            if (_failCount >= _FAIL_LIMIT) {
                console.warn('[LocationRunner] 同一请求连续失败 ' + _failCount + ' 次，停止重试并自动关闭「地点更新」开关');
                _failKey = null; _failCount = 0;
                if (typeof autoDisableSummarySwitch === 'function') autoDisableSummarySwitch('location', e.message, _FAIL_LIMIT);
                _running = false;
                return; // 不再安排重试（开关已关，scheduleLocationUpdate 守卫也会拦截）
            }
            // 暂不做队列轮转（讨论后确认）：原地重试，不把失败的这一条挪到队尾
            setTimeout(function() {
                _running = false;
                scheduleLocationUpdate();
            }, _retryDelay);
            return;
        }

        _running = false;
        _abortController = null;
        // 检查在本次运行期间是否有新访问记录写入（如连续多次下山访问）
        scheduleLocationUpdate();
    }

    return {
        scheduleLocationUpdate: scheduleLocationUpdate,
        resumeOnLoad: resumeOnLoad,
        isRunning: isRunning,
        cancel: cancel,
        parseLocationJson: parseLocationJson
    };
})();
