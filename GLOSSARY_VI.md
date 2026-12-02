# Bảng Thuật Ngữ Chuẩn Việt Hóa — 《姬侠传 / 瀚海归义录》
# (Cơ Hiệp Truyện — Hãn Hải Quy Nghĩa Lục)

Tài liệu quy chuẩn thuật ngữ Hán-Việt kiếm hiệp cổ trang dùng thống nhất cho toàn bộ UI, Prompt, Worldbook, Mini-games, Nhãn 3D và Sự kiện đặc biệt.
**Nguyên tắc kỹ thuật**: Giữ nguyên khóa nội bộ (`gameData` keys, tên file ảnh/nhạc, thẻ XML `<SLG_MODE>`, `<MAIN_TEXT>`, `<SUMMARY>`, `<SIDE_NOTE>`, các biến EJS `<% ... %>`), tách riêng lớp hiển thị và ánh xạ hai chiều Việt ↔ Trung.

---

## 1. Tựa đề & Xưng hô chung
- **姬侠传**: Cơ Hiệp Truyện
- **瀚海归义录**: Hãn Hải Quy Nghĩa Lục
- **天山派**: Phái Thiên Sơn / Thiên Sơn Phái
- **归义军**: Quy Nghĩa Quân
- **西域**: Tây Vực
- **主角 / {{user}}**: Ngôi thứ 2 trong văn bản cốt truyện dùng **ngươi** (chỉ nhân vật chính); đối thoại dùng chuẩn kiếm hiệp: *ta / ngươi, tại hạ / các hạ, sư huynh / sư tỷ / sư đệ / sư muội, chưởng môn, trưởng lão, tiền bối, vãn bối*.

## 2. Bảng 15 Nhân Vật (NPC A–O)

| ID | Tên gốc | Tên Việt hóa | Thân phận / Danh xưng |
| :--- | :--- | :--- | :--- |
| A | 破阵子 | **Phá Trận Tử** | Ngoại vụ Trưởng lão phái Thiên Sơn, Thống lĩnh Nghĩa quân Tây Vực |
| B | 洞庭君 | **Động Đình Quân** | Hình phạt Trưởng lão phái Thiên Sơn (tỷ tỷ của Tiền Đường Quân) |
| C | 钱塘君 | **Tiền Đường Quân** | Nội môn đệ tử phái Thiên Sơn, muội muội của Động Đình Quân |
| D | 萧白瑚 | **Tiêu Bạch Hô** | Ngoại môn đệ tử phái Thiên Sơn (nhỏ tuổi nhất thế hệ thứ tám) |
| E | 姬姒 | **Cơ Tự** | Nội môn đệ tử phái Thiên Sơn, bối phận thần bí (từ Chưởng môn đến đệ tử đời tám đều gọi là Sư tỷ) |
| F | 施延年 | **Thi Diên Niên** | Ngoại môn đệ tử phái Thiên Sơn, Quản lý Tàng Kinh Các |
| G | 呼延显 | **Hô Diên Hiển** | Nội môn đệ tử phái Thiên Sơn, Đại sư huynh đời thứ tám (đệ tử Phá Trận Tử, đới phát tu hành) |
| H | 雨烛 | **Vũ Chúc** | Nội môn đệ tử phái Thiên Sơn (tộc Phạm Diễn Na, đệ tử Phá Trận Tử) |
| I | 安慕 | **An Mộ** | Ngoại môn đệ tử phái Thiên Sơn, Đầu bếp chính Hỏa Phòng |
| J | 唐沐梨 | **Đường Mộc Lê** | Đại tiểu thư Đường Môn đất Thục, Khách tọa đệ tử phái Thiên Sơn |
| K | 洛潜幽 | **Lạc Tiềm U** | Ngoại môn đệ tử phái Thiên Sơn, phụ trách nữ công thêu thùa & tiếp đón quý khách |
| L | 神秘杂役 | **Tạp Dịch Thần Bí** | Tạp dịch phái Thiên Sơn, thân hình cao lớn mập mạp, chưa từng lộ chân diện mục |
| M | 玄天青 | **Huyền Thiên Thanh** | Kỳ Hoàng Trưởng lão phái Thiên Sơn, Chưởng sự Đan Dược Phòng |
| N | 鹿椿若 | **Lộc Xuân Nhược** | Đệ tử phái Côn Luân, Khách tọa đệ tử phái Thiên Sơn, ký danh đệ tử của Huyền Thiên Thanh |
| O | 苓雪妃 | **Linh Tuyết Phi** | Thị Kiếm Trưởng lão phái Thiên Sơn, đệ nhất cao thủ trong phái |

