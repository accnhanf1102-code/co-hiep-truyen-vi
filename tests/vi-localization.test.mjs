import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

function loadContext(files, extra = {}) {
    const ctx = {
        console,
        window: {},
        document: undefined,
        location: { protocol: 'http:' },
        ...extra
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    for (const f of files) {
        vm.runInContext(read(f), ctx, { filename: f });
    }
    return ctx;
}

test('response-parser extracts Vietnamese MAIN_TEXT, SUMMARY, and SIDE_NOTE cleanly', () => {
    const ctx = loadContext(['module/vendor/jsonrepair.min.js', 'module/json-repair-helper.js', 'module/response-parser.js']);
    const rp = ctx.responseParser;

    const taggedReply = `<thinking>Phân tích cấu trúc đoạn văn...</thinking>
<SLG_MODE>
<MAIN_TEXT>
Ánh tuyết ngoài Diễn Võ Trường hắt qua khung cửa gỗ, Đường Mộc Lê khẽ xoay chén trà trong tay.|演武场|08:15|Đường Mộc Lê:微笑|none
</MAIN_TEXT>
<SUMMARY>
Sáng sớm tại Diễn Võ Trường, Đường Mộc Lê cùng ngươi đàm luận thế cục Tây Vực.
</SUMMARY>
<SIDE_NOTE>
{
  "用户": { "位置变动": "Diễn Võ Trường" },
  "当前NPC": { "Đường Mộc Lê": { "好感变化": "Tăng", "位置变动": "Diễn Võ Trường" } },
  "剧情基调": { "基调归类": "平淡", "置信度": 0.65, "判定依据": "Đối thoại nhẹ nhàng buổi sớm" }
}
</SIDE_NOTE>
</SLG_MODE>`;

    const parsed = rp.run(taggedReply);
    assert.match(parsed.mainText, /Đường Mộc Lê khẽ xoay chén trà/);
    assert.equal(parsed.summaries.length, 1);
    assert.match(parsed.summaries[0], /Đàm luận thế cục Tây Vực/i);
    assert.equal(parsed.sideNote['用户']['位置变动'], 'Diễn Võ Trường');
    assert.equal(parsed.sideNote['当前NPC']['Đường Mộc Lê']['好感变化'], 'Tăng');

    // Fallback without <MAIN_TEXT> tags on pure Vietnamese prose
    const untaggedReply = `<SLG_MODE>Gió cát sa mạc thổi rát mặt, Hô Diên Hiển siết chặt trường côn.<SUMMARY>Hô Diên Hiển cảnh giới giữa sa mạc.</SUMMARY><SIDE_NOTE>{"用户":{"位置变动":"none"},"当前NPC":{},"剧情基调":{"基调归类":"紧张","置信度":0.6,"判定依据":"Gió cát mịt mù"}}</SIDE_NOTE>`;
    const fallback = rp.run(untaggedReply);
    assert.match(fallback.mainText, /^Gió cát sa mạc thổi rát mặt/);
    assert.equal(fallback.summaries[0], 'Hô Diên Hiển cảnh giới giữa sa mạc.');
    assert.equal(fallback.sideNote['剧情基调']['基调归类'], '紧张');
});

test('worldbook-engine matches Vietnamese action triggers and Vietnamese NPC names', () => {
    const ctx = loadContext([
        'module/prompt-data-npc.js',
        'module/prompt-data-actions.js',
        'module/worldbook-engine.js'
    ]);
    const wb = ctx.worldbookEngine;
    const actionGuide = wb.matchActionGuide('Lựa chọn hành động: Học tập tại Tàng Kinh Các');
    assert.ok(actionGuide && actionGuide.length > 20, 'Action guide should match Vietnamese trigger');
    const matchedNpcs = wb.matchNPCs('Ngươi bước tới hỏi thăm Thi Diên Niên và Đường Mộc Lê', '');
    const names = matchedNpcs.map(m => m.name);
    assert.ok(names.includes('Thi Diên Niên'), 'Should match Thi Diên Niên');
    assert.ok(names.includes('Đường Mộc Lê'), 'Should match Đường Mộc Lê');
});

test('game-config helpers resolve Vietnamese and Chinese locations, NPCs, stats, and emotions', () => {
    const ctx = loadContext(['module/game-config.js', 'module/game-utils.js']);
    assert.equal(ctx.resolveSectLocationId('Tàng Kinh Các'), 'cangjingge');
    assert.equal(ctx.resolveSectLocationId('藏经阁'), 'cangjingge');
    assert.equal(ctx.getSectLocationAssetName('Tàng Kinh Các'), '藏经阁');
    assert.equal(ctx.getSectLocationDisplayName('cangjingge'), 'Tàng Kinh Các');
    assert.equal(ctx.getNpcAssetName('Phá Trận Tử'), '破阵子');
    assert.equal(ctx.getNpcDisplayName('A'), 'Phá Trận Tử');
    assert.equal(ctx.resolveStatKey('Căn Cốt'), '根骨');
    assert.equal(ctx.getStatLabelVI('根骨'), 'Căn Cốt');
    assert.equal(ctx.matchNPC('Tiền Đường Quân'), 'Tiền Đường Quân');
    assert.equal(ctx.matchNPC('钱塘君'), 'Tiền Đường Quân');
    assert.equal(ctx.matchScene('Sa Mạc'), '沙漠');
    assert.equal(ctx.matchEmotion('Mỉm Cười'), '微笑');
});

test('item-list (183) and skill-list (16) have full Vietnamese display metadata', () => {
    const ctx = loadContext(['module/item-list.js', 'module/skill-list.js']);
    const items = vm.runInContext('item_list', ctx);
    const skills = vm.runInContext('skillList', ctx);
    const itemKeys = Object.keys(items);
    assert.equal(itemKeys.length, 183);
    for (const key of itemKeys) {
        assert.ok(typeof items[key].displayName === 'string' && items[key].displayName.trim().length > 0, `Missing displayName for ${key}`);
        assert.ok(!/[\u4e00-\u9fff]/.test(items[key].displayName), `Chinese char in displayName for ${key}`);
        assert.ok(!/[\u4e00-\u9fff]/.test(items[key]['描述']), `Chinese char in description for ${key}`);
    }
    const skillKeys = Object.keys(skills);
    assert.equal(skillKeys.length, 16);
    for (const key of skillKeys) {
        assert.ok(!/[\u4e00-\u9fff]/.test(skills[key].name), `Chinese char in skill name ${key}`);
        assert.ok(!/[\u4e00-\u9fff]/.test(skills[key].description), `Chinese char in skill desc ${key}`);
    }
});

test('special-event.js parses all 57 events with valid JSON SIDE_NOTE and 5-column pipe lines', () => {
    const ctx = loadContext(['module/special-event.js'], {
        currentWeek: 1,
        playerStats: { 武学: 0, 学识: 0, 声望: 0, 金钱: 0 },
        playerTalents: { 根骨: 25, 悟性: 25, 心性: 25, 魅力: 25 },
        npcFavorability: {},
        npcLocations: {},
        inventory: {},
        triggeredEvents: [],
        currentSpecialEvent: '',
        mapLocation: '天山派'
    });
    const events = vm.runInContext('specialEvents', ctx);
    assert.equal(events.length, 57);
    for (const ev of events) {
        assert.ok(ev.id && typeof ev.text === 'string');
        const mainMatch = ev.text.match(/<MAIN_TEXT>([\s\S]*?)<\/MAIN_TEXT>/);
        assert.ok(mainMatch, `Missing <MAIN_TEXT> in ${ev.id}`);
        const pipeLines = mainMatch[1].split('\n').map(l => l.trim()).filter(l => l.includes('|'));
        if (ev.id !== 'event_qiantangjun_invitation') {
            assert.ok(pipeLines.length > 0, `No pipe lines in ${ev.id}`);
        } else {
            assert.ok(!/[\u4e00-\u9fff]/.test(mainMatch[1]), `Leftover Chinese prose in ${ev.id}`);
        }
        for (const line of pipeLines) {
            const cols = line.split('|');
            assert.equal(cols.length, 5, `Bad pipe column count in ${ev.id}: ${line}`);
            assert.ok(!/[\u4e00-\u9fff]/.test(cols[0]), `Leftover Chinese prose before | in ${ev.id}: ${cols[0]}`);
        }
        const snMatch = ev.text.match(/<SIDE_NOTE>([\s\S]*?)<\/SIDE_NOTE>/);
        assert.ok(snMatch, `Missing <SIDE_NOTE> in ${ev.id}`);
        assert.doesNotThrow(() => JSON.parse(snMatch[1].trim()), `Invalid JSON SIDE_NOTE in ${ev.id}`);
    }
});

test('assets/sect3d current.json and manifest.json SHA-256 hashes match disk files', () => {
    const current = JSON.parse(read('assets/sect3d/current.json'));
    const manifestRel = path.join('assets/sect3d', current.manifest);
    const manifestBuf = fs.readFileSync(new URL('../' + manifestRel.replace(/\\/g, '/'), import.meta.url));
    const manifestHash = crypto.createHash('sha256').update(manifestBuf).digest('hex');
    assert.equal(manifestHash, current.manifestSha256, 'current.json manifestSha256 mismatch');
    const manifest = JSON.parse(manifestBuf.toString('utf8'));
    for (const [rel, meta] of Object.entries(manifest.files)) {
        const fileBuf = fs.readFileSync(new URL(`../assets/sect3d/${current.buildId}/${rel}`, import.meta.url));
        assert.equal(fileBuf.length, meta.bytes, `Byte size mismatch for ${rel}`);
        const fileHash = crypto.createHash('sha256').update(fileBuf).digest('hex');
        assert.equal(fileHash, meta.sha256, `SHA-256 mismatch for ${rel}`);
    }
});

test('serve.py uses ThreadingTCPServer with sufficient listen backlog (>= 64)', () => {
    const py = read('serve.py');
    assert.match(py, /class ReusableServer\(socketserver\.ThreadingTCPServer\):/);
    const qMatch = py.match(/request_queue_size\s*=\s*(\d+)/);
    assert.ok(qMatch && Number(qMatch[1]) >= 64, 'serve.py request_queue_size must be >= 64');
});

test('responseParser and GalParser parse real Vietnamese ANAL_for_JXZ + SLG_MODE response', () => {
    const rpCtx = loadContext([
        'module/vendor/jsonrepair.min.js',
        'module/json-repair-helper.js',
        'module/response-parser.js'
    ]);
    const galSrc = read('module/game-ui.js');
    const galMatch = galSrc.match(/\/\/ ==== GAL_PARSER_BEGIN ====([\s\S]*?)\/\/ ==== GAL_PARSER_END ====/);
    assert.ok(galMatch, 'GAL_PARSER_BEGIN/END markers should exist');
    const galCtx = loadContext(['module/game-config.js', 'module/game-utils.js'], {
        GameMode: 0,
        companionNPC: []
    });
    vm.runInContext(galMatch[1], galCtx, { filename: 'module/game-ui.js#GalParser' });

    const realReply = `<ANAL_for_JXZ>
Định_vị_ngữ_cảnh:
Danh_sách_NPC_hiện_diện:
- Tên: "Thi Diên Niên"
</ANAL_for_JXZ>
<SLG_MODE>
<MAIN_TEXT>
Sáng sớm đầu năm, tuyết phủ trắng xóa các bậc đá quanh Diễn Võ Trường.|演武场|08:10|none|none
Bước vào tầng một Tàng Kinh Các, thấy Thi Diên Niên ngồi chép sổ.|藏经阁|08:20|Thi Diên Niên:平静|none
Thi Diên Niên giữ chặt lấy thành nghiên mực trước khi giọt mực đen vương ra giấy.|藏经阁|09:30|Thi Diên Niên:严肃|none
Ngươi tạ lỗi rồi bước ra khỏi cánh cửa gỗ dưới trời tuyết.|藏经阁|09:40|Thi Diên Niên:平静|none
</MAIN_TEXT>
<SUMMARY>
Sáng mùa đông, Nhàn rời Diễn Võ Trường tới tầng một Tàng Kinh Các tìm sách nhập môn học tập. Thi Diên Niên kịp thời giữ nghiên mực lại, nghiêm giọng nhắc nhở quy củ giữ sách quý.
</SUMMARY>
<SIDE_NOTE>
{
"用户": {
"位置变动": "藏经阁"
},
"当前NPC": {
"Thi Diên Niên": {
"好感变化": "不变",
"位置变动": "藏经阁"
}
},
"剧情基调": {
"基调归类": "平淡",
"置信度": 0.65,
"判定依据": "Cốt truyện khắc họa buổi học không thành tại Tàng Kinh Các, nhịp điệu êm đềm thực tế."
}
}
</SIDE_NOTE>
</SLG_MODE>`;

    const parsed = rpCtx.responseParser.run(realReply);
    assert.ok(parsed.mainText.includes('Tàng Kinh Các'));
    assert.equal(parsed.summaries.length, 1);
    assert.ok(parsed.summaries[0].includes('Thi Diên Niên'));
    assert.equal(parsed.sideNote['用户']['位置变动'], '藏经阁');
    assert.equal(parsed.sideNote['当前NPC']['Thi Diên Niên']['位置变动'], '藏经阁');

    const frames = galCtx.parseSlgMainText(parsed.mainText, 0);
    assert.equal(frames.length, 4);
    assert.equal(frames[0].scene, '演武场');
    assert.equal(frames[1].npc, 'Thi Diên Niên');
    assert.equal(frames[2].emotion, '严肃');
    assert.equal(frames[3].time, '09:40');
});

test('checkAllValueRanges tolerates unknown playerStats keys safely', () => {
    const ctx = loadContext(['module/game-config.js', 'module/game-utils.js'], {
        playerTalents: { 根骨: 25, 悟性: 25, 心性: 25, 魅力: 25 },
        playerStats: { 武学: 50, 学识: 20, 声望: 10, 金钱: 500, unknownCustomKey: 99 },
        combatStats: { 攻击力: 20, 生命值: 50, 暴击率: 10, 暴击伤害: 150, 格挡: 0, 穿甲: 0, 回转: 0, 吸血: 0, 反伤: 0 },
        equipStats: {},
        playerMood: 80,
        npcFavorability: { A: 10 },
        actionPoints: 3,
        currentWeek: 1
    });
    assert.doesNotThrow(() => ctx.checkAllValueRanges());
    assert.equal(ctx.playerStats.unknownCustomKey, 99);
});

test('_createMarkdownRenderer falls back cleanly when window.markdownit is unavailable', () => {
    const uiSrc = read('module/game-ui.js');
    const fnMatch = uiSrc.match(/function _createMarkdownRenderer\(\) \{[\s\S]*?\n\}/);
    assert.ok(fnMatch, '_createMarkdownRenderer should exist in module/game-ui.js');
    const ctx = { window: {} };
    vm.createContext(ctx);
    vm.runInContext(fnMatch[0], ctx, { filename: 'module/game-ui.js#_createMarkdownRenderer' });
    const renderer = ctx._createMarkdownRenderer();
    assert.equal(typeof renderer.render, 'function');
    const html = renderer.render('Dòng 1 <script>\nDòng 2');
    assert.equal(html, '<p>Dòng 1 &lt;script&gt;<br>Dòng 2</p>');
});

test('quarters renamed to Nam Xá / Nữ Xá with backward-compatible aliases', () => {
    const ctx = loadContext(['module/game-config.js']);
    assert.equal(ctx.resolveSectLocationId('Nam Xá'), 'nandizi');
    assert.equal(ctx.resolveSectLocationId('Nữ Xá'), 'nvdizi');
    assert.equal(ctx.getSectLocationDisplayName('nandizi'), 'Nam Xá');
    assert.equal(ctx.getSectLocationDisplayName('nvdizi'), 'Nữ Xá');
    assert.equal(ctx.resolveSectLocationId('Nam Đệ Tử Phòng'), 'nandizi');
    assert.equal(ctx.resolveSectLocationId('Nữ Đệ Tử Phòng'), 'nvdizi');
});

test('no vertical-rl writing-mode remains in localized CSS/HTML plaques', () => {
    const files = [
        'module/game-styles-theme.css',
        'module/game-styles-beautify.css',
        'module/game-styles-elegant.css',
        'module/scene3d-host.css',
        'alchemy.html'
    ];
    for (const rel of files) {
        const src = read(rel);
        assert.ok(!/writing-mode\s*:\s*vertical-rl/i.test(src), `${rel} should not use writing-mode: vertical-rl`);
    }
});

test('GM1 accepts Chinese companionNPC keys with Vietnamese/Chinese frame NPCs and resolves Y Châu scenes', () => {
    const uiSrc = read('module/game-ui.js');
    const parserMatch = uiSrc.match(/\/\/ ==== GAL_PARSER_BEGIN ====([\s\S]*?)\/\/ ==== GAL_PARSER_END ====/);
    const presMatch = uiSrc.match(/\/\/ ==== GAL_PRESENTATION_BEGIN ====([\s\S]*?)\/\/ ==== GAL_PRESENTATION_END ====/);
    assert.ok(parserMatch && presMatch, 'GAL_PARSER and GAL_PRESENTATION slices must exist');

    const ctx = loadContext(['module/game-config.js', 'module/game-utils.js'], {
        GameMode: 1,
        companionNPC: ['钱塘君'],
        mapLocation: '伊州',
        dayNightStatus: 'daytime',
        seasonStatus: 'winter',
        cgContentEnabled: false
    });
    vm.runInContext(parserMatch[1], ctx, { filename: 'module/game-ui.js#GalParser' });
    vm.runInContext(presMatch[1], ctx, { filename: 'module/game-ui.js#galPresentation' });

    const sample = [
        'Phố xá Y Châu nhộn nhịp người qua lại.|街道|09:10|Tiền Đường Quân:微笑|none',
        'Tiền Đường Quân bước vào tửu quán ven đường.|Tửu quán|09:20|钱塘君:大笑|none',
        'Đoạn văn nối tiếp không thẻ.'
    ].join('\n');

    const frames = ctx.parseSlgMainText(sample, 1);
    assert.equal(frames.length, 3);
    assert.equal(frames[0].scene, '街道');
    assert.equal(frames[0].npc, 'Tiền Đường Quân');
    assert.equal(frames[1].scene, '酒肆');
    assert.equal(frames[1].npc, 'Tiền Đường Quân');
    assert.equal(frames[2].tail, true);
    assert.equal(frames[2].scene, '酒肆');

    const gp = vm.runInContext('galPresentation', ctx);
    for (const loc of ['伊州', '伊州城', 'Thành Y Châu']) {
        vm.runInContext(`mapLocation = ${JSON.stringify(loc)};`, ctx);
        assert.equal(gp.sceneUrlFor({ scene: '街道', time: '09:10' }, 1), 'img/location/scene_webp/伊州/昼/街道.webp');
        assert.equal(gp.sceneUrlFor({ scene: 'none', time: '09:10' }, 1), null);
        assert.equal(gp.defaultSlgSceneUrl('昼'), 'img/location/scene_webp/伊州/昼/街道.webp');
    }
});
