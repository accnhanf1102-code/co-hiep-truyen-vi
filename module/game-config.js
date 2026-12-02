/**
 * game-config.js - 游戏配置文件
 * 
 * 文件概述：
 * 包含游戏的所有静态配置数据，如数值范围、NPC信息、地点名称、概率配置等。
 * 这是一个纯配置文件，不包含任何逻辑函数，其他模块会引用这些配置。
 * 
 * 主要内容：
 * - valueRanges: 各项数值的最小值和最大值范围定义
 * - locationNames: 地点ID到中文名称的映射
 * - seasonNameMap: 季节英文到中文的映射
 * - npcs: NPC基本信息（名字、描述、头像ID）
 * - npcNameToId: NPC名字到ID的映射表
 * - npcPortraits: NPC立绘图片URL映射
 * - locationBackgrounds: 地点背景图URL映射
 * - actionConfigs: 各种行动的配置（天赋加成、影响属性）
 * - npcLocationProbability: NPC在各地点出现的概率配置
 * - npcSparRewards: NPC切磋奖励配置
 * - defaultGameData: 游戏初始数据
 * - slgEmotionOptions: SLG模式表情选项列表
 * - slgCGOptions: SLG模式CG选项列表
 * - emotionSynonyms/sceneSynonyms/npcSynonyms/cgSynonyms: 模糊匹配同义词映射
 * 
 * 对外暴露的主要变量：
 * - valueRanges: 用于数值范围检查
 * - locationNames/seasonNameMap: 用于显示地点和季节中文名
 * - npcs/npcNameToId/npcPortraits: 用于NPC相关功能
 * - actionConfigs: 用于计算行动结果
 * - item_list: 由 item-list.js 提供
 * - defaultGameData: 用于初始化游戏数据
 * - slgEmotionOptions/slgCGOptions: 用于SLG模式文本解析
 * 
 * 依赖关系：
 * 无依赖，是最底层的配置文件
 */

// Tự động điều chỉnh đường dẫn tài nguyên: bản độc lập luôn dùng đường dẫn tương đối cục bộ
const _CDN_BASE = 'https://cdn.jsdelivr.net/gh/accnhanf1102-code/co-hiep-truyen-vi@main/';
const _PAGES_BASE = 'https://accnhanf1102-code.github.io/co-hiep-truyen-vi/';
function _assetUrl(path) {
    return (typeof window !== 'undefined' && window.USE_CDN) ? _CDN_BASE + path : path;
}
// Đường dẫn trang con iframe: mặc định dùng đường dẫn tương đối cục bộ
function _iframeUrl(page) {
    return (typeof window !== 'undefined' && window.USE_CDN) ? _PAGES_BASE + page : page;
}

// 数值范围定义
const valueRanges = {
    playerTalents: {
        根骨: { min: 0, max: 100 },
        悟性: { min: 0, max: 100 },
        心性: { min: 0, max: 100 },
        魅力: { min: 0, max: 100 }
    },
    playerStats: {
        武学: { min: 0, max: 300 },
        学识: { min: 0, max: 300 },
        声望: { min: 0, max: 300 },
        金钱: { min: 0, max: 999999 }
    },
    combatStats: {
        攻击力: { min: 10, max: 300 },
        生命值: { min: 25, max: 600 },
        暴击率: { min: 0, max: 100 },
        暴击伤害: { min: 0, max: 250 },
        格挡: { min: 0, max: 9999 },
        穿甲: { min: 0, max: 9999 },
        回转: { min: 0, max: 1 },
        吸血: { min: 0, max: 100 },
        反伤: { min: 0, max: 100 }
    },
    playerMood: { min: 0, max: 120 },
    npcFavorability: { min: 0, max: 100 },
    actionPoints: { min: 0, max: 3 },
    currentWeek: { min: 1, max: 9999 }
};