## 3. Địa Danh Phái Thiên Sơn & Cảnh 3D

| Key / Scene | Tên gốc | Tên Việt hóa |
| :--- | :--- | :--- |
| `tianshanpai` | 天山派 | Thiên Sơn Phái |
| `yanwuchang` / `training` | 演武场 | Diễn Võ Trường |
| `cangjingge` / `library` | 藏经阁 | Tàng Kinh Các |
| `huofang` / `kitchen` | 伙房 | Hỏa Phòng |
| `houshan` / `back_mountain` | 后山 | Hậu Sơn |
| `yishiting` / `council` | 议事厅 | Nghị Sự Sảnh |
| `tiejiangpu` / `forge` | 铁匠铺 | Thiết Tượng Phố |
| `nandizi` / `male_quarters` | 男弟子房 | Nam Xá |
| `nvdizi` / `female_quarters` | 女弟子房 | Nữ Xá |
| `guest_quarters` | 厢房 | Sương Phòng |
| `shanmen` / `gate` | 山门 | Sơn Môn |
| `gongtian` / `fields` | 公田 | Công Điền |
| `danfang` / `alchemy` | 丹房 | Đan Phòng |

## 4. Địa Danh Tây Vực (18 khu vực Bản đồ Thế giới)

| Tên gốc | Tên Việt hóa |
| :--- | :--- |
| 天山派 | Thiên Sơn Phái |
| 天山派外堡 | Ngoại Bảo Thiên Sơn Phái |
| 伊州 / 伊州城 | Y Châu / Thành Y Châu |
| 千佛洞 | Thiên Phật Động |
| 博斯坦村 | Thôn Bác Tư Thản |
| 博格达峰 | Đỉnh Bác Cách Đạt |
| 哈密绿洲 | Ốc Đảo Cáp Mật |
| 大沙海 | Đại Sa Hải |
| 崆峒派 | Phái Không Động |
| 拜火教总坛 | Tổng Đàn Bái Hỏa Giáo |
| 昆仑派 | Phái Côn Luân |
| 月牙泉 | Nguyệt Nha Tuyền |
| 沙州 / 沙州城 | Sa Châu / Thành Sa Châu |
| 瓜州 / 瓜州城 | Qua Châu / Thành Qua Châu |
| 白驼山 | Bạch Đà Sơn |
| 迪坎儿村 | Thôn Địch Khảm Nhi |
| 高昌 / 高昌城 | Cao Xương / Thành Cao Xương |
| 龟兹 / 龟兹城 | Quy Tư / Thành Quy Tư |

## 5. Thuộc Tính, Chỉ Số & Trạng Thái

### Thiên phú (`playerTalents`)
- **根骨**: Căn Cốt
- **悟性**: Ngộ Tính
- **心性**: Tâm Tính
- **魅力**: Mị Lực

### Thuộc tính giang hồ (`playerStats`)
- **武学**: Võ Học
- **学识**: Học Thức
- **声望**: Thanh Danh
- **金钱**: Ngân Lượng

### Chỉ số chiến đấu (`combatStats` / `equipStats`)
- **攻击力**: Công Kích
- **生命值**: Sinh Mệnh
- **暴击率**: Tỷ Lệ Bạo Kích
- **暴击伤害**: Sát Thương Bạo Kích
- **格挡**: Đỡ Đòn
- **穿甲**: Xuyên Giáp
- **回转**: Hồi Chuyển
- **吸血**: Hút Huyết
- **反伤**: Phản Thương

### Thời gian & Trạng thái
- **体力 / 心情 (`playerMood`)**: Tinh Lực / Tâm Trạng
- **行动点 (`actionPoints`)**: Điểm Hành Động
- **好感度 (`npcFavorability`)**: Độ Hảo Cảm
- **昼夜 (`daytime` / `night`)**: Ban Ngày / Ban Đêm
- **四季 (`spring` / `summer` / `autumn` / `winter`)**: Xuân / Hạ / Thu / Đông

