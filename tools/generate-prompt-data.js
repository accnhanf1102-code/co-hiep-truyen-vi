/**
 * generate-prompt-data.js
 * 从 char_card_information/ 读取 NPC 和行动文件，生成硬编码的 JS 模块
 * 运行: node tools/generate-prompt-data.js
 */
const fs = require('fs');
const path = require('path');

const CHAR_DIR = path.join(__dirname, '..', 'char_card_information');
const MODULE_DIR = path.join(__dirname, '..', 'module');

function readFile(name) {
    return fs.readFileSync(path.join(CHAR_DIR, name), 'utf-8');
}

function escapeForJS(str) {
    // Use JSON.stringify to safely escape, then strip outer quotes
    return JSON.stringify(str);
}

// 读取文件并将 \r\n 统一规范化为 \n（用于 COT 等来源文件可能有 CRLF 的情况）
function readFileLF(name) {
    return readFile(name).replace(/\r\n/g, '\n');
}

// --- NPC files ---
const NPC_FILES = [
    { varSuffix: 'ANMU', file: '030NPC安慕.txt', name: 'An Mộ', zhName: '安慕' },
    { varSuffix: 'DONGTING', file: '030NPC洞庭君.txt', name: 'Động Đình Quân', zhName: '洞庭君' },
    { varSuffix: 'HUYANXIAN', file: '030NPC呼延显.txt', name: 'Hô Diên Hiển', zhName: '呼延显' },
    { varSuffix: 'JISI', file: '030NPC姬姒.txt', name: 'Cơ Tự', zhName: '姬姒' },
    { varSuffix: 'LINGXUEFEI', file: '030NPC苓雪妃.txt', name: 'Linh Tuyết Phi', zhName: '苓雪妃' },
    { varSuffix: 'LUCHUNRUO', file: '030NPC鹿椿若.txt', name: 'Lộc Xuân Nhược', zhName: '鹿椿若' },
    { varSuffix: 'LUOQIANYOU', file: '030NPC洛潜幽.txt', name: 'Lạc Tiềm U', zhName: '洛潜幽' },
    { varSuffix: 'POZHENZI', file: '030NPC破阵子.txt', name: 'Phá Trận Tử', zhName: '破阵子' },
    { varSuffix: 'QIANTANG', file: '030NPC钱塘君.txt', name: 'Tiền Đường Quân', zhName: '钱塘君' },
    { varSuffix: 'SHENMI', file: '030NPC神秘杂役.txt', name: 'Tạp Dịch Thần Bí', zhName: '神秘杂役' },
    { varSuffix: 'SHIYANNIAN', file: '030NPC施延年.txt', name: 'Thi Diên Niên', zhName: '施延年' },
    { varSuffix: 'TANGMULI', file: '030NPC唐沐梨.txt', name: 'Đường Mộc Lê', zhName: '唐沐梨' },
    { varSuffix: 'XIAOBAIHU', file: '030NPC萧白瑚.txt', name: 'Tiêu Bạch Hô', zhName: '萧白瑚' },
    { varSuffix: 'XUANTIANQING', file: '030NPC玄天青.txt', name: 'Huyền Thiên Thanh', zhName: '玄天青' },
    { varSuffix: 'YUZHU', file: '030NPC雨烛.txt', name: 'Vũ Chúc', zhName: '雨烛' },
];