// 属性分档描述文案（与 char_card_information/040主角属性.txt 中 prompt 分档完全一致）
// 用于「属性查看-角色属性」界面悬浮提示展示，独立于可被用户自定义的 PROMPT_CORE_040
// max: 该档位的数值上限（不含），按顺序取第一个 value < max 的档位；最后一档 max 为 Infinity
const attributeTierDescriptions = {
    根骨: [
        { max: 11, text: 'Tay trói gà không chặt, vai chẳng gánh nổi đòn, thể lực kém xa người thường.' },
        { max: 21, text: 'Tư chất tầm thường, miễn cưỡng lo được sinh hoạt thường nhật, hễ lao động nặng nhọc đôi chút là thở dốc.' },
        { max: 31, text: 'Thể phách bình phàm, chẳng khác đa số người đời, làm tròn việc chân tay cơ bản.' },
        { max: 41, text: 'Thân thể cường tráng, khí lực hơn người thường đôi phần, đã có chút nền tảng tập võ.' },
        { max: 51, text: 'Gân cốt vững chãi, tinh lực sung mãn, ba năm tráng hán tầm thường cũng khó áp sát.' },
        { max: 61, text: 'Sức nâng vạc nặng, thể phách vượt xa người thường, là hảo thủ luyện võ trời sinh, căn cơ vững chắc.' },
        { max: 71, text: 'Xương cốt kỳ dị, thiên phú dị bẩm, là kỳ tài luyện võ vạn người có một, tu hành một ngày bằng ngàn ngày.' },
        { max: 81, text: 'Long tinh hổ mãnh, khí huyết cuồn cuộn như lò rèn, gân cốt cứng tựa tinh thiết, binh khí tầm thường khó thương.' },
        { max: 91, text: 'Kim Cang bất hoại, nhục thân cường hoành vô song, khí huyết mênh mông như giang hải.' },
        { max: Infinity, text: 'Cổ chi Ác Lai, thiên nhân chi tư, mang thần lực vô thượng, cử thủ đầu túc đủ uy thế băng sơn liệt thạch.' }
    ],
    悟性: [
        { max: 11, text: 'Ngu độn khôn lường, sức lĩnh hội cực kém, điều người thường học một lần là biết, ngươi chỉ hiểu được một hai phần.' },
        { max: 21, text: 'Tư chất bình dung, tiếp thu chậm chạp, phải bỏ công gấp bội người thường mới mong thành tựu.' },
        { max: 31, text: 'Tư chất trung bình, chẳng quá thông tuệ nhưng cũng chẳng ngu muội, cần cù bù thông minh ắt có ngày nên chuyện.' },
        { max: 41, text: 'Có chút tuệ căn, ngộ tính nhỉnh hơn người thường đôi phần, kiên trì ắt dần nhập giai cảnh.' },
        { max: 51, text: 'Khá có linh tính, sức lĩnh hội sự vật không tồi, chỉ điểm đôi câu liền nắm được chỗ then chốt.' },
        { max: 61, text: 'Băng tuyết thông minh, tư duy mẫn tiệp, biết suy một ra ba, xúc loại bàng thông, là hạt giống tốt để học đạo.' },
        { max: 71, text: 'Quá mục bất vong, trí nhớ siêu quần, lại biết suy nghĩ thấu đáo, mọi nan đề đều nhanh chóng tìm ra nút thắt.' },
        { max: 81, text: 'Thất khiếu linh lung, bất kỳ bí kíp công pháp nào xem qua vài lượt liền lĩnh ngộ tinh túy, khiến người kinh thán.' },
        { max: 91, text: 'Thiên túng kỳ tài, sở hữu nhãn lực thấu suốt và óc sáng tạo siêu phàm, có thể vô sư tự thông, khai tông lập phái.' },
        { max: Infinity, text: 'Tuệ căn thiên thành, cận hồ vu đạo, nhất pháp thông vạn pháp thông, vạn vật chí lý thế gian thảy đều động tất.' }
    ],
    心性: [
        { max: 11, text: 'Tâm chí bất kiên, cực dễ bị ngoại cảnh mê hoặc, người khác chỉ nói ba câu đã lung lay bản tâm.' },
        { max: 21, text: 'Tâm phù khí táo, hám công cầu lợi, làm việc thiếu kiên nhẫn, thường bỏ dở giữa chừng, khó thành đại khí.' },
        { max: 31, text: 'Còn giữ được mình, tuy đôi lúc dao động nhưng trước đại sự thị phi vẫn giữ vững bản tâm, không đến mức lạc lối.' },
        { max: 41, text: 'Dần thêm trầm ổn, gặp biến chẳng dễ hoảng loạn, tuy còn đôi chút do dự nhưng biết cắn răng kiên trì.' },
        { max: 51, text: 'Tâm chí kiên định, việc đã quyết liền theo đuổi đến cùng, gian nan trắc trở tầm thường chẳng thể khuất phục.' },
        { max: 61, text: 'Tâm như bàn thạch, ý chí kiên cường bất khuất, dù rơi vào tuyệt cảnh vẫn bách chiết bất nạo, tìm đường sinh cơ.' },
        { max: 71, text: 'Trầm ổn như sơn, hỉ nộ bất hình vu sắc, đối diện mọi biến cố đều giữ được bình tĩnh, ung dung ứng phó.' },
        { max: 81, text: 'Dũng mãnh tinh tiến, có đại nghị lực đại quyết tâm, dám khiêu chiến mọi điều bất khả, đạo tâm vô sở úy cụ.' },
        { max: 91, text: 'Tâm hữu minh kính, bất nhiễm trần ai, thấu rõ nhân tâm, nhìn thấu hư vọng, ngoại ma nội tà đều bất năng xâm.' },
        { max: Infinity, text: 'Đạo tâm vững chắc, vạn kiếp bất ma, trời sập đất lở trước mặt mà sắc chẳng đổi, đã đạt tới cảnh giới Thánh Nhân.' }
    ],
    魅力: [
        { max: 11, text: 'Dung mạo thô kệch, khí chất tầm thường, bước ra đường dễ khiến người né tránh, thường vô cớ bị ghét bỏ.' },
        { max: 21, text: 'Dung nhan bình thường, lẫn vào đám đông liền chẳng tìm thấy, không có nét nào khiến người ghi nhớ.' },
        { max: 31, text: 'Ngũ quan đoan chính, tuy chẳng anh tuấn nhưng nhìn thuận mắt, tạo cảm giác thật thà đáng tin.' },
        { max: 41, text: 'Mày mắt thanh tú, cử chỉ đắc thể, trong đám đông thuộc hàng dung mạo trung thượng.' },
        { max: 51, text: 'Kiếm mi tinh mục, khí vũ hiên ngang, thân tư thẳng tắp, đã là trang nam nhi tuấn lãng trong mắt người đời.' },
        { max: 61, text: 'Tuấn lãng bất phàm, diện như quan ngọc, mục nhược lãng tinh, tự mang một luồng khí chất xuất trần khiến người khuynh tâm.' },
        { max: 71, text: 'Phong độ phiên phiên, đàm thổ bất phàm, nhất cử nhất động đều tỏa ra mị lực, dễ dàng chiếm được thiện cảm của người khác.' },
        { max: 81, text: 'Ngọc thụ lâm phong, anh tư bột phát, bất luận đi tới nơi đâu cũng là tâm điểm chú mục của mọi người.' },
        { max: 91, text: 'Long chương phượng tư, thiên chất tự nhiên, phảng phất trích tiên lâm trần, khiến kẻ khác tự ti chẳng dám nhìn thẳng.' },
        { max: Infinity, text: 'Thần thái thiên thụ, phong hoa tuyệt đại, nhất ngôn nhất hành đều hợp thiên đạo, khiến vạn vật đều vì ngươi khuynh đảo.' }
    ],
    武学: [
        { max: 30, text: 'Chưa từng tập võ, quyền cước chẳng khác bách tính tầm thường, đối với chuyện giang hồ hoàn toàn mù tịt.' },
        { max: 60, text: 'Sơ học sạ luyện, hiểu đôi chút chiêu thức cơ bản và trạm trang, miễn cưỡng đối phó được một hai tên du côn.' },
        { max: 90, text: 'Tiểu hữu sở thành, ở chốn địa phương xem như một tay hảo thủ, ba năm người thường khó lại gần, có thể xếp hàng tam lưu.' },
        { max: 120, text: 'Dung hội quán thông, đã là đệ tử nhị lưu trong môn phái, xông pha giang hồ đã có sức tự bảo vệ.' },
        { max: 150, text: 'Giá khinh tựu thục, đủ sức đảm nhiệm giáo tập ở tiểu môn phái hoặc trở thành đệ tử nòng cốt của đại phái.' },
        { max: 180, text: 'Đăng đường nhập thất, đáng xưng danh túc một phương, đủ sức khai lập phân chi hoặc giữ chức hộ pháp đại phái.' },
        { max: 210, text: 'Lô hỏa thuần thanh, đã vào cảnh giới cao thủ nhất lưu, trên giang hồ khá có thanh danh, có thể độc đương nhất diện.' },
        { max: 240, text: 'Nhất đại tông sư, võ công đã đạt hóa cảnh, đủ tư cách làm trưởng lão danh môn đại phái, uy chấn nhất phương.' },
        { max: 270, text: 'Đăng phong tạo cực, đã là nhân vật đỉnh tiêm cấp chưởng môn, phóng mắt thiên hạ cũng khó tìm vài đối thủ.' },
        { max: Infinity, text: 'Võ lâm chí tôn, công tham tạo hóa, đã là truyền thuyết vô địch đương thế, được võ nhân thiên hạ cùng tôn kính.' }
    ],
    学识: [
        { max: 30, text: 'Mục bất thức đinh, một chữ cắn đôi chẳng biết, chỉ nghe hiểu tiếng lóng thôn quê, mù tịt về điển tịch.' },
        { max: 60, text: 'Trình độ tầm thường, nhận biết chữ thông dụng, đọc hiểu cáo thị, thư từ và sổ sách thường ngày.' },
        { max: 90, text: 'Tri thư đạt lý, đọc rộng thi thư, ở chốn hương lý đã là người có chữ, có thể làm thầy đồ dạy trẻ.' },
        { max: 120, text: 'Tài hoa hoành dật, kinh sử tử tập đều có đọc qua, có thể đỗ Cử nhân, nổi danh đôi chút trong văn đàn.' },
        { max: 150, text: 'Học phú ngũ xa, đã đạt trình độ Tiến sĩ cập đệ, kiến giải độc đáo, có thể bàn kinh luận đạo cùng đại nho.' },
        { max: 180, text: 'Bác cổ thông kim, chẳng những tinh thông văn sử mà còn nghiên cứu tạp học, là thượng khách của văn nhân nhã sĩ.' },
        { max: 210, text: 'Nhất đại danh nho, học vấn uyên bác, đủ sức giảng học tại Quốc Tử Giám, trước tác được văn nhân truy sùng.' },
        { max: 240, text: 'Văn đàn thái đẩu, học cứu thiên nhân, đã là bậc Đế sư, tư tưởng đủ sức ảnh hưởng quốc sách.' },
        { max: 270, text: 'Học quán cổ kim, trí tuệ siêu quần, là lãnh tụ được sĩ lâm công nhận, nhất ngôn nhất hành làm gương cho thiên hạ.' },
        { max: Infinity, text: 'Nhất đại thánh hiền, học vấn đã thành nhất gia chi ngôn, khai sáng học phái, tư tưởng lưu truyền thiên cổ.' }
    ],
    声望: [
        { max: 30, text: 'Mặc mặc vô văn, trên giang hồ chẳng ai nghe qua tên tuổi ngươi, tựa hạt cát giữa biển khơi.' },
        { max: 60, text: 'Hương lý văn danh, trong xóm giềng lân cận có chút danh tiếng, nhưng chưa vượt ra khỏi huyện thành.' },
        { max: 90, text: 'Tiểu hữu danh khí, trong phủ thành có chút thanh danh, quan phủ và bang hội bản địa đều từng nghe qua.' },
        { max: 120, text: 'Danh động nhất châu, sự tích lan truyền khắp một châu, là nhân vật giang hồ được quan phủ đặc biệt chú ý.' },
        { max: 150, text: 'Uy chấn nhất phương, tại mấy châu phủ đều là nhân vật có máu mặt, hắc bạch lưỡng đạo đều phải nể vài phần.' },
        { max: 180, text: 'Dự mãn thiên hạ, thanh danh vang khắp hai miền nam bắc, đi tới đâu cũng khiến người kính ngưỡng hoặc kiêng dè.' },
        { max: 210, text: 'Võ lâm danh túc, có địa vị cực cao trên giang hồ, là bậc tiền bối mà chưởng môn các đại phái đều phải lễ ngộ.' },
        { max: 240, text: 'Đức cao vọng trọng, bất luận chính hay tà đều kính trọng ngươi ba phần, một lời đủ dẹp yên tranh chấp giang hồ.' },
        { max: 270, text: 'Chính đạo khôi thủ hoặc nhất phương bá chủ, uy vọng đủ hiệu lệnh nửa giang hồ, là đại nhân vật trọng yếu bậc nhất.' },
        { max: Infinity, text: 'Võ lâm thần thoại, tên của ngươi chính là truyền thuyết sống, là Thái Sơn Bắc Đẩu được toàn giang hồ kính ngưỡng.' }
    ]
};


// Ánh xạ tên hiển thị tiếng Việt của địa điểm trong phái
const locationNames = {
    yanwuchang: 'Diễn Võ Trường',
    cangjingge: 'Tàng Kinh Các',
    huofang: 'Hỏa Phòng',
    houshan: 'Hậu Sơn',
    yishiting: 'Nghị Sự Sảnh',
    tiejiangpu: 'Thiết Tượng Phố',
    nandizi: 'Nam Xá',
    nvdizi: 'Nữ Xá',
    shanmen: 'Sơn Môn',
    gongtian: 'Công Điền',
    danfang: 'Đan Phòng',
    tianshanpai: 'Thiên Sơn Phái',
    none: 'none'
};

// Tên tài nguyên gốc trên ổ đĩa (dùng cho đường dẫn ảnh img/location/)
const locationAssetNames = {
    yanwuchang: '演武场',
    cangjingge: '藏经阁',
    huofang: '伙房',
    houshan: '后山',
    yishiting: '议事厅',
    tiejiangpu: '铁匠铺',
    nandizi: '男弟子房',
    nvdizi: '女弟子房',
    shanmen: '山门',
    gongtian: '公田',
    danfang: '丹房',
    tianshanpai: '天山派',
    none: 'none'
};

const seasonNameMap = {
    'spring': 'Mùa Xuân',
    'summer': 'Mùa Hạ',
    'autumn': 'Mùa Thu',
    'winter': 'Mùa Đông'
};

