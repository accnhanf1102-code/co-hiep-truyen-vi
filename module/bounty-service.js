/**
 * bounty-service.js - 悬赏任务系统（仅 index 独立前端链路）
 *
 * 在议事厅生成悬赏通缉令，接取后在大地图对应地点触发定向战斗，
 * 根据战斗结果获得声望和赏金奖励。
 *
 * 依赖：apiService, gameData/activeBounty（game-state.js）, showModal/showConfirmModal（game-ui.js）
 */

var bountyService = (function() {

    var _currentBountyList = [];  // 本次生成的任务列表，不持久化
    var _generating = false;

    var BOUNTY_LOCATIONS = ['高昌', '沙州', '龟兹', '伊州', '哈密绿洲', '月牙泉'];  // 兜底列表：声望数据缺失时使用

    // 悬赏地点排除清单：声望达标也不入池。天山派外堡是自家庇护所（情报文案自称"绝对安全可靠"），刷通缉犯既出戏又与文案矛盾
    var BOUNTY_LOCATION_EXCLUDE = ['天山派外堡'];

    var BOUNTY_REPUTATION_REQUIRED = 20;  // 功能解锁门槛：声望 > 20 才开放悬赏

    // 地点声望门槛（低于此值无法前往），与 world_map.html 的 locationReputationThreshold 保持一致
    var LOCATION_REPUTATION_THRESHOLD = {
        '天山派外堡': 0,
        '博格达峰': 200,
        '伊州': 10,
        '哈密绿洲': 30,
        '高昌': 90,
        '迪坎儿村': 20,
        '大沙海': 100,
        '博斯坦村': 20,
        '沙州': 110,
        '瓜州': 130,
        '龟兹': 80,
        '崆峒派': 60,
        '昆仑派': 70,
        '拜火教总坛': 150,
        '白驼山': 120,
        '月牙泉': 40,
        '千佛洞': 50
    };

    // 根据玩家当前声望动态计算可前往地点；声望缺失时回退兜底列表
    function _getAvailableBountyLocations() {
        var rep = (typeof playerStats !== 'undefined' && playerStats && typeof playerStats.声望 === 'number') ? playerStats.声望 : null;
        if (rep === null) return BOUNTY_LOCATIONS;
        var list = Object.keys(LOCATION_REPUTATION_THRESHOLD).filter(function(name) {
            return rep >= LOCATION_REPUTATION_THRESHOLD[name] && BOUNTY_LOCATION_EXCLUDE.indexOf(name) === -1;
        });
        return list.length >= 3 ? list : BOUNTY_LOCATIONS;
    }

    // 声望门槛判定：> BOUNTY_REPUTATION_REQUIRED 解锁；声望数据缺失按未解锁处理
    function _bountyUnlocked() {
        var rep = (typeof playerStats !== 'undefined' && playerStats && typeof playerStats.声望 === 'number') ? playerStats.声望 : 0;
        return rep > BOUNTY_REPUTATION_REQUIRED;
    }

    var BOUNTY_SYSTEM_PROMPT =
        'Ngươi là bảng cáo thị treo thưởng tại «Nghị Sự Sảnh Phái Thiên Sơn» trong trò chơi kiếm hiệp «Cơ Hiệp Truyện», phụ trách soạn bảng văn truy nã tội phạm.\n\n' +
        'Bối cảnh thế giới quan (đầu thời Bắc Tống, năm 1048 công nguyên, Tây Vực):\n' +
        '- Sân khấu câu chuyện trải dài từ đoạn đông Thiên Sơn tới hành lang Hà Tây, tuyến đường Tơ Lụa từ Cao Xương — Qua Châu vắt ngang ở giữa.\n' +
        '- Đảng Hạng Tây Hạ trỗi dậy, đã chiếm quá nửa Hà Tây; Cầm Sinh Quân chuyên bắt dân Hán làm nô lệ, lấy Qua Châu làm sào huyệt, rình rập Tây Vực; Ngụy quân họ Lữ cát cứ Sa Châu, soán quyền tự lập, dựa dẫm Tây Hạ, vơ vét tàn bạo; Hồi Hột giữ Cao Xương, nắm giữ giao thương Con Đường Tơ Lụa, trung lập tự bảo, lúc chiến lúc hòa với Đảng Hạng; Triều Tống cách xa Ngọc Môn Quan, lực bất tòng tâm.\n' +
        '- Phái Thiên Sơn là truyền nhân chính thống của Quy Nghĩa Quân, lấy tôn chỉ "Hộ dân an bang, trừ gian diệt bạo", âm thầm tổ chức nghĩa quân chống lại họ Lữ và Đảng Hạng, che chở lưu dân. Trong phái trên dưới hòa mục đoàn kết, đệ tử đều là người trung lương. Bảng treo thưởng này do Phái Thiên Sơn tự phát niêm yết nhằm bảo vệ bách tính và tuyến thương lộ còn sót lại, là nghĩa cử môn phái chứ không phải công văn truy nã của quan phủ.\n' +
        '- Phái Không Động, Phái Côn Luân đều là danh môn chính phái Tây Vực, đồng tâm thủ vọng tương trợ cùng Phái Thiên Sơn, chung vai bảo vệ bách tính.\n' +
        '- Bạch Đà Sơn lấy việc buôn bán nô lệ làm kế sinh nhai, Bái Hỏa Giáo dùng tà thuật mê hoặc chúng sinh; cả hai đều là tà phái Tây Vực, đối địch với Phái Thiên Sơn và các phái chính đạo.\n' +
        '- Kẻ làm ác có thể là tàn binh lưu manh của Cầm Sinh Quân Tây Hạ, nanh vuốt ngụy quân họ Lữ, gian tế thám tử do phe địch phái tới; hoặc ác đồ buôn nô của Bạch Đà Sơn, yêu nhân Bái Hỏa Giáo; hoặc sa phỉ mã tặc cướp bóc trên đường Tơ Lụa, kẻ lừa đảo đạo chích trà trộn thương đội; cũng có thể là nghịch đồ phản bội sư môn từ các phái bằng hữu như Không Động, Côn Luân trốn ra ngoài gây họa.\n' +
        '- Hồi Hột giữ thế trung lập, không địch không bạn; thành Cao Xương dưới quyền cai trị của họ thương nhân tấp nập, tam giáo cửu lưu tụ hội, cũng có kẻ bất lương ẩn náu trong đó.\n\n' +
        'Yêu cầu khởi tạo:\n' +
        '- Toàn bộ tên/xước hiệu và mô tả tội trạng bắt buộc viết bằng tiếng Việt (văn phong kiếm hiệp Hán-Việt).\n' +
        '- Tên người / xước hiệu phải đậm khí chất giang hồ, xước hiệu có thể đặt theo đặc điểm ngoại hình, binh khí sử dụng, tác phong hành sự..., 3 người mang phong cách khác nhau.\n' +
        '- Mô tả tội trạng ngắn gọn, giàu hình ảnh, không quá 50 chữ tiếng Việt.\n' +
        '- Tính chất tội trạng của 3 người phải phân biệt rõ rệt, xen kẽ các hướng như cướp của, hại mạng, phản môn, trộm bảo vật..., tránh trùng lặp.\n' +
        '- Lai lịch và tội trạng kẻ địch phải ăn khớp với thế giới quan trên, có thể gắn với các thế lực hoặc phong vật đường Tơ Lụa; nghiêm cấm xuất hiện yếu tố hiện đại, hệ thống nha môn quan phủ (hải bộ văn thư, bộ khoái, Lục Phiến Môn...) hay triều đại, thế lực không liên quan tới thiết lập này.\n' +
        '- Mục tiêu treo thưởng tuyệt đối không được là đệ tử Phái Thiên Sơn hoặc kẻ phản bội Phái Thiên Sơn (bổn phái đoàn kết, không có phản đồ); nếu liên quan tới tội "phản môn", phản đồ chỉ có thể xuất thân từ các môn phái bằng hữu như Phái Không Động, Phái Côn Luân.\n' +
        'Xuất đúng định dạng JSON và dùng cặp thẻ <BOUNTY> và </BOUNTY> bọc trọn vẹn toàn bộ đối tượng JSON, ngoài thẻ và đối tượng JSON ra không xuất thêm bất kỳ chữ nào khác.';

    // =========================================================================
    // API 调用（按 apiService.getConfig().streamMode 动态选择流式/非流式，同 summary-runner.js）
    // =========================================================================
    function _sendForBounty(messages) {
        var streamMode = (apiService.getConfigFor ? apiService.getConfigFor('bounty') : apiService.getConfig()).streamMode || 'stream';
        if (streamMode !== 'stream') {
            return apiService.sendMessages(messages, { maxOutputTokens: null, task: 'bounty' });
        }
        return new Promise(function(resolve, reject) {
            apiService.sendMessagesStream(messages, {
                onToken: function() {},
                onThinking: function() {},
                onComplete: function(fullText, usage) { resolve({ content: fullText, usage: usage }); },
                onError: function(err) { reject(err); }
            }, { maxOutputTokens: null, task: 'bounty' });
        });
    }

    // 武学阶段定义（index → 点数区间 + 境界名），与 turn-based-battle-new.html 的 WUXUE_STAGE_DEFS 保持一致
    var WUXUE_STAGE_DEFS = [
        { index: 0, pointsRange: [0, 7], label: 'Chưa Từng Tập Võ' },
        { index: 1, pointsRange: [8, 11], label: 'Sơ Học Sạ Luyện' },
        { index: 2, pointsRange: [12, 14], label: 'Tiểu Hữu Sở Thành' },
        { index: 3, pointsRange: [15, 17], label: 'Dung Hội Quán Thông' },
        { index: 4, pointsRange: [18, 20], label: 'Giá Khinh Tựu Thục' },
        { index: 5, pointsRange: [21, 22], label: 'Đăng Đường Nhập Thất' },
        { index: 6, pointsRange: [23, 24], label: 'Lô Hỏa Thuần Thanh' },
        { index: 7, pointsRange: [25, 26], label: 'Nhất Đại Tông Sư' },
        { index: 8, pointsRange: [27, 28], label: 'Đăng Phong Tạo Cực' },
        { index: 9, pointsRange: [29, 30], label: 'Võ Lâm Chí Tôn' }
    ];

    // 根据玩家武学值计算悬赏敌人 level 范围 [下限, 上限]
    // 链路：武学 → calculateLevelFromWuxue(game-utils.js) 得属性点数 → 查阶段 index → [index-2, index+1]（钳制在 0-9）
    function _getBountyLevelRange() {
        var wuxue = (typeof playerStats !== 'undefined' && playerStats && typeof playerStats.武学 === 'number') ? playerStats.武学 : 0;
        var points = (typeof calculateLevelFromWuxue === 'function') ? calculateLevelFromWuxue(wuxue) : 0;
        var stageIndex = 0;
        for (var i = 0; i < WUXUE_STAGE_DEFS.length; i++) {
            var r = WUXUE_STAGE_DEFS[i].pointsRange;
            if (points >= r[0] && points <= r[1]) { stageIndex = i; break; }
        }
        return [Math.max(0, stageIndex - 2), Math.min(9, stageIndex + 1)];
    }

    // 本次悬赏的预掷参数（生成时 roll 好，解析 LLM 结果后再拼接落库）
    var _pendingBountyParams = null;

    function _rollInt(min, max) {
        return min + Math.floor(Math.random() * (max - min + 1));
    }

    // 预掷 3 个敌人的 所在地（互不重复）与 level（不完全相同），返回 [{locationName, level}]
    function _rollBountyParams() {
        var available = _getAvailableBountyLocations().slice();
        // 洗牌后取前 3 个，保证地点互不重复
        for (var i = available.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = available[i]; available[i] = available[j]; available[j] = t;
        }
        var range = _getBountyLevelRange();
        var levels = [];
        var allSame = range[0] === range[1];  // 范围只有 1 个值时无法保证"不完全相同"
        do {
            levels = [_rollInt(range[0], range[1]), _rollInt(range[0], range[1]), _rollInt(range[0], range[1])];
        } while (!allSame && levels[0] === levels[1] && levels[1] === levels[2]);
        return [0, 1, 2].map(function(k) {
            return { locationName: available[k], level: levels[k] };
        });
    }

    function _stageLabel(level) {
        var def = WUXUE_STAGE_DEFS[level];
        return def ? def.label : WUXUE_STAGE_DEFS[0].label;
    }

    function _buildUserPrompt() {
        var year = Math.floor((currentWeek - 1) / 48) + 1;
        var remaining = (currentWeek - 1) % 48;
        var month = Math.floor(remaining / 4) + 1;
        var week = remaining % 4 + 1;
        var seasonText = (typeof seasonNameMap !== 'undefined' && seasonNameMap[seasonStatus]) || 'Mùa Đông';

        var params = _rollBountyParams();
        _pendingBountyParams = params;
        var names = ['Địch nhân A', 'Địch nhân B', 'Địch nhân C'];
        var enemyLines = params.map(function(p, i) {
            var locVi = (typeof getWorldLocationLabelVI === 'function') ? getWorldLocationLabelVI(p.locationName) : p.locationName;
            return '    ' + names[i] + ':\n' +
                '      Địa điểm: ' + locVi + '\n' +
                '      Cảnh giới võ học: ' + _stageLabel(p.level);
        }).join('\n');

        return 'Bối cảnh trò chơi hiện tại: Đầu thời Bắc Tống, Tây Vực, Nghị Sự Sảnh Phái Thiên Sơn niêm yết bảng treo thưởng tuần này\n' +
            'Thông tin tham khảo:\n' +
            '  Thời gian: Năm ' + year + ' Tháng ' + month + ' Tuần ' + week + '\n' +
            '  Mùa: ' + seasonText + '\n' +
            '  Thông tin địch nhân:\n' +
            enemyLines + '\n' +
            'Yêu cầu định dạng:\n' +
            '  Dùng thẻ <BOUNTY> và </BOUNTY> bọc trọn bộ JSON theo cấu trúc sau:\n' +
            '  <BOUNTY>\n' +
            '  {"bounties":[\n' +
            '    {"enemyName":"...","description":"..."},\n' +
            '    {"enemyName":"...","description":"..."},\n' +
            '    {"enemyName":"...","description":"..."}\n' +
            '  ]}\n' +
            '  </BOUNTY>\n' +
            '  Thứ tự mảng bounties phải tương ứng 1-1 với Địch nhân A/B/C, chỉ cần xuất tên địch nhân và mô tả tội trạng bằng tiếng Việt\n' +
            'Yêu cầu nội dung:\n' +
            '  - Phong cách sát với kiếm hiệp Tây Vực đầu thời Bắc Tống (tiếng Việt Hán-Việt chuẩn)\n' +
            '  - enemyName là tên/xước hiệu của mục tiêu, phải có khí chất giang hồ; xước hiệu có thể đặt theo ngoại hình, binh khí, tác phong hành sự, 3 người phong cách khác nhau\n' +
            '  - description là mô tả tội trạng của mục tiêu, súc tích giàu hình ảnh, dưới 50 chữ; tính chất tội trạng 3 người tách biệt (cướp của, hại mạng, phản môn, trộm bảo...), sáng tạo, tránh trùng lặp\n' +
            '  - enemyName và description của từng mục tiêu phải gắn kết hợp lý với Địa điểm và Cảnh giới võ học của họ: tội trạng nên hô ứng với thế lực phong thổ nơi đó (xem thế giới quan: như Sa Châu là địa bàn ngụy quân họ Lữ, Qua Châu có Cầm Sinh Quân, Cao Xương là đô thành Hồi Hột); kẻ võ học thấp kém nên gây ác bằng lừa gạt, trộm cắp, hạ độc...; kẻ cảnh giới cao thâm phải là nhân vật chấn nhiếp một phương như trùm phỉ cự đạo, tướng lĩnh địch quân, hộ pháp trưởng lão Bạch Đà Sơn hay Bái Hỏa Giáo\n\n' +
            'Hãy dựa vào thông tin trên để khởi tạo tên và mô tả cho ba kẻ địch bằng tiếng Việt, xuất trọn bộ JSON được bọc trong thẻ <BOUNTY> và </BOUNTY>, không thêm khung mã markdown nào.';
    }

    // 先拆 <BOUNTY> XML 包裹（严格模式：没找到标签/未闭合就当失败），再解析内层 JSON（容错 markdown 围栏 + 裸双引号 + jsonrepair 兜底）
    function _parseBountyResponse(text) {
        var block = responseParser.extractXmlBlock(String(text || ''), 'BOUNTY');
        if (!block.found) throw new Error('Thiếu thẻ <BOUNTY>');
        if (!block.closed) throw new Error('Thiếu thẻ </BOUNTY>, đầu ra bị cắt cụt');
        var cleaned = block.content.replace(/```json|```/g, '').trim();
        var data;
        try {
            data = JSON.parse(cleaned);
        } catch (e) {
            // 第二层容错：修复字符串值内部的裸 ASCII 双引号
            var INNER = '[\\p{L}\\u4e00-\\u9fff\\uff00-\\uffef\\u3000-\\u303f，。、：；！？…—～]';
            var fixed = cleaned
                .replace(new RegExp('(' + INNER + ')"(' + INNER + ')', 'gu'), '$1」$2');
            try {
                data = JSON.parse(fixed);
            } catch (e2) {
                // 第三层兜底：jsonrepair 尽力修复（截断/未闭合/全角括号等结构性残缺）
                data = window.safeParseLLMJson ? window.safeParseLLMJson(cleaned, {
                    lastKeyCheck: function (d) {
                        return d && Array.isArray(d.bounties) && d.bounties.length === 3 &&
                            d.bounties.every(function (t) { return t && t.enemyName && t.description; });
                    },
                    onRepaired: function (layer) {
                        console.warn('[bounty] json repaired (layer ' + layer + '), 但是最后字段校验通过');
                    }
                }) : null;
                if (data === null) throw e2;
            }
        }
        if (!Array.isArray(data.bounties) || data.bounties.length === 0) throw new Error('Định dạng không hợp lệ');
        return data.bounties;
    }

    // 依据 level 在 ±20% 随机浮动内生成奖励（不再由 LLM 生成）
    // reputationReward = (level + 1) * 4 * [0.8~1.2]，goldReward = (level + 1) * 500 * [0.8~1.2]
    function _rollBountyRewards(level) {
        var lv = Number(level);
        if (!Number.isFinite(lv) || lv < 0) lv = 0;
        return {
            reputationReward: Math.round((lv + 1) * 4 * (0.8 + Math.random() * 0.4)),
            goldReward: Math.round((lv + 1) * 500 * (0.8 + Math.random() * 0.4))
        };
    }

    // =========================================================================
    // 弹窗渲染
    // =========================================================================
    function _escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // 本周是否已接过悬赏（额度每周1个，不随跨周累计/回补）
    function _bountyWeeklyUsed() {
        return (typeof lastBountyAcceptWeek !== 'undefined') && lastBountyAcceptWeek === currentWeek;
    }

    function _renderBountyModal() {
        var container = document.getElementById('bounty-list-container');
        var genBtn = document.getElementById('bounty-generate-btn');
        var abBtn = document.getElementById('bounty-abandon-btn');
        if (!container) return;

        var locDisplayFn = (typeof getWorldLocationLabelVI === 'function')
            ? getWorldLocationLabelVI
            : function(v) { return v; };

        if (typeof activeBounty !== 'undefined' && activeBounty) {
            container.innerHTML =
                '<div class="bounty-card bounty-card-active">' +
                    '<div class="bounty-card-tag">Đang Tiến Hành</div>' +
                    '<div class="bounty-card-title">⚔ ' + _escapeHtml(activeBounty.enemyName) + '</div>' +
                    '<div class="bounty-card-desc">' + _escapeHtml(activeBounty.description) + '</div>' +
                    '<div class="bounty-card-info">Địa điểm: ' + _escapeHtml(locDisplayFn(activeBounty.locationName)) + '　Tu vi võ học: ' + _escapeHtml(_stageLabel(activeBounty.level)) + '</div>' +
                    '<div class="bounty-card-reward">Thanh danh+' + _escapeHtml(activeBounty.reputationReward) + '　Tiền thưởng+' + _escapeHtml(activeBounty.goldReward) + '</div>' +
                '</div>';
            if (genBtn) genBtn.style.display = 'none';
            if (abBtn) abBtn.style.display = 'inline-block';
        } else if (_bountyWeeklyUsed()) {
            // 本周额度已用（成功/失败/放弃均不返还）
            container.innerHTML = '<div class="bounty-empty-tip">Tuần này đã tiếp nhận nhiệm vụ treo thưởng rồi, bất kể thành bại tuần sau hãy quay lại</div>';
            if (genBtn) genBtn.style.display = 'none';
            if (abBtn) abBtn.style.display = 'none';
        } else if (!_bountyUnlocked()) {
            // 声望未达门槛：弹窗照开但按钮置灰，提示解锁条件
            container.innerHTML = '<div class="bounty-empty-tip">Chưa có nhiệm vụ treo thưởng, Thanh danh &gt; 20 sẽ mở khóa chức năng này</div>';
            if (genBtn) { genBtn.style.display = 'inline-block'; genBtn.disabled = true; }
            if (abBtn) abBtn.style.display = 'none';
        } else {
            if (_currentBountyList.length === 0) {
                container.innerHTML = '<div class="bounty-empty-tip">Chưa có nhiệm vụ treo thưởng, nhấn "Xem Treo Thưởng" bên dưới để tạo</div>';
            } else {
                container.innerHTML = _currentBountyList.map(function(task, idx) {
                    return '<div class="bounty-card" onclick="bountyService.acceptBounty(' + idx + ')">' +
                        '<div class="bounty-card-title">⚔ ' + _escapeHtml(task.enemyName) + '</div>' +
                        '<div class="bounty-card-desc">' + _escapeHtml(task.description) + '</div>' +
                        '<div class="bounty-card-info">Địa điểm: ' + _escapeHtml(locDisplayFn(task.locationName)) + '　Tu vi võ học: ' + _escapeHtml(_stageLabel(task.level)) + '</div>' +
                        '<div class="bounty-card-reward">Thanh danh+' + _escapeHtml(task.reputationReward) + '　Tiền thưởng+' + _escapeHtml(task.goldReward) + '</div>' +
                    '</div>';
                }).join('');
            }
            if (genBtn) { genBtn.style.display = 'inline-block'; genBtn.disabled = false; }
            if (abBtn) abBtn.style.display = 'none';
        }
    }

    // =========================================================================
    // 对外暴露的函数
    // =========================================================================

    function showBountyModal() {
        var modal = document.getElementById('bounty-modal');
        if (!modal) return;
        // 搬到 body，避免受 #main-viewport 的裁剪/层级影响（同汗青集弹窗）
        if (modal.parentElement !== document.body) {
            document.body.appendChild(modal);
        }
        _renderBountyModal();
        modal.style.display = 'block';
        // 一帧后适配尺寸并绑定自动适配（tallModalIds 已含 bounty-modal，高度突破 viewport 至 container 底边）
        requestAnimationFrame(function() {
            if (typeof fitModalToViewport === 'function') fitModalToViewport(modal);
            if (typeof bindModalAutoFit === 'function') bindModalAutoFit(modal);
        });
    }

    function closeBountyModal() {
        var modal = document.getElementById('bounty-modal');
        if (!modal) return;
        modal.style.display = 'none';
        if (modal._unbindFit) modal._unbindFit();
    }

    async function generateBountyTasks() {
        if (_generating) return;
        if (_bountyWeeklyUsed()) { showModal('Tuần này đã tiếp nhận nhiệm vụ treo thưởng rồi, tuần sau hãy quay lại'); _renderBountyModal(); return; }
        if (typeof activeBounty !== 'undefined' && activeBounty) { showModal('Đã có nhiệm vụ treo thưởng đang tiến hành'); _renderBountyModal(); return; }
        if (!_bountyUnlocked()) { showModal('Chưa có nhiệm vụ treo thưởng, Thanh danh > 20 sẽ mở khóa chức năng này'); _renderBountyModal(); return; }  // 防御：绕过置灰按钮直接调用时拦截
        _generating = true;
        var genBtn = document.getElementById('bounty-generate-btn');
        var container = document.getElementById('bounty-list-container');
        if (genBtn) { genBtn.disabled = true; genBtn.textContent = 'Đang tạo...'; }
        if (container) container.innerHTML = '<div class="bounty-empty-tip">Đang tạo...</div>';

        try {
            var userPrompt = _buildUserPrompt();
            console.log('[BountyService] 预掷悬赏参数:', JSON.parse(JSON.stringify(_pendingBountyParams)));
            console.log('[BountyService] 发起悬赏请求 messages:', [
                { role: 'system', content: BOUNTY_SYSTEM_PROMPT },
                { role: 'user', content: userPrompt }
            ]);
            var messages = [
                { role: 'system', content: BOUNTY_SYSTEM_PROMPT },
                { role: 'user', content: userPrompt }
            ];
            var result = await _sendForBounty(messages);
            console.log('[BountyService] LLM 原始回复:', result.content);
            var bounties = _parseBountyResponse(result.content);
            var params = _pendingBountyParams || [];
            if (bounties.length !== params.length) throw new Error('Số lượng treo thưởng không khớp với tham số đã gieo trước');
            // LLM 只产出 enemyName/description，所在地与等级用预掷参数拼接，奖励按 level 随机生成
            bounties.forEach(function(task, i) {
                task.locationName = params[i].locationName;
                task.level = params[i].level;
                var rewards = _rollBountyRewards(task.level);
                task.reputationReward = rewards.reputationReward;
                task.goldReward = rewards.goldReward;
            });
            console.log('[BountyService] 拼接完成后的悬赏列表:', JSON.parse(JSON.stringify(bounties)));
            _currentBountyList = bounties;
            _renderBountyModal();
        } catch (e) {
            console.error('[BountyService] generateBountyTasks 失败:', e);
            _currentBountyList = [];
            _renderBountyModal();
            showModal('Khởi tạo thất bại, xin thử lại');
        } finally {
            _generating = false;
            _pendingBountyParams = null;
            if (genBtn) { genBtn.disabled = false; genBtn.textContent = 'Xem Treo Thưởng'; }
        }
    }

    function acceptBounty(idx) {
        var task = _currentBountyList[idx];
        if (!task) return;
        if (_bountyWeeklyUsed()) { showModal('Tuần này đã tiếp nhận nhiệm vụ treo thưởng rồi, tuần sau hãy quay lại'); _renderBountyModal(); return; }
        var locVi = (typeof getWorldLocationLabelVI === 'function') ? getWorldLocationLabelVI(task.locationName) : task.locationName;
        var msg = 'Xác nhận tiếp nhận treo thưởng đối với "' + _escapeHtml(task.enemyName) + '"?<br>' +
            'Địa điểm: ' + _escapeHtml(locVi) + '　Tu vi võ học: ' + _escapeHtml(_stageLabel(task.level)) + '<br>' +
            'Thanh danh+' + _escapeHtml(task.reputationReward) + '　Tiền thưởng+' + _escapeHtml(task.goldReward) + '<br>' +
            '(Mỗi tuần chỉ được nhận 1 lần, đã nhận thì bất kể thành bại tuần này không thể nhận thêm)';
        showConfirmModal('Tiếp Nhận Treo Thưởng', msg, function() {
            activeBounty = {
                enemyName: task.enemyName,
                locationName: task.locationName,
                level: task.level,
                description: task.description,
                reputationReward: task.reputationReward,
                goldReward: task.goldReward
            };
            lastBountyAcceptWeek = currentWeek;  // 记录接取周数，本周额度用尽
            console.log('[BountyService] 已接取悬赏 (第' + currentWeek + '周):', JSON.parse(JSON.stringify(activeBounty)));
            _currentBountyList = [];
            if (typeof syncGameDataFromVariables === 'function') syncGameDataFromVariables();
            if (typeof updateTaskInfoButton === 'function') updateTaskInfoButton();
            closeBountyModal();
        });
    }

    function abandonBounty(onDone) {
        if (typeof activeBounty === 'undefined' || !activeBounty) return;
        var enemyName = activeBounty.enemyName;
        showConfirmModal('Từ Bỏ Treo Thưởng', 'Xác nhận từ bỏ nhiệm vụ treo thưởng hiện tại "' + _escapeHtml(enemyName) + '"?', function() {
            activeBounty = null;
            if (typeof syncGameDataFromVariables === 'function') syncGameDataFromVariables();
            if (typeof updateTaskInfoButton === 'function') updateTaskInfoButton();
            // 任务信息面板入口传回调：只刷新该面板，不弹出议事厅悬赏榜
            if (typeof onDone === 'function') onDone();
            else showBountyModal();
        });
    }

    /**
     * 悬赏暂缓：有进行中支线（gameData.sideQuest.active）且支线地点与悬赏地点相同时，悬赏让位于支线——
     * 大地图不标 ⚔、抵达时不走悬赏缉拿流程（也就不加载悬赏提示词）。不写存档，每次下山现算：
     * 支线结束（完成/失败/放弃）或地点不再相同后自动恢复。只比地点，不看随行 NPC。
     */
    function isSuspendedBySideQuest() {
        if (typeof activeBounty === 'undefined' || !activeBounty || !activeBounty.locationName) return false;
        var sq = (typeof sideQuestService !== 'undefined' && typeof sideQuestService.getActive === 'function')
            ? sideQuestService.getActive() : null;
        if (!sq || !Array.isArray(sq.relatedLocations)) return false;
        return sq.relatedLocations.indexOf(activeBounty.locationName) !== -1;
    }

    /** 本次下山可用的悬赏地点：无悬赏或被支线暂缓时为 null */
    function getActiveLocation() {
        if (typeof activeBounty === 'undefined' || !activeBounty) return null;
        return isSuspendedBySideQuest() ? null : (activeBounty.locationName || null);
    }

    return {
        showBountyModal: showBountyModal,
        closeBountyModal: closeBountyModal,
        generateBountyTasks: generateBountyTasks,
        acceptBounty: acceptBounty,
        abandonBounty: abandonBounty,
        getStageLabel: _stageLabel,
        isSuspendedBySideQuest: isSuspendedBySideQuest,
        getActiveLocation: getActiveLocation
    };
})();

window.showBountyModal = bountyService.showBountyModal;
window.closeBountyModal = bountyService.closeBountyModal;
window.generateBountyTasks = bountyService.generateBountyTasks;
window.abandonBounty = bountyService.abandonBounty;