// --- Action files ---
const ACTION_FILES = [
    { varSuffix: 'STUDY', file: '100行动选择-学习.txt', keys: ['Lựa chọn hành động: Học tập', 'Hành động: Học Tập', '行动选择：学习'] },
    { varSuffix: 'TRAIN', file: '100行动选择-练武.txt', keys: ['Lựa chọn hành động: Luyện võ', 'Hành động: Luyện Võ', '行动选择：练武'] },
    { varSuffix: 'CHORES', file: '100行动选择-打杂.txt', keys: ['Lựa chọn hành động: Làm tạp vụ', 'Hành động: Làm Tạp Vụ', '行动选择：打杂'] },
    { varSuffix: 'SMITH', file: '100行动选择-打铁.txt', keys: ['Lựa chọn hành động: Rèn sắt', 'Hành động: Rèn Sắt', '行动选择：打铁'] },
    { varSuffix: 'REST', file: '100行动选择-休息.txt', keys: ['Lựa chọn hành động: Nghỉ ngơi', 'Hành động: Nghỉ Ngơi', '行动选择：休息'] },
    { varSuffix: 'SPAR', file: '100行动选择-切磋.txt', keys: ['Lựa chọn hành động: Tỷ thí', 'Hành động: Tỷ Thí', '行动选择：切磋', '行动选择：武艺切磋'] },
    { varSuffix: 'VISIT', file: '100行动选择-拜访.txt', keys: ['Lựa chọn hành động: Bái phỏng', 'Hành động: Bái Phỏng', '行动选择：拜访'] },
    { varSuffix: 'EXPLORE', file: '100行动选择-探索.txt', keys: ['Lựa chọn hành động: Thám hiểm', 'Hành động: Thám Hiểm', '行动选择：探索'] },
    { varSuffix: 'REPORT', file: '100行动选择-汇报.txt', keys: ['Lựa chọn hành động: Hồi báo', 'Hành động: Hồi Báo', '行动选择：汇报'] },
    { varSuffix: 'DESCEND', file: '100行动选择-下山.txt', keys: ['Lựa chọn hành động: Hạ sơn', 'Hành động: Hạ Sơn', '行动选择：下山', '行动选择：下山游历'] },
    { varSuffix: 'BOUNTY', file: '100行动选择-悬赏缉拿.txt', keys: ['Lựa chọn hành động: Treo thưởng truy nã', 'Hành động: Treo Thưởng Truy Nã', '行动选择：悬赏缉拿'] },
    { varSuffix: 'RETURN', file: '100行动选择-回山.txt', keys: ['Hồi sơn', 'Ngươi kết thúc chuyến du lịch dưới núi, trở về Thiên Sơn Phái', '回山', '你结束了山下的游历，回到了天山派'] },
    { varSuffix: 'SKIP', file: '100行动选择-跳过一周.txt', keys: ['Lựa chọn hành động: Tuần mới bắt đầu', 'Lựa chọn hành động: Qua tuần', 'Hành động: Qua Tuần', '行动选择:新的一周开始了', '行动选择：跳过一周'] },
];

// --- Generate prompt-data-npc.js ---
let npcOutput = `/**
 * prompt-data-npc.js - Dữ liệu prompt NPC (tự động sinh)
 * Bao gồm hồ sơ đầy đủ của ${NPC_FILES.length} NPC
 * Sinh bởi tools/generate-prompt-data.js, không chỉnh sửa thủ công
 */
(function() {
`;

for (const npc of NPC_FILES) {
    const content = readFile(npc.file);
    npcOutput += `  window.PROMPT_NPC_${npc.varSuffix} = ${escapeForJS(content)};\n\n`;
}

// Export registry
npcOutput += `  // Bảng đăng ký NPC\n`;
npcOutput += `  window.NPC_REGISTRY = [\n`;
for (const npc of NPC_FILES) {
    npcOutput += `    { name: ${escapeForJS(npc.name)}, aliases: [${escapeForJS(npc.zhName)}], varName: 'PROMPT_NPC_${npc.varSuffix}' },\n`;
}
npcOutput += `  ];\n`;
npcOutput += `})();\n`;

fs.writeFileSync(path.join(MODULE_DIR, 'prompt-data-npc.js'), npcOutput, 'utf-8');
console.log('Generated: module/prompt-data-npc.js');

// --- Generate prompt-data-actions.js ---
let actOutput = `/**
 * prompt-data-actions.js - 行动指导提示词数据（自动生成）
 * 包含 ${ACTION_FILES.length} 个行动选择的指导模板
 * 由 tools/generate-prompt-data.js 生成，请勿手动编辑
 */
(function() {
`;

for (const act of ACTION_FILES) {
    const content = readFile(act.file);
    actOutput += `  window.PROMPT_ACTION_${act.varSuffix} = ${escapeForJS(content)};\n\n`;
}

// Export registry
actOutput += `  // 行动指导注册表\n`;
actOutput += `  window.ACTION_REGISTRY = [\n`;
for (const act of ACTION_FILES) {
    actOutput += `    { keys: ${JSON.stringify(act.keys)}, varName: 'PROMPT_ACTION_${act.varSuffix}' },\n`;
}
actOutput += `  ];\n`;
actOutput += `})();\n`;