// Định nghĩa NPC (name: hiển thị tiếng Việt, assetName: tên thư mục/file ảnh gốc)
const npcs = {
    A: {
        name: "Phá Trận Tử",
        assetName: "破阵子",
        description: "Nam nhân tộc Hồi Hột 34 tuổi, Ngoại vụ Trưởng lão phái Thiên Sơn, Thống lĩnh Nghĩa quân Tây Vực, sư phụ của Hô Diên Hiển và Vũ Chúc.",
        avatar: "A"
    },
    B: {
        name: "Động Đình Quân",
        assetName: "洞庭君",
        description: "Nữ tử người Hán 27 tuổi (ngoại hình 14 tuổi), Hình phạt Trưởng lão phái Thiên Sơn, tỷ tỷ của Tiền Đường Quân.",
        avatar: "B"
    },
    C: {
        name: "Tiền Đường Quân",
        assetName: "钱塘君",
        description: "Nữ tử lai Đảng Hạng - Hán 19 tuổi, Nội môn đệ tử phái Thiên Sơn, muội muội của Động Đình Quân, đồ đệ cố chưởng môn Trương Thiên Nghĩa.",
        avatar: "C"
    },
    D: {
        name: "Tiêu Bạch Hô",
        assetName: "萧白瑚",
        description: "Nữ tử người Hán 14 tuổi, Ngoại môn đệ tử phái Thiên Sơn, đệ tử đời thứ tám nhỏ tuổi nhất.",
        avatar: "D"
    },
    E: {
        name: "Cơ Tự",
        assetName: "姬姒",
        description: "Nữ tử người Hán (ngoại hình 28 tuổi), Nội môn đệ tử phái Thiên Sơn, bối phận thần bí, từ Chưởng môn đến đệ tử đời tám đều gọi là sư tỷ.",
        avatar: "E"
    },
    F: {
        name: "Thi Diên Niên",
        assetName: "施延年",
        description: "Nữ tử người Hán 16 tuổi, Ngoại môn đệ tử phái Thiên Sơn, quản lý Tàng Kinh Các.",
        avatar: "F"
    },
    G: {
        name: "Hô Diên Hiển",
        assetName: "呼延显",
        description: "Nam tử người Hán 24 tuổi, Nội môn đệ tử phái Thiên Sơn, Đại sư huynh đời thứ tám, đồ đệ của Phá Trận Tử, tăng nhân đới phát tu hành.",
        avatar: "G"
    },
    H: {
        name: "Vũ Chúc",
        assetName: "雨烛",
        description: "Nữ tử tộc Phạm Diễn Na 15 tuổi, Nội môn đệ tử phái Thiên Sơn, đồ đệ của Phá Trận Tử.",
        avatar: "H"
    },
    I: {
        name: "An Mộ",
        assetName: "安慕",
        description: "Nữ tử người Hán 18 tuổi, Ngoại môn đệ tử phái Thiên Sơn, đầu bếp chính của Hỏa Phòng.",
        avatar: "I"
    },
    J: {
        name: "Đường Mộc Lê",
        assetName: "唐沐梨",
        description: "Nữ tử người Hán 20 tuổi, Đại tiểu thư Đường Môn đất Thục, Khách tọa đệ tử phái Thiên Sơn.",
        avatar: "J"
    },
    K: {
        name: "Lạc Tiềm U",
        assetName: "洛潜幽",
        description: "Nữ tử người Hán 17 tuổi, Ngoại môn đệ tử phái Thiên Sơn, phụ trách nữ công thêu thùa và tiếp đón quý khách.",
        avatar: "K"
    },
    L: {
        name: "Tạp Dịch Thần Bí",
        assetName: "神秘杂役",
        description: "Tạp dịch phái Thiên Sơn, thân hình cao lớn mập mạp, chưa từng lộ chân diện mục, danh tính và lai lịch đều là ẩn số.",
        avatar: "L"
    },
    M: {
        name: "Huyền Thiên Thanh",
        assetName: "玄天青",
        description: "Nam tử người Hán 31 tuổi, Kỳ Hoàng Trưởng lão phái Thiên Sơn, chưởng sự Đan Dược Phòng.",
        avatar: "M"
    },
    N: {
        name: "Lộc Xuân Nhược",
        assetName: "鹿椿若",
        description: "Nữ tử người Hán 17 tuổi, đệ tử phái Côn Luân, Khách tọa đệ tử phái Thiên Sơn, ký danh đệ tử của Huyền Thiên Thanh.",
        avatar: "N"
    },
    O: {
        name: "Linh Tuyết Phi",
        assetName: "苓雪妃",
        description: "Nữ tử người Hán 26 tuổi, Thị Kiếm Trưởng lão phái Thiên Sơn, đệ nhất cao thủ trong môn phái.",
        avatar: "O"
    }
};

// Ánh xạ tên NPC (hỗ trợ cả tiếng Việt lẫn tiếng Trung gốc) sang ID
const npcNameToId = {
    "Phá Trận Tử": "A", "破阵子": "A",
    "Động Đình Quân": "B", "洞庭君": "B",
    "Tiền Đường Quân": "C", "钱塘君": "C",
    "Tiêu Bạch Hô": "D", "萧白瑚": "D",
    "Cơ Tự": "E", "姬姒": "E",
    "Thi Diên Niên": "F", "施延年": "F",
    "Hô Diên Hiển": "G", "呼延显": "G",
    "Vũ Chúc": "H", "雨烛": "H",
    "An Mộ": "I", "安慕": "I",
    "Đường Mộc Lê": "J", "唐沐梨": "J",
    "Lạc Tiềm U": "K", "洛潜幽": "K",
    "Tạp Dịch Thần Bí": "L", "神秘杂役": "L",
    "Huyền Thiên Thanh": "M", "玄天青": "M",
    "Lộc Xuân Nhược": "N", "鹿椿若": "N",
    "Linh Tuyết Phi": "O", "苓雪妃": "O"
};

// NPC立绘URL映射
const npcPortraits = {
    A: _assetUrl('img/NPC/破阵子.webp'),
    B: _assetUrl('img/NPC/洞庭君.webp'),
    C: _assetUrl('img/NPC/钱塘君.webp'),
    D: _assetUrl('img/NPC/萧白瑚.webp'),
    E: _assetUrl('img/NPC/姬姒.webp'),
    F: _assetUrl('img/NPC/施延年.webp'),
    G: _assetUrl('img/NPC/呼延显.webp'),
    H: _assetUrl('img/NPC/雨烛.webp'),
    I: _assetUrl('img/NPC/安慕.webp'),
    J: _assetUrl('img/NPC/唐沐梨.webp'),
    K: _assetUrl('img/NPC/洛潜幽.webp'),
    L: _assetUrl('img/NPC/神秘杂役.webp'),
    // Z: _assetUrl('img/NPC/杂鱼1.webp'),
    M: _assetUrl('img/NPC/玄天青.webp'),
    N: _assetUrl('img/NPC/鹿椿若.webp'),
    O: _assetUrl('img/NPC/苓雪妃.webp')
};

// 地点背景图映射
const locationBackgrounds = {
    yanwuchang: _assetUrl('img/location/演武场.webp'),
    cangjingge: _assetUrl('img/location/藏经阁.webp'),
    huofang: _assetUrl('img/location/伙房.webp'),
    houshan: _assetUrl('img/location/后山.webp'),
    yishiting: _assetUrl('img/location/议事厅.webp'),
    tiejiangpu: _assetUrl('img/location/铁匠铺.webp'),
    nandizi: _assetUrl('img/location/男弟子房.webp'),
    nvdizi: _assetUrl('img/location/女弟子房.webp'),
    shanmen: _assetUrl('img/location/山门.webp'),
    tianshanpai: _assetUrl('img/location/天山派.webp')
};

// 互动配置
const actionConfigs = {
    练武: { talentBonus: '根骨', affects: '武学' },
    学习: { talentBonus: '悟性', affects: '学识' },
    打杂: { talentBonus: '根骨', affects: '金钱' },
    秘密赌场: { talentBonus: '魅力', affects: '金钱' },
    探索: { talentBonus: '悟性', affects: '金钱' },
    汇报: { talentBonus: '悟性', affects: '声望' },
    打铁: { talentBonus: '心性', affects: '金钱' },
    休息: { talentBonus: '心性', affects: '体力' },
    拜访: { talentBonus: '魅力', affects: '声望' },
    下山: { talentBonus: '心性', affects: '声望' },
    炼丹: { talentBonus: '悟性', affects: '学识' }
};

const npcSparRewards = {
    A: { type: '武学', value: 5 },      // 破阵子 - 武学+3
    B: { type: '声望', value: 5 },      // 洞庭君 - 声望+2
    C: { type: '金钱', value: 500 },    // 钱塘君 - 金钱+300
    D: { type: '武学', value: 1 },      // 萧白瑚 - 根骨+1
    E: { type: '武学', value: 3 },      // 姬姒 - 武学+5
    F: { type: '学识', value: 3 },      // 施延年 - 学识+3
    G: { type: '学识', value: 4 },      // 呼延显 - 悟性+1
    H: { type: '声望', value: 1 },      // 雨烛 - 心性+1
    I: { type: '金钱', value: 300 },    // 安慕 - 金钱+500
    J: { type: '金钱', value: 1000 },      // 唐沐梨 - 魅力+1
    K: { type: '学识', value: 2 },      // 洛潜幽 - 学识+2
    L: { type: '金钱', value: 3000 },   // 神秘杂役 - 金钱+1000
    // Z: { type: '声望', value: 1 },
    M: { type: '学识', value: 5 },      // 玄天青 - 岐黄长老，医术知识渊博
    N: { type: '学识', value: 1 },      // 鹿椿若 - 武功平平，略懂医理
    O: { type: '武学', value: 6 }       // 苓雪妃 - 第一高手，武学巅峰
};