## 6. Hành Động & Chức Năng Chính
- **练武**: Luyện Võ
- **学习**: Học Tập
- **打杂**: Làm Tạp Vụ
- **打铁**: Rèn Sắt
- **休息**: Nghỉ Ngơi
- **切磋**: Tỷ Thí
- **拜访**: Bái Phỏng
- **探索**: Thám Hiểm
- **汇报**: Hồi Báo
- **下山 / 下山游历**: Hạ Sơn / Hạ Sơn Du Lịch
- **回山 / 返回门派**: Hồi Sơn / Về Môn Phái
- **悬赏缉拿**: Treo Thưởng Truy Nã
- **跳过一周**: Qua Tuần
- **秘密赌场**: Sòng Bạc Bí Mật
- **炼丹**: Luyện Đan
- **耕种 / 农场**: Canh Tác / Nông Trang
- **属性查看**: Thuộc Tính
- **人际关系**: Giao Hảo
- **背包 / 装备 / 交易**: Hành Trang / Trang Bị / Giao Dịch
- **技能 / 记忆点**: Võ Công / Điểm Ký Ức
- **支线任务 / 传闻**: Nhiệm Vụ Phụ / Tin Đồn
- **历史管理**: Quản Lý Lịch Sử
- **系统设置**: Thiết Lập Hệ Thống

## 7. Võ Công (16 Kỹ năng trong `skill-list.js`)
- `beng_ji_xiao_dian_le` (**绷急孝典乐**): Băng Cấp Hiếu Điển Nhạc *(Khống chế)*
- `bin_xin_jue` (**冰心诀**): Băng Tâm Quyết *(Phụ trợ)*
- `rou_zhan_gu_duan` (**肉斩骨断**): Nhục Trảm Cốt Đoạn *(Công kích)*
- `tie_bu_shan` (**不动明王诀**): Bất Động Minh Vương Quyết *(Phòng ngự)*
- `xiao_li_fei_dao` (**小梨飞刀**): Tiểu Lê Phi Đao *(Công kích)*
- `kai_shan_jiu_shi` (**开山九式**): Khai Sơn Cửu Thức *(Công kích)*
- `bing_chuan_dian_xue_shou` (**冰川点穴手**): Băng Xuyên Điểm Huyệt Thủ *(Khống chế)*
- `yuan_bi_quan` (**猿臂拳**): Viên Tí Quyền *(Công kích)*
- `gui_yi_jian_jue` (**霜雪葬花**): Sương Tuyết Táng Hoa *(Phụ trợ)*
- `wu_jian_zhen_yi` (**无剑真意**): Vô Kiếm Chân Ý *(Phụ trợ)*
- `ling_hu_lian_zhan` (**灵狐剑法**): Linh Hồ Kiếm Pháp *(Công kích)*
- `wan_juan_gui_zong` (**青鸟衔书**): Thanh Điểu Hàm Thư *(Phụ trợ)*
- `lian_yu_chan_si` (**连羽缠丝**): Liên Vũ Triền Ti *(Khống chế)*
- `tian_xiang_shi_jing` (**天象示警**): Thiên Tượng Thị Cảnh *(Phòng ngự)*
- `zao_hua_du_e_zhen` (**造化度厄针**): Tạo Hóa Độ Ách Châm *(Khống chế)*
- `bai_cao_xin_jing` (**百草心经**): Bách Thảo Tâm Kinh *(Phòng ngự)*

## 8. Quy Ước JSON/SLG Hợp Đồng AI
- Các khóa XML/JSON nội bộ giữ nguyên tên khóa (`<SLG_MODE>`, `<MAIN_TEXT>`, `<SUMMARY>`, `<SIDE_NOTE>`, `用户`, `位置变动`, `当前NPC`, `好感变化`, `剧情基调`, `基调归类`, `置信度`, `判定依据`, `随机事件`, `事件类型`, `事件描述`, `选项一`, `选项二`, `选项三`, `描述`, `奖励`, `成功率`, `时间`) để tương thích tuyệt đối với parser và save cũ.
- Các giá trị enum ảnh/cảnh/biểu cảm trong `105列表.txt` giữ hoặc ánh xạ đồng bộ hai chiều qua `game-config.js` + `game-utils.js` để không bao giờ gãy đường dẫn ảnh trong `img/`.