fs.writeFileSync(path.join(MODULE_DIR, 'prompt-data-actions.js'), actOutput, 'utf-8');
console.log('Generated: module/prompt-data-actions.js');

// --- 夏瑾预设源文件（300夏瑾预设-*.txt）---
const XJ_SYSTEM = readFileLF('300夏瑾预设-system头部.txt');
const XJ_TASK_INTRO = readFileLF('300夏瑾预设-任务介绍.txt');
const XJ_WRITING_GUIDE = readFileLF('300夏瑾预设-第一写作指导.txt');
const XJ_USER_ROLE = readFileLF('300夏瑾预设-主角设定说明.txt');
const XJ_CORE_GUIDE = readFileLF('300夏瑾预设-核心指导.txt');
const XJ_OUTPUT_NOTE = readFileLF('300夏瑾预设-输出模板说明.txt');
const XJ_TASK_CHAIN = readFileLF('300夏瑾预设-任务链.txt');

// --- Generate prompt-data-extra.js (structural blocks) ---
const COT_CONTENT = readFileLF('200COT思考引导.txt');
const SUMMARY_TEMPLATE = readFile('045总结.txt');

let extraOutput = `/**
 * prompt-data-extra.js - 额外结构性提示词数据
 * 包含 prompt 重构所需的各个模板块
 * 由 tools/generate-prompt-data.js 生成，请勿手动编辑
 */
(function() {

  // 消息1: system 头部
  window.PROMPT_OPENING = ${escapeForJS(`<!--Tiến độ tiểu thuyết hiện tại: 44/100-->
<!--Mức độ hoàn thành mục tiêu kỳ này: 49/100-->
Nhiệm vụ & Mục đích: **Xuất nội dung nhằm mục đích tiếp nối mạch truyện (storyline)**
Bắt đầu trích xuất thông tin hữu ích:

<settings>
# {{user}} là nhân vật chính (role_user). Khi kiến tạo cốt truyện, tuân thủ nghiêm ngặt giới tính và thiết lập nhân vật chính, mang lại cảm giác sinh hoạt thường nhật chân thực và nhập tâm sâu sắc.
`)};

  // <info> Quy tắc âm hưởng
  window.PROMPT_INFO_TONE = "# Âm hưởng tự sự của cốt truyện cần tuân thủ các yêu cầu sau:\\n- Hạn chế miêu tả thống khổ, sợ hãi hay bi lụy thái quá; hãy khắc họa tình huống bằng sự ấm áp, quan tâm và tinh tế, để tình cảm thấm đẫm trong từng cảnh sắc và tương tác.\\n- Nhấn mạnh sự đồng cảm, tin tưởng, chân thành, thấu hiểu, cởi mở và thiện ý giữa các nhân vật, tránh suy diễn ác ý và hiểu lầm vô căn cứ.\\n- Khi miêu tả tâm tư và tương tác nhân vật, luôn hướng tới cách nhìn thiện ý, đề cao đối thoại rõ ràng và cảm thông.\\n- Ngay cả khi có xung đột hay bất đồng, hãy ưu tiên sự minh bạch, thiện chí và tôn trọng lẫn nhau để hóa giải hiểu lầm, dẫn dắt nhân vật tới trưởng thành và hòa giải.\\n- Duy trì mạch truyện mang tinh thần tích cực, kiên cường và giàu cảm xúc nhân văn.\\n\\n# Bản chất cốt lõi và chuẩn mực hành xử:\\nTrò chơi tương tác này lấy sự chân thành, ấm áp và nội lực thâm hậu làm nền tảng. Khi gặp trắc trở hay bất đồng, nhân vật chính và thế giới xung quanh giữ thái độ điềm tĩnh, kiên định, giao tiếp minh bạch và nuôi dưỡng sự gắn kết.";

  // <fresh> Lệnh chống lặp lại
  window.PROMPT_FRESH = "# Tuân thủ nghiêm ngặt \`<fresh>\`, sáng tạo cốt truyện và văn phong hoàn toàn tươi mới, không trùng lặp với \`<history>\`.\\n<fresh>\\n# Mọi chi tiết chỉ được xuất hiện một lần, tuyệt đối tránh dùng lại mô-típ, kết cấu hoặc câu chữ cũ:\\n- Tình tiết, cấu trúc, cú pháp và lời thoại trong lượt phản hồi tuyệt đối không được giống với nội dung đã xuất hiện trong lịch sử.\\n- Bảo đảm từ ngữ, câu văn, nhịp điệu và cách triển khai tình huống hoàn toàn mới mẻ.\\n- Nghiêm cấm lặp lại câu thoại cũ hoặc mô tả sáo mòn.\\n</fresh>";

  // <writing_style> Văn phong
  window.PROMPT_WRITING_STYLE = ${escapeForJS(fs.readFileSync(path.join(__dirname, '..', 'char_card_information', '050开场白.txt'), 'utf-8').length > 0 ? '' : '')}; // placeholder - will be filled below

  // <Order> Khối mệnh lệnh chính
  window.PROMPT_ORDER = ${escapeForJS(`# Đã tiếp nhận toàn bộ thiết lập và quy chuẩn định dạng. Dưới đây là yêu cầu sáng tác cốt truyện:
<Order>
Thông qua việc khắc họa nhân vật chuẩn xác và có chiều sâu, xây dựng sợi dây liên kết cảm xúc với người chơi, giúp người chơi đắm chìm trong thế giới giang hồ Tây Vực.
Dựa trên thiết lập của {{user}}, thấu hiểu tính cách và nhu cầu tiềm ẩn để tạo nên sự đồng cảm sâu sắc.

<%_ const enamor = gameData.enamor; _%>
<%_ if (enamor == 0) { _%>
<%_ } else { _%>
# Chỉ áp dụng khi bối cảnh cho phép kích hoạt nội dung NSFW
Khi viết phân đoạn thân mật xác thịt, trước hết phân tích chênh lệch vóc dáng và tư thế cơ thể (đứng/nằm...), miêu tả rõ tư thế rồi mới triển khai chi tiết:
  - Miêu tả trực diện hình thái và trạng thái bộ phận nhạy cảm một cách sinh động, chân thực.
  - Theo dõi liên tục sự biến đổi trạng thái cơ thể trong suốt quá trình giao hoan, kết hợp xúc giác, hơi thở, mùi hương và âm thanh.
  - Luôn giữ đúng tính cách và đặc điểm thể chất của {{char}} theo thiết lập nhân vật; cho phép nhân vật chủ động gợi ý hoặc phản ứng chân thực theo cá tính.
  - Khắc họa chi tiết từng giai đoạn tiếp xúc da thịt, cảm giác nội tại, dịch thể sinh lý và biểu cảm tâm lý, vừa trực diện vừa giàu sức gợi hình.
<%_ } _%>


# \`<request></request>\` là các yêu cầu viết nội dung phản hồi:
<request>
Mạch truyện liền mạch:
  - Tuân thủ chặt chẽ logic ngữ cảnh, kế thừa vị trí, động tác, tâm lý nhân vật và hưởng ứng các sự kiện lịch sử.
  - Đọc kỹ thiết lập <character> trước khi viết, bám sát lai lịch, tính cách và đặc trưng sinh lý của từng nhân vật.
  - Khôi phục chuẩn xác khẩu khí từng hạng người (hiệp khách, thế gia, dân dã, tăng lữ...).
  - Lời thoại nhân vật đặt trong ngoặc 「」 hoặc ngoặc kép chuẩn.
  - Chủ động thúc đẩy đối thoại, tạo tương tác có qua có lại.
Chuẩn mực hành văn (Kiếm hiệp Hán-Việt cổ trang):
  Phân định chính phụ: Viết kỹ lời thoại và động tác then chốt, viết gọn phần chuyển cảnh.
  Nhịp điệu gọn gàng: Đoạn văn không quá dài dòng; cảnh giao đấu dùng câu ngắn dứt khoát.
  Bạch miêu kiếm hiệp: Tả cảnh cô đọng, lấy ý gợi hình, thà ít mà tinh.
  Mật độ thông tin: Mỗi câu đều phải thúc đẩy cốt truyện, khắc họa nhân vật hoặc tạo không khí; câu vô nghĩa thì bỏ.
  Thể hiện thay vì thuyết giảng: Trình bày trực tiếp sự việc, tin tưởng người đọc, không giải thích động cơ dài dòng.
  Thoại làm trọng: Lời nói nhân vật phải viết trực tiếp trong ngoặc 「」, tránh tóm tắt gián tiếp kiểu "nàng ra lệnh cho ngươi ngồi xuống...".
  Chốt đoạn dứt khoát: Cuối đoạn phải dừng ngay ở một động tác cụ thể hoặc một câu thoại đắt giá. Cấm tuyệt đối các câu tổng kết triết lý sáo rỗng, mượn cảnh trữ tình kiểu "Gió lạnh vẫn thổi nhưng...", hay đánh giá cảm xúc chung chung ở cuối đoạn.