// NPC在各地点的出现概率
const npcLocationProbability = {
    A: {  // 破阵子 - 外务长老，需要视察公田
        yanwuchang: 0.15,
        cangjingge: 0.05,
        huofang: 0.05,
        houshan: 0.15,
        yishiting: 0.20,
        tiejiangpu: 0.05,
        nandizi: 0.05,
        nvdizi: 0.00,
        shanmen: 0.05,
        gongtian: 0.10,  // 视察农业生产
        danfang: 0.00,   // 很少去丹房
        none: 0.15
    },
    B: {  // 洞庭君 - 刑罚长老，偶尔视察
        yanwuchang: 0.15,
        cangjingge: 0.10,
        huofang: 0.05,
        houshan: 0.05,
        yishiting: 0.25,
        tiejiangpu: 0.05,
        nandizi: 0.00,
        nvdizi: 0.15,
        shanmen: 0.05,
        gongtian: 0.05,  // 偶尔视察
        danfang: 0.05,   // 偶尔去丹房检查
        none: 0.05
    },
    C: {  // 钱塘君 - 活泼好动，会去公田玩
        yanwuchang: 0.15,
        cangjingge: 0.05,
        huofang: 0.05,
        houshan: 0.20,
        yishiting: 0.05,
        tiejiangpu: 0.10,
        nandizi: 0.00,
        nvdizi: 0.15,
        shanmen: 0.05,
        gongtian: 0.10,  // 去捣乱或帮忙
        danfang: 0.05,   // 好奇去看看
        none: 0.05
    },
    D: {  // 萧白瑚 - 外门弟子，需要参与劳作
        yanwuchang: 0.20,
        cangjingge: 0.05,
        huofang: 0.15,
        houshan: 0.10,
        yishiting: 0.00,
        tiejiangpu: 0.05,
        nandizi: 0.00,
        nvdizi: 0.20,
        shanmen: 0.05,
        gongtian: 0.10,  // 外门弟子劳作
        danfang: 0.05,   // 帮忙打杂
        none: 0.05
    },
    E: {  // 姬姒 - 贪吃，会去看有什么能吃的
        yanwuchang: 0.10,
        cangjingge: 0.10,
        huofang: 0.20,
        houshan: 0.15,
        yishiting: 0.05,
        tiejiangpu: 0.05,
        nandizi: 0.00,
        nvdizi: 0.15,
        shanmen: 0.05,
        gongtian: 0.05,  // 看看有什么能吃的
        danfang: 0.05,   // 对丹药有兴趣
        none: 0.05
    },
    F: {  // 施延年 - 书呆子，对丹药典籍感兴趣
        yanwuchang: 0.05,
        cangjingge: 0.40,
        huofang: 0.05,
        houshan: 0.05,
        yishiting: 0.05,
        tiejiangpu: 0.05,
        nandizi: 0.00,
        nvdizi: 0.10,
        shanmen: 0.05,
        gongtian: 0.05,  // 偶尔去透透气
        danfang: 0.10,   // 研究丹药典籍
        none: 0.05
    },
    G: {  // 呼延显 - 大师兄，可能指导劳作
        yanwuchang: 0.20,
        cangjingge: 0.10,
        huofang: 0.05,
        houshan: 0.15,
        yishiting: 0.10,
        tiejiangpu: 0.05,
        nandizi: 0.10,
        nvdizi: 0.00,
        shanmen: 0.05,
        gongtian: 0.05,  // 偶尔指导
        danfang: 0.05,   // 偶尔来看看
        none: 0.10
    },
    H: {  // 雨烛 - 活泼小天使，会去玩耍
        yanwuchang: 0.15,
        cangjingge: 0.10,
        huofang: 0.15,
        houshan: 0.15,
        yishiting: 0.05,
        tiejiangpu: 0.05,
        nandizi: 0.00,
        nvdizi: 0.15,
        shanmen: 0.05,
        gongtian: 0.10,  // 去玩耍帮忙
        danfang: 0.05,   // 好奇来看看
        none: 0.00
    },
    I: {  // 安慕 - 伙房主厨，需要新鲜食材
        yanwuchang: 0.05,
        cangjingge: 0.00,
        huofang: 0.45,
        houshan: 0.15,
        yishiting: 0.00,
        tiejiangpu: 0.05,
        nandizi: 0.00,
        nvdizi: 0.10,
        shanmen: 0.05,
        gongtian: 0.10,  // 采集食材
        danfang: 0.05,   // 取药材调味
        none: 0.00
    },
    J: {  // 唐沐梨 - 商人，对丹药生意感兴趣
        yanwuchang: 0.10,
        cangjingge: 0.05,
        huofang: 0.10,
        houshan: 0.05,
        yishiting: 0.10,
        tiejiangpu: 0.10,
        nandizi: 0.00,
        nvdizi: 0.20,
        shanmen: 0.15,
        gongtian: 0.05,  // 查看农产品商机
        danfang: 0.05,   // 查看丹药商机
        none: 0.05
    },
    K: {  // 洛潜幽 - 可能去采花装饰
        yanwuchang: 0.05,
        cangjingge: 0.10,
        huofang: 0.10,
        houshan: 0.10,
        yishiting: 0.15,
        tiejiangpu: 0.00,
        nandizi: 0.00,
        nvdizi: 0.25,
        shanmen: 0.05,
        gongtian: 0.05,  // 不需要劳作
        danfang: 0.05,   // 采集药草
        none: 0.10
    },
    L: {  // 神秘杂役 - 神秘出没
        yanwuchang: 0.02,
        cangjingge: 0.01,
        huofang: 0.01,
        houshan: 0.01,
        yishiting: 0.01,
        tiejiangpu: 0.01,
        nandizi: 0.01,
        nvdizi: 0.00,
        shanmen: 0.01,
        gongtian: 0.01,  // 偶尔在公田出现
        danfang: 0.01,   // 神秘出没
        none: 0.89
    },
    // Z: { // 新角色Z - 占位：均衡分布
    //     yanwuchang: 0.10,
    //     cangjingge: 0.10,
    //     huofang: 0.10,
    //     houshan: 0.10,
    //     yishiting: 0.10,
    //     tiejiangpu: 0.10,
    //     nandizi: 0.05,
    //     nvdizi: 0.05,
    //     shanmen: 0.10,
    //     gongtian: 0.05,
    //     danfang: 0.05,   // 均衡分布
    //     none: 0.10
    // },
    M: {  // 玄天青 - 岐黄长老，常在丹房
        yanwuchang: 0.02,
        cangjingge: 0.20,
        huofang: 0.05,
        houshan: 0.15,
        yishiting: 0.10,
        tiejiangpu: 0.00,
        nandizi: 0.05,
        nvdizi: 0.00,
        shanmen: 0.03,
        gongtian: 0.05,
        danfang: 0.30,
        none: 0.05
    },
    N: {  // 鹿椿若 - 采药迷路
        yanwuchang: 0.02,
        cangjingge: 0.05,
        huofang: 0.05,
        houshan: 0.25,
        yishiting: 0.02,
        tiejiangpu: 0.02,
        nandizi: 0.00,
        nvdizi: 0.08,
        shanmen: 0.05,
        gongtian: 0.15,
        danfang: 0.20,
        none: 0.11
    },
    O: {  // 苓雪妃 - 在公田耕种
        yanwuchang: 0.00,
        cangjingge: 0.02,
        huofang: 0.02,
        houshan: 0.15,
        yishiting: 0.05,
        tiejiangpu: 0.00,
        nandizi: 0.00,
        nvdizi: 0.10,
        shanmen: 0.02,
        gongtian: 0.35,
        danfang: 0.02,
        none: 0.27
    }
};

// 地点危险度配置
const locationDangerLevels = {
    '伊州': '中',
    '千佛洞': '低',
    '博斯坦村': '低',
    '博格达峰': '高',
    '哈密绿洲': '较低',
    '大沙海': '高',
    '天山派外堡': '低',
    '崆峒派': '低',
    '拜火教总坛': '高',
    '昆仑派': '低',
    '月牙泉': '低',
    '沙州': '高',
    '瓜州': '高',
    '白驼山': '较高',
    '迪坎儿村': '较低',
    '高昌': '较低',
    '龟兹': '较低',
    '天山派': '低'  // 添加天山派的危险度
};

// SLG模式场景同义词映射（用于模糊匹配）
const slgSceneSynonyms = {
    // 沙漠类
    '戈壁': '沙漠', '沙地': '沙漠', '荒漠': '沙漠', '旷野': '沙漠', '黄沙': '沙漠',
    // 山道类
    '山路': '山道', '小径': '山道', '小道': '山道', '崎岖': '山道', '栈道': '山道',
    // 树林类
    '林间': '树林', '森林': '树林', '密林': '树林', '竹林': '树林', '丛林': '树林', '林中': '树林',
    // 水边类
    '河边': '水边', '湖边': '水边', '溪边': '水边', '池塘': '水边', '河畔': '水边', '湖畔': '水边', '溪流': '水边',
    // 村落类
    '小镇': '村落', '村庄': '村落', '聚落': '村落', '乡村': '村落', '镇子': '村落',
    // 山洞类
    '洞穴': '山洞', '岩洞': '山洞', '石洞': '山洞', '洞窟': '山洞', '暗洞': '山洞',
    // 雪山类
    '雪峰': '雪山', '雪岭': '雪山', '雪地': '雪山', '雪原': '雪山',
    // 冰川类
    '冰原': '冰川', '冰湖': '冰川', '冰窟': '冰川', '冰洞': '冰川',
    // 绿洲类
    '绿地': '绿洲', '草地': '绿洲', '草原': '绿洲',
    // 酒肆类
    '酒楼': '酒肆', '酒馆': '酒肆', '酒家': '酒肆', '茶馆': '酒肆', '饭馆': '酒肆',
    // 客房类
    '旅店': '客房', '客栈': '客房', '旅馆': '客房', '房间': '客房', '卧室': '客房', '寝室': '客房', '厢房': '客房',
    // 商铺类
    '店铺': '商铺', '铺子': '商铺', '商店': '商铺', '杂货': '商铺',
    // 市集类
    '集市': '市集', '闹市': '市集', '街市': '市集', '夜市': '市集', '早市': '市集',
    // 废墟类
    '遗迹': '废墟', '残垣': '废墟', '废址': '废墟', '荒废': '废墟', '断壁': '废墟',
    // 寺庙类
    '佛寺': '寺庙', '道观': '寺庙', '庙宇': '寺庙', '古刹': '寺庙', '禅寺': '寺庙', '神庙': '寺庙',
    // 邪教祭坛类
    '祭坛': '邪教祭坛', '邪坛': '邪教祭坛', '血祭': '邪教祭坛',
    // 武侠门派类
    '门派': '武侠门派', '宗门': '武侠门派', '山庄': '武侠门派', '帮派': '武侠门派',
    // 宫殿类
    '大殿': '宫殿', '殿堂': '宫殿', '皇宫': '宫殿', '王宫': '宫殿', '金殿': '宫殿',
    // 庭院类
    '庭园': '庭院', '花园': '庭院', '院子': '庭院', '天井': '庭院', '后院': '庭院', '前院': '庭院',
    // 府邸类
    '府宅': '府邸', '宅院': '府邸', '豪宅': '府邸', '大宅': '府邸', '宅子': '府邸',
    // 军营类
    '兵营': '军营', '营帐': '军营', '营地': '军营', '军帐': '军营',
    // 山谷类
    '峡谷': '山谷', '幽谷': '山谷', '深谷': '山谷', '溪谷': '山谷',
    // 街道类
    '大街': '街道', '小巷': '街道', '巷子': '街道', '长街': '街道', '胡同': '街道',
    // Tiếng Việt -> Khóa tài nguyên gốc
    'Sa Mạc': '沙漠', 'sa mạc': '沙漠',
    'Sơn Đạo': '山道', 'sơn đạo': '山道', 'Đường Núi': '山道', 'đường núi': '山道',
    'Tuyết Sơn': '雪山', 'tuyết sơn': '雪山', 'Núi Tuyết': '雪山',
    'Sơn Cốc': '山谷', 'sơn cốc': '山谷', 'Thung Lũng': '山谷',
    'Băng Xuyên': '冰川', 'băng xuyên': '冰川', 'Sông Băng': '冰川',
    'Thủy Biên': '水边', 'thủy biên': '水边', 'Bờ Nước': '水边', 'Bờ Sông': '水边', 'Bờ Hồ': '水边',
    'Thụ Lâm': '树林', 'thụ lâm': '树林', 'Rừng Cây': '树林', 'Khu Rừng': '树林',
    'Ốc Đảo': '绿洲', 'ốc đảo': '绿洲', 'Lục Châu': '绿洲',
    'Thôn Lạc': '村落', 'thôn lạc': '村落', 'Làng Mạc': '村落',
    'Sơn Động': '山洞', 'sơn động': '山洞', 'Hang Động': '山洞',
    'Khách Phòng': '客房', 'khách phòng': '客房', 'Phòng Trọ': '客房', 'Khách Điếm': '客房', 'Quán Trọ': '客房', 'quán trọ': '客房',
    'Tửu Tứ': '酒肆', 'tửu tứ': '酒肆', 'Quán Rượu': '酒肆', 'Tửu Lâu': '酒肆', 'Tửu Quán': '酒肆', 'tửu quán': '酒肆', 'Quán Trà': '酒肆', 'quán trà': '酒肆',
    'Thương Phố': '商铺', 'thương phố': '商铺', 'Cửa Tiệm': '商铺', 'Thương Điếm': '商铺', 'thương điếm': '商铺',
    'Nhai Đạo': '街道', 'nhai đạo': '街道', 'Đường Phố': '街道', 'Đường Lớn': '街道', 'đường lớn': '街道', 'Cổng Thành': '街道', 'cổng thành': '街道',
    'Dục Thất': '浴室', 'dục thất': '浴室', 'Phòng Tắm': '浴室',
    'Thị Tập': '市集', 'thị tập': '市集', 'Chợ Phiên': '市集', 'Chợ Búa': '市集', 'chợ búa': '市集', 'Phố Chợ': '市集', 'phố chợ': '市集',
    'Thủy Biên': '水边', 'thủy biên': '水边', 'Bờ Nước': '水边', 'Bờ Sông': '水边', 'Bờ Hồ': '水边', 'Bờ Suối': '水边', 'bờ suối': '水边',
    'Phế Khư': '废墟', 'phế khư': '废墟', 'Phế Tích': '废墟', 'Di Tích': '废墟',
    'Tự Miếu': '寺庙', 'tự miếu': '寺庙', 'Chùa Chiền': '寺庙', 'Miếu Thờ': '寺庙',
    'Thạch Quật': '石窟', 'thạch quật': '石窟', 'Hang Đá': '石窟',
    'Dung Nham Động': '熔岩洞', 'dung nham động': '熔岩洞', 'Hang Dung Nham': '熔岩洞', 'hang dung nham': '熔岩洞',
    'Địa Lao': '地牢', 'địa lao': '地牢', 'Ngục Tối': '地牢',
    'Tà Giáo Tế Đàn': '邪教祭坛', 'tà giáo tế đàn': '邪教祭坛', 'Tế Đàn': '邪教祭坛', 'Tế Đàn Tà Giáo': '邪教祭坛', 'tế đàn tà giáo': '邪教祭坛',
    'Võ Hiệp Môn Phái': '武侠门派', 'võ hiệp môn phái': '武侠门派', 'Môn Phái': '武侠门派', 'Môn Phái Võ Hiệp': '武侠门派', 'môn phái võ hiệp': '武侠门派',
    'Sơn Môn': '山门', 'sơn môn': '山门',
    'Diễn Võ Trường': '演武场', 'diễn võ trường': '演武场',
    'Cung Điện': '宫殿', 'cung điện': '宫殿',
    'Đình Viện': '庭院', 'đình viện': '庭院', 'Sân Vườn': '庭院',
    'Phủ Đệ': '府邸', 'phủ đệ': '府邸',
    'Quân Doanh': '军营', 'quân doanh': '军营', 'Doanh Trại': '军营'
};

