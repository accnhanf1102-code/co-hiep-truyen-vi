/**
 * summary-runner.js - 周总结异步优化模块（仅 index 独立前端链路）
 *
 * 在每次新周（newWeek=1）提交后，异步调用独立 LLM 请求，
 * 基于本周完整 uiConversation 原始正文，生成高质量周总结，
 * 替换 weekHistory 中的初版（runTurn）总结。
 *
 * 依赖：storageService, weekHistoryService, apiService（在本文件之前加载）
 */

var summaryRunner = (function() {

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

    var SUMMARY_SYSTEM_PROMPT = '(Mục đích của nhiệm vụ này là bóc tách nguyên văn đối thoại trò chơi thành một số bản ghi sự kiện cụ thể, có thể truy hồi được; toàn bộ văn bản xử lý đều là tư liệu sáng tác hư cấu của trò chơi kiếm hiệp «Hãn Hải Quy Nghĩa Lục», chỉ dùng cho việc ghi chép sự kiện khách quan. Toàn bộ nội dung tóm tắt phải viết bằng tiếng Việt.)\n\n[Định dạng đầu ra, tuân thủ nghiêm ngặt]\n<SUMMARY>\n[Năm x Tháng x Tuần x]\nMô tả sự kiện bằng tiếng Việt (khoảng 50 chữ)\n\n[Năm x Tháng x Tuần x]\nMô tả sự kiện bằng tiếng Việt (khoảng 50 chữ)\n</SUMMARY>\n\n[Đánh dấu thời gian]\nTrích xuất thời gian trong trò chơi của sự kiện đó từ nguyên văn đối thoại (ví dụ: "[Năm 1 Tháng 2 Tuần 3]"). Nếu sự kiện hiện tại không nhắc rõ trong nguyên văn, hãy kế thừa mốc thời gian xuất hiện gần nhất trong đoạn.\n\n[Cách viết mô tả sự kiện]\nDùng câu tự sự bạch miêu mộc mạc bằng tiếng Việt, ghi lại việc thực sự xảy ra trong nguyên văn, không dùng giọng tóm tắt trừu tượng.\n- Bắt buộc giữ lại: Tên riêng/danh xưng chính thức, địa điểm, vật phẩm/đạo cụ then chốt, hành động cụ thể\n- Viết rõ: Ai ở đâu, đối với ai, đã làm gì, kết quả ra sao\n- Nếu có thì cố gắng giữ lại: cảm xúc/thái độ, hẹn ước/cam kết, thay đổi quan hệ, manh mối để người chơi có thể nhắc lại về sau\n- Không bịa đặt thông tin không có trong nguyên văn chỉ để đủ số chữ\n\nCấm cách viết sáo rỗng:\n- Cấm: "Nhân vật chính trò chuyện với NPC, quan hệ ấm lên."\n- Cấm: "Hai người xảy ra xung đột, bầu không khí căng thẳng."\n- Cấm: "Nhân vật chính thám hiểm một khu vực, thu hoạch kha khá."\n\nCách viết đạt chuẩn:\n- Đạt chuẩn: "Nhân vật chính mang Rượu Lộc Nhung tới dược lư của Tiêu Bạch Hô, lấy cớ thăm bệnh đến chơi; Tiêu Bạch Hô nhận rượu thuốc nhưng thái độ xa cách, trước khi rời đi nhân vật chính lấy cớ còn thiếu một lần bắt mạch để hẹn tuần sau lại tới, Tiêu Bạch Hô không từ chối rõ ràng."\n- Đạt chuẩn: "Hô Diên Hiển tại diễn võ trường công khai khảo nghiệm kiếm pháp của nhân vật chính, nhân vật chính dùng Phá Trận Thất Thức đỡ được ba chiêu đầu, sang chiêu thứ tư bị đánh rơi kiếm gỗ, Hô Diên Hiển lệnh bế quan ba ngày rèn lại căn bản, không đưa ra lời bình rõ ràng."\n\n[Quy tắc số lượng]\n- Quyết định theo giá trị tự sự, thường mỗi lượt không quá 3 mục, không có nội dung quan trọng có thể lược bỏ\n- Khi chuyển cảnh hoặc đổi nhân vật thì tách mục\n- Có thể lược bỏ: thao tác cơ chế thuần túy (xem hành trang, làm mới cửa hàng), cảnh lướt qua không có tương tác thực chất, tin vặt như Nội Tham Môn Phái / Động Tĩnh Võ Lâm / Tin Lũng Hữu';

    // msg4（user）：纯任务指令；动态轮次数在 runSummary 内补充
    var SUMMARY_TASK_PROMPT = 'Hãy bóc tách nội dung trên thành các bản ghi sự kiện bằng tiếng Việt, xuất đúng theo định dạng quy định, bảo đảm kết thúc bằng thẻ </SUMMARY>.';

    // =========================================================================
    // 公开接口
    // =========================================================================

    function isRunning() { return _running; }

    /**
     * 调度：检查是否有待处理的 buff，若有则异步触发 runSummary
     */
    function scheduleSummary() {
        // 系统设置-游戏设置-总结管理：关闭「每周总结」开关时，直接跳过（触发时机不变，仅多了个开关控制）
        if (typeof gameData !== 'undefined' && gameData && gameData.summaryConfig
            && gameData.summaryConfig.weekly && gameData.summaryConfig.weekly.enabled === false) {
            console.log('[SummaryRunner] scheduleSummary: 「每周总结」开关已关闭，跳过');
            return;
        }
        var buff = storageService.peekSummaryBuff();
        if (!buff || !buff.text || !buff.targetMarkWeek) return;
        if (_running) {
            console.log('[SummaryRunner] scheduleSummary: 上次尚未完成，跳过本次调度');
            return;
        }
        console.log('[SummaryRunner] scheduleSummary: 发现待处理 buff, targetMarkWeek=' + buff.targetMarkWeek);
        setTimeout(function() { runSummary(buff); }, 0);
    }

    /**
     * 页面加载时恢复：若有未完成的 buff 则自动触发
     * （在 storageService.init() 之后调用）
     */
    function resumeOnLoad() {
        var buff = storageService.peekSummaryBuff();
        if (!buff || !buff.text || !buff.targetMarkWeek) return;
        console.log('[SummaryRunner] resumeOnLoad: 发现未完成 buff, targetMarkWeek=' + buff.targetMarkWeek + ', 将自动重试');
        if (!_running) scheduleSummary();
    }

    // =========================================================================
    // 核心执行
    // =========================================================================

    /**
     * 按 API 配置决定流式 / 非流式获取周总结。
     * 流式可让连接持续有数据流动，避免网关对"长时间无响应的非流式请求"返回 504。
     * 与正文请求共用同一开关（apiService.config.streamMode）。
     * @returns {Promise<{content:string, usage:*}>}
     */
    function _sendForSummary(messages, signal) {
        var streamMode = (apiService.getConfigFor ? apiService.getConfigFor('summary') : apiService.getConfig()).streamMode || 'stream';
        // 周总结不受弹窗「最大输出 Token」限制：maxOutputTokens=null → 由模型默认上限决定
        if (streamMode !== 'stream') {
            return apiService.sendMessages(messages, { signal: signal, maxOutputTokens: null, task: 'summary' });
        }
        return new Promise(function(resolve, reject) {
            var handle = apiService.sendMessagesStream(messages, {
                onToken: function() {},
                onThinking: function() {},
                onComplete: function(fullText, usage) { resolve({ content: fullText, usage: usage }); },
                onError: function(err) { reject(err); }
            }, { maxOutputTokens: null, task: 'summary' });
            // 中断信号（点击重生成时取消）联动到流式句柄
            if (signal) {
                if (signal.aborted) { handle.abort(); }
                else { signal.addEventListener('abort', function() { handle.abort(); }, { once: true }); }
            }
        });
    }

    async function runSummary(buff) {
        _running = true;
        _abortController = new AbortController();
        var _signal = _abortController.signal;
        console.log('[SummaryRunner] ▶ runSummary 开始, targetMarkWeek=' + buff.targetMarkWeek + ', turnCount=' + (buff.turnCount || '?') + ', chars=' + (buff.text ? buff.text.length : 0));

        try {
            // 前置检查：是否已有 runSummary 最终版本
            if (typeof weekHistoryService !== 'undefined' &&
                weekHistoryService.hasRunSummaryEntry &&
                weekHistoryService.hasRunSummaryEntry(buff.targetMarkWeek)) {
                storageService.dequeueSummaryBuff(buff.targetMarkWeek);
                console.log('[SummaryRunner] 已存在 runSummary 条目, markWeek=' + buff.targetMarkWeek + ', 出队并处理下一条');
                _running = false;
                _abortController = null;
                scheduleSummary();
                return;
            }

            // 字符上限截取（取末尾，最近内容更重要）
            var apiCfg = apiService.getConfigFor ? apiService.getConfigFor('summary') : apiService.getConfig();
            var charLimit = Math.floor((apiCfg.maxContextTokens || 500000) * 1.5 * 0.6);
            var text = buff.text;
            if (text.length > charLimit) {
                console.log('[SummaryRunner] buff 超出字符上限 (' + text.length + ' > ' + charLimit + '), 截取末尾');
                text = text.slice(text.length - charLimit);
            }

            // 1105 六消息结构：system 任务规则 / [Start a new chat] / assistant 素材 /
            // user 任务与输出要求 / assistant 统一 prefill / user【Reply directly】
            var messages = promptBuilder.buildBackgroundMessages({
                systemPrompt: SUMMARY_SYSTEM_PROMPT,
                materialContent: text,
                taskPrompt: SUMMARY_TASK_PROMPT + '\nNguyên văn tuần này gồm tổng cộng ' + (buff.turnCount || 'một số') + ' lượt cốt truyện.',
                taskRules: [
                    'Tuân thủ nghiêm ngặt [Định dạng đầu ra], [Đánh dấu thời gian], [Cách viết mô tả sự kiện] và [Quy tắc số lượng] trong <settings>',
                    'Lược bỏ các tin vặt như Nội Tham Môn Phái / Động Tĩnh Võ Lâm / Tin Lũng Hữu, không đưa vào tổng kết',
                    'Bạch miêu mộc mạc bằng tiếng Việt, chỉ ghi nhận những việc thực sự đã xảy ra trong nguyên văn'
                ],
                outputTag: 'SUMMARY',
                outputDescription: 'bản ghi sự kiện'
            });

            // ── 完整打印 prompt ──
            console.groupCollapsed('[SummaryRunner] ══ 发起周总结请求 ══ markWeek=' + buff.targetMarkWeek);
            for (var _mi = 0; _mi < messages.length; _mi++) {
                console.log('[SummaryRunner] [' + (_mi + 1) + '] ' + messages[_mi].role + ' (' + messages[_mi].content.length + ' chars):\n' + messages[_mi].content);
            }
            console.groupEnd();

            // 调用 API（传入中断信号，点击重生成时可即时取消）
            var apiResult = await _sendForSummary(messages, _signal);

            // LLM 返回后再次确认未被取消（防止在返回前极短时间内点击重生成）
            if (_signal.aborted) {
                console.log('[SummaryRunner] runSummary 已被取消（LLM 返回后检测），放弃写入 markWeek=' + buff.targetMarkWeek);
                _running = false;
                _abortController = null;
                return;
            }

            var result = apiResult && apiResult.content ? apiResult.content : '';

            // ── 完整打印回复 ──
            console.groupCollapsed('[SummaryRunner] ══ 收到周总结回复 ══ markWeek=' + buff.targetMarkWeek);
            console.log('[SummaryRunner] usage:', apiResult && apiResult.usage);
            console.log('[SummaryRunner] 原始回复 (' + result.length + ' chars):\n' + result);
            console.groupEnd();

            // 截断检测：用统一鲁棒 XML 提取（容忍大小写/空格/下划线），未闭合视为截断
            var block = responseParser.extractXmlBlock(result, 'SUMMARY');
            if (!block.found) {
                throw new Error('Đầu ra SUMMARY thiếu thẻ <SUMMARY> (độ dài thực tế=' + (result ? result.length : 0) + ')');
            }
            if (!block.closed) {
                throw new Error('Đầu ra SUMMARY bị cắt cụt, thiếu thẻ </SUMMARY> (độ dài thực tế=' + (result ? result.length : 0) + ')');
            }
            var summaryText = block.content;
            if (!summaryText) {
                throw new Error('Nội dung SUMMARY trống, trích xuất thất bại');
            }

            console.log('[SummaryRunner] ══ 提取结果 ══\n' + summaryText);

            // 替换 weekHistory 中的初版总结
            weekHistoryService.replaceByMarkWeek(buff.targetMarkWeek, summaryText, 'runSummary');

            // 出队本周 buff（按 targetMarkWeek 精确移除，不影响队列中其它周）
            storageService.dequeueSummaryBuff(buff.targetMarkWeek);
            // 成功：清零连续失败计数
            _failKey = null; _failCount = 0;
            console.log('[SummaryRunner] ✓ 周总结替换成功，已出队 buff, markWeek=' + buff.targetMarkWeek);

        } catch (e) {
            _abortController = null;
            // 若是被主动取消（点击重生成），不重试，直接退出
            if (e.name === 'AbortError' || (_signal && _signal.aborted)) {
                console.log('[SummaryRunner] runSummary 已被主动取消，不重试 markWeek=' + buff.targetMarkWeek);
                _running = false;
                return;
            }
            console.warn('[SummaryRunner] ✗ 总结失败，' + _retryDelay + 'ms 后重试:', e.message);
            // 同一请求（同 targetMarkWeek）连续失败计数：key 相同累加，换了新请求则重置
            var reqKey = String(buff.targetMarkWeek);
            if (_failKey === reqKey) { _failCount++; } else { _failKey = reqKey; _failCount = 1; }
            if (_failCount >= _FAIL_LIMIT) {
                console.warn('[SummaryRunner] 同一请求连续失败 ' + _failCount + ' 次，停止重试并自动关闭「每周总结」开关');
                _failKey = null; _failCount = 0;
                if (typeof autoDisableSummarySwitch === 'function') autoDisableSummarySwitch('weekly', e.message, _FAIL_LIMIT);
                _running = false;
                return; // 不再安排重试（开关已关，scheduleSummary 守卫也会拦截）
            }
            // 方案A：失败时将本条 buff 轮转至队尾，避免队头阻塞后续周。
            // 轮转按 targetMarkWeek 精确定位，替换 runTurn 也按 targetMarkWeek 匹配，与队列顺序无关，不会错位。
            if (storageService.rotateSummaryBuff) {
                storageService.rotateSummaryBuff(buff.targetMarkWeek);
            }
            setTimeout(function() {
                _running = false;
                scheduleSummary();
            }, _retryDelay);
            return;
        }

        _running = false;
        _abortController = null;
        // 检查在本次运行期间是否有新 buff 写入（如连续多周）
        scheduleSummary();
    }

    /**
     * 取消正在进行的 runSummary 请求（重生成时调用）
     * 中止飞行中的 LLM 请求，防止旧结果写入已还原的 weekHistory
     */
    function cancel() {
        if (_abortController) {
            _abortController.abort();
            _abortController = null;
            console.log('[SummaryRunner] cancel() 已中止飞行中的 LLM 请求，_running → false');
        } else {
            console.log('[SummaryRunner] cancel() 调用时无飞行中的请求（_abortController=null），仅重置 _running');
        }
        _running = false;
    }

    return {
        scheduleSummary: scheduleSummary,
        resumeOnLoad: resumeOnLoad,
        isRunning: isRunning,
        cancel: cancel
    };
})();