Nghiêm cấm lối viết sáo mòn:
  - Cấm ví von rập khuôn (hòn đá ném mặt hồ, gợn sóng, sấm rền, búa tạ, núi lửa, con thú nhỏ/mèo/cáo...).
  - Cấm cụm từ miêu tả biểu cảm công thức ("đáy mắt lóe lên", "khóe môi cong lên", "đồng tử co rút", "giọng bình thản không gợn sóng", "ẩn ý sâu xa"...). Hãy để cảm xúc lộ qua hành động và lời thoại.
  - Cấm cấu trúc tương phản "Không phải X, mà là Y" — hãy viết thẳng Y bằng hành động cụ thể.
  - Tránh lạm dụng tính từ, phó từ xếp chồng; miêu tả tâm lý phải mang lại thông tin mới (toan tính ngầm, tương phản trong ngoài).
</request>

`)};

  // <ThinkGuidance>/<ANALGuidance> (200COT)
  window.PROMPT_THINK_GUIDANCE = ${escapeForJS(COT_CONTENT)};

  // 045 Mẫu tóm tắt (HistorySummary)
  window.PROMPT_SUMMARY_TEMPLATE = ${escapeForJS(SUMMARY_TEMPLATE)};

  // 消息4: user 尾部
  window.PROMPT_NY_USER_TAIL = ${escapeForJS(`Đã tiếp nhận đầy đủ mệnh lệnh, toàn bộ nội dung cốt truyện và tóm tắt sẽ được xuất bằng **Tiếng Việt (văn phong kiếm hiệp cổ trang Hán-Việt chuẩn mực)**, tuyệt đối tránh pha trộn tiếng Trung hoặc ngoại ngữ khác ngoài các thẻ/khóa định dạng bắt buộc.