// GameMode=0 → 1 切换时，LLM 可能受历史上下文影响仍输出的旧版（普通模式）地点名
// 命中这批名称时，走旧的 img/location/{name}_{昼|夜}.webp 图片规则（兜底，见 matchScene / updateStoryDisplay）
const legacySceneOptions = [
    '议事厅',
    '藏经阁',
    '伙房',
    '铁匠铺',
    '后山',
    '男弟子房',
    '女弟子房',
    '丹房'
];

// SLG模式可选场景配置
const slgSceneOptions = [
    '沙漠',
    '山道',
    '雪山',
    '山谷',
    '冰川',
    '水边',
    '树林',
    '绿洲',
    '村落',
    '山洞',
    '客房',
    '酒肆',
    '商铺',
    '街道',
    '浴室',
    '市集',
    '废墟',
    '寺庙',
    '石窟',
    '熔岩洞',
    '地牢',
    '邪教祭坛',
    '武侠门派',
    '山门',
    '演武场',
    '宫殿',
    '庭院',
    '府邸',
    '军营'
];

// SLG模式可选CG配置
const slgCGOptions = [
    '露阴',
    '露胸',
    '接吻',
    '舔奶',
    '揉胸',
    '口交',
    '自慰',
    '足交',
    '手交',
    '乳交',
    '指交',
    '舔阴',
    '后入式',
    '正常位',
    '女上位',
    '69式',
    '火车便当式',
    'none'
];

// SLG模式表情同义词映射（用于模糊匹配）
const slgEmotionSynonyms = {
    // 大笑类
    '狂笑': '大笑', '开心': '大笑', '欢笑': '大笑', '高兴': '大笑', '喜悦': '大笑',
    // 微笑类
    '浅笑': '微笑', '含笑': '微笑', '笑容': '微笑', '轻笑': '微笑', '温柔': '微笑',
    // 平静类
    '冷静': '平静', '淡然': '平静', '从容': '平静', '无表情': '平静', '面无表情': '平静', '普通': '平静', '正常': '平静', '默然': '平静',
    // 生气类
    '愤怒': '生气', '恼怒': '生气', '发火': '生气', '怒气': '生气', '暴怒': '生气', '气愤': '生气',
    // 兴奋类
    '激动': '兴奋', '亢奋': '兴奋', '期待': '兴奋', '热情': '兴奋',
    // 不满类
    '嫌弃': '不满', '厌恶': '不满', '反感': '不满', '嫌恶': '不满', '不悦': '不满', '皱眉': '不满',
    // 严肃类
    '认真': '严肃', '肃穆': '严肃', '凝重': '严肃', '郑重': '严肃', '正经': '严肃',
    // 害羞类
    '羞涩': '害羞', '脸红': '害羞', '羞红': '害羞', '娇羞': '害羞', '含羞': '害羞', '羞怯': '害羞',
    // 尴尬类
    '窘迫': '尴尬', '困窘': '尴尬', '难堪': '尴尬', '局促': '尴尬',
    // 为难类
    '犹豫': '为难', '迟疑': '为难', '踌躇': '为难', '左右为难': '为难', '纠结': '为难',
    // 惊讶类
    '震惊': '惊讶', '吃惊': '惊讶', '诧异': '惊讶', '惊愕': '惊讶', '惊奇': '惊讶', '错愕': '惊讶',
    // 紧张类
    '不安': '紧张', '焦虑': '紧张', '慌乱': '紧张', '局促不安': '紧张',
    // 害怕类
    '恐惧': '害怕', '惊恐': '害怕', '畏惧': '害怕', '惧怕': '害怕', '惊吓': '害怕', '胆怯': '害怕',
    // 悲伤类
    '难过': '悲伤', '伤心': '悲伤', '哀伤': '悲伤', '忧伤': '悲伤', '痛苦': '悲伤', '悲痛': '悲伤',
    // 哭泣类
    '流泪': '哭泣', '落泪': '哭泣', '泪目': '哭泣', '眼泪': '哭泣', '泣不成声': '哭泣',
    // 得意类
    '自豪': '得意', '骄傲': '得意', '自得': '得意', '洋洋得意': '得意', '嘚瑟': '得意', '傲娇': '得意',
    // 发情类
    '情动': '发情', '动情': '发情', '渴望': '发情', '欲望': '发情', '媚眼': '发情', '迷离': '发情', '春情': '发情',
    // Tiếng Việt -> Khóa tài nguyên biểu cảm gốc
    'Đại Tiếu': '大笑', 'đại tiếu': '大笑', 'Cười Lớn': '大笑', 'cười lớn': '大笑',
    'Điềm Tĩnh': '平静', 'điềm tĩnh': '平静', 'Bình Thản': '平静', 'bình thản': '平静', 'Bình Tĩnh': '平静',
    'Tức Giận': '生气', 'tức giận': '生气', 'Phẫn Nộ': '生气', 'nổi giận': '生气',
    'Hưng Phấn': '兴奋', 'hưng phấn': '兴奋', 'Kích Động': '兴奋',
    'Mỉm Cười': '微笑', 'mỉm cười': '微笑', 'Cười Nhẹ': '微笑', 'Vi Tiếu': '微笑',
    'Bất Mãn': '不满', 'bất mãn': '不满', 'Không Vui': '不满',
    'Nghiêm Túc': '严肃', 'nghiêm túc': '严肃', 'Trịnh Trọng': '严肃',
    'E Thẹn': '害羞', 'e thẹn': '害羞', 'Thẹn Thùng': '害羞', 'Đỏ Mặt': '害羞',
    'Ngượng Ngùng': '尴尬', 'ngượng ngùng': '尴尬', 'Lúng Túng': '尴尬',
    'Khó Xử': '为难', 'khó xử': '为难', 'Do Dự': '为难',
    'Kinh Ngạc': '惊讶', 'kinh ngạc': '惊讶', 'Sửng Sốt': '惊讶',
    'Căng Thẳng': '紧张', 'căng thẳng': '紧张', 'Bất An': '紧张',
    'Sợ Hãi': '害怕', 'sợ hãi': '害怕', 'Hoảng Sợ': '害怕',
    'Bi Thương': '悲伤', 'bi thương': '悲伤', 'Đau Buồn': '悲伤',
    'Khóc Lóc': '哭泣', 'khóc lóc': '哭泣', 'Rơi Lệ': '哭泣',
    'Đắc Ý': '得意', 'đắc ý': '得意', 'Tự Đắc': '得意',
    'Động Tình': '发情', 'động tình': '发情', 'Mê Ly': '发情'
};

