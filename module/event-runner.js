/**
 * event-runner.js - L2 剧情事件抽取链路（runEventSum 滑动窗口）
 *
 * 在 embedding 开启时，按 uiConversation 的滑动窗口异步抽取「剧情事件」（L2 层），
 * 与周总结（summary-runner）完全独立、互不影响。设计沿用 summary-runner 的
 * 「异步 + 互斥锁 + 点火」，但不需要 FIFO 队列——每次都是「从 watermark 往后扫」，
 * 多次触发天然可合并。
 *
 * 产出：单个 JSON（events[] + arcUpdates[] + factUpdates[]）。
 *   events  → 逐条写 eventHistory + 逐条向量化写 wevt_<id> + addToCacheL2
 *   arc/fact→ applyMetaUpdates 合并进滚动状态 eventMeta
 *
 * 全链路统一用 uiConversation 总数组下标（整数）：watermark / uiStart / uiEnd。
 *
 * 依赖：storageService, eventHistoryService, embeddingService, memoryRecall, apiService
 *       （均在本文件之前加载）
 */

var eventRunner = (function() {

    var _running = false;
    var _pending = false;            // 运行期间又攒够楼层 → 跑完补跑一次
    var _abortController = null;     // 飞行中 LLM 请求取消句柄
    var _retryDelay = 5000;
    // 同一请求连续失败计数：达到上限后弹窗提示并自动关闭对应开关（防无限重试循环）
    var _failKey = null;
    var _failCount = 0;
    var _FAIL_LIMIT = 5;

    var STEP_DEFAULT = 20;
    var STEP_INCREMENT = 10;         // 卡长场景每轮 +10
    var FEED_CAP_MULT = 2;           // FEED_CAP = 2 × eventStep
    var BACKFILL_DISTANCE = 20;      // 回灌历史事件的距离阈值
    var CAUSE_MAX = 2;               // 单事件 causedBy 上限

    /**
     * 自适应 step 的"归位基线"：优先用系统设置-游戏设置-总结管理 弹窗里配置的
     * gameData.summaryConfig.event.turnsPerBatch（用户设置的"总结轮次"×2），
     * 未配置时才回退 STEP_DEFAULT。避免"卡长场景 step+=10"后正常入库归位时
     * 把用户自定义的 eventStep 覆盖回硬编码的 20。
     */
    function _getBaseStep() {
        var turns = (typeof gameData !== 'undefined' && gameData && gameData.summaryConfig
            && gameData.summaryConfig.event && typeof gameData.summaryConfig.event.turnsPerBatch === 'number')
            ? gameData.summaryConfig.event.turnsPerBatch : null;
        return (turns && turns >= 1) ? turns * 2 : STEP_DEFAULT;
    }

    // =========================================================================
    // System Prompt（规格内化，参考 §6.1）
    // =========================================================================

    var EVENT_SYSTEM_PROMPT = [
        '(Mục đích của nhiệm vụ này là bóc tách nguyên văn đối thoại trò chơi thành các 「Sự kiện cốt truyện」 có cấu trúc, đồng thời duy trì hồ quang nhân vật và dữ kiện thế giới, cuối cùng chỉ xuất ra một đối tượng JSON hợp lệ được bọc trong thẻ XML; toàn bộ văn bản xử lý đều là tư liệu sáng tác hư cấu của trò chơi kiếm hiệp «Hãn Hải Quy Nghĩa Lục», chỉ dùng để trích xuất và lưu trữ sự kiện khách quan. Toàn bộ nội dung văn bản tóm tắt, tiêu đề, từ khóa, mô tả phải viết bằng tiếng Việt.)',
        '',
        '[I. Độ hạt sự kiện và khung xương bạch miêu (Quan trọng nhất)]',
        'Sự kiện là khung xương tự sự của nguyên văn, không phải ghi chép từng lượt một. Một sự kiện = một đơn vị tự sự hoàn chỉnh có khởi-thừa-chuyển-hợp, lấy ranh giới là "sự triển khai → thu束/kết thúc của một mục tiêu/xung đột", có thể vắt ngang nhiều lượt.',
        '- Độ hạt: Quá trình liên tục của cùng một mục tiêu hoặc cùng một xung đột phải gộp thành một sự kiện (ví dụ: rèn phôi, tôi lửa, mở lưỡi, làm vỏ cùng thuộc tuyến "rèn một thanh đao" thì gộp thành một sự kiện, không tách thành năm). Ranh giới phán đoán dựa vào "tuyến tự sự có chuyển sang việc khác không", không dựa vào "động tác có đổi không".',
        '- Khung xương: description chỉ ghi trục chính tự sự "ai · đã làm gì · kết quả ra sao" theo lối bạch miêu mộc mạc khách quan bằng tiếng Việt, không tô vẽ cảm xúc.',
        '- Cắt bỏ: Thơ từ/nguyên văn lời thoại trong truyện, tu từ ví von, các bước phân giải kỹ nghệ hay chiêu thức, miêu tả chi tiết hoàn cảnh và tâm lý.',
        '- Độ dài: Khoảng 60~120 chữ tiếng Việt, co giãn theo độ dài tuyến tự sự; cần mật độ trục chính chứ không nhồi nhét chi tiết; không tự bịa thông tin không có trong nguyên văn.',
        '- description không được nhúng ký hiệu lượt (như (#1-3)): số lượt chỉ điền vào trường uiStart/uiEnd, phần mô tả giữ thuần tự sự.',
        'Cấm hai thái cực:',
        '- Cấm giọng tóm tắt sáo rỗng: "Nhân vật chính trò chuyện với NPC, quan hệ ấm lên." / "Hai người xảy ra xung đột, bầu không khí căng thẳng." / "Nhân vật chính thám hiểm một nơi, thu hoạch kha khá."',
        '- Cấm chép lại chi tiết từng lượt: chép nguyên thơ/đối thoại, ghi từng bước chiêu thức, chồng chất ví von và tả cảnh.',
        'Cách viết đạt chuẩn (tuyến tự sự vắt ngang nhiều lượt, khung xương trục chính):',
        '- Đạt chuẩn: "Nhân vật chính tại Thiết Tượng Phố rèn nghi đao 「Mộc Tuyết」 làm lễ vật nạp chinh, Sầm sư phụ coi lửa giữ nhịp, trải qua rèn gập chín lớp, tôi nước, hàn chuôi mở lưỡi, khắc thơ sống đao và đóng vỏ gỗ phong, cuối cùng thành đao giao Sầm sư phụ dưỡng lưỡi."',
        '- Đạt chuẩn: "Hô Diên Hiển tại diễn võ trường công khai khảo nghiệm kiếm pháp của nhân vật chính, nhân vật chính đỡ được ba chiêu đầu rồi sang chiêu thứ tư bị đánh rơi kiếm gỗ, Hô Diên Hiển lệnh bế quan ba ngày rèn lại căn bản, không đưa ra lời bình rõ ràng."',
        '',
        '[II. Theo dõi hồ quang nhân vật]',
        'arcUpdates = {name, trajectory, progress, newMoment}; chỉ ghi những nhân vật có tiến triển trong đợt này.',
        '- name: Tên chính thức (tiếng Việt theo nguyên văn, vd Tiêu Bạch Hô, Cơ Tự); trajectory: giai đoạn hiện tại (bằng tiếng Việt, ngắn gọn dưới 15 chữ); progress: 0.0~1.0; newMoment: khoảnh khắc then chốt mới thêm trong đợt này (bằng tiếng Việt)',
        '- progress biểu thị tiến độ của giai đoạn hiện tại: khi progress của trajectory đó trong cơ sở dữ liệu nhỏ hơn 0.9 thì không được đổi trajectory, chỉ được cộng dồn progress; khi progress lớn hơn hoặc bằng 0.9 mới được phép tiến sang trajectory mới, đồng thời progress đếm lại từ 0.',
        '',
        '[III. Dữ kiện thế giới SPO]',
        'Duy trì một world state cỡ nhỏ: {s, p, o, isState, trend?, retracted?}, lấy s+p làm khóa ghi đè giá trị cũ.',
        '- isState:true = ràng buộc cốt lõi (vị trí/thân phận/sinh tử/quy thuộc/quan hệ), vĩnh viễn không tự xóa; false = ký ức mềm, có thể bị cắt tỉa theo dung lượng.',
        '- Nhóm quan hệ dùng p dạng "Cách nhìn về X" (vd "Cách nhìn về Tiêu Bạch Hô"), bắt buộc kèm trend, giá trị thuộc thang: Tan vỡ ← Chán ghét ← Phản cảm ← Xa lạ → Hợp ý → Thân mật → Giao hòa',
        '- Xóa một dữ kiện dùng {s, p, retracted:true}',
        '- Tái sử dụng vị từ (p), không tự tạo từ đồng nghĩa; chỉ xuất các dữ kiện MỚI hoặc ĐÃ THAY ĐỔI.',
        '- Giá trị o phải ngắn gọn, nguyên tử, có dấu câu: mỗi dữ kiện chỉ mang một ý chính (khuyên dùng ≤20 chữ), nhiều ý thì tách thành nhiều fact; viết thành câu ngắn hoàn chỉnh có dấu câu, cấm viết tràng giang không dấu câu hay lạm dụng dấu ba chấm.',
        '',
        '[IV. Bảng biệt danh aliasUpdates]',
        'Duy trì ánh xạ biệt danh → tên chính thức của NPC/vật phẩm, phục vụ chuẩn hóa thực thể khi truy hồi ký ức.',
        '- Chỉ xuất {alias, canonical} khi NPC/vật phẩm xuất hiện trong truyện dưới dạng biệt hiệu, tên thân mật, tên gọi tắt và có thể quy về tên chính thức rõ ràng.',
        '- Những biệt danh đã có trong [Biệt danh đã ghi nhận] không xuất lặp lại; không có biệt danh mới thì để []',
        '',
        '[V. Cấu trúc đầu ra (Tuân thủ nghiêm ngặt, dùng thẻ <EVENT> và </EVENT> bọc một đối tượng JSON hoàn chỉnh, ngoài JSON và thẻ không viết thêm bất kỳ chữ nào)]',
        '<EVENT>',
        '{',
        '  "mindful_prelude": { "dedup_analysis": "Đã có X sự kiện; rà soát theo tuyến tự sự đợt này: ① Tuyến A (#a-#b)... ② Tuyến B (#c-#d)...; từ đó xác định Y sự kiện mới", "fact_changes": "Khái quát biến động quan hệ/dữ kiện" },',
        '  "events": [',
        '    {',
        '      "id": "evt-{$nextEventId}",',
        '      "title": "Đan Phòng · Tiêu Bạch Hô thăm bệnh",',
        '      "timeLabel": "Năm 1 Tháng 2 Tuần 3",',
        '      "description": "Khung xương trục chính tự sự bằng tiếng Việt (60~120 chữ)",',
        '      "uiStart": 1,',
        '      "uiEnd": 3,',
        '      "keywords": ["Rượu Lộc Nhung","Thăm bệnh","Tái khám"],',
        '      "npc": ["Tiêu Bạch Hô"],',
        '      "location": "Đan Phòng Phái Thiên Sơn",',
        '      "causedBy": ["evt-87"]',
        '    }',
        '  ],',
        '  "arcUpdates": [ { "name": "Tiêu Bạch Hô", "trajectory": "Từ đề phòng chuyển sang thăm dò tiếp cận", "progress": 0.35, "newMoment": "Chủ động tới Đan Phòng đưa thuốc và nán lại lâu" } ],',
        '  "factUpdates": [ { "s": "Nhân vật chính", "p": "Cách nhìn về Tiêu Bạch Hô", "o": "Vừa hiếu kỳ vừa áy náy.", "isState": true, "trend": "Hợp ý" } ],',
        '  "aliasUpdates": [ { "alias": "Rượu thuốc", "canonical": "Rượu Lộc Nhung" } ]',
        '}',
        '</EVENT>',
        '',
        '[Quy tắc trường dữ liệu]',
        '- id: bắt đầu từ evt-{$nextEventId} được cấp rồi tăng dần +1; title: tiêu đề ngắn tiếng Việt dạng "Địa điểm · Sự kiện" (8~14 chữ)',
        '- uiStart/uiEnd: số thứ tự cục bộ của lượt đầu và lượt cuối tuyến tự sự (tính từ #1), nếu vắt ngang nhiều lượt thì lấy từ lượt đầu tới lượt cuối của tuyến đó; phạm vi các tuyến khác nhau được phép giao nhau; sự kiện 1 lượt thì uiStart=uiEnd; không đụng tới id thật.',
        '- keywords: mỗi sự kiện bắt buộc có 3~6 từ khóa tiếng Việt (tên riêng/vật phẩm/hành động).',
        '- npc/location/causedBy tùy chọn: causedBy tối đa 0~2 phần tử, chỉ điền khi quan hệ nhân quả rõ ràng (trực tiếp dẫn tới/động cơ rõ ràng/kế thừa hệ quả), trỏ tới sự kiện đã ghi nhận hoặc trong đợt này, không chắc chắn thì để [].',
        '- arcUpdates/factUpdates/aliasUpdates: chỉ liệt kê mục có thay đổi trong đợt này, không đổi thì để [].',
        '',
        '[VI. Chính niệm dẫn nhập] Trước tiên trong dedup_analysis của mindful_prelude hãy rà soát đợt này theo đơn vị "tuyến tự sự" (mỗi tuyến một câu tiếng Việt khái quát khởi-thừa-chuyển-hợp và ghi chú lượt đầu cuối), mỗi tuyến tương ứng xuất ra một sự kiện; sau đó tự kiểm tra đâu là sự kiện mới, dữ kiện nào đã đổi, giảm thiểu trùng lặp và ảo giác.',
        '',
        '[Số lượng và chắt lọc] Tổng hợp theo tuyến tự sự: một tuyến hoàn chỉnh (có khởi-thừa-chuyển-hợp) ứng với một sự kiện, thà gộp đừng tách, thường mỗi đợt 2~4 sự kiện; cảnh lướt qua thuần cơ chế (xem hành trang/làm mới cửa hàng/chuyển cảnh không có tương tác thực chất, tin vặt Nội Tham Môn Phái/Động Tĩnh Võ Lâm/Tin Lũng Hữu) có thể bỏ qua, trả về events:[].',
        '',
        '[Ràng buộc cuối cùng] Xuất trực tiếp một đối tượng JSON hợp lệ bằng tiếng Việt được bọc trong thẻ <EVENT> và </EVENT>, không thêm giải thích, không thêm khung mã markdown, tránh dùng dấu ngoặc kép ASCII "" bên trong chuỗi; khi cần trích dẫn lời thoại, tên riêng, tên vật phẩm, hãy dùng dấu ngoặc đơn \'...\' hoặc 「」.'
    ].join('\n');

    // =========================================================================
    // 公开接口
    // =========================================================================

    function isRunning() { return _running; }

    /**
     * 调度：满足触发即点火；运行中则置 _pending，跑完补跑
     */
    function maybeSchedule() {
        // 系统设置-游戏设置-总结管理：关闭「事件总结」开关时，直接跳过（触发时机不变，仅多了个开关控制）
        if (typeof gameData !== 'undefined' && gameData && gameData.summaryConfig
            && gameData.summaryConfig.event && gameData.summaryConfig.event.enabled === false) {
            console.log('[EventRunner] maybeSchedule: 「事件总结」开关已关闭，跳过');
            return;
        }
        if (_running) {
            _pending = true;
            console.log('[EventRunner] maybeSchedule: 已运行中，置 _pending');
            return;
        }
        var _wm = storageService.loadEventWatermark();
        var _st = storageService.loadEventStep();
        var _ul = (storageService.loadUIConversation() || []).length;
        console.log('[EventRunner] maybeSchedule → 点火 (uiConv=' + _ul + ', watermark=' + _wm + ', step=' + _st + ', diff=' + (_ul - _wm) + ')');
        setTimeout(function() { runEventSum(); }, 0);
    }

    /**
     * 触发判定：uiConversation.length − watermark > eventStep
     */
    function _shouldTrigger() {
        var uiConv = storageService.loadUIConversation() || [];
        var watermark = storageService.loadEventWatermark();
        var step = storageService.loadEventStep();
        return (uiConv.length - watermark) > step;
    }

    /**
     * 页面加载/读档/导入/embedding 开启后调用：检查并可能点火补建
     */
    function resumeOnLoad() {
        if (!_shouldTrigger()) return;
        console.log('[EventRunner] resumeOnLoad: 满足触发，准备点火补建');
        if (!_running) maybeSchedule();
    }

    /**
     * 取消飞行中的 runEventSum（重生成时调用），防止旧结果写回已回滚的事件层
     */
    function cancel() {
        if (_abortController) {
            _abortController.abort();
            _abortController = null;
            console.log('[EventRunner] cancel() 已中止飞行中的 LLM 请求');
        }
        _running = false;
        _pending = false;
    }

    // =========================================================================
    // 核心执行
    // =========================================================================

    /**
     * 按 API 配置决定流式/非流式（与正文请求共用 streamMode 开关），不受弹窗最大输出 Token 限制
     */
    function _sendForEvents(messages, signal) {
        var streamMode = (apiService.getConfigFor ? apiService.getConfigFor('event') : apiService.getConfig()).streamMode || 'stream';
        if (streamMode !== 'stream') {
            return apiService.sendMessages(messages, { signal: signal, maxOutputTokens: null, task: 'event' });
        }
        return new Promise(function(resolve, reject) {
            var handle = apiService.sendMessagesStream(messages, {
                onToken: function() {},
                onThinking: function() {},
                onComplete: function(fullText, usage) { resolve({ content: fullText, usage: usage }); },
                onError: function(err) { reject(err); }
            }, { maxOutputTokens: null, task: 'event' });
            if (signal) {
                if (signal.aborted) { handle.abort(); }
                else { signal.addEventListener('abort', function() { handle.abort(); }, { once: true }); }
            }
        });
    }

    /**
     * 从 LLM 原始回复中提取单个 JSON 对象（先拆 <EVENT> XML 包裹，再去 code fence、取首尾大括号切片）
     */
    function _parseEventJson(raw) {
        if (!raw) return null;
        // 先拆 <EVENT> XML 包裹（严格模式：没找到标签/未闭合就当失败）
        var block = responseParser.extractXmlBlock(String(raw), 'EVENT');
        if (!block.found || !block.closed) return null;
        var text = block.content.trim();
        // 去掉 ```json ... ``` 围栏
        text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '');
        // 直接尝试
        try { return JSON.parse(text); } catch (e) {}
        // 取首个 { 到末个 } 之间切片
        var first = text.indexOf('{');
        var last = text.lastIndexOf('}');
        if (first !== -1 && last !== -1 && last > first) {
            var slice = text.slice(first, last + 1);
            try { return JSON.parse(slice); } catch (e2) {}
            // 第三层：修复 LLM 在字符串值内用直引号表示中文引用的情况
            // 如：答"知道了" → 答「知道了」
            // 策略：将紧邻 CJK/中文标点的 " 及 Unicode 左右引号替换为书角引号
            var SURR = '[\\p{L}\\u4e00-\\u9fff\\uff00-\\uffef\\u3000-\\u303f，。、：；！？…—～]';
            // U+201C / U+201D（弯引号）→ 直接替换
            var fixed = slice.replace(/\u201c/g, '\u300c').replace(/\u201d/g, '\u300d');
            // 直引号：左引号（前接文字/标点）
            fixed = fixed.replace(new RegExp('(' + SURR + ')"', 'gu'), '$1\u300c');
            // 直引号：右引号（后接文字/标点）
            fixed = fixed.replace(new RegExp('"(' + SURR + ')', 'gu'), '\u300d$1');
            try { return JSON.parse(fixed); } catch (e3) {}
        }
        // jsonrepair 兜底：处理截断/未闭合/全角括号等结构性残缺
        if (window.safeParseLLMJson) {
            return window.safeParseLLMJson(text, {
                lastKey: 'aliasUpdates',
                onRepaired: function (layer) {
                    console.warn('[event] json repaired (layer ' + layer + '), 但是最后字段校验通过');
                }
            });
        }
        return null;
    }

    /**
     * 解析 'evt-N' → 数值 N
     */
    function _eventNum(id) {
        if (!id) return 0;
        var m = String(id).match(/(\d+)\s*$/);
        return m ? parseInt(m[1], 10) : 0;
    }

    /**
     * causedBy 校验：保留指向「已存在事件 ∪ 本批事件」的引用，丢弃悬空；本批内环检测 → 断边
     * @param {Array} batch - 本批待入库事件（含 id/causedBy）
     * @param {object} existingIds - 已入库事件 id 集合
     */
    function _validateCausation(batch, existingIds) {
        var batchIds = {};
        for (var i = 0; i < batch.length; i++) batchIds[batch[i].id] = true;

        // ① 先过滤悬空引用
        for (var j = 0; j < batch.length; j++) {
            var ev = batch[j];
            var cb = Array.isArray(ev.causedBy) ? ev.causedBy : [];
            ev.causedBy = cb.filter(function(cid) {
                return cid && cid !== ev.id && (existingIds[cid] === true || batchIds[cid] === true);
            }).slice(0, CAUSE_MAX);
        }

        // ② 本批内环检测（仅看指向本批的边），成环则断开该边
        var byId = {};
        for (var k = 0; k < batch.length; k++) byId[batch[k].id] = batch[k];
        var state = {}; // 0=未访问 1=在栈 2=完成
        function dfs(id) {
            var node = byId[id];
            if (!node) return false;
            state[id] = 1;
            var deps = Array.isArray(node.causedBy) ? node.causedBy.slice() : [];
            for (var d = 0; d < deps.length; d++) {
                var dep = deps[d];
                if (!byId[dep]) continue; // 只查本批内的边
                if (state[dep] === 1) {
                    // 成环：断开 node → dep
                    node.causedBy = node.causedBy.filter(function(x) { return x !== dep; });
                    console.warn('[EventRunner] causedBy 环检测：断开 ' + id + ' → ' + dep);
                } else if (state[dep] !== 2) {
                    if (dfs(dep)) {
                        node.causedBy = node.causedBy.filter(function(x) { return x !== dep; });
                        console.warn('[EventRunner] causedBy 环检测：断开 ' + id + ' → ' + dep);
                    }
                }
            }
            state[id] = 2;
            return false;
        }
        for (var m2 = 0; m2 < batch.length; m2++) {
            if (state[batch[m2].id] !== 2) dfs(batch[m2].id);
        }
    }

    /**
     * 单轮执行：从 watermark 往后扫一窗，抽取事件并入库 + 向量化（§4.3）
     */
    async function runEventSum() {
        if (_running) { _pending = true; return; }
        _running = true;
        _pending = false;
        _abortController = new AbortController();
        var _signal = _abortController.signal;

        try {
            var uiConv = storageService.loadUIConversation() || [];
            var watermark = storageService.loadEventWatermark();
            var step = storageService.loadEventStep();

            // 触发条件复检（可能因回退/出队而不再满足）
            if ((uiConv.length - watermark) <= step) {
                console.log('[EventRunner] 触发条件已不满足，跳过 (len=' + uiConv.length + ', watermark=' + watermark + ', step=' + step + ')');
                _running = false; _abortController = null; return;
            }

            console.log('[EventRunner] ══ 开始 runEventSum: watermark=' + watermark + ', step=' + step + ', uiConv=' + uiConv.length + ', diff=' + (uiConv.length - watermark) + ' ══');
            var FEED_CAP = FEED_CAP_MULT * step;

            // ① 定窗（total index）
            var windowStart = watermark;
            var windowEnd = Math.min(uiConv.length - 1, windowStart + FEED_CAP);

            // ② 打局部序号（仅 assistant），维护 局部序号 → total index 映射
            var localToTotal = [];   // localToTotal[localNum-1] = totalIndex
            var numberedLines = [];
            var lastAsstIdx = -1;
            for (var i = windowStart; i <= windowEnd; i++) {
                var m = uiConv[i];
                if (!m || m.role !== 'assistant') continue;
                localToTotal.push(i);
                lastAsstIdx = i;
                numberedLines.push('#' + localToTotal.length + ' ' + (m.content || ''));
            }

            if (localToTotal.length === 0) {
                // 窗口内无 assistant（极端）→ 推进 watermark 越过该段，避免空转
                storageService.saveEventWatermark(windowEnd);
                console.log('[EventRunner] 窗口内无 assistant 楼层，watermark → ' + windowEnd);
                _running = false; _abortController = null;
                _afterRun();
                return;
            }

            // ③ 回灌历史事件（causedBy 引用 + 去重）
            var backfillMinUiEnd = windowStart - BACKFILL_DISTANCE;
            var recentEvents = eventHistoryService.getRecentEvents(backfillMinUiEnd);

            // ④ nextEventId
            var nextEventId = eventHistoryService.getMaxEventId() + 1;

            // 回灌全局基线（弧光 + 事实）—— 传入本批对话全文，按"在场实体"过滤，防膨胀
            var metaBaseline = eventHistoryService.getMetaBaseline(numberedLines.join('\n'));

            // 1105 六消息结构：对话原文保留在 msg3 assistant，任务参数与输出要求合并进 msg4 user
            var materialContent = _buildMaterialContent(numberedLines);
            var taskContent = _buildTaskContent(recentEvents, metaBaseline, nextEventId);
            var sysPrompt = EVENT_SYSTEM_PROMPT.replace(/\{\$nextEventId\}/g, String(nextEventId));

            var messages = promptBuilder.buildBackgroundMessages({
                systemPrompt: sysPrompt,
                materialContent: materialContent,
                taskPrompt: taskContent,
                taskRules: [
                    'Trước tiên tự kiểm tra ranh giới và mục mới trong dedup_analysis của mindful_prelude',
                    'Các nội dung tin vặt như Nội Tham Môn Phái / Động Tĩnh Võ Lâm / Tin Lũng Hữu không đưa vào tổng kết sự kiện',
                    'Tuân thủ nghiêm ngặt [Cấu trúc đầu ra], [Quy tắc trường dữ liệu], [Số lượng và chắt lọc], [Ràng buộc cuối cùng] trong <settings>, toàn bộ văn bản mô tả xuất bằng tiếng Việt'
                ],
                outputTag: 'EVENT',
                outputDescription: 'JSON sự kiện cốt truyện'
            });

            console.groupCollapsed('[EventRunner] ══ 发起事件抽取 ══ window=' + windowStart + '..' + windowEnd + ' (assistant×' + localToTotal.length + ', nextId=evt-' + nextEventId + ')');
            for (var _mi = 0; _mi < messages.length; _mi++) {
                console.log('[EventRunner] [' + (_mi + 1) + '] ' + messages[_mi].role + ' (' + messages[_mi].content.length + ' chars):\n' + messages[_mi].content);
            }
            console.groupEnd();

            // ⑤ 调 LLM
            var apiResult = await _sendForEvents(messages, _signal);

            // LLM 返回后再次确认未被取消（防止返回前极短时间内点击重生成）
            if (_signal.aborted) {
                console.log('[EventRunner] 已被取消（LLM 返回后检测），放弃写入');
                _running = false; _abortController = null; return;
            }

            var rawContent = apiResult && apiResult.content ? apiResult.content : '';
            console.groupCollapsed('[EventRunner] ══ 收到事件抽取回复 ══');
            console.log('[EventRunner] usage:', apiResult && apiResult.usage);
            console.log('[EventRunner] 原始回复 (' + rawContent.length + ' chars):\n' + rawContent);
            console.groupEnd();

            var parsed = _parseEventJson(rawContent);
            if (!parsed) {
                throw new Error('Phân tích JSON sự kiện thất bại (độ dài=' + rawContent.length + ')');
            }

            var rawEvents = Array.isArray(parsed.events) ? parsed.events : [];

            // ⑥ 局部序号 → total index 映射（映射失败的事件 uiStart/uiEnd=null，仍可召回但不挂 L0）
            var mapped = [];
            for (var e = 0; e < rawEvents.length; e++) {
                var rev = rawEvents[e];
                if (!rev) continue;
                var locStart = parseInt(rev.uiStart, 10);
                var locEnd = parseInt(rev.uiEnd, 10);
                var totalStart = (!isNaN(locStart) && locStart >= 1 && locStart <= localToTotal.length) ? localToTotal[locStart - 1] : null;
                var totalEnd = (!isNaN(locEnd) && locEnd >= 1 && locEnd <= localToTotal.length) ? localToTotal[locEnd - 1] : null;
                if (totalStart != null && totalEnd != null && totalStart > totalEnd) {
                    var tmp = totalStart; totalStart = totalEnd; totalEnd = tmp;
                }
                // 事件 week：取结尾楼层所在游戏周（用于召回阈值/展示）
                var wkIdx = (totalEnd != null) ? totalEnd : (totalStart != null ? totalStart : windowEnd);
                // ① 直接取 uiConv[wkIdx].week
                var wk = (uiConv[wkIdx] && typeof uiConv[wkIdx].week === 'number' && uiConv[wkIdx].week > 0)
                    ? uiConv[wkIdx].week : 0;
                // ② 老存档缺 week 字段：向前找最近一条 user 消息，解析 content 中的"第Y年第M月第W周"
                if (wk === 0) {
                    for (var _wki = wkIdx; _wki >= windowStart && wk === 0; _wki--) {
                        if (uiConv[_wki] && uiConv[_wki].role === 'user') {
                            wk = _parseWeekFromContent(uiConv[_wki].content);
                        }
                    }
                }
                // ③ 都找不到则留 0（近期过滤会以 uiEnd 位置兜底）

                mapped.push({
                    id: (rev.id && /^evt-/.test(rev.id)) ? rev.id : ('evt-' + (nextEventId + mapped.length)),
                    title: rev.title || '',
                    timeLabel: rev.timeLabel || '',
                    description: rev.description || '',
                    uiStart: totalStart,
                    uiEnd: totalEnd,
                    week: wk,
                    keywords: Array.isArray(rev.keywords) ? rev.keywords : [],
                    npc: Array.isArray(rev.npc) ? rev.npc : [],
                    location: rev.location || '',
                    causedBy: Array.isArray(rev.causedBy) ? rev.causedBy : [],
                    source: 'runEventSum',
                    createdAt: Date.now()
                });
            }

            // ⑦ 分支处理（§4.5）：决定 commit 集合、watermark、step
            var validEvents = mapped.filter(function(x) { return typeof x.uiStart === 'number' && typeof x.uiEnd === 'number'; });
            var invalidEvents = mapped.filter(function(x) { return !(typeof x.uiStart === 'number' && typeof x.uiEnd === 'number'); });

            var committed = [];
            var newWatermark = watermark;
            var newStep = step;
            var branch = '';

            if (mapped.length === 0) {
                // 0 条事件：纯过场水 → 推进到 windowEnd，step 归位（归位到用户配置的基线，不是硬编码默认值）
                newWatermark = windowEnd;
                newStep = _getBaseStep();
                branch = '0事件→watermark=windowEnd';
            } else if (validEvents.length === 0) {
                // 全部映射失败：无法判定边界 → 全部入库、推进 windowEnd 避免停滞
                committed = invalidEvents;
                newWatermark = windowEnd;
                newStep = _getBaseStep();
                branch = '全部映射失败→全入库,watermark=windowEnd';
            } else {
                var maxUiEnd = -Infinity;
                for (var v = 0; v < validEvents.length; v++) if (validEvents[v].uiEnd > maxUiEnd) maxUiEnd = validEvents[v].uiEnd;
                // 待缓提集合 D = { uiEnd >= lastAsstIdx } ∪ { uiEnd 最大 }
                var inD = {};
                for (var d2 = 0; d2 < validEvents.length; d2++) {
                    var ve = validEvents[d2];
                    if (ve.uiEnd >= lastAsstIdx || ve.uiEnd === maxUiEnd) inD[ve.id] = true;
                }
                var committedValid = validEvents.filter(function(x) { return !inD[x.id]; });
                committed = committedValid.concat(invalidEvents);

                if (committed.length === 0) {
                    // ≥1 产出但 0 入库（全在 D 里）：卡长场景 → step+=10，watermark 不动
                    newStep = step + STEP_INCREMENT;
                    newWatermark = watermark;
                    branch = '产出全缓提→step+=' + STEP_INCREMENT + ',watermark不动';
                } else {
                    // ≥1 入库：watermark = D 里最小 uiStart，step 归位（归位到用户配置的基线）
                    var minDStart = Infinity;
                    for (var d3 = 0; d3 < validEvents.length; d3++) {
                        if (inD[validEvents[d3].id] && validEvents[d3].uiStart < minDStart) minDStart = validEvents[d3].uiStart;
                    }
                    newWatermark = (minDStart === Infinity) ? windowEnd : minDStart;
                    newStep = _getBaseStep();
                    branch = '正常入库→watermark=D最小uiStart(' + newWatermark + ')';
                }
            }

            // ⑧ 校验 + 入库 + 向量化
            if (committed.length > 0) {
                var existingIds = {};
                var allHistory = eventHistoryService.getAll();
                for (var h = 0; h < allHistory.length; h++) existingIds[allHistory[h].id] = true;
                _validateCausation(committed, existingIds);

                // 写 eventHistory
                eventHistoryService.appendEvents(committed);

                // 逐条向量化 → wevt_<id> + addToCacheL2（仅 embedding 开启时）
                if (typeof embeddingService !== 'undefined' && embeddingService.isEnabled && embeddingService.isEnabled()) {
                    await _vectorizeEvents(committed, _signal);
                }

                // 应用批次级增量（弧光/事实/别名）
                var _newMeta1 = eventHistoryService.applyMetaUpdates({
                    arcUpdates: Array.isArray(parsed.arcUpdates) ? parsed.arcUpdates : [],
                    factUpdates: Array.isArray(parsed.factUpdates) ? parsed.factUpdates : [],
                    aliasUpdates: Array.isArray(parsed.aliasUpdates) ? parsed.aliasUpdates : []
                }, windowEnd);
                if (typeof memoryRecall !== 'undefined' && memoryRecall._refreshAliasMap) {
                    memoryRecall._refreshAliasMap(_newMeta1);
                }
            } else if (mapped.length === 0) {
                // 纯过场：若 LLM 仍吐了弧光/事实变化，也应用（少见但无害）
                var _newMeta2 = eventHistoryService.applyMetaUpdates({
                    arcUpdates: Array.isArray(parsed.arcUpdates) ? parsed.arcUpdates : [],
                    factUpdates: Array.isArray(parsed.factUpdates) ? parsed.factUpdates : [],
                    aliasUpdates: Array.isArray(parsed.aliasUpdates) ? parsed.aliasUpdates : []
                }, windowEnd);
                if (typeof memoryRecall !== 'undefined' && memoryRecall._refreshAliasMap) {
                    memoryRecall._refreshAliasMap(_newMeta2);
                }
            }
            // 注意：branch=「产出全缓提」时不应用 meta（下一轮重读会重新吐出），避免半截场景过早落状态

            // 写回 watermark / step
            storageService.saveEventWatermark(newWatermark);
            storageService.saveEventStep(newStep);
            // 成功：清零连续失败计数
            _failKey = null; _failCount = 0;

            console.log('[EventRunner] ✓ 完成: ' + branch
                + ' | 产出 ' + mapped.length + ' 入库 ' + committed.length
                + ' | watermark ' + watermark + '→' + newWatermark
                + ' | step ' + step + '→' + newStep);

        } catch (e) {
            _abortController = null;
            if (e.name === 'AbortError' || (_signal && _signal.aborted)) {
                console.log('[EventRunner] 已被主动取消，不重试');
                _running = false;
                return;
            }
            console.warn('[EventRunner] ✗ 抽取失败，' + _retryDelay + 'ms 后重试:', e.message);
            // 同一请求（同 watermark+uiConv 长度，即同一待处理窗口）连续失败计数：key 相同累加，窗口变了则重置
            var reqKey = watermark + ':' + uiConv.length;
            if (_failKey === reqKey) { _failCount++; } else { _failKey = reqKey; _failCount = 1; }
            if (_failCount >= _FAIL_LIMIT) {
                console.warn('[EventRunner] 同一请求连续失败 ' + _failCount + ' 次，停止重试并自动关闭「事件总结」开关');
                _failKey = null; _failCount = 0;
                if (typeof autoDisableSummarySwitch === 'function') autoDisableSummarySwitch('event', e.message, _FAIL_LIMIT);
                _running = false;
                return; // 不再安排重试（开关已关，maybeSchedule 守卫也会拦截）
            }
            setTimeout(function() {
                _running = false;
                if (_shouldTrigger()) maybeSchedule();
            }, _retryDelay);
            return;
        }

        _running = false;
        _abortController = null;
        _afterRun();
    }

    /**
     * 跑完收尾：若 _pending 或仍满足触发条件，补跑一次
     */
    function _afterRun() {
        if (_pending || _shouldTrigger()) {
            _pending = false;
            maybeSchedule();
        }
    }

    /**
     * 从 user 消息 content 中解析累计周数。
     * 格式：第Y年第M月第W周（与 game-helpers.js calculateSeason 同一套换算）
     * @returns {number} 累计 week，解析失败返回 0
     */
    function _parseWeekFromContent(content) {
        if (!content) return 0;
        var m = String(content).match(/第(\d+)年第(\d+)月第(\d+)周/);
        if (!m) {
            m = String(content).match(/Năm\s*(\d+)\s*Tháng\s*(\d+)\s*Tuần\s*(\d+)/i);
        }
        if (!m) return 0;
        var y = parseInt(m[1], 10);
        var mo = parseInt(m[2], 10);
        var w = parseInt(m[3], 10);
        if (isNaN(y) || isNaN(mo) || isNaN(w)) return 0;
        return (y - 1) * 48 + (mo - 1) * 4 + w;
    }

    /**
     * 逐条向量化事件，写 wevt_<id> + 加入 L2 缓存（单条失败不阻断其余）
     */
    async function _vectorizeEvents(events, signal) {
        var fp = embeddingService.getFingerprint ? embeddingService.getFingerprint() : '';
        var _successCount = 0;
        for (var i = 0; i < events.length; i++) {
            if (signal && signal.aborted) {
                console.log('[EventRunner] 向量化中检测到取消，停止');
                return;
            }
            var ev = events[i];
            var text = eventHistoryService.buildEventEmbedText(ev);
            try {
                var vecs = await embeddingService.embed([text]);
                if (signal && signal.aborted) return;
                var vec = vecs && vecs[0] ? vecs[0] : null;
                if (!vec) { console.warn('[EventRunner] 事件 ' + ev.id + ' 向量为空，跳过'); continue; }
                var meta = { text: text, week: ev.week || 0, fingerprint: fp, createdAt: ev.createdAt || Date.now() };
                storageService.saveL2Embedding(ev.id, vec, meta);
                if (memoryRecall.addToCacheL2) {
                    memoryRecall.addToCacheL2({ id: ev.id, vector: vec, text: text, week: ev.week || 0, fingerprint: fp, createdAt: meta.createdAt, keywords: ev.keywords, npc: ev.npc, location: ev.location });
                }
                _successCount++;
            } catch (err) {
                console.warn('[EventRunner] 事件 ' + ev.id + ' 向量化失败（下一轮 _syncL2 自愈）:', err.message);
            }
        }
        if (events.length > 0) console.log('[EventRunner] 向量化完成 ' + _successCount + '/' + events.length + ' 条');
    }

    /**
     * 组装 msg3 素材内容（assistant 位）：带局部序号的对话原文。
     * 原文作为此前已经存在的对话记录放在 assistant 位，msg4 只承载任务参数与输出要求。
     */
    function _buildMaterialContent(numberedLines) {
        return '【Nguyên văn đối thoại (trước mỗi lượt đã đánh số thứ tự cục bộ #n để điền uiStart/uiEnd)】\n\n' + numberedLines.join('\n\n');
    }

    /**
     * 组装 msg4 任务内容（user 位）：任务句 + 回灌事件 + 全局基线 + 起始事件号 + 提醒。
     */
    function _buildTaskContent(recentEvents, metaBaseline, nextEventId) {
        var parts = [];
        parts.push('【Nhiệm vụ】Hãy bóc tách nguyên văn đối thoại trên thành các sự kiện cốt truyện có cấu trúc bằng tiếng Việt, đồng thời duy trì hồ quang nhân vật và dữ kiện thế giới, xuất một JSON duy nhất được bọc trong thẻ <EVENT> và </EVENT> theo quy chuẩn hệ thống.');
        parts.push('');

        if (recentEvents && recentEvents.length > 0) {
            parts.push('【Sự kiện đã ghi nhận (không xuất lặp lại, có thể dùng làm tham chiếu cho causedBy)】');
            for (var i = 0; i < recentEvents.length; i++) {
                var re = recentEvents[i];
                parts.push(re.id + ' [' + (re.timeLabel || '') + '] ' + (re.description || ''));
            }
            parts.push('');
        }

        if (metaBaseline && metaBaseline.trim()) {
            parts.push('【Cơ sở toàn cục (chỉ xuất hồ quang và dữ kiện thực sự mới/thay đổi, mục không đổi đừng lặp lại)】');
            parts.push(metaBaseline);
            parts.push('');
        }

        parts.push('【Mã sự kiện khởi đầu】events[0].id của đợt này bắt đầu từ evt-' + nextEventId + ' và tăng dần +1.');
        parts.push('【Lưu ý】Trước hết tự kiểm tra ranh giới và mục mới trong mindful_prelude, rồi xuất events/arcUpdates/factUpdates bằng tiếng Việt; mỗi sự kiện bắt buộc có 3~6 keywords; không có hồ quang/dữ kiện mới thì để []. Dùng thẻ <EVENT> và </EVENT> bọc trọn bộ JSON đầu ra.');

        return parts.join('\n');
    }

    return {
        maybeSchedule: maybeSchedule,
        resumeOnLoad: resumeOnLoad,
        isRunning: isRunning,
        cancel: cancel,
        runEventSum: runEventSum
    };
})();