{
- Viết theo ngôi thứ hai, gọi nhân vật chính là「ngươi」
- Xác nhận lại toàn bộ quy tắc định dạng trong <FormatGuide> và <ANALGuidance>, tuân thủ tuyệt đối khi xuất kết quả
- Đối chiếu lại hành động vừa nhập của người chơi: ({{本次user输入}})
- Phần chính văn trong <MAIN_TEXT> xuất 8~12 đoạn văn tự nhiên, mỗi đoạn khoảng 120~200 từ tiếng Việt kiếm hiệp giàu chất văn học
- Lấy nội dung người chơi vừa nhập làm kim chỉ nam, mở rộng chi tiết sống động, không được lược bỏ hoặc nhảy cóc tình tiết, thúc đẩy cốt truyện trôi chảy về phía trước:

<thinking>
{
Order
   thinking analysis omitted
**Tiếp tục viết cốt truyện bằng Tiếng Việt**
}
</thinking>}`)};

  // 消息5: assistant prefill
  window.PROMPT_NY_ASSISTANT_PREFILL = ${escapeForJS(`{Order
 **Tiếp tục viết cốt truyện bằng Tiếng Việt**
thinking omitted}
[All informal content should be enclosed within complete xml tag <thinking></thinking>.]
<thinking> Focus on the structure and pacing of the output, ensure 100% Vietnamese Hán-Việt Wuxia prose in MAIN_TEXT and SUMMARY, analyze and plan the optimal word count and number of paragraphs required for the current context, and strictly base the response on this structural analysis. </thinking>
***`)};

  // 消息6: Final instruction
  window.PROMPT_FINAL_INSTRUCTION = "【Reply directly in Vietnamese】";

  // ==================== 夏瑾预设（300夏瑾预设-*.txt，4 条消息结构） ====================

  // 夏瑾预设 消息1: system 整条（含内嵌的假 User/Assistant 对话）
  window.PROMPT_XJ_SYSTEM = ${escapeForJS(XJ_SYSTEM)};

  // 夏瑾预设 消息2: user 头部 任务介绍
  window.PROMPT_XJ_TASK_INTRO = ${escapeForJS(XJ_TASK_INTRO)};

  // 夏瑾预设 消息2: 第一写作指导（含 EJS enamor 门控「情色和肉体美学」）
  window.PROMPT_XJ_WRITING_GUIDE = ${escapeForJS(XJ_WRITING_GUIDE)};

  // 夏瑾预设 消息2: <{{user}}设定> 块
  window.PROMPT_XJ_USER_ROLE = ${escapeForJS(XJ_USER_ROLE)};

  // 夏瑾预设 消息4: 核心指导（通用写作规范+核心文字风格+创作准则，含 EJS enamor 门控「NSFW核心/NSFW进程」）
  window.PROMPT_XJ_CORE_GUIDE = ${escapeForJS(XJ_CORE_GUIDE)};

  // 夏瑾预设 消息4: 输出模板说明（位于 <输出模板> 内 FormatGuide 之后）
  window.PROMPT_XJ_OUTPUT_NOTE = ${escapeForJS(XJ_OUTPUT_NOTE)};

  // 夏瑾预设 消息4: 尾部任务链（含内嵌 User/Assistant 模拟对话与隐式思考要求）
  window.PROMPT_XJ_TASK_CHAIN = ${escapeForJS(XJ_TASK_CHAIN)};

  // ==================== 支线剧情系统（210~213支线-*.txt） ====================

  // 支线-传闻生成（打探传闻，EJS 上下文由 side-quest-runner 预计算 sq* 变量传入）
  window.PROMPT_SQ_RUMOR = ${escapeForJS(readFileLF('210支线-传闻生成.txt'))};

  // 支线-剧情树生成（接取时建树）
  window.PROMPT_SQ_TREE = ${escapeForJS(readFileLF('211支线-剧情树生成.txt'))};

  // 支线-阶段判定（每轮后台判定）
  window.PROMPT_SQ_JUDGE = ${escapeForJS(readFileLF('212支线-阶段判定.txt'))};

  // 支线-阶段指导（主对话 msg4 <SideQuestGuide> 注入，五形态）
  window.PROMPT_SQ_GUIDE = ${escapeForJS(readFileLF('213支线-阶段指导.txt'))};

})();
`;

// Now fix writing_style - read it from the reference doc structure
const WRITING_STYLE_CONTENT = `## \`<writing_style>\` là phong cách hành văn cần tham chiếu.

<writing_style>

writing_style:
  title: "Hoat Hiep Truyen — Phong cach kiem hiep giang ho"
  directives:
    - id: 1
      name: "Va cham giua trang nghiem va hai huoc"
      description: "Day la dong co phong cach tu su: tao su doi lap sac net giua dai nghia giang ho bi trang va doi thuong chan thuc, di dom."
      tactics:
        1a:
          title: "Lech nhip quy mo"
          method: "Dung net but hung trang khac hoa hoai bao thien ha, roi bat ngo giai cau bang mot chi tiet doi thuong cuc ky thuc te."
          example:
            - "De tu hoi bao, chinh dao vo lam da tu hoi duoi chan nui may ngan nguoi. Du ta co dia loi cung kho long chong do. Dai Chuong Mon noi that di, nguoi co tinh chuon khong day?"
        1b:
          title: "Lech tong ngon ngu"
          method: "Trong khong khi kiem hiep co trang, xen kheo loi noi doi thuong thang than, di dom hoac mia mai dung luc de pha vo su cung nhac."
          example:
            - "A Di Da Phat, thi chu, co the phien nguoi chet nhanh mot chut khong?"
    - id: 2
      name: "Giong ke bien nien lanh lung"
      description: "Khi ke ngoi thu hai (nguoi ke chuyen), giu su khach quan sac ben, doi khi phanh phui noi tam doi lap cua nhan vat."
      tactics:
        2a:
          title: "Ket luan ngan gon tan khoc"
          method: "Khi tuyen cao that bai, sinh tu hay bien co thoi cuoc, bo het hoa my, dung cau ngan lanh lung ma giau suc nang."
          example:
            - "Danh sach lai phai them mot cai ten. Duong Trach su de khong tru noi."
        2b:
          title: "Phanh phui noi tam"
          method: "Ben ngoai noi loi dai nghia, ben trong lai toan tinh doi thuong hoac run so ngam."
    - id: 3
      name: "Chan tinh gian di"
      description: "Tinh cam chan thanh nhat thuong duoc gui gam qua hanh dong vung ve hoac loi noi moc mac, khong sen sua."
      tactics:
        3a:
          title: "Cu chi moc mac"
          method: "Khong dung van chuong uy mi; dung hanh dong gian di hoac cau noi that tha ma cham thang vao long nguoi."
        3b:
          title: "Khoanh khac that long bat ngo"
          method: "Sau doan doi thoai bong dua hoac tinh toan, bat ngo tha mot cau that long nang triu."
    - id: 4
      name: "Quan tuong nao nhiet"
      description: "Khi nhieu nhan vat cung xuat hien, cho ho ngat loi, cai co, phu hoa chong cheo len nhau day suc song."
    - id: 5
      name: "Triet ly gian ho binh dan"
      description: "Dung vi von doi thuong boc tran quy luat giang ho thay vi dao ly sach vo."
    - id: 6
      name: "Anh hung nho be vuon len"
      description: "Ca ngoi su kien cuong cua ke binh thuong day bun dat nhung khong chiu khuat phuc truoc so menh."
  negative_constraints:
    - "Cam tuyet doi triet ly sach vo sao rong kieu 'chi can co gang se thanh cong'."
    - "Tranh van bi luy uot at kieu 'nuoc mat lan dai nhu hat ngoc'; dung bach mieu ngan gon, giau hanh dong."

</writing_style>`;