// SLG模式可选表情配置
// 注意：除以下固定选项外，还支持"特殊CGx"格式（x为任意数字，如：特殊CG1、特殊CG999）
const slgEmotionOptions = [
    '大笑',
    '平静',
    '生气',
    '兴奋',
    '微笑',
    '不满',
    '严肃',
    '害羞',
    '尴尬',
    '为难',
    '惊讶',
    '紧张',
    '害怕',
    '悲伤',
    '哭泣',
    '得意',
    '发情',
    'none'
];

// 特殊剧情专用表情差分（仅 matchEmotion 原样放行，不进 slgEmotionOptions：
// 不参与模糊匹配/语义兜底，也不进入任何面向 LLM 的表情枚举，避免被当成通用表情模仿）。
// 使用前须确认对应 NPC 有素材，否则照走 404 回退：
// - 女装：QTJ_SpyStoryline 链呼延显男扮女装段专用，素材 img/表情差分和CG/呼延显/表情差分/女装.webp
const slgEmotionExtras = ['女装'];

// 场景语义关键词兜底映射（用于处理LLM幻觉输出）
// 当所有匹配方式都失败时，检查输入是否包含这些关键字
// 注意：按优先级排列，多字关键词在前，遍历时先匹配到的生效
const sceneSemanticKeywords = {
    // ===== 多字关键词（优先匹配）=====
    '悬崖': '山道',
    '峭壁': '山道',
    '山顶': '雪山',
    '山巅': '雪山',
    '峰顶': '雪山',
    '冰雪': '冰川',
    '监狱': '地牢',
    '牢房': '地牢',
    '火山': '熔岩洞',
    '岩浆': '熔岩洞',
    '佛洞': '石窟',
    '练武': '演武场',
    '比武': '演武场',
    '擂台': '演武场',
    '皇城': '宫殿',
    '王城': '宫殿',
    
    // ===== 单字关键词 =====
    // 山岳类
    '峰': '雪山',
    '巅': '雪山',
    '岭': '雪山',
    '崖': '山道',
    '坡': '山道',
    '径': '山道',
    '山': '山道',
    // 水域类
    '河': '水边',
    '湖': '水边',
    '溪': '水边',
    '泉': '水边',
    '潭': '水边',
    '瀑': '水边',
    '江': '水边',
    // 植被类
    '林': '树林',
    '森': '树林',
    // 洞穴类
    '洞': '山洞',
    '穴': '山洞',
    '窟': '石窟',
    '窖': '地牢',
    // 建筑-门派类
    '派': '武侠门派',
    '宗': '武侠门派',
    '帮': '武侠门派',
    // 建筑-居住类
    '庄': '府邸',
    '府': '府邸',
    '宅': '府邸',
    '院': '庭院',
    '园': '庭院',
    '殿': '宫殿',
    '宫': '宫殿',
    '房': '客房',
    '室': '客房',
    // 建筑-商业类
    '店': '商铺',
    '铺': '商铺',
    '市': '市集',
    '坊': '市集',
    // 建筑-宗教类
    '寺': '寺庙',
    '庙': '寺庙',
    '观': '寺庙',
    '祠': '寺庙',
    '坛': '邪教祭坛',
    // 聚落类
    '城': '街道',
    '镇': '村落',
    '村': '村落',
    '寨': '村落',
    '营': '军营',
    '帐': '军营',
    '门': '街道',
    // 地形类
    '谷': '山谷',
    '峡': '山谷',
    '漠': '沙漠',
    '沙': '沙漠',
    '荒': '沙漠',
    '冰': '冰川',
    '雪': '雪山',
    '草': '绿洲',
    '牢': '地牢',
    '狱': '地牢',
    // Tiếng Việt (khớp không phân biệt hoa thường trong matchScene)
    'tửu': '酒肆',
    'quán': '酒肆',
    'chợ': '市集',
    'phố': '街道',
    'đường': '街道',
    'thành': '街道',
    'cổng': '街道',
    'trọ': '客房',
    'phòng': '客房',
    'rừng': '树林',
    'núi': '山道',
    'sông': '水边',
    'hồ': '水边',
    'suối': '水边',
    'động': '山洞',
    'hang': '山洞',
    'miếu': '寺庙',
    'chùa': '寺庙',
    'trại': '军营',
    'doanh': '军营',
    'phủ': '府邸',
    'điện': '宫殿',
    'sân': '庭院',
    'viện': '庭院',
    'sa mạc': '沙漠',
    'tuyết': '雪山',
    'băng': '冰川',
    'ngục': '地牢',
    'làng': '村落',
    'thôn': '村落',
    'tiệm': '商铺',
    'phế': '废墟'
};

// 表情语义关键词兜底映射（用于处理LLM幻觉输出）
const emotionSemanticKeywords = {
    // 正面情绪
    '笑': '微笑',
    '乐': '大笑',
    '喜': '大笑',
    // 负面情绪
    '怒': '生气',
    '愤': '生气',
    '气': '生气',
    '哭': '哭泣',
    '泪': '哭泣',
    '泣': '哭泣',
    '悲': '悲伤',
    '伤': '悲伤',
    '哀': '悲伤',
    '忧': '悲伤',
    // 恐惧紧张类
    '怕': '害怕',
    '惧': '害怕',
    '恐': '害怕',
    '慌': '紧张',
    '急': '紧张',
    '焦': '紧张',
    // 羞涩类
    '羞': '害羞',
    '臊': '害羞',
    '红': '害羞',
    // 惊讶类
    '惊': '惊讶',
    '讶': '惊讶',
    '愕': '惊讶',
    // 其他
    '傲': '得意',
    '骄': '得意',
    '媚': '发情',
    '欲': '发情',
    '情': '发情',
    '静': '平静',
    '淡': '平静',
    '肃': '严肃',
    '正': '严肃'
};

// 危险度对应的事件概率
const dangerEventChance = {
    '低': { battle: 0, random: 10 },      // 战斗5%，随机事件10%
    '较低': { battle: 5, random: 10 },    // 战斗8%，随机事件10%
    '中': { battle: 10, random: 10 },     // 战斗12%，随机事件10%
    '较高': { battle: 15, random: 10 },   // 战斗16%，随机事件10%
    '高': { battle: 25, random: 10 }      // 战斗25%，随机事件10%
};

// 默认游戏数据
const defaultGameData = {
    playerName: "Thiếu Hiệp", // Tên nhân vật chính
    userLocation: "tianshanpai",
    userBackground: "A", // 新增：角色出身编码（A 农家子弟，B 府兵军户，C 经史传家，D 天潢贵胄，E 自定义）
    userOriginDesc: "", // 自定义出身时的背景描述（userBackground===E时生效）
    textFontLevel: 2, // 新增：正文字体档位（1~5），默认第二档
    uiStyle: 0, // 新增：UI风格（0=古风UI，1=扁平化UI）
    layoutMode: 0, // 新增：屏幕方向（0=竖屏，1=横屏：视窗在左、文本区在右）
    playerTalents: { "根骨": 25, "悟性": 25, "心性": 25, "魅力": 25 },
    playerStats:   { "武学": 20, "学识": 20, "声望": 20, "金钱": 500 },
    combatStats:   { "攻击力": 20, "生命值": 50, "暴击率": 10, "暴击伤害": 150, "格挡": 0, "穿甲": 0, "回转": 0, "吸血": 0, "反伤": 0 },
    equipStats:    { "攻击力": 0, "生命值": 0, "暴击率": 0, "暴击伤害": 0, "格挡": 0, "穿甲": 0, "回转": 0, "吸血": 0, "反伤": 0, "根骨": 0, "悟性": 0, "心性": 0, "魅力": 0 },
    playerMood: 100,
    martialArts: {
        "太白仙迹": 0, "岱宗如何": 0, "掠风窃尘": 0, "流云飞袖": 0,
        "惊鸿照影": 0, "踏雪无痕": 0, "醉卧沙场": 0, "万剑归宗": 0
    },
    npcFavorability: { "A": 0,"B": 0,"C": 0,"D": 0,"E": 0,"F": 0,"G": 0,"H": 0,"I": 0,"J": 0,"K": 0,"L": 0, /* "Z": 0, */ "M": 0, "N": 0, "O": 0},
    weekStartFavorability: { "A": 0,"B": 0,"C": 0,"D": 0,"E": 0,"F": 0,"G": 0,"H": 0,"I": 0,"J": 0,"K": 0,"L": 0, /* "Z": 0, */ "M": 0, "N": 0, "O": 0},  // 新增：记录本周开始时的好感度快照
    actionPoints: 3,
    currentWeek: 1,
    dayNightStatus: 'daytime',  // 新增：昼夜状况 'daytime' 或 'night'
    seasonStatus: 'winter',      // 新增：四季状况 'spring', 'summer', 'autumn', 'winter'
    npcLocations: { "A":"none","B":"yishiting","C":"yishiting","D":"shanmen","E":"nvdizi","F":"cangjingge","G":"yanwuchang","H":"houshan","I":"huofang","J":"tiejiangpu","K":"nvdizi","L":"none",/* "Z":"none", */"M":"danfang","N":"danfang","O":"none"},
    GameMode: 0,  // 游戏模式，0=普通模式，1=SLG模式
    difficulty: 'normal', // 默认难度 
    npcVisibility: { "A": true,"B": true,"C": true,"D": true,"E": true,"F": true,"G": true,"H": true,"I": true,"J": true,"K": true,"L": true, /* "Z": true, */ "M": true, "N": true, "O": false}, // 新增：NPC是否显示
    npcGiftGiven: { "A": false,"B": false,"C": false,"D": false,"E": false,"F": false,"G": false,"H": false,"I": false,"J": false,"K": false,"L": false, /* "Z": false, */ "M": false, "N": false, "O": false}, // 新增：本周是否已送礼
    npcSparred: { "A": false,"B": false,"C": false,"D": false,"E": false,"F": false,"G": false,"H": false,"I": false,"J": false,"K": false,"L": false, /* "Z": false, */ "M": false, "N": false, "O": false}, // 新增：本周是否已切磋
    lastFarmWeek: 1,  // 新增：上次耕种的周数
    farmGrid: [],     // 新增：农场地块状态
    inventory: {}, 
    equipment: {
        "武器": null,
        "防具": null,
        "饰品1": null,
        "饰品2": null
    },
    learnedSkills: {},
    equippedSkills: {},
    lastUserMessage: "",     // 已存在：储存上轮用户输入
    summary_Small: "",
    summary_Week: "",
    summary_Backup: "",
    newWeek: 0,
    markWeek: 1,           // 新增：最近一次新周开始时的周数
    randomEvent: 0,       // 随机事件标记
    battleEvent: 0,       // 战斗事件标记
    companionNPC: [],     // 随行NPC数组
    mapLocation: '天山派', // 地图位置
    activeBounty: null,   // 新增：当前进行中的悬赏任务（null=无任务）
    lastBountyAcceptWeek: 0,  // 新增：最近接取悬赏任务的周数（0=从未接取；每周限接1次，跨周不补额度）
    currentBattleType: null, // 新增：当前战斗类型（'npc'/'event'/'bounty'/null）
    cgContentEnabled: false,  // 新增：CG内容开关（默认关）
    compressSummary: false,    // 新增：强力总结（默认关）
    haveEvent: 1,              // 新增：随机事件开关（1=开，0=关）
    enamor: 0,              // 新增：倾慕触发标记（默认0）
    // 提示词预设已迁出 gameData：改存于 AI 配置（localStorage jxz_apiConfig / jxz_apiConfigSecondary 的 promptPreset）
    alchemyDone: false,      // 新增：本周是否已炼丹（默认false）
    triggeredEvents: [],     // 新增：已触发的特殊事件ID列表
    currentSpecialEvent: "", // 新增：当前触发的特殊事件ID
    inputEnable: 1,          // 新增：自由行动输入框可用状态（1=可用，0=不可用）
    bgmName: '',             // BGM：当前正在播放的BGM路径（战斗BGM期间不更新此字段）
    bgmEnabled: true,        // BGM：是否开启（通过音乐设置弹窗控制）
    bgmVolume: 0.5,          // BGM：音量，范围 0.0~1.0（通过音乐设置弹窗控制）
    recallConfig: {          // 新增：<RecalledMemories> 召回管理（通过 系统设置-游戏设置-召回管理 弹窗控制）
        previous:  { enabled: true, maxTokens: 20000 }, // <PreviousMemories>（weekHistory，超限保留较新/丢弃较旧）
        facts:     { enabled: true, maxTokens: 2000 },  // [已确立事实]
        arcs:      { enabled: true, maxTokens: 1000 },  // [人物弧光]
        events:    { enabled: true, maxTokens: 5000 },  // [相关历史事件]
        fragments: { enabled: true, maxTokens: 3000 }   // [相关碎片记忆]
    },
    summaryConfig: {         // 新增：总结管理（通过 系统设置-游戏设置-总结管理 弹窗控制）
        weekly: { enabled: true },  // 每周总结（runSummary），触发时机不变，仅控制开关
        event:  { enabled: true, turnsPerBatch: 10 },  // 事件总结（runEventSum），触发时机不变，仅控制开关；
                                                        // turnsPerBatch 是自适应 eventStep 的归位基线（×2＝eventStep），
                                                        // 防止「卡长场景 step+=10」正常入库归位时被硬编码默认值覆盖
        location: { enabled: true }  // 地点更新（location-runner.runLocationUpdate），触发时机不变，仅控制开关
    },
    locationVisit: null,     // 新增：当前"下山地点"访问会话的临时标记（{active,location,startUiIndex,startWeek}），返回天山派时清空
    sideQuest: {             // 新增：暗线/支线剧情系统状态（见 开发文档/支线剧情系统方案书.md）
        active: null,            // 进行中支线（含玩家不可见的剧情树）
        history: [],             // 已完结支线摘要，FIFO 上限 20
        lastRefreshWeek: 0,      // 最近一次接取/结算支线的记账周（候选生成不占次数；跨周结算占用结算周）
        pendingTree: null,       // 已接取但尚未建树成功的传闻 { rumor, index, week }；重试入口的唯一持久化来源
        pendingReturnFailure: null, // 中途返回门派时的一次性失败收束上下文
        judgeDisabled: false     // 兼容旧存档的判定暂停开关，设置中可重开；新失败由本轮重生成处理
    },
    sideQuestConfig: {
        enabled: true,
        confidenceThreshold: 0.7,   // 判定置信度阈值（<阈值按 continue 处理）
        deadlineWeeks: 10           // 默认时限（周），0=不限
    }
};

// === BGM 配置 ===
// 支持情绪BGM的基调名称（不含"平淡"，平淡走地点逻辑）
const bgmMoodOptions = ['紧张', '激昂', '欢快', '悲伤', '暧昧', '钱塘君剧情1'];

// 情绪BGM及战斗BGM文件清单（路径必须与磁盘文件名完全一致）
const bgmFileManifest = {
    钱塘君剧情1: [
        'bgm/钱塘君剧情1/林蝉 - 龙脉长歌.mp3'
    ],
    紧张: [
        'bgm/紧张/晚鐘聲 千燈行 (活俠傳遊戲配樂).mp3'
    ],
    激昂: [
        'bgm/激昂/OPUS龍脈常歌原聲帶15. Our Name Was Known Across the Stars OPUS_ Echo of Starsong OST.mp3',
        'bgm/激昂/唐門薪火 自古如今 (活俠傳遊戲配樂).mp3',
        'bgm/激昂/歷劫知俠氣 (活俠傳遊戲配樂).mp3'
    ],
    欢快: [
        'bgm/欢快/得意須盡歡 (活俠傳遊戲配樂).mp3',
        'bgm/欢快/每天都歡似過年 (活俠傳遊戲配樂).mp3'
    ],
    悲伤: [
        'bgm/悲伤/OPUS龍脈常歌原聲帶14. If Its With You, Then I Would Love To See It OPUS_ Echo of Starsong OST.mp3',
        'bgm/悲伤/子夜寄君書 (Zi Ye Ji Jun Shu).mp3',
        'bgm/悲伤/謝幕時分 雨花零落 (活俠傳遊戲配樂).mp3'
    ],
    暧昧: [
        'bgm/暧昧/帳中夢守人 (活俠傳遊戲配樂).mp3',
        'bgm/暧昧/爱意 (金风玉露变奏).mp3',
        'bgm/暧昧/餘生可慶 (活俠傳遊戲配樂).mp3'
    ],
    战斗: [
        'bgm/战斗/千里不留行 (活俠傳遊戲配樂).mp3',
        'bgm/战斗/君所願兮江湖行 最是輕狂不願醒 (活俠傳遊戲配樂).mp3',
        'bgm/战斗/吾往矣 (活俠傳遊戲配樂).mp3',
        'bgm/战斗/最崎嶇的路 (活俠傳遊戲配樂).mp3'
    ]
};

// 平淡BGM文件清单（按地图位置分类，兜底位置为天山派）
const bgmPingdanManifest = {
    '天山派':     ['bgm/平淡/天山派/青山新歌謠 (活俠傳遊戲配樂).mp3'],
    '伊州':       ['bgm/平淡/伊州/鼎沸煙火氣 (活俠傳遊戲配樂).mp3'],
    '千佛洞':     ['bgm/平淡/千佛洞/彿門清淨.mp3'],
    '博斯坦村':   ['bgm/平淡/博斯坦村/山中好歲月 (活俠傳遊戲配樂).mp3'],
    '博格达峰':   ['bgm/平淡/博格达峰/山野煮雨 - 小野.mp3'],
    '哈密绿洲':   ['bgm/平淡/哈密绿洲/柔兹兰站在河岸上 (feat. 鲍捷).mp3'],
    '大沙海':     ['bgm/平淡/大沙海/Dannagh Desert - Xenoblade Chronicles 3 OST.mp3'],
    '天山派外堡': ['bgm/平淡/天山派外堡/猜猜無猜心 (活俠傳遊戲配樂).mp3'],
    '崆峒派':     ['bgm/平淡/崆峒派/錦繡織歲玄燭照心 (活俠傳遊戲配樂).mp3'],
    '拜火教总坛': ['bgm/平淡/拜火教总坛/鬼門開 (活俠傳遊戲配樂).mp3'],
    '昆仑派':     ['bgm/平淡/昆仑派/雨後松林香 (活俠傳遊戲配樂).mp3'],
    '月牙泉':     ['bgm/平淡/月牙泉/Lcz-Sv《镜湖》【Hi-Res】.mp3'],
    '沙州':       ['bgm/平淡/沙州/仙境傳說RO音樂BGM 79 龍之城 洛陽 雄偉 The Great 라그나로크 온라인 ラグナロクオンライン大傑音樂.mp3'],
    '瓜州':       ['bgm/平淡/瓜州/仙劍奇俠傳三樂曲玄色風重樓主題.mp3'],
    '白驼山':     ['bgm/平淡/白驼山/燕雲十六聲 4K MV26  玉門關 (河西) [WhereWindsMeet] Yumen Pass BGM (Hexi).mp3'],
    '迪坎儿村':   ["bgm/平淡/迪坎儿村/OPUS龍脈常歌原聲帶5. Veteran's Abode Guifang OPUS_ Echo of Starsong  OST.mp3"],
    '高昌':       ['bgm/平淡/高昌/敕勒歌.mp3'],
    '龟兹':       ['bgm/平淡/龟兹/玉珠盘.mp3']
};

// ==================== BẢN ĐỊA HÓA TIẾNG VIỆT & BỘ CHUYỂN ĐỔI HAI CHIỀU ====================

const TALENT_LABELS_VI = {
    '根骨': 'Căn Cốt',
    '悟性': 'Ngộ Tính',
    '心性': 'Tâm Tính',
    '魅力': 'Mị Lực'
};

const STAT_LABELS_VI = {
    '武学': 'Võ Học',
    '学识': 'Học Thức',
    '声望': 'Thanh Danh',
    '金钱': 'Ngân Lượng',
    '体力': 'Tinh Lực'
};