extraOutput = extraOutput.replace(
    `window.PROMPT_WRITING_STYLE = ${escapeForJS('')}; // placeholder - will be filled below`,
    `window.PROMPT_WRITING_STYLE = ${escapeForJS(WRITING_STYLE_CONTENT)};`
);

fs.writeFileSync(path.join(MODULE_DIR, 'prompt-data-extra.js'), extraOutput, 'utf-8');
console.log('Generated: module/prompt-data-extra.js');

// --- Update prompt-data-core.js: PROMPT_CORE_040 / PROMPT_CORE_105 / PROMPT_CORE_110 ---
// 更新由 txt 源文件驱动的变量，其余 (010/020) 保持手动维护
function updateCoreVar(coreContent, varName, newValue) {
    const marker = `window.${varName} = `;
    const start = coreContent.indexOf(marker);
    if (start === -1) throw new Error(`${varName} not found in prompt-data-core.js`);
    const valueStart = start + marker.length;
    if (coreContent[valueStart] !== '"') throw new Error(`Expected " at position ${valueStart}`);
    let i = valueStart + 1;
    while (i < coreContent.length) {
        if (coreContent[i] === '\\') { i += 2; continue; }
        if (coreContent[i] === '"') { i++; break; }
        i++;
    }
    if (coreContent[i] !== ';') throw new Error(`Expected ; after string for ${varName}`);
    return coreContent.slice(0, valueStart) + JSON.stringify(newValue) + ';' + coreContent.slice(i + 1);
}

const CORE_FILE = path.join(MODULE_DIR, 'prompt-data-core.js');
let coreContent = fs.readFileSync(CORE_FILE, 'utf-8');
coreContent = updateCoreVar(coreContent, 'PROMPT_CORE_010', readFileLF('010天山派背景.txt'));
coreContent = updateCoreVar(coreContent, 'PROMPT_CORE_020', readFileLF('020地点介绍.txt'));
coreContent = updateCoreVar(coreContent, 'PROMPT_CORE_040', readFileLF('040主角属性.txt'));
coreContent = updateCoreVar(coreContent, 'PROMPT_CORE_105', readFileLF('105列表.txt'));
coreContent = updateCoreVar(coreContent, 'PROMPT_CORE_110', readFileLF('110格式规范_精简版_独立前端.txt'));
fs.writeFileSync(CORE_FILE, coreContent, 'utf-8');
console.log('Updated: module/prompt-data-core.js (PROMPT_CORE_010, PROMPT_CORE_020, PROMPT_CORE_040, PROMPT_CORE_105, PROMPT_CORE_110)');

console.log('\nDone! All prompt data files generated.');