const COMBAT_STAT_LABELS_VI = {
    '攻击力': 'Công Kích',
    '生命值': 'Sinh Mệnh',
    '暴击率': 'Tỷ Lệ Bạo Kích',
    '暴击伤害': 'Sát Thương Bạo Kích',
    '格挡': 'Đỡ Đòn',
    '穿甲': 'Xuyên Giáp',
    '回转': 'Hồi Chuyển',
    '吸血': 'Hút Huyết',
    '反伤': 'Phản Thương'
};

const WORLD_LOCATION_LABELS_VI = {
    '天山派': 'Thiên Sơn Phái',
    '天山派外堡': 'Ngoại Bảo Thiên Sơn Phái',
    '伊州': 'Y Châu',
    '伊州城': 'Thành Y Châu',
    '千佛洞': 'Thiên Phật Động',
    '博斯坦村': 'Thôn Bác Tư Thản',
    '博格达峰': 'Đỉnh Bác Cách Đạt',
    '哈密绿洲': 'Ốc Đảo Cáp Mật',
    '大沙海': 'Đại Sa Hải',
    '崆峒派': 'Phái Không Động',
    '拜火教总坛': 'Tổng Đàn Bái Hỏa Giáo',
    '昆仑派': 'Phái Côn Luân',
    '月牙泉': 'Nguyệt Nha Tuyền',
    '沙州': 'Sa Châu',
    '沙州城': 'Thành Sa Châu',
    '瓜州': 'Qua Châu',
    '瓜州城': 'Thành Qua Châu',
    '白驼山': 'Bạch Đà Sơn',
    '迪坎儿村': 'Thôn Địch Khảm Nhi',
    '高昌': 'Cao Xương',
    '高昌城': 'Thành Cao Xương',
    '龟兹': 'Quy Tư',
    '龟兹城': 'Thành Quy Tư'
};

const MOOD_TONE_LABELS_VI = {
    '平淡': 'Bình Đạm',
    '紧张': 'Căng Thẳng',
    '激昂': 'Hào Hùng',
    '欢快': 'Vui Tươi',
    '悲伤': 'Bi Thương',
    '暧昧': 'Ái Muội'
};

const FAVOR_CHANGE_MAP = {
    '大幅下降': '大幅下降', 'Giảm Mạnh': '大幅下降', 'giảm mạnh': '大幅下降',
    '下降': '下降', 'Giảm': '下降', 'giảm': '下降',
    '不变': '不变', 'Không Đổi': '不变', 'không đổi': '不变',
    '上升': '上升', 'Tăng': '上升', 'tăng': '上升',
    '大幅上升': '大幅上升', 'Tăng Mạnh': '大幅上升', 'tăng mạnh': '大幅上升'
};

const DIFFICULTY_LABELS_VI = {
    'easy': 'Dễ',
    'normal': 'Bình Thường',
    'hard': 'Khó'
};

const EQUIP_SLOT_LABELS_VI = {
    '武器': 'Vũ Khí',
    '防具': 'Phòng Cụ',
    '饰品': 'Trang Sức',
    '饰品1': 'Trang Sức 1',
    '饰品2': 'Trang Sức 2'
};

const SKILL_CAT_LABELS_VI = {
    '攻击': 'Công Kích',
    '防御': 'Phòng Ngự',
    '辅助': 'Phụ Trợ',
    '控制': 'Khống Chế'
};

const DANGER_LABELS_VI = {
    '低': 'Thấp',
    '较低': 'Hơi Thấp',
    '中': 'Trung Bình',
    '较高': 'Hơi Cao',
    '高': 'Cao'
};

const ACTION_LABELS_VI = {
    '练武': 'Luyện Võ',
    '学习': 'Học Tập',
    '打杂': 'Làm Tạp Vụ',
    '秘密赌场': 'Sòng Bạc Bí Mật',
    '探索': 'Thám Hiểm',
    '汇报': 'Hồi Báo',
    '打铁': 'Rèn Sắt',
    '休息': 'Nghỉ Ngơi',
    '拜访': 'Bái Phỏng',
    '下山': 'Hạ Sơn',
    '炼丹': 'Luyện Đan',
    '切磋': 'Tỷ Thí',
    '跳过一周': 'Qua Tuần',
    '悬赏缉拿': 'Treo Thưởng Truy Nã',
    '回山': 'Hồi Sơn'
};

const slgCGSynonyms = {
    'Lộ Âm': '露阴', 'lộ âm': '露阴',
    'Lộ Ngực': '露胸', 'lộ ngực': '露胸',
    'Hôn Môi': '接吻', 'hôn môi': '接吻', 'Hôn': '接吻',
    'Liếm Ngực': '舔奶', 'liếm ngực': '舔奶',
    'Xoa Ngực': '揉胸', 'xoa ngực': '揉胸',
    'Khẩu Giao': '口交', 'khẩu giao': '口交',
    'Tự Ủy': '自慰', 'tự ủy': '自慰',
    'Túc Giao': '足交', 'túc giao': '足交',
    'Thủ Giao': '手交', 'thủ giao': '手交',
    'Nhũ Giao': '乳交', 'nhũ giao': '乳交',
    'Chỉ Giao': '指交', 'chỉ giao': '指交',
    'Liếm Âm': '舔阴', 'liếm âm': '舔阴',
    'Hậu Nhập Thức': '后入式', 'hậu nhập thức': '后入式',
    'Chính Thường Vị': '正常位', 'chính thường vị': '正常位',
    'Nữ Thượng Vị': '女上位', 'nữ thượng vị': '女上位',
    'Thức 69': '69式', '69 thức': '69式',
    'Hỏa Xa Tiện Đương Thức': '火车便当式', 'hỏa xa tiện đương thức': '火车便当式'
};

function getStatLabelVI(key) {
    return TALENT_LABELS_VI[key] || STAT_LABELS_VI[key] || COMBAT_STAT_LABELS_VI[key] || key;
}

function getWorldLocationLabelVI(key) {
    if (!key) return '';
    return WORLD_LOCATION_LABELS_VI[key] || key;
}

function resolveWorldLocationKey(input) {
    if (!input) return '';
    const trimmed = String(input).trim();
    if (WORLD_LOCATION_LABELS_VI[trimmed]) return trimmed;
    for (const [zh, vi] of Object.entries(WORLD_LOCATION_LABELS_VI)) {
        if (vi.toLowerCase() === trimmed.toLowerCase()) return zh;
    }
    return trimmed;
}

const LEGACY_SECT_LOCATION_ALIASES = {
    'nam đệ tử phòng': 'nandizi',
    'phòng nam đệ tử': 'nandizi',
    'nam viện': 'nandizi',
    'nữ đệ tử phòng': 'nvdizi',
    'phòng nữ đệ tử': 'nvdizi',
    'nữ viện': 'nvdizi'
};

function getSectLocationAssetName(idOrName) {
    if (!idOrName || idOrName === 'none') return 'none';
    const trimmed = String(idOrName).trim();
    if (locationAssetNames[trimmed]) return locationAssetNames[trimmed];
    const resolvedId = resolveSectLocationId(trimmed);
    if (resolvedId && locationAssetNames[resolvedId]) return locationAssetNames[resolvedId];
    return trimmed;
}

function resolveSectLocationId(input) {
    if (!input) return null;
    const trimmed = String(input).trim();
    const lower = trimmed.toLowerCase();
    if (locationNames[trimmed]) return trimmed;
    if (LEGACY_SECT_LOCATION_ALIASES[lower]) return LEGACY_SECT_LOCATION_ALIASES[lower];
    for (const [id, vi] of Object.entries(locationNames)) {
        if (vi === trimmed || vi.toLowerCase() === lower) return id;
    }
    for (const [id, zh] of Object.entries(locationAssetNames)) {
        if (zh === trimmed) return id;
    }
    return null;
}

function getSectLocationDisplayName(idOrName) {
    if (!idOrName || idOrName === 'none') return 'none';
    const id = resolveSectLocationId(idOrName);
    if (id && locationNames[id]) return locationNames[id];
    return WORLD_LOCATION_LABELS_VI[idOrName] || idOrName;
}

function getNpcDisplayName(idOrName) {
    if (!idOrName || idOrName === 'none') return 'none';
    const id = npcs[idOrName] ? idOrName : npcNameToId[idOrName];
    if (id && npcs[id]) return npcs[id].name;
    return idOrName;
}

function getNpcAssetName(idOrName) {
    if (!idOrName || idOrName === 'none') return 'none';
    const id = npcs[idOrName] ? idOrName : npcNameToId[idOrName];
    if (id && npcs[id]) return npcs[id].assetName || npcs[id].name;
    return idOrName;
}

function getItemDisplayName(itemOrKey) {
    if (!itemOrKey) return '';
    if (typeof itemOrKey === 'object') {
        return itemOrKey.displayName || itemOrKey.name || '';
    }
    if (typeof item_list !== 'undefined' && item_list && item_list[itemOrKey]) {
        return item_list[itemOrKey].displayName || itemOrKey;
    }
    return itemOrKey;
}

function getEquipSlotLabelVI(slot) {
    return EQUIP_SLOT_LABELS_VI[slot] || slot;
}

function getSkillCategoryLabelVI(cat) {
    return SKILL_CAT_LABELS_VI[cat] || cat;
}

function getDangerLevelLabelVI(level) {
    return DANGER_LABELS_VI[level] || level;
}

function getDifficultyLabelVI(diff) {
    return DIFFICULTY_LABELS_VI[diff] || diff;
}

function getMoodToneLabelVI(tone) {
    return MOOD_TONE_LABELS_VI[tone] || tone;
}

function getActionLabelVI(action) {
    return ACTION_LABELS_VI[action] || action;
}

const VI_STAT_KEY_MAP = (() => {
    const m = {};
    for (const [zh, vi] of Object.entries({ ...TALENT_LABELS_VI, ...STAT_LABELS_VI, ...COMBAT_STAT_LABELS_VI })) {
        m[zh] = zh;
        m[vi] = zh;
        m[vi.toLowerCase()] = zh;
    }
    return m;
})();

function resolveStatKey(input) {
    if (!input) return input;
    const t = String(input).trim();
    return VI_STAT_KEY_MAP[t] || VI_STAT_KEY_MAP[t.toLowerCase()] || t;
}

