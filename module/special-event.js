/**
 * special-event.js - Quản lý sự kiện đặc biệt
 * 
 * Tổng quan tệp:
 * Định nghĩa và quản lý các sự kiện đặc biệt, kiểm tra điều kiện và kích hoạt sự kiện phù hợp khi qua tuần hoặc chọn lựa chọn "Cốt truyện đặc biệt".
 * Hỗ trợ kiểm tra điều kiện phức tạp, chỉnh sửa biến, gửi văn bản dựng sẵn và kích hoạt chuỗi sự kiện.
 * 
 * Chức năng chính:
 * 1. Định nghĩa cấu trúc dữ liệu sự kiện đặc biệt (hỗ trợ chuỗi sự kiện)
 * 2. Kiểm tra điều kiện kích hoạt sự kiện (hỗ trợ đường dẫn biến lồng nhau)
 * 3. Áp dụng hiệu ứng sự kiện (sửa biến trò chơi, hỗ trợ thao tác set/add/push)
 * 4. Gửi văn bản sự kiện dựng sẵn (định dạng SLG_MODE)
 * 5. Ngăn ngừa kích hoạt trùng lặp sự kiện
 * 6. Hỗ trợ chuỗi sự kiện thông qua currentSpecialEvent
 * 
 * Các hàm chính xuất ra ngoài:
 * - checkSpecialEvents(): Kiểm tra xem có sự kiện đặc biệt nào đủ điều kiện không (sắp xếp theo độ ưu tiên)
 * - triggerSpecialEvent(event, options): Kích hoạt sự kiện đặc biệt chỉ định
 * - getTriggeredEvents(): Lấy danh sách ID sự kiện đã kích hoạt
 * - resetEventTrigger(eventId): Đặt lại trạng thái kích hoạt của sự kiện chỉ định
 * 
 * Hàm nội bộ:
 * - getValueByPath(path): Lấy giá trị biến theo đường dẫn (hỗ trợ lồng nhau như "npcFavorability.C")
 * - setValueByPath(path, newValue): Thiết lập giá trị biến theo đường dẫn
 * - checkCondition(value, condition, path): Kiểm tra một điều kiện đơn lẻ có thỏa mãn không
 * - checkEventConditions(event): Kiểm tra toàn bộ điều kiện của sự kiện
 * - applyEventEffects(event): Áp dụng hiệu ứng sự kiện
 * - markEventTriggered(eventId): Đánh dấu sự kiện đã kích hoạt
 * 
 * Giải thích cấu trúc dữ liệu sự kiện:
 * - id: Mã định danh duy nhất (dùng để chống trùng lặp và chuỗi sự kiện)
 * - name: Tên sự kiện (dùng để gỡ lỗi / hiển thị)
 * - priority: Độ ưu tiên (số càng lớn càng ưu tiên; nút nối tiếp của chuỗi sự kiện đang diễn ra luôn ưu tiên hơn đầu chuỗi mới, xem checkSpecialEvents)
 * - conditions: Đối tượng điều kiện kích hoạt (hỗ trợ kiểm tra min/max/equals/in)
 * - effects: Đối tượng hiệu ứng (hỗ trợ thao tác set/add/push)
 * - text: Văn bản dựng sẵn (định dạng SLG_MODE)
 * 
 * Quan hệ phụ thuộc:
 * - Phụ thuộc vào các biến trạng thái trong game-state.js
 * - Phụ thuộc vào hàm kiểm tra môi trường render trong game-utils.js
 * - Phụ thuộc vào hàm parseLLMResponse trong game-events.js
 */

// ==================== ĐỊNH NGHĨA SỰ KIỆN ĐẶC BIỆT ====================
/**
 * Giải thích cấu trúc dữ liệu sự kiện:
 * {
 *   id: string,           // Mã định danh duy nhất, dùng để chống kích hoạt lặp
 *   name: string,         // Tên sự kiện (dùng để gỡ lỗi)
 *   priority: number,     // Độ ưu tiên, số càng lớn càng được kiểm tra trước
 *   conditions: {         // Điều kiện kích hoạt, thỏa mãn hết mới kích hoạt
 *     variablePath: {     // Đường dẫn biến, hỗ trợ lồng nhau như "npcFavorability.C"
 *       min: number,      // Giá trị tối thiểu (tùy chọn)
 *       max: number,      // Giá trị tối đa (tùy chọn)
 *       equals: any,      // Khớp chính xác (tùy chọn)
 *       in: array         // Giá trị nằm trong mảng (tùy chọn)
 *     }
 *   },
 *   effects: {            // Thay đổi biến sau khi kích hoạt
 *     variablePath: value | { add: number } | { set: value }
 *   },
 *   text: string          // Văn bản dựng sẵn cần gửi (định dạng SLG_MODE)
 * }
 */

const specialEvents = [
    {
        id: "Apprenticeship_Storyline_1",
        name: "Bái sư Linh Tuyết Phi 1",
        priority: 999,
        conditions: {
            currentWeek: { min: 4 }  // Tuần thứ 4 (cuối tháng thứ nhất)
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '天山派外堡' },  
            companionNPC: { push: '苓雪妃' }
        }, 
        text: `<SLG_MODE>

<MAIN_TEXT>
Tuần mới, một ngày nọ trên quan đạo, ánh nắng có phần chói mắt. Ngươi cưỡi trên lưng ngựa, cảm thấy mông sắp bị xóc nảy thành tám mảnh rồi — con ngựa tồi chết tiệt này, chạy lên cứ như lên cơn co giật, bốn vó mỗi chân một phách, cứ như giữa chúng có thâm thù đại hận gì vậy. Đồng hành cùng ngươi là bốn ngoại môn đệ tử cũng mới nhập môn chưa lâu giống ngươi; ai nấy đều mặc kình trang thường phục, bên hông đeo trường kiếm, trông cũng ra dáng người trong giang hồ lắm.|沙漠|08:30|none|none

Thiếu niên tên A Phúc ở bên trái ngươi khẽ hỏi: "Sư huynh, chỗ hẹn gặp với đoàn xe chở hàng có phải là dịch trạm phía trước không?" Hắn chỉ tay về phía dịch trạm đổ nát đằng xa. Ngươi gật đầu đáp lại. Lần này xuống núi, các ngươi phụng mệnh đi tiếp ứng đoàn xe thu mua lương thực; theo lý mà nói chỉ là việc vặt thường ngày chẳng có gì lạ, thế nhưng chẳng hiểu sao, từ nãy đến giờ trong lòng ngươi cứ bồn chồn bất an — y như hồi nhỏ ăn vụng đồ cúng trên bàn thờ, luôn có cảm giác giây tiếp theo sẽ gặp báo ứng. Nhưng ngươi chẳng nói gì, chỉ vô thức siết chặt chuôi kiếm.|沙漠|08:45|none|none

Chẳng mấy chốc các ngươi đã thúc ngựa tới nơi. Bức tường đất đổ nát, cổng trạm sụp lở, xung quanh là bãi cỏ Gobi vàng úa khô cằn; gió thổi qua cuốn theo cát sỏi vụn vặt quất lên mặt rát buốt. Bốn bề tĩnh lặng quá mức, trên quan đạo chẳng có lấy một bóng người, bên trong dịch trạm cũng không có nửa điểm động tĩnh. Đúng lý ra đoàn xe phải đến từ sớm rồi mới phải. Ngươi phát hiện trên quan đạo trước cửa dịch trạm có vết bánh xe, nhìn độ nông sâu hẳn mới qua chưa đầy nửa ngày, vậy mà đoàn xe lại bặt vô âm tín…… Tim ngươi bỗng đập dồn dập: "Không ổn, chỗ này có vấn đề——"|废墟|09:15|none|none

Phập! Một tiếng vang trầm đục, A Phúc đột ngột ngã nhào khỏi lưng ngựa, giữa ngực cắm một mũi trọng tiễn lông đuôi vẫn còn rung bần bật. Tiếng hô của ngươi còn chưa kịp thốt ra thì tiếng xé gió đã vang lên từ bốn phương tám hướng, mưa tên dày đặc như bầy châu chấu lao tới. Ngươi theo bản năng nghiêng người né tránh, một mũi tên sượt qua bả vai ngươi, xé toạc một mảnh vải áo. Phía sau vang lên tiếng kêu thảm — ngươi ngoái đầu nhìn lại, một vị sư huynh cả người lẫn ngựa ầm ầm ngã xuống đất; ba mũi tên cùng lúc găm trúng hắn, một ở vai, một ở đùi, còn một mũi đóng thẳng lên lưng ngựa.|沙漠|09:20|none|none

"Chết tiệt!" Ngươi giật mạnh dây cương quay đầu ngựa, "Mau chạy! Quay về——" Lời còn chưa dứt, phía sau những đụn cát hai bên quan đạo bỗng ùa ra một đội kỵ binh trang bị tận răng. Chiến giáp đen kịt, áo choàng đỏ thẫm, tay lăm lăm loan đao và cường cung — là Quân Cầm Sinh Tây Hạ! Ít nhất phải có ba mươi kỵ! Tên sĩ quan dẫn đầu nở nụ cười dữ tợn, dùng thứ tiếng Hán cứng ngắc gào lên: "Đám nhãi con phái Thiên Sơn! Hôm nay một đứa cũng đừng hòng chạy thoát!" Đầu óc ngươi lập tức xoay chuyển: đoàn xe e rằng đã bị tiêu diệt sạch rồi, địch quân đã mai phục sẵn từ lâu — tin tức bị lộ rồi! Đây là một cái bẫy! "Chạy!" Ngươi khản giọng gào lên, "Tản ra mà chạy! Về môn phái cầu viện!"|沙漠|09:25|none|none

Tiếng vó ngựa truy binh vang lên sau lưng như sấm rền. Ngươi liều mạng quất dây cương, hận không thể tự mình mọc thêm bốn chân. Khóe mắt liếc thấy đám Quân Cầm Sinh phía sau thành thục giương cung lắp tên ngay trên lưng ngựa, tiếng xé gió lại lần nữa vang lên! Ngươi theo bản năng cúi rạp người xuống, một mũi tên sượt qua đỉnh đầu bay vút qua, cắt đứt mấy sợi tóc. Trái tim đập điên cuồng trong lồng ngực, cổ họng khô rát, mồ hôi lạnh chảy ròng ròng dọc sống lưng. Vị sư đệ phía sau bên trái kêu thảm một tiếng, trúng tên sau lưng rồi lăn nhào khỏi ngựa. Giờ chỉ còn lại ngươi và một thiếu niên khác tên Cẩu Oa.|沙漠|09:35|none|none

"Đừng ngoái đầu lại!" Ngươi rống lên, "Chạy đi! Báo cho môn phái biết! Quân Cầm Sinh đã nắm rõ tuyến đường vận lương của chúng ta rồi!" Hai người điên cuồng thúc ngựa lao đi, truy binh sau lưng ngày một áp sát, ngươi có thể nghe rõ tiếng la hét của bọn chúng, nghe rõ cả tiếng dây cung kéo căng. Cách Ngoại Bảo vẫn còn hơn hai mươi dặm đường, ngươi không biết mình có chạy nổi về tới nơi hay không, nhưng ngươi bắt buộc phải chạy — ít nhất phải có một người sống sót quay về báo tin! Ngựa của Cẩu Oa bỗng khụy chân chao đảo suýt ngã. Ngươi liếc nhìn sang, chân con ngựa đã cắm một mũi tên. "Sư huynh! Ngựa của đệ bị thương rồi!" Giọng Cẩu Oa đã pha lẫn tiếng nức nở.|沙漠|09:50|none|none

Ngươi cắn chặt răng, còn chưa kịp nói gì thì phía sau lại vang lên một tiếng trầm đục nữa — Cẩu Oa ngã sấp khỏi lưng ngựa, sau gáy cắm phập một mũi tên. Con ngựa của hắn hí vang hoảng loạn lao thêm vài bước rồi cũng ầm ầm đổ rạp. Ngươi nghiến chặt hàm răng, điên cuồng quất roi ngựa; con ngựa tồi đau đớn phát ra tiếng hí thê lương, bốn vó tung bay. Nước mắt làm nhòe tầm nhìn của ngươi, ngươi giơ tay áo quệt bừa một cái; các sư huynh đệ cùng xuống núi đều chết sạch cả rồi, chỉ còn lại một mình ngươi thôi. "Chết tiệt! Chết tiệt! Chết tiệt!" Ngươi vừa chạy vừa chửi rủa, chẳng rõ là đang chửi kẻ địch, hay đang tự chửi sự bất lực của chính mình.|沙漠|10:00|none|none

Kỳ lạ thay, trận mưa tên phía sau bỗng nhiên ngừng bặt. Ngươi sững người một thoáng, theo bản năng ngoái đầu nhìn — đội Quân Cầm Sinh kia vẫn bám đuổi không rời, nhưng quả thực không bắn tên nữa; bọn chúng giữ khoảng cách chừng bảy mươi bước, chẳng nhanh chẳng chậm bám theo sau ngươi. Trong lòng ngươi dấy lên nghi hoặc: "Sao chúng không bắn? Chẳng lẽ hết tên rồi? Không đúng, vừa rồi chúng bắn nhiều tên như vậy, chắc chắn vẫn còn dự trữ. Vậy tại sao……" Địa hình phía trước ngươi rất quen thuộc — đi thêm mười dặm nữa là tới cửa hẻm núi dẫn về môn phái rồi! Chỉ cần xông vào hẻm núi, băng qua lối đi hẹp đó, là có thể tới được Ngoại Bảo phái Thiên Sơn! Hy vọng ngay trước mắt rồi!|山谷|10:15|none|none

Tim ngươi đập càng lúc càng nhanh, con ngựa tồi dường như cũng cảm nhận được, dốc hết chút sức lực cuối cùng mà phi nước đại. Gió rít bên tai, ngươi đã có thể trông thấy đường nét vách núi quen thuộc ở đằng xa — nơi đó chính là đường về nhà! Trong đầu ngươi bỗng lóe lên một ý nghĩ: "Thế nhưng…… tại sao truy binh vẫn chưa bắn tên?" Một suy đoán nổ tung trong óc ngươi — chúng đang theo dõi ngươi! Chúng muốn để ngươi sống sót quay về, muốn ngươi dẫn đường cho chúng tìm tới lối vào bí mật của phái Thiên Sơn! Trái tim ngươi lập tức lạnh toát. Quân Cầm Sinh Tây Hạ vẫn luôn lùng sục tung tích của phái Thiên Sơn, nhưng cửa hẻm núi giấu cực kỳ kín đáo, người ngoài căn bản chẳng thể nào tìm ra. Còn ngươi lúc này chẳng khác nào một con thỏ hoảng loạn mất khôn, đang dẫn bầy sói về thẳng hang ổ của mình. Trong Ngoại Bảo vẫn còn mấy ngàn nạn dân — người già, trẻ nhỏ, phụ nữ — đều là những bá tánh vô tội mà phái Thiên Sơn đã cứu về suốt bao năm qua; nếu người Tây Hạ tìm thấy lối vào, nếu bọn chúng mang tin này về đại doanh Quân Cầm Sinh…… Ngươi chẳng dám nghĩ tiếp nữa.|山谷|10:30|none|none
</MAIN_TEXT>

<SUMMARY>
Ngươi cùng bốn sư huynh đệ ngoại môn phụng mệnh tới dịch trạm tiếp ứng đoàn xe vận lương, dọc đường bỗng sinh dự cảm chẳng lành. Khi tới nơi mới thấy dịch trạm không một bóng người, đoàn xe bặt vô âm tín. Đột nhiên bị Quân Cầm Sinh Tây Hạ mai phục tập kích, A Phúc, Cẩu Oa cùng các sư huynh đệ lần lượt trúng tên bỏ mạng, chỉ còn một mình ngươi liều chết thoát thân. Truy binh bỗng nhiên ngừng bắn tên, giữ khoảng cách bám theo. Ngươi chợt bừng tỉnh — kẻ địch muốn lợi dụng ngươi để tìm ra cửa hẻm núi bí mật của phái Thiên Sơn; trong Ngoại Bảo còn có mấy ngàn nạn dân vô tội, ngươi rơi vào bước đường cùng tiến thoái lưỡng nan.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Quân Cầm Sinh Tây Hạ bám đuổi không buông, ngươi nhận ra bọn chúng muốn lợi dụng ngươi để tìm ra lối vào phái Thiên Sơn. Tiếp tục chạy về phía hẻm núi sẽ làm bại lộ vị trí môn phái, còn dừng lại thì chắc chắn phải chết.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "10:30",
    "用户": {
        "位置变动": "山道"
    },
    "当前NPC": {},
    "剧情基调": {
        "基调归类": "紧张",
        "置信度": 0.90,
        "判定依据": "Bị mai phục đồng bạn toàn diệt, một thân dẫn địch vào rừng hiểm"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Apprenticeship_Storyline_2",
        name: "Bái sư Linh Tuyết Phi 2",
        priority: 998,
        conditions: {
            currentSpecialEvent: { equals: 'Apprenticeship_Storyline_1' } 
        },
        effects: {},  // Không đổi thuộc tính
        text: `<SLG_MODE>

<MAIN_TEXT>
Ngươi ép mình hít sâu một hơi, cố ý giảm tốc độ ngựa lại; con ngựa tồi vốn cũng đã chạy đến thở hồng hộc, vừa thấy ngươi thu dây cương liền chậm hẳn lại ngay. Tiếng vó ngựa phía sau cũng chậm theo. Lòng ngươi chùng xuống — quả nhiên! Bọn chúng đang bám theo ngươi thật! "Lũ khốn kiếp chết tiệt……" Ngươi khẽ chửi thầm, lòng bàn tay túa đầy mồ hôi lạnh. Ngươi hít sâu một hơi, tim đập loạn nhịp. "Xin lỗi…… cha mẹ……" Phía trước hiện ra một ngã ba đường — bên trái dẫn về hẻm núi, bên phải là một khu rừng núi hoang vu chẳng dấu chân người, bên trong đầy rẫy dã thú và độc trùng, ngay cả thợ săn cũng chẳng dám bén mảng; nghe mấy lão kể chuyện ở Ngoại Bảo bảo rằng sâu trong khu rừng này còn có lệ quỷ trú ngụ, kẻ nào bước vào đều mất tích không dấu vết. Ngươi giật mạnh dây cương, con ngựa tồi hí vang quẹo sang phải, lao thẳng vào khu rừng rậm rạp.|山道|10:45|none|none

"Hử? Thằng nhóc đó rẽ sang phải rồi!" Phía sau vang lên tiếng hô của Quân Cầm Sinh, "Đuổi theo! Đừng để nó chạy thoát!" Ngươi nghiến răng, liều mạng chui sâu vào trong rừng. Cành cây cào rách y phục, quất xước cả gò má, ngươi cũng chẳng màng. Con ngựa tồi chạy loạng choạng trong rừng cây, mấy phen suýt ngã nhào. Mười dặm, mười một dặm, mười hai dặm…… Ngươi chẳng biết mình đã chạy bao lâu, chỉ biết sắc trời dần tối, ánh sáng trong rừng càng lúc càng âm u. Hơi thở của con ngựa tồi khò khè như ống bễ, bốn vó run rẩy. "Cố lên chút nữa…… cố thêm chút nữa thôi……" Ngươi khẽ vỗ lên cổ con ngựa để tiếp sức cho nó, lại như đang tự lẩm bẩm với chính mình.|树林|13:00|none|none

Đột nhiên — Rắc! Hai chân trước của con ngựa tồi vấp phải một rễ cây lớn chắn ngang mặt đất, cả con ngựa chúi đầu ngã sấp xuống! Ngươi bị hất văng ra ngoài, lăn lộn trên mặt đất mấy vòng, lưng đập mạnh vào một thân cây, đau đến mức tối sầm mặt mũi. Con ngựa tồi nằm dưới đất giãy giụa co giật, phát ra tiếng hí thê thiết. Tiếng vó ngựa phía sau ngày càng gần. Toàn thân ngươi đau nhức rã rời, xương sườn có lẽ đã gãy mất mấy chiếc, cánh tay trái cũng chẳng nhúc nhích nổi nữa, trong miệng toàn mùi máu tanh. Nhưng ngươi vẫn lảo đảo đứng dậy. Tay ngươi lần tìm chuôi kiếm bên hông — đó là thanh trường kiếm chế thức phát lúc nhập môn, ngay cả kiếm pháp ngươi cũng chưa học trọn vẹn, ngày thường nhiều nhất chỉ dùng để bổ củi, thỉnh thoảng còn suýt bổ trúng chân mình.|树林|14:00|none|none

Keng—— tiếng kiếm tuốt vỏ vang lên thanh thúy dị thường giữa khu rừng tĩnh mịch. Ngươi tay phải nắm kiếm, bày ra thế khởi thủ còn chưa thành thục — dẫu tư thế chắc chắn xiêu vẹo méo mó, dẫu hai chân đang run cầm cập, dẫu ngươi biết rõ mình hoàn toàn chẳng phải đối thủ của đám kỵ binh tinh nhuệ kia. Nhưng ngươi không thể làm mất mặt phái Thiên Sơn. "Đến đây…… lũ súc sinh……" Ngươi nắm chặt thanh kiếm. Đám kỵ binh Quân Cầm Sinh thúc ngựa vây kín xung quanh, tên sĩ quan dẫn đầu cười lạnh giơ cao loan đao: "Bắt sống lấy nó cho ta, lát nữa bẻ gãy từng ngón tay một, chẳng tin nó không chịu khai hang ổ bọn giặc Thiên Sơn ở đâu." Ngươi cắn chặt răng, tay phải giữ kiếm, dù biết rõ mình chẳng thể địch nổi, nhưng ít nhất — ít nhất cũng phải chết trong tư thế đứng thẳng.|树林|14:10|none|none

"Hừ, cũng có chút cốt khí đấy——" Phảng phất như ảo giác, chẳng biết từ đâu vọng lại một giọng nữ, ngay sau đó một bóng đen tựa quỷ mị lướt vụt qua giữa rừng cây. Rắc! Đầu tên sĩ quan dẫn đầu bị vặn ngược ra sau lưng; gã trợn trừng hai mắt, chưa kịp rên một tiếng đã thẳng đơ ngã nhào khỏi lưng ngựa. "Cái gì——!" Đám Quân Cầm Sinh còn lại chưa kịp hoàn hồn thì bóng đen kia lại lướt qua lướt lại. Kèm theo từng tiếng vang trầm đục, lại thêm mấy tên xui xẻo bị vặn gãy cổ rơi ngựa ngã xuống đất. Ngươi thậm chí còn chẳng nhìn rõ bóng người kia di chuyển thế nào — chỉ thấy tàn ảnh lướt qua, rồi lập tức có kẻ ngã gục. "Ma! Có ma!" "Mau chạy——!" Đám Quân Cầm Sinh còn lại sợ vỡ mật, giật dây cương toan bỏ chạy.|树林|14:20|none|none

Nhưng đã quá muộn — bóng đen luồn lách giữa rừng cây, mỗi lần lóe hiện lại cướp đi một mạng người; khinh công nhanh đến mức căn bản chẳng giống thứ con người có thể làm được. Chưa đầy một tuần trà, hơn ba mươi tinh nhuệ Quân Cầm Sinh đã bị tiêu diệt sạch sẽ. Khu rừng lại chìm vào tĩnh mịch. Tim ngươi đập thình thịch, mồ hôi lạnh chảy dọc sống lưng. Ngươi chợt nhớ tới lời đồn ở Ngoại Bảo — sâu trong khu rừng này có lệ quỷ trú ngụ…… Lòng ngươi rợn tóc gáy: "Chẳng lẽ…… thực sự là ma thật sao?" Ngươi lẩm bẩm thành tiếng, theo bản năng lùi lại, mũi kiếm chĩa ra tứ phía.|树林|14:40|none|none

Gió thổi qua ngọn cây, phát ra tiếng vi vu quỷ dị. Ánh tà dương kéo dài bóng cây trông như từng con quái vật nhe nanh múa vuốt. Tay ngươi đang run rẩy, nhưng vẫn nắm chặt thanh kiếm không buông — dù có là ma, ngươi cũng phải liều mạng một phen! Lại lùi thêm hai bước. Đột nhiên — lưng ngươi đụng phải thứ gì đó mềm mại ấm nóng. Không đúng! Là người! Có người đứng ngay sau lưng ngươi! "Á——!" Ngươi kinh hãi hét lên một tiếng, theo bản năng xoay người lại, trường kiếm trong tay vung ngang chém tới! Keng—— lưỡi kiếm vạch ra một tia hàn quang giữa không trung, thế nhưng lại đột ngột khựng lại ở nơi cách yết hầu đối phương đúng ba tấc.|树林|15:00|苓雪妃:特殊CG1|none

Đối phương chỉ hờ hững đưa ra hai ngón tay, liền kẹp chặt lấy lưỡi kiếm ngươi dốc toàn lực vung ra — nhẹ nhàng chẳng khác nào kẹp một chiếc đũa. Lúc này ngươi mới nhìn rõ người trước mặt. Đó là một nữ tử, nói đúng hơn là một nữ tử đẹp đến mức khiến người ta nghẹt thở — dẫu trên gương mặt nàng viết đầy vẻ mệt mỏi và lạnh lùng, cả người tỏa ra hơi thở băng giá ngăn người lạ chớ gần. Mái tóc đen dài hơi rối bời, áo trắng váy đen bên ngoài khoác chiếc áo choàng lông chồn đen, đôi mắt màu đỏ thẫm lạnh lẽo dò xét ngươi. Bắt mắt nhất là đôi tai thỏ đen rủ xuống trên đỉnh đầu nàng — khẽ đung đưa dưới ánh chiều tà.|树林|15:15|苓雪妃:特殊CG1|none

"Ngươi……" Giọng ngươi run rẩy, "Ngươi là……" "Thiếp thân chính là người muốn hỏi ngươi," nữ tử buông ngón tay đang kẹp lưỡi kiếm ra, giọng điệu lạnh băng, "Tự ý xông vào Cấm Lâm, có mục đích gì?" Ánh mắt nàng càng lúc càng lạnh, như thể đang nhìn một con sâu cái kiến chẳng biết sống chết: "Khu rừng này đã bỏ hoang nhiều năm, thiếp thân cũng thanh tịnh ở đây bấy lâu nay. Ngươi là kẻ đầu tiên xông vào." Lúc này ngươi mới sực tỉnh — người vừa tàn sát sạch đám Quân Cầm Sinh kia chính là nữ tử trước mắt! Hơn nữa, nàng rõ ràng chẳng hề hoan nghênh ngươi.|树林|15:30|苓雪妃:严肃|none
</MAIN_TEXT>

<SUMMARY>
Ngươi nhận ra Quân Cầm Sinh đang bám theo mình hòng tìm lối vào phái Thiên Sơn, bèn liều mạng rẽ vào Cấm Lâm tương truyền có lệ quỷ. Trên đường trốn chạy con ngựa ngã quỵ, ngươi trọng thương bị địch quân bao vây. Thời khắc nguy cấp, một bóng đen lao ra từ rừng rậm, trong chớp mắt tiêu diệt sạch hơn ba mươi Quân Cầm Sinh. Trong cơn kinh hãi, ngươi phát hiện người cứu mình là một mỹ nhân dung mạo tuyệt trần — tóc đen mắt đỏ, trên đầu rủ xuống đôi tai thỏ đen. Nàng dùng giọng điệu lạnh băng chất vấn vì sao ngươi tự ý xông vào Cấm Lâm, hiển nhiên chẳng hề hoan nghênh sự xuất hiện của ngươi.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Nữ tử tai thỏ thần bí đã cứu ngươi, nhưng nàng hiển nhiên vô cùng bất mãn trước việc ngươi tự ý xông vào. Ngươi đang trọng thương, buộc phải tìm cách giải thích lai lịch và giành lấy sự tín nhiệm của nàng.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "15:30",
    "用户": {
        "位置变动": "树林"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "不变",
            "位置变动": "树林"
        }
    },
    "剧情基调": {
        "基调归类": "激昂",
        "置信度": 0.80,
        "判定依据": "Trọng thương bị vây, nữ tử thần bí xuất hiện tiêu diệt toàn bộ địch"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Apprenticeship_Storyline_3",
        name: "Bái sư Linh Tuyết Phi 3",
        priority: 997,
        conditions: {
            currentSpecialEvent: { equals: 'Apprenticeship_Storyline_2' } 
        },
        effects: {},  // Không đổi thuộc tính
        text: `<SLG_MODE>

<MAIN_TEXT>
"Vãn bối không, không cố ý xông vào đâu ạ!" Ngươi vội vàng giải thích, giọng vì căng thẳng mà có phần lắp bắp, "Vãn bối là ngoại môn đệ tử phái Thiên Sơn! Hôm nay phụng mệnh đi tiếp ứng đoàn xe thu mua lương thực của môn phái, kết quả bị Quân Cầm Sinh Tây Hạ mai phục——" Ngươi tuôn một tràng kể rõ ngọn ngành sự việc: đồng bạn đều đã trận vong, bản thân bị truy sát, nhận ra kẻ địch muốn lợi dụng mình để tìm lối vào phái Thiên Sơn nên cố ý dẫn bọn chúng chạy vào khu rừng này. "Để chúng không tìm thấy Ngoại Bảo, vãn bối chỉ còn cách chạy về phía này……" Ngươi nuốt nước bọt, "Vãn bối thực sự không biết đây là nơi tiền bối ẩn cư…… Xin lỗi tiền bối!"|树林|15:35|苓雪妃:平静|none

Nữ tử không chút biểu cảm lắng nghe hết lời, đôi mắt đỏ thẫm quét qua người ngươi một lượt, cuối cùng dừng lại trên bộ kình trang chế thức phái Thiên Sơn rách nát thấm đầy máu bùn của ngươi. "Phái Thiên Sơn……" Nàng khẽ lẩm bẩm, trong giọng điệu mang theo một tia cảm xúc phức tạp, "Hừ." Nàng bỗng cười lạnh một tiếng: "Để bảo vệ môn phái, thà dẫn truy binh vào chốn hiểm địa chưa rõ, đẩy bản thân vào tử địa sao?" "Phải." Ngươi gật đầu. "Ngu xuẩn." Nàng nhàn nhạt thốt ra hai chữ, "Chỉ bằng một mạng của ngươi, đổi lại được cái gì? Phái Thiên Sơn bây giờ, thêm một ngươi chẳng nhiều, bớt một ngươi chẳng ít." Lời của nàng như lưỡi dao đâm thẳng vào tim ngươi, nhưng ngươi không phản bác — vì ngươi biết nàng nói toàn sự thật.|树林|15:40|苓雪妃:不满|none

Ánh mắt nàng cuối cùng dừng lại trên bàn tay vẫn nắm chặt chuôi kiếm không buông của ngươi — tuy mũi kiếm đang run lẩy bẩy, nhưng ngươi trước sau vẫn chẳng hề nới lỏng tay. "Đứng thẳng lưng lên." Nàng đột ngột nói. "Hả?" "Để thiếp thân xem tư thế đứng của ngươi." Ngươi sững người một thoáng, nén đau đứng thẳng thân mình, bày ra thế khởi thủ mới học được đúng một tháng. Tuy toàn thân chỗ nào cũng đau nhức, tuy tư thế chắc chắn xiêu vẹo méo mó, nhưng ngươi vẫn dốc sức làm cho thật chuẩn. Nữ tử nhìn ngươi chằm chằm một lát, bỗng bước lại gần.|树林|15:45|苓雪妃:平静|none

"Trọng tâm lệch rồi." Nàng dùng mũi chân đá nhẹ vào chân trái ngươi, lực đạo chẳng nặng, nhưng ngươi suýt nữa ngã nhào, "Cổ tay cầm kiếm quá cứng nhắc. Kiếm ý tán loạn." "Ta……" "Câm miệng." Nàng đi quanh ngươi một vòng, cứ như đang đánh giá một món hàng thứ phẩm, "Căn cốt tầm thường, tư chất thấp kém. Nội lực mỏng manh, kiếm pháp nát bét." Từng câu từng chữ cứ như mũi dao ghim thẳng vào tim ngươi. "Đây chính là trình độ đệ tử phái Thiên Sơn hiện nay sao?" Nàng cười lạnh, "Chẳng trách……" Nàng không nói hết câu, nhưng vẻ khinh miệt và thất vọng trong giọng nói khiến mặt ngươi nóng bừng. Ngươi thầm nhủ trong bụng: "Vị tiền bối này võ công tuy cao, nhưng cái miệng cũng độc địa quá thể, giá mà nàng nương miệng một chút thì ta cũng chẳng đến nỗi muốn tìm cái lỗ nẻ mà chui xuống." Còn ngoài miệng thì nửa lời cũng chẳng dám ho he.|树林|15:48|苓雪妃:特殊CG2|none

"Tuy nhiên……" Nàng bỗng dừng bước, đứng trước mặt ngươi, "Đối diện tử cục tất sát, không hề quỳ gối cầu xin, cũng chẳng lâm trận bỏ chạy. Thà dẫn địch vào hiểm địa, chứ quyết không bán đứng môn phái." Ánh mắt nàng vẫn lạnh nhạt như cũ, "Coi như còn có vài phần khí tiết." Ngươi ngẩn người. Đây là…… lời khen sao?|树林|15:50|苓雪妃:特殊CG2|none

"Thiếp thân thực sự nhìn không nổi trình độ đệ tử phái Thiên Sơn bây giờ nữa rồi." Nàng trầm ngâm giây lát, đôi tai thỏ đen khẽ động đậy, "Thôi vậy, thiếp thân sẽ thu ngươi làm đồ đệ, đích thân uốn nắn một phen." Cái gì cơ?! Đầu óc ngươi ong lên một tiếng. Thu đồ đệ? Vị nữ tử lạnh lùng diễm lệ tuyệt luân, võ công tuyệt thế trước mắt này, lại muốn thu ngươi làm đồ đệ ư? Chuyện này…… đây là bánh từ trên trời rơi xuống sao? Không đúng!|树林|15:53|苓雪妃:平静|none

"Vãn bối…… vãn bối không thể." Ngươi cắn răng nói. "Hử?" Nữ tử ngoái đầu lại, ánh mắt đầy nguy hiểm, "Ngươi đang từ chối thiếp thân sao?" "Không phải……" Trán ngươi rịn mồ hôi, "Là vãn bối đã bái nhập phái Thiên Sơn rồi, tuy là ngoại môn đệ tử, nhưng cũng là chính thức nhập môn. Theo quy củ giang hồ, không thể bái sư thêm nơi khác, nếu không chính là phản bội sư môn……" "Quy củ giang hồ?" Nàng cười lạnh, "Quy củ của phái Thiên Sơn, cần một ngoại môn đệ tử như ngươi dạy ta sao?" "Vãn bối không…… ý vãn bối là……"|树林|15:57|苓雪妃:不满|none

"Hay là," nàng nheo mắt lại, "ngươi thấy thiếp thân không xứng làm sư phụ ngươi?" "Không dám không dám!" Ngươi vội vàng xua tay lắc đầu, "Tiền bối võ công cái thế, vãn bối trèo cao không nổi! Chỉ là…… chỉ là thực sự không thể làm trái quy củ sư môn……" Nữ tử nhìn ngươi chằm chằm, không nói một lời. Khu rừng tĩnh lặng đến đáng sợ. Tim ngươi đập điên cuồng, mồ hôi lạnh chảy dọc sống lưng. Nhưng ngươi vẫn nghiến răng, không hề đổi lời. Ngươi nghĩ thầm: "Thôi xong, hôm nay chắc phải bỏ mạng ở đây rồi."|树林|16:00|苓雪妃:严肃|none
</MAIN_TEXT>

<SUMMARY>
Ngươi giải thích với nữ tử thần bí chuyện bị Quân Cầm Sinh phục kích và phải dẫn địch vào rừng. Nữ tử tuy chế giễu ngươi ngu xuẩn, nhưng cũng ghi nhận khí tiết thà chết không bán đứng môn phái của ngươi. Sau khi kiểm tra thế đứng và căn cốt của ngươi, nàng độc mồm nhận xét ngươi tư chất tầm thường, kiếm pháp nát bét, song lại bất ngờ ngỏ ý muốn thu ngươi làm đồ đệ. Vì đã bái nhập phái Thiên Sơn, theo quy củ giang hồ không thể đầu quân sư môn khác nên ngươi đành liều mình từ chối. Ánh mắt nữ tử lạnh hẳn đi, gặng hỏi có phải ngươi khinh thường nàng hay không, bầu không khí nhất thời căng như dây đàn.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Nữ tử thần bí đề nghị thu ngươi làm đồ đệ, ngươi lấy lý do quy củ giang hồ để khéo léo từ chối, khiến nàng hiển nhiên vô cùng bất mãn. Bầu không khí giằng co, ngươi chẳng rõ bước tiếp theo nàng sẽ làm gì.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "16:00",
    "用户": {
        "位置变动": "树林"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "不变",
            "位置变动": "树林"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Đối thoại lạnh băng đánh giá tư chất, từ chối bái sư gây thế giằng co"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Apprenticeship_Storyline_4",
        name: "Bái sư Linh Tuyết Phi 4",
        priority: 996,
        conditions: {
            currentSpecialEvent: { equals: 'Apprenticeship_Storyline_3' } 
        },
        effects: {},  // Không đổi thuộc tính
        text: `<SLG_MODE>

<MAIN_TEXT>
Hồi lâu sau—— "Hừ." Nàng bỗng khẽ cười một tiếng, đưa tay đặt lên chuôi kiếm bên hông. Xong đời rồi. Lòng ngươi chùng xuống. Vừa rồi mình từ chối nàng, chọc nàng phật ý rồi, giờ nàng định giết người diệt khẩu đây mà. Ngươi nắm chặt thanh kiếm trong tay, dẫu biết mình căn bản chẳng phải đối thủ của nàng — đừng nói đánh thắng, đỡ nổi một chiêu dưới tay nàng cũng đã khó — nhưng ngươi vẫn bày ra tư thế phòng thủ. Ít nhất…… ít nhất cũng phải chết cho có tôn nghiêm một chút.|树林|16:05|苓雪妃:严肃|none

"Ngươi sợ không?" Giọng nàng thoảng qua. "Sợ." Ngươi thành thật đáp, giọng nói đang run rẩy, "Nhưng…… nhưng quy củ cần giữ vẫn phải giữ. Lời cần nói vẫn phải nói." "Ồ?" Nàng nhướng mày, "Biết thiếp thân muốn giết ngươi à?" "Vãn bối…… vãn bối đoán là vậy." Ngươi nuốt khan một ngụm, cố gắng giữ giọng không run quá dữ, "Nhưng tiền bối cao nghĩa, cứu mạng vãn bối, vãn bối cảm kích vô cùng. Nếu vì lời nói của vãn bối mạo phạm, chọc tiền bối không vui…… vậy vãn bối xin nhận."|树林|16:10|苓雪妃:平静|none

Khóe môi nữ tử nhếch lên một độ cong cực nhạt. Nụ cười ấy thoáng qua trong chớp mắt, nhưng ngươi thực sự đã nhìn thấy. Nàng cầm ngang thanh kiếm trong tay đưa tới trước mặt ngươi. "Cầm lấy." Ngươi sững người một thoáng, đưa tay đón lấy thanh kiếm ấy. Thân kiếm thon dài, toàn thân đen tuyền, mũi kiếm lại ánh lên hàn quang nhàn nhạt, nhìn qua liền biết chẳng phải phàm thiết. Quan trọng nhất là — trên chuôi kiếm có khắc dấu hiệu của phái Thiên Sơn — một đóa tuyết liên quấn quanh bảo kiếm!|树林|16:15|苓雪妃:微笑|none

"Cái, cái này là……" Ngươi trân trối mở to hai mắt. "Huy hiệu phái Thiên Sơn." Nàng nhàn nhạt đáp, "Nhìn thấy chưa?" "Tiền bối…… tiền bối cũng là người phái Thiên Sơn sao?!" "Linh Tuyết Phi, đệ tử đời thứ bảy phái Thiên Sơn." Đôi tai thỏ của Linh Tuyết Phi khẽ rung lên, "Tính ra, là trưởng bối của ngươi." Linh Tuyết Phi?! Đầu óc ngươi lại ong lên một tiếng nữa. Cái tên này thuở nhỏ ngươi từng nghe mãi từ miệng mấy lão kể chuyện ở Ngoại Bảo; tương truyền là vị Kiếm Thánh xuất thế hiếm có của phái Thiên Sơn, Thị Kiếm Trưởng lão, từng tay cầm một thanh khoái kiếm, một thân một mình quét sạch quần ma Bái Hỏa Giáo, tiêu diệt hơn mười phân đà tà giáo!|树林|16:20|苓雪妃:平静|none

Chẳng trách…… chẳng trách võ công của nàng lại đáng sợ đến vậy! Ngươi thầm nghĩ trong lòng: "Khoan đã, vị này chính là Linh Tuyết Phi trong truyền thuyết ư? Lão kể chuyện bảo nàng cao tám thước, lưng hùm vai gấu, một bữa ăn nuốt sống năm tên Thát Tử cơ mà…… sao khác xa thế này!" "Đã cùng là đệ tử Thiên Sơn, chuyện bái sư vừa nãy nói, hẳn không tính là trái quy củ nữa chứ?" Nàng liếc nhìn ngươi một cái, trong ánh mắt mang theo chút tinh nghịch hiếm thấy. "Không tính……" Ngươi vội vã lắc đầu, "Chỉ là vãn bối tài hèn đức mọn……"|树林|16:25|苓雪妃:得意|none

"Thiếp thân chẳng quản ngươi có đức hay không, có tài hay không." Nàng ngắt lời ngươi, "Những điều ngươi không hiểu, những việc ngươi không làm được, thiếp thân sẽ dạy hết cho ngươi." Giọng điệu nàng bỗng nhiên lại trở nên lạnh cứng: "Đương nhiên, ngươi cũng có thể từ chối. Dù sao thiếp thân cũng chẳng thiếu đồ đệ." "Không không không!" Ngươi vội quỳ rạp xuống đất, "Đệ tử bằng lòng! Đệ tử bằng lòng bái sư!" Ngươi nghĩ thầm: đùa à, đệ nhất cao thủ phái Thiên Sơn đòi thu ngươi làm đồ đệ, chuyện tốt thế này tìm đâu ra cơ chứ?!|树林|16:35|苓雪妃:特殊CG3|none

"Đứng lên đi." Nàng phất tay một cái, "Vi sư không thích mấy thứ hư lễ này. Ngươi chỉ cần nhớ kỹ — yêu cầu của vi sư rất cao. Nếu dám lười biếng trễ nải, vi sư tuyệt không dung tình." "Đệ tử tuân mệnh!" "Rất tốt." Nàng gật đầu, rồi nhíu mày nhìn ngươi, "Bây giờ, dẫn vi sư về phái Thiên Sơn. Bộ dạng sống dở chết dở này của ngươi cần phải mau chóng chữa trị." "Vâng!" Ngươi vội vàng đứng dậy, nén đau chuẩn bị dẫn đường.|树林|16:45|苓雪妃:特殊CG3|none

"Khoan đã." Nàng bỗng đưa tay ấn lên bả vai ngươi. Một luồng nội lực ấm nóng truyền vào cơ thể ngươi, cơn đau lập tức dịu đi quá nửa. "Chống đỡ tạm thôi, kẻo ngươi đi được nửa đường lại lăn ra chết, còn phiền ta phải thu xác." Nàng nhàn nhạt nói, "Chữa trị thực sự để về rồi tính." "Đệ tử bái tạ ân sư!" Lòng ngươi ấm áp hẳn lên, lời cảm kích buột miệng thốt ra. "Sến súa chết đi được, ghê tởm……" Giọng điệu nàng vẫn lạnh nhạt thậm chí pha chút chê bai, nhưng khóe môi lại nhếch lên độ cong khó nhận ra kia, "Vượt qua được sự uốn nắn của vi sư trước đã rồi hẵng nói, đồ đệ ngu độn ạ." Ngươi rụt rè liếc trộm nàng một cái — quả nhiên, ngoài miệng nói chê bai, tai thỏ lại khẽ run lên một cái.|树林|17:00|苓雪妃:害羞|none
</MAIN_TEXT>

<SUMMARY>
Ngươi cứ ngỡ Linh Tuyết Phi định giết người diệt khẩu, nhưng nàng lại đưa tới một thanh bảo kiếm khắc huy hiệu phái Thiên Sơn, công khai thân phận thật sự của mình chính là Kiếm Thánh phái Thiên Sơn trong truyền thuyết — đệ tử đời thứ bảy Linh Tuyết Phi. Đã là trưởng bối đồng môn thì việc bái sư chẳng còn trái quy củ, ngươi lập tức quỳ xuống nhận sư phụ. Linh Tuyết Phi cảnh cáo yêu cầu tu luyện cực cao, không dung thứ lười biếng, rồi truyền nội lực tạm thời trị thương cho ngươi, chuẩn bị cùng ngươi trở về phái Thiên Sơn.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Ngươi chính thức bái Linh Tuyết Phi làm sư phụ, trở thành đệ tử duy nhất của Kiếm Thánh phái Thiên Sơn. Nàng truyền nội lực tạm thời trị thương cho ngươi, chuẩn bị đưa ngươi quay về phái Thiên Sơn chữa trị chính thức.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "17:00",
    "用户": {
        "位置变动": "树林"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "不变",
            "位置变动": "树林"
        }
    },
    "剧情基调": {
        "基调归类": "激昂",
        "置信度": 0.85,
        "判定依据": "Coi cái chết nhẹ tựa lông hồng, thân phận Kiếm Thánh hé lộ, chính thức bái sư"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Apprenticeship_Storyline_5",
        name: "Bái sư Linh Tuyết Phi 5",
        priority: 995,
        conditions: {
            currentSpecialEvent: { equals: 'Apprenticeship_Storyline_4' } 
        },
        effects: {},  // Không đổi thuộc tính
        text: `<SLG_MODE>

<MAIN_TEXT>
Khi màn đêm buông xuống, cuối cùng ngươi cũng đưa được Linh Tuyết Phi tới Sơn Môn của phái Thiên Sơn. "Là {{user}}! Mau đi gọi người!" Đệ tử trực cổng nhận ra ngươi, "Huynh ấy bị thương rồi—— khoan đã, người đi bên cạnh huynh ấy là ai?" Ánh mắt của tất cả mọi người đều đổ dồn lên người Linh Tuyết Phi. Nàng vẫn giữ nguyên vẻ mặt lạnh nhạt ấy, áo choàng lông chồn phất phơ trong gió đêm, đôi mắt đỏ thẫm quét qua đám đông, chẳng nói một lời. Đệ tử canh cổng nuốt nước bọt: "Vị cô nương này, xin hỏi ngài là——"|山门|19:00|苓雪妃:平静|none

Linh Tuyết Phi chẳng đổi sắc mặt, dùng khuỷu tay huých nhẹ ngươi một cái. Ngươi hiểu ý, vội vàng giải thích thay nàng với mọi người: "Nàng ấy…… nàng ấy là người của môn phái! Là tiền bối đời thứ bảy bổn môn!" Ngươi thầm nghĩ trong lòng: "Dù ta cũng rất muốn bảo nàng ấy là nữ quỷ ta nhặt được trong rừng…… nhưng ta sợ ăn đòn." "Nhưng ta chưa từng thấy qua——" Lời còn chưa dứt, phía bên kia Sơn Môn bỗng vang lên tiếng bước chân dồn dập. Thân hình cao lớn của Phá Trận Tử lao ra từ bóng tối, theo sau là các vị Trưởng lão Động Đình Quân, Huyền Thiên Thanh.|山门|19:05|苓雪妃:平静|none

"Nghe nói {{user}} bị thương quay về, sao——" Lời của Phá Trận Tử nghẹn cứng nơi cổ họng. Hắn nhìn thấy Linh Tuyết Phi. Bầu không khí đông cứng lại. Phá Trận Tử trợn tròn mắt, Động Đình Quân sững sờ tại chỗ, ngay cả Huyền Thiên Thanh vốn luôn điềm tĩnh cũng kinh ngạc đến mức vô thức đẩy gọng kính. "Tuyết, Tuyết Phi?" Giọng Phá Trận Tử có phần run rẩy, "Muội…… muội quay về rồi sao?" "Ừm." Linh Tuyết Phi vô cảm gật đầu, "Quay về rồi."|山门|19:08|苓雪妃:平静|none

Huyền Thiên Thanh hít sâu một hơi: "Sư muội, mấy năm nay muội……" "Không cần bận tâm." Linh Tuyết Phi lập tức ngắt lời hàn huyên, "Thiếp thân sống rất tốt." "Tuyết Phi……" Động Đình Quân cố gắng giữ bình tĩnh, nhưng vành mắt đã đỏ hoe, "Cuối cùng muội cũng chịu quay về rồi……" "Chỉ là tiện đường thôi." Linh Tuyết Phi nhàn nhạt nói, "Đệ tử này dẫn truy binh tới chỗ thiếp thân ẩn cư, thiếp thân đành phải đưa hắn về."|山门|19:12|苓雪妃:平静|none

Ngươi đứng một bên, nhìn phản ứng của mấy vị Trưởng lão, trong lòng bỗng dâng lên một cảm giác khó tả. Ngươi nghĩ thầm: "Hóa ra…… nàng ấy sống một mình trong khu rừng kia đã rất lâu rồi sao?" "Truy binh?" Phá Trận Tử nhíu mày, "Truy binh nào?" Ngươi vội vàng bước lên, kể đầu đuôi sự việc xảy ra hôm nay rành mạch không sót một chi tiết: mai phục, đồng bạn trận vong, lộ tin tức, Quân Cầm Sinh……|山门|19:15|none|none

"Chuyện này……" Huyền Thiên Thanh trầm ngâm nói, "Việc này có điều khuất tất, còn cần bàn bạc kỹ lưỡng. Ngươi đi xử lý vết thương trước đi, chi tiết cụ thể ngày mai hãy nói." "Vâng." "Tuyết Phi," giọng Phá Trận Tử dịu xuống, "chỗ ở của muội ta bảo người đi thu dọn ngay, Sương Phòng Trưởng lão vẫn luôn chừa lại cho muội——" "Không cần." Giọng Linh Tuyết Phi lạnh như băng, "Thiếp thân ở Nữ Xá bình thường là được, không cần phiền lòng."|山门|19:20|苓雪妃:严肃|none

"Nhưng mà——" "Cứ thế đi." Nàng không cho bất kỳ ai cơ hội lên tiếng thêm nữa, đi thẳng về phía khu ở của nữ đệ tử. Ngươi ngẩn ra một thoáng, vội vã chạy theo: "Sư phụ! Đợi đệ tử với!" "Sư phụ?!" Ba vị Trưởng lão đưa mắt nhìn nhau. Ngươi ngoái đầu lại, thấy trên gương mặt họ viết đầy vẻ kinh ngạc — còn cả một tia…… nhẹ nhõm khó diễn tả thành lời?|山门|19:25|none|none

"Chuyện này ngược lại……" Huyền Thiên Thanh trầm tư suy nghĩ, "Biết đâu lại là một bước ngoặt." Trong đôi mắt màu xanh băng của Động Đình Quân lóe lên tia sáng: "Ít nhất…… muội ấy đã bằng lòng trở về." "Đi đi." Phá Trận Tử phất tay, giọng hơi khàn khàn, "Chăm sóc tốt cho sư phụ ngươi." Ngươi gật đầu, rảo bước đuổi theo Linh Tuyết Phi.|山门|19:30|none|none
</MAIN_TEXT>

<SUMMARY>
Đêm xuống, ngươi đưa Linh Tuyết Phi trở về Sơn Môn phái Thiên Sơn. Phá Trận Tử, Động Đình Quân, Huyền Thiên Thanh cùng các Trưởng lão nghe tin vội chạy tới, sửng sốt khi thấy Linh Tuyết Phi mất tích nhiều năm nay lại quay về, xúc động khôn xiết. Linh Tuyết Phi đáp lại lạnh nhạt, nói chỉ tiện đường đưa ngươi về. Ngươi bẩm báo với các Trưởng lão chuyện bị mai phục và lộ tin tức. Linh Tuyết Phi từ chối ở Sương Phòng Trưởng lão, khăng khăng đòi ở Nữ Xá bình thường. Lúc đuổi theo nàng ngươi buột miệng gọi "Sư phụ", khiến các Trưởng lão kinh ngạc xen lẫn nét nhẹ nhõm, dường như sự trở về và việc thu đồ đệ của nàng là một bước ngoặt nào đó.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Ngươi đưa Linh Tuyết Phi về tới phái Thiên Sơn, các Trưởng lão vừa kinh ngạc vui mừng lại vừa cảm khái trước sự trở về của nàng. Chuyện Linh Tuyết Phi thu ngươi làm đồ đệ đã được các Trưởng lão hay biết, dường như ẩn chứa một thâm ý nào đó.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "19:30",
    "用户": {
        "位置变动": "山门"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "不变",
            "位置变动": "山门"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Trở về Sơn Môn, Trưởng lão mất tích nhiều năm tái xuất"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Apprenticeship_Storyline_6",
        name: "Bái sư Linh Tuyết Phi 6",
        priority: 994,
        conditions: {
            currentSpecialEvent: { equals: 'Apprenticeship_Storyline_5' } 
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },  
            companionNPC: { set: [] },
            userLocation: { set: 'nvdizi' },
            "npcFavorability.O": { add: 20 },
            "npcVisibility.O": { set: true }
        },  // Không đổi thuộc tính
        text: `<SLG_MODE>

<MAIN_TEXT>
Nữ Xá là một dãy nhà gỗ dựng tựa lưng vào núi, phía trong cùng có vài gian phòng đơn hẻo lánh, bình thường rất ít người ở — vì nằm ở khe núi khuất nắng, mùa đông dậy đi tiểu đêm lạnh cóng chết người. Linh Tuyết Phi lại cố tình chọn đúng gian trong cùng, hẻo lánh nhất ấy. "Sư phụ, chỗ này……" Ngươi nhìn căn phòng nhỏ xập xệ trước mắt, muốn nói lại thôi. Căn phòng chẳng lớn, chỉ có một chiếc giường gỗ, một cái bàn, một chiếc ghế, góc tường còn hơi lùa gió. "Đủ rồi." Linh Tuyết Phi nhàn nhạt nói, "Vi sư không cần quá nhiều." Ngươi muốn nói điều gì đó, nhưng lại chẳng biết nên nói gì. Ngươi thầm nghĩ trong lòng: "Nàng ấy rõ ràng là Trưởng lão, sao lại phải ở nơi thế này……"|女弟子房|19:50|苓雪妃:平静|none

"Đi múc một chậu nước tới đây." Nàng ngồi xuống ghế, "Vi sư phải xử lý vết thương cho ngươi." "Vâng!" Ngươi chạy ra ngoài múc nước, lúc quay về thấy trong phòng có thêm một ngọn đèn dầu — chẳng biết là ai lén mang tới đặt ở đây, có lẽ là vị sư tỷ nào đó đi ngang qua. Ánh đèn vàng vọt lay động, soi rõ gương mặt nghiêng mệt mỏi của Linh Tuyết Phi. Ngươi nghĩ thầm: "Hóa ra…… cũng có người đang âm thầm quan tâm đến nàng ấy đấy chứ."|女弟子房|20:00|苓雪妃:平静|none

Nàng ra hiệu cho ngươi nằm sấp lên giường, bắt đầu xử lý vết thương giúp ngươi. Động tác của nàng rất nhẹ, nhưng khi rắc bột thuốc lên vẫn đau khiến ngươi nhe răng trợn mắt. "Nhịn đi." Nàng nhàn nhạt nói, "Chút đau này cũng không nhịn được sao?" "Đệ tử nhịn được!" "Hừ, cứng miệng." Linh Tuyết Phi bắt đầu băng bó vết thương giúp ngươi, đột nhiên mở miệng: "Vi sư có mấy điều quy củ, ngươi phải ghi nhớ." "Vâng! Xin sư phụ chỉ dạy!"|女弟子房|20:10|苓雪妃:严肃|none

"Thứ nhất," nàng đứng cao nhìn xuống, đôi mắt đỏ thẫm nhìn thẳng vào ngươi, "vi sư là thân mang tội, không còn là Trưởng lão nữa. Ngươi cũng không được tự xưng là nội môn đệ tử. Trước mặt người ngoài, ngươi vẫn là ngoại môn đệ tử. Hiểu chưa?" Ngươi vốn định lên tiếng bất bình thay nàng, nhưng nhìn ánh mắt kiên quyết của nàng, đành phải gật đầu: "Đệ tử…… hiểu rồi."|女弟子房|20:15|苓雪妃:严肃|none

"Thứ hai," nàng nói tiếp, "không được nhắc tới quan hệ thầy trò trước mặt người ngoài. Hành sự khiêm tốn, không được phô trương. Nếu có người hỏi tới, ngươi cứ nói……" Nàng ngừng lại một thoáng. "Cứ nói ngươi nhặt được một bà nông phụ từ trong rừng về." "……Nông phụ??? Sư phụ, chuyện này có quá——" "Có ý kiến?" "Không có không có! Đệ tử không có ý kiến!" Ngươi thầm oán trong bụng: "Ai mà tin cho nổi! Có bà nông phụ nào xinh đẹp thế này không! Có bà nông phụ nào tay không vặn gãy cổ Quân Cầm Sinh không!"|女弟子房|20:20|苓雪妃:严肃|none

"Rất tốt. Thứ ba," giọng điệu nàng dịu xuống đôi chút, "căn cơ của ngươi còn nông, bài tập sáng và thao luyện mỗi ngày không được lơ là; tập võ tối kỵ nóng vội mạo tiến, đợi tới khi thời cơ chín muồi, vi sư tự khắc dốc túi truyền thụ." "Đệ tử xin khắc ghi!" "Ngoài ra," hiếm thấy thay, Linh Tuyết Phi lại thoáng lộ một tia do dự, "đừng tìm cách dò hỏi quá khứ của vi sư. Cũng đừng tìm cách khuyên giải vi sư."|女弟子房|20:30|苓雪妃:平静|none
</MAIN_TEXT>

<SUMMARY>
Linh Tuyết Phi chọn gian phòng đơn hẻo lánh và xập xệ nhất trong Nữ Xá để ở, từ chối đãi ngộ Trưởng lão. Khi xử lý vết thương cho ngươi, nàng đặt ra ba điều quy củ: Một là nàng mang thân có tội, ngươi không được tự nhận là nội môn đệ tử; Hai là không được tiết lộ quan hệ thầy trò ra ngoài, ai hỏi thì bảo nàng là bà nông phụ ngươi nhặt về; Ba là tu hành chớ nóng vội, tới lúc chín muồi nàng sẽ dốc lòng truyền thụ. Cuối cùng nàng do dự dặn thêm — đừng dò hỏi quá khứ của nàng, cũng đừng tìm cách khuyên giải nàng.
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "20:30",
    "用户": {
        "位置变动": "女弟子房"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "上升",
            "位置变动": "女弟子房"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Sư phụ lập quy củ, dưới ánh đèn mờ tự tay băng bó vết thương"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== ĐOẠN 1: LỜI MỜI CỦA ĐẠI TIỂU THƯ ĐƯỜNG MÔN ====================
    {
        id: "LXF_Gaochang_1",
        name: "Thành Cao Xương · Nông cụ của Sư phụ 1",
        priority: 989,
        conditions: {
            currentWeek: { min: 12 },
            "npcFavorability.O": { min: 40 },
            "npcFavorability.J": { min: 20 }
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '高昌' },
            companionNPC: { concat: ['苓雪妃', '唐沐梨'] }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Một ngày nọ trong tuần mới, ngươi đang ngồi xổm ngoài Công Điền phụ sư phụ xới đất — nói chính xác hơn là bị sư phụ sai xới đất, còn bản thân nàng thì ngồi ngay ngắn trên bờ ruộng uống nước, đôi tai thỏ đen khẽ đung đưa trong nắng chiều, trông chẳng khác nào một tên giám công hà khắc. Ngươi quệt một vệt mồ hôi, thầm nghĩ: "Cái gọi là 'cùng nhau lao động' trong miệng sư phụ, sao lần nào cũng chỉ có một mình ta làm việc thế này?" Đang định than vãn, một tràng tiếng bước chân vọng lại từ hướng lối nhỏ. Ngươi ngẩng đầu lên — Đường Mộc Lê đang đi dọc theo bờ ruộng tới, mái tóc dài chuyển sắc hồng tím tung bay đầy kiêu hãnh trong gió, bộ thường phục vừa vặn phẳng phiu chẳng có lấy một nếp nhăn. Rõ ràng đang đi trên đường bùn đất, vậy mà bước chân nàng cứ như đang dẫm trên gấm vóc. "Hóa ra ngươi ở đây — ta tìm ngươi mãi." Nàng nở với ngươi một nụ cười rạng rỡ.|村落|14:00|唐沐梨:微笑;苓雪妃:平静|none

"Đường sư tỷ?" Ngươi chống cuốc đứng dậy. Đường Mộc Lê nhìn quanh một vòng, lấy từ trong tay áo ra một chiếc khăn tay trải lên bờ ruộng rồi mới thong thả ngồi xuống — cố tình ngồi ngay sát bên cạnh Linh Tuyết Phi. Nàng vuốt lại vạt váy, đôi mắt hạnh màu tử la lan lóe lên tia sáng sắc sảo, đi thẳng vào vấn đề: "Bổn tiểu thư có một mối làm ăn lớn phải tới Thành Cao Xương đàm phán, hợp đồng thu mua khoáng thạch của Vương Đình Hồi Hột, nói ít cũng đáng giá ba ngàn lạng bạc." Giọng điệu nàng chẳng nhanh chẳng chậm, như thể đang trần thuật một sự thật đã định sẵn, "Nhưng đám thương nhân Hồi Hột đó trơn như lươn, một mình ta đi thương lượng không đủ trọng lượng, cần người của môn phái đứng ra bảo chứng." Nói xong, đuôi mèo bất giác khẽ vểnh lên: "Ngươi đi cùng ta một chuyến đi — bổn tiểu thư chẳng dùng người không công đâu, mời ngươi ăn dê nướng nguyên con ngon nhất Cao Xương, thế nào?"|村落|14:10|唐沐梨:得意;苓雪妃:平静|none

"Chuyện này……" Ngươi theo bản năng nhìn sang Linh Tuyết Phi. Sư phụ ngươi đang nhìn Đường Mộc Lê bằng ánh mắt lạnh lẽo ngang ngửa tháng chạp giữa đông — nói chính xác hơn là nhìn vào bàn tay Đường Mộc Lê đang níu lấy tay áo ngươi. Tai thỏ của Linh Tuyết Phi khẽ giật một cái cực khó nhận ra. "Sư phụ, Đường sư tỷ bảo——" "Vi sư có tai." Linh Tuyết Phi nhàn nhạt ngắt lời ngươi, đứng dậy, phủi lớp bùn đất trên vạt váy, "Vừa hay vi sư cũng phải tới Cao Xương mua ít nông cụ, đi cùng luôn đi."|村落|14:15|苓雪妃:平静;唐沐梨:微笑|none

Ngươi đứng hình mất một giây. Cao Xương? Mua nông cụ? Thiết Tượng Phố của phái Thiên Sơn nông cụ gì mà chẳng rèn được, việc gì phải lặn lội ba trăm dặm đường tới tận Cao Xương mua chứ? Ngươi há miệng định hỏi, nhưng vừa chạm phải đôi mắt đỏ thẫm chẳng có lấy một tia thương lượng của Linh Tuyết Phi liền tự giác ngậm miệng lại. Đường Mộc Lê trái lại vui mừng khôn xiết, đuôi mèo vểnh cao tít: "Linh Trưởng lão cũng đi ư? Tuyệt quá tuyệt quá! Ba người lên đường cho náo nhiệt!" Nàng đưa tay định khoác lấy cánh tay Linh Tuyết Phi. Linh Tuyết Phi nghiêng người né sang một bên, chuẩn xác như tránh ám khí mà tránh khỏi cái ôm quá đỗi nhiệt tình này, mặt không biểu cảm bước thẳng về phía trước. "Thu dọn hành lý, sáng sớm mai khởi hành." Nàng chẳng thèm ngoái đầu lại ném xuống một câu, đôi tai thỏ dựng thẳng đứng — ngươi bái sư đã lâu, thừa hiểu đó là dấu hiệu nàng đang không vui.|村落|14:20|苓雪妃:不满;唐沐梨:兴奋|none

Sáng sớm hôm sau, ba người đặt chân lên quan đạo hướng về Thành Cao Xương. Đường Mộc Lê cưỡi một con ngựa hồng tía, cái miệng chẳng lúc nào ngưng nghỉ. Nàng kể với ngươi phong vật đất Thục, kể ám khí Đường Môn, kể chiến tích huy hoàng năm ngoái ở Lương Châu khi nàng hớt tay trên của một quý tộc Đảng Hạng phi vụ lớn trị giá tròn năm ngàn lạng bạc. Ngươi nghe đến ngây cả người, chẳng thể không thừa nhận vị Đại tiểu thư Đường Môn này tuy có hơi phô trương thật, nhưng quả thực kiến thức uyên bác, thủ đoạn cao tay. Linh Tuyết Phi cưỡi ngựa bên trái ngươi, từ đầu chí cuối chẳng nói một lời. Tư thế ngồi của nàng thẳng tắp như thanh kiếm, mắt nhìn thẳng phía trước, mặt không biểu cảm.|沙漠|07:00|苓雪妃:平静;唐沐梨:微笑|none

"À đúng rồi đúng rồi!" Đường Mộc Lê bỗng ghé sát lại, đôi tai mèo tò mò xoay xoay về phía ngươi, "Ta nghe nói trước đây Linh Trưởng lão chưa từng thu đồ đệ bao giờ mà, ngươi tư chất tầm thường thế này, làm sao mà bái được vào môn hạ của Linh Trưởng lão vậy?" Ngươi vừa định trả lời thì giọng Linh Tuyết Phi đã nhanh hơn ngươi nửa nhịp—— "Đường còn xa. Ít nói nhảm, lo đi đường đi." Giọng không lớn, nhưng cứ như tạt thẳng một chậu nước tuyết. Đường Mộc Lê thè lưỡi một cái, đuôi mèo tiu nghỉu rũ xuống. Thế nhưng chưa đầy nửa tuần trà sau, nàng lại hoạt bát nhí nhảnh bắt chuyện tiếp. Ngươi lén liếc nhìn Linh Tuyết Phi — đôi tai thỏ của nàng đang khẽ run rẩy, tần suất càng lúc càng nhanh. Ngươi thầm kêu khổ trong lòng: "Chặng đường này vẫn còn hơn trăm dặm nữa cơ đấy……"|沙漠|09:00|苓雪妃:不满;唐沐梨:微笑|none

Gần tới lúc hoàng hôn, đường nét của Thành Cao Xương cuối cùng cũng hiện ra trên đường chân trời. Tường thành đất đắp hiện lên sắc vàng nâu ấm áp dưới ráng chiều, trên đầu thành tung bay lá cờ của Vương Đình Hồi Hột. Bước qua cổng thành, ập vào mặt là sự phồn hoa của cố đô Con Đường Tơ Lụa — đường lớn ngõ nhỏ người xe tấp nập, thương nhân Hồi Hột dắt theo đàn lạc đà chất đầy hàng hóa đi ngang qua bên cạnh, thương nhân Ba Tư nâng chiếc hộp gấm đựng đầy bảo thạch rao bán dọc phố, phía Phố Bách Giáo vọng lại tiếng chuông và tiếng kinh lễ giao thời sớm tối. Trong không khí lan tỏa mùi bánh nang nướng, mùi thì là hòa quyện cùng hương liệu dị vực. Đường Mộc Lê hít sâu một hơi, đôi mắt hạnh màu tử la lan lấp lánh ánh sáng hưng phấn: "Tới nơi rồi! Cao Xương ta tới đây!"|街道|17:00|唐沐梨:兴奋;苓雪妃:平静|none

Các ngươi trọ tại một khách điếm do người Hán mở trong thành. Đường Mộc Lê tay chân lanh lẹ mặc cả với chưởng quỹ, ép bằng được giá ba gian phòng thượng hạng xuống còn bằng tiền hai phòng — lại còn tặng kèm một ấm trà và bốn đĩa điểm tâm. Ngươi thầm giơ ngón tay cái tán thưởng nàng trong lòng. Linh Tuyết Phi suốt buổi chỉ đứng ngoài cửa, đôi mắt đỏ thẫm quét một vòng bố cục khách điếm, rồi chọn ngay căn phòng sát vách phòng ngươi. Ngươi nghĩ thầm: "Cách chọn phòng này của sư phụ…… sao cảm giác cứ như đang giám thị ai đó vậy?" Thu xếp ổn thỏa xong, Đường Mộc Lê hớn hở chạy tới gõ cửa phòng ngươi: "Đi đi đi! Nhân lúc trời chưa tối, bổn tiểu thư dẫn ngươi đi nhận mặt đường trước! Địa điểm đàm phán ngày mai ở trà lâu cạnh bãi giao dịch khoáng thạch!" Ngươi còn chưa kịp nhận lời thì đã nghe cánh cửa phòng bên cạnh vang lên tiếng "kẽo kẹt" mở ra. Linh Tuyết Phi tựa vào khung cửa, quấn áo choàng lông chồn, mặt không biểu cảm nhìn hai người. "Vi sư cũng đi." Nàng nói, giọng điệu cứ như đang thông báo dự báo thời tiết. "Tiện thể xem thử chỗ nào bán nông cụ."|客房|17:30|苓雪妃:平静;唐沐梨:得意|none
</MAIN_TEXT>

<SUMMARY>
Đường Mộc Lê mời ngươi cùng nàng tới Thành Cao Xương bàn phi vụ lớn thu mua khoáng thạch của Vương Đình Hồi Hột, cần người của phái Thiên Sơn làm bảo chứng. Linh Tuyết Phi lấy cớ "tiện thể đi mua nông cụ" bám theo, suốt dọc đường tỏ vẻ lạnh nhạt không vui trước sự vồ vập của Đường Mộc Lê. Ba người tới Thành Cao Xương nghỉ chân, Đường Mộc Lê định kéo ngươi đi dạo nhận đường, Linh Tuyết Phi lập tức chặn họng đòi đi cùng.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Đường Mộc Lê kéo ngươi tới Thành Cao Xương bàn chuyện làm ăn, Linh Tuyết Phi lấy cớ mua nông cụ đi theo suốt chặng đường; sư phụ dường như rất bất mãn trước sự nhiệt tình của Đường Mộc Lê.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "17:30",
    "用户": {
        "位置变动": "客房"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "不变",
            "位置变动": "客房"
        },
        "唐沐梨": {
            "好感变化": "不变",
            "位置变动": "客房"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Sư phụ kiếm cớ mua nông cụ đi kèm, thầm bất mãn trước sự nhiệt tình của Đường Môn"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== ĐOẠN 2: DẠO PHỐ CAO XƯƠNG · BÌNH GIẤM CHUA CỦA SƯ PHỤ ====================
    {
        id: "LXF_Gaochang_2",
        name: "Thành Cao Xương · Nông cụ của Sư phụ 2",
        priority: 988,
        conditions: {
            currentSpecialEvent: { equals: 'LXF_Gaochang_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Ba người cùng nhau ra khỏi khách điếm. Hoàng hôn ở Thành Cao Xương buông xuống muộn hơn trên Thiên Sơn, ánh tà dương nhuộm cả con Phố Bách Giáo thành một màu đỏ cam rực rỡ. Hai bên đường, khói hương của chùa Phật hòa quyện cùng tiếng tụng kinh từ Quang Minh Đường của Ma Ni Giáo, trong không khí thoang thoảng mùi đèn bơ sữa. Đường Mộc Lê cứ như chú chim nhỏ được thả khỏi lồng, đôi tai mèo phấn khích xoay qua xoay lại, đuôi mèo vẫy tít như chong chóng. Nàng kéo cánh tay phải ngươi chui tọt vào các sạp hàng ven đường—— "Mau lại đây mau lại đây! Ngươi nhìn viên đá bên kia xem, có phải lam bảo thạch từ Thiên Trúc tới không? Không đúng, nước đá chưa đủ…… còn viên kia thì sao?" Ngươi bị nàng lôi kéo loạng choạng, còn Linh Tuyết Phi đi theo phía sau, bước chân chẳng nhanh chẳng chậm, mặt không biểu cảm, cứ như một tảng băng di động.|街道|17:45|唐沐梨:兴奋;苓雪妃:平静|none

Dạo tới trước một cửa tiệm bán vải vóc lụa là, Đường Mộc Lê bỗng sáng mắt lên. Nàng kéo một tấm gấm Thục màu xanh chàm ướm thử lên người ngươi: "Ồ, màu này hợp với ngươi lắm đấy! Ngươi mặc màu sẫm trông có thần sắc hẳn lên, đẹp hơn bộ đồ xám xịt của phái Thiên Sơn nhiều!" Nàng vừa nói vừa kéo tấm vải chỉnh sửa trên vai ngươi, mái tóc dài màu hồng tím sượt qua gò má ngươi, mang theo một làn hương bạc hà nhè nhẹ. "Đường sư tỷ, thứ này đắt quá——" "Đắt gì mà đắt! Hôm nay bổn tiểu thư khao! Coi như tiền công chạy việc cho ngươi theo ta chuyến này!" Nàng vung tay đầy vẻ hào phóng của kẻ lắm tiền.|商铺|18:00|唐沐梨:大笑;苓雪妃:平静|none

Khóe mắt ngươi liếc ra phía sau — Linh Tuyết Phi đang đứng cách đó ba bước, khoanh tay trước ngực, đôi mắt đỏ thẫm bất động thanh sắc nhìn chằm chằm bàn tay Đường Mộc Lê đang đặt lên người ngươi ướm vải. Vẻ mặt nàng vẫn giữ nguyên sự lạnh lùng ngăn người chớ gần ấy, nhưng ngươi chú ý thấy một chi tiết: tay trái nàng đang vô thức nắm chặt lấy vạt áo choàng, các đốt ngón tay hơi trắng bệch. Ngươi chung sống với Linh Tuyết Phi đã lâu, thừa hiểu mật mã cảm xúc của nàng — tai thỏ rung là bực bội, nắm vạt áo là nhẫn nhịn. Giờ cả hai thứ cùng xuất hiện một lúc, chứng tỏ trong lòng nàng đang diễn ra cuộc đấu tranh nội tâm dữ dội giữa "vi sư không vui" và "tại sao vi sư lại phải không vui".|商铺|18:05|苓雪妃:平静;唐沐梨:微笑|none

"Linh sư thúc có muốn chọn một tấm không ạ?" Đường Mộc Lê nhiệt tình đến mức chẳng có khái niệm ranh giới gì cả, giơ tấm gấm Thục về phía Linh Tuyết Phi vẫy vẫy, "Tấm màu trắng ngà này hợp với khí chất của ngài tuyệt đối luôn!" Linh Tuyết Phi liếc nhìn tấm gấm Thục trắng ngà kia một cái, lại nhìn khuôn mặt đang cười hì hì của Đường Mộc Lê, nhàn nhạt nói: "Ta không cần." Rồi quay người bỏ đi. Đi được chừng năm bước, nàng chẳng ngoái đầu lại mà ném xuống một câu: "Ngươi có thời gian một nén nhang để dạo phố. Sau một nén nhang về khách điếm. Tối nay tập luyện tăng cường." Ngươi há hốc mồm, Đường Mộc Lê đứng bên cạnh khẽ lẩm bẩm: "Linh Trưởng lão làm sao thế nhỉ, sắc mặt đáng sợ quá……" Ngươi nghĩ thầm: "Ngươi lôi ta nhìn trái ngắm phải, hết đo lại ướm trên người ta, lại còn ghé sát như thế, sắc mặt nàng ấy mà tốt được mới là lạ." Nhưng lời này đánh chết ngươi cũng chẳng dám thốt ra miệng.|商铺|18:10|苓雪妃:不满;唐沐梨:微笑|none

Ngươi rảo bước đuổi theo Linh Tuyết Phi. Nàng bước đi phăm phăm, chiếc áo choàng đen tung bay phía sau, tai thỏ căng thẳng dựng đứng. Ngươi chạy bước nhỏ theo sau: "Sư phụ——" "Hử?" "Chẳng phải ngài muốn mua nông cụ sao? Lò rèn ở đằng kia——" "Để hôm khác." Câu trả lời của nàng ngắn gọn cứ như đang chặt gỗ. Hai người im lặng bước đi một đoạn, ngang qua một sạp hàng bán hạt dẻ rang đường. Hạt dẻ nổ lách tách trong chảo sắt, mùi thơm caramel ngọt ngào lan tỏa khắp nơi. Ngươi để ý thấy bước chân Linh Tuyết Phi chậm lại một nhịp cực khó nhận ra, chóp mũi khẽ hít nhẹ một cái, rồi vẫn nhìn thẳng về phía trước mà đi tiếp. Ngươi bất động thanh sắc móc mấy đồng tiền lẻ, mua một gói giấy hạt dẻ rang đường, đuổi theo đưa cho nàng. "Không ăn." Nàng nói. Ngươi bóc sẵn một hạt dẻ đưa tới trước mặt nàng; nàng lườm ngươi một cái, mặt không biểu cảm há miệng ngậm lấy hạt dẻ từ tay ngươi, tiện tay nhận luôn gói giấy. "Thứ quà vặt này ăn nhiều dễ béo lên đấy," nàng nói bằng giọng điệu hờ hững, "lần sau đừng mua nữa," nói xong lại tiện tay bóc thêm một hạt bỏ vào miệng; ngươi giả vờ như không trông thấy đôi tai thỏ khẽ thả lỏng đôi chút lúc nàng nhai hạt dẻ.|街道|18:40|苓雪妃:特殊CG4|none

Trở về khách điếm, gói hạt dẻ trong lòng Linh Tuyết Phi đã vơi gần hết. "Đi, ra hậu viện," nàng vừa nhai hạt dẻ vừa nói, "đối luyện." "Giờ này có hơi muộn quá không ạ?" Ngươi liếc nhìn bầu trời tối đen như mực ngoài cửa sổ, cảm khái một túi hạt dẻ quả nhiên vẫn chưa đủ để Linh Tuyết Phi tha cho ngươi một mạng. "Vi sư bảo bây giờ, chính là bây giờ." Giọng điệu nàng chẳng có lấy một tia thương lượng, "Hôm nay ngươi đi bộ cả một ngày trời, vừa khéo vận động gân cốt một chút." Ngươi nghĩ thầm: "Đi bộ cả ngày chẳng phải nên nghỉ ngơi hay sao?" Nhưng ngươi không dám hỏi. Ngươi đành lặng lẽ đi theo sư phụ ra hậu viện khách điếm.|客房|19:30|苓雪妃:严肃|none

Hậu viện là một khoảng sân trống không lớn, ánh trăng rải xuống phiến đá xanh, ánh lên sắc trắng lạnh lẽo. Linh Tuyết Phi đứng giữa sân, cởi bỏ áo choàng, chỉ mặc bộ áo trắng váy đen, dải đai đỏ ngang hông khẽ phất phơ trong gió đêm. Nàng tiện tay bẻ một cành cây thay kiếm, ra hiệu "tới đây" với ngươi. Ngươi rút thanh đoản kiếm mang theo bên mình, bày sẵn thế khởi thủ. "Ngươi dùng thức thứ ba Thiên Sơn Kiếm Pháp công ta," nàng nói, "tới đi." Ngươi lao lên, vung một kiếm đâm tới.|庭院|20:00|苓雪妃:严肃|none

Keng—— cành cây và lưỡi kiếm va chạm vào nhau. Tốc độ ra tay của Linh Tuyết Phi vẫn nhanh như mọi khi, ngươi căn bản chẳng nhìn rõ quỹ đạo động tác của nàng. Nhưng chiêu thức đêm nay của nàng khác với ngày thường — đòn tấn công của nàng sắc bén hơn thường lệ tới ba phần. Ngươi chống đỡ đến cuống cuồng tay chân, lùi liền mấy bước, bả vai bị cành cây quất trúng một phát, đau rát bỏng da. "Bước chân loạn rồi." Nàng lạnh lùng nói. Ngươi nghiến răng đứng vững lại, lần nữa xông lên. Lần này ngươi nhìn rõ sơ hở của nàng — không đúng, không phải sơ hở, nàng cố tình để lộ khoảng trống dụ ngươi lao vào. Lúc ngươi kịp phản ứng thì đã muộn rồi; cành cây của nàng quét ngang từ bên hông tới, quất mạnh vào đầu gối ngươi, khiến ngươi lập tức mất thăng bằng, cả người chúi nhào về phía trước.|庭院|21:00|苓雪妃:严肃|none
</MAIN_TEXT>

<SUMMARY>
Ba người dạo chơi Thành Cao Xương, Đường Mộc Lê kéo ngươi thử đồ ăn đặc sản, chọn vải vóc, nhiệt tình đến mức chẳng có chút ranh giới nào. Linh Tuyết Phi suốt buổi mặt lạnh đứng nhìn, tai thỏ rung liên hồi, nắm chặt vạt áo choàng nhẫn nhịn. Nàng cắt ngang buổi dạo phố, lệnh cho ngươi sau một nén nhang phải về khách điếm tập thêm. Trên đường về ngươi mua cho nàng một gói hạt dẻ rang đường, ngoài miệng nàng bảo không ăn nhưng tay vẫn nhận lấy. Đêm đó Linh Tuyết Phi đối luyện ngoài hậu viện, ra tay sắc bén hơn hẳn ngày thường.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Linh Tuyết Phi lôi ngươi về khách điếm tập thêm, ra tay sắc bén hơn ngày thường. Ngươi né tránh không kịp——",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "21:00",
    "用户": {
        "位置变动": "庭院"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "不变",
            "位置变动": "庭院"
        },
        "唐沐梨": {
            "好感变化": "上升",
            "位置变动": "客房"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.70,
        "判定依据": "Dạo phố ghen tuông, đêm luyện sắc bén, hạt dẻ rang đường vỗ về"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

   // ==================== ĐOẠN 3: ĐỐI LUYỆN DƯỚI TRĂNG · KHOẢNH KHẮC TIM ĐẬP ====================
    {
        id: "LXF_Gaochang_3",
        name: "Thành Cao Xương · Nông cụ của Sư phụ 3",
        priority: 987,
        conditions: {
            currentSpecialEvent: { equals: 'LXF_Gaochang_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Trong cơn loạng choạng ngươi mất sạch trọng tâm — theo bản năng vươn tay túm lấy thứ gần nhất. Linh Tuyết Phi vô thức định đưa tay đỡ ngươi, nhưng tay kia của nàng vẫn đang ôm gói hạt dẻ rang đường kia — nàng do dự mất một thoáng. Chỉ trong một thoáng chần chừ ấy, tay ngươi đã níu trúng cổ tay nàng. Nàng bị sức nặng của ngươi giật mạnh một cái, gói giấy tuột khỏi tay, hạt dẻ rang đường rơi vãi lả tả khắp mặt đất, cả người nàng cùng ngươi mất thăng bằng ngã theo.|庭院|21:05|苓雪妃:惊讶|none

Nhưng Linh Tuyết Phi dù sao cũng là đệ nhất cao thủ Thiên Sơn. Trong khoảnh khắc ngàn cân treo sợi tóc khi mất thăng bằng, Linh Tuyết Phi đã kịp phản ứng: một tay thuận thế kéo gọn ngươi vào lòng, tay kia chống mạnh cành cây xuống mặt đất, mượn lực đệm đỡ. Cành cây kêu "rắc" một tiếng cong vút thành hình cánh cung, vừa khéo chống đỡ nổi lực rơi của hai người. Lưng nàng dừng lại cách mặt đá xanh đúng hai thước, tựa như một tư thế ngả người đông cứng giữa không trung, chỉ dựa vào cành cây có thể gãy bất cứ lúc nào kia và sức eo của chính nàng để chống giữ. Cả người ngươi bị nàng ôm trọn trong lòng, còn khuôn mặt ngươi thì, một cách thực chất và chẳng chút nghi ngờ gì, úp thẳng vào trước ngực Linh Tuyết Phi.|庭院|21:06|苓雪妃:惊讶|none

Thế giới của ngươi trong chớp mắt trở nên mềm mại, ấm áp, tối đen. Hai bên là xúc cảm đầy đặn truyền qua lớp áo lót trắng mỏng manh đang bao bọc chặt lấy hai gò má ngươi, mềm mại mà giàu đàn hồi, khẽ nhấp nhô theo nhịp thở bỗng trở nên dồn dập của nàng. Tai ngươi áp sát vào lồng ngực nàng — nhịp tim nàng đập như tiếng trống trận dội thẳng vào màng nhĩ ngươi, thình thịch, thình thịch, vừa gấp gáp vừa nặng nề, khác một trời một vực với trái tim bình tĩnh tựa băng giá ngày thường của nàng. Trong khoang mũi ngập tràn hương lá thông và tuyết trên người nàng, nồng nàn hơn bất kỳ lúc nào hết. Đầu óc ngươi hoàn toàn tê liệt.|庭院|21:07|苓雪妃:害羞|none

Cánh tay Linh Tuyết Phi ôm lấy lưng ngươi siết chặt thêm một phân — đó chẳng phải cố ý, mà là phản ứng ứng kích của cơ bắp khi căng thẳng tột độ, ngược lại càng ấn mặt ngươi lún sâu vào ngực nàng thêm một tấc. Nửa hơi thở sau nàng mới nới lỏng lực đạo. Ngươi nhân cơ hội vùng ra, mặt nóng bừng như sắp bốc cháy. "Sư, sư phụ! Đệ tử—— đệ tử không cố ý——" Linh Tuyết Phi nhổ cành cây khỏi mặt đất, mượn lực lộn người đứng vững lại; toàn bộ động tác trôi chảy như mây trôi nước chảy, cứ như chưa từng có chuyện gì xảy ra vậy. Nàng tiện tay phủi bụi trên tay áo, sắc mặt lạnh nhạt như thường, đôi mắt đỏ thẫm thậm chí chẳng thèm nhìn thẳng vào ngươi. "Chuyện bé xé ra to." Nàng nhàn nhạt nói, giọng điệu lạnh cứng y như mọi khi, "Nhi nữ giang hồ chẳng câu nệ tiểu tiết, lúc đối luyện va chạm vấp ngã là chuyện khó tránh." Nàng cúi đầu liếc nhìn những hạt dẻ rang đường vương vãi đầy đất, khom lưng nhặt cái gói giấy rỗng lên — bên trong vẫn còn sót lại vài hạt, mặt không biểu cảm gấp làm hai lần rồi nhét vào tay áo.|庭院|21:10|苓雪妃:平静|none

Ngươi quỳ ngồi trên đất, đầu óc vẫn trống rỗng. Nàng thực sự không bận tâm sao? Ngươi lén ngước mắt nhìn nàng — Linh Tuyết Phi đang cúi đầu phủi bụi trên vạt váy, tư thế ung dung tựa hồ vừa mới tập xong một bài giãn gân cốt thường nhật. Ngươi suýt nữa đã tin rồi. Nhưng ngươi sớm hôm chung sống với nàng lâu như vậy, có những thứ chẳng thể nào lừa nổi ngươi. Bàn tay nàng đang phủi vạt váy — đầu ngón tay có một tia run rẩy cực kỳ vi tế. Bàn tay trái buông thõng bên hông, năm ngón siết rất chặt, rồi lại thả lỏng, rồi lại siết chặt — bản thân nàng có lẽ chẳng hề hay biết động tác này. Còn đôi tai thỏ của nàng nữa. Đôi tai thỏ đen kia rủ xuống, bất động như tượng — tự thân điều này đã chẳng bình thường rồi. Ngày thường lúc thả lỏng chúng sẽ rủ xuống tự nhiên, lúc căng thẳng sẽ khẽ run. Nhưng trạng thái cứng đờ "cố ý duy trì thẳng tắp bất động" như lúc này lại càng chứng minh nàng đang dùng toàn bộ ý chí để khống chế chúng. Chí mạng nhất là chóp tai — dưới ánh trăng, sắc màu hai đầu chóp tai đậm hơn ngày thường hẳn một tông. Không rõ rệt lắm, nhưng ngươi đã nhìn thấy. Và cả tiếng tim đập mất kiểm soát vừa nãy khi nàng ôm ngươi — dồn dập như trống trận, nện thẳng vào màng nhĩ ngươi — đó tuyệt chẳng phải nhịp tim của cái gọi là "chẳng câu nệ tiểu tiết" đâu.|庭院|21:15|苓雪妃:平静|none

"Hôm nay luyện tới đây thôi." Nàng tiện tay đặt cành cây lên bậc đá, giọng điệu cứ như đang kết thúc một buổi luyện công bình thường chẳng có gì lạ, "Về nghỉ ngơi sớm đi." Động tác xoay người dứt khoát gọn gàng — nhưng bước chân của nàng nhanh hơn ngày thường nửa nhịp. Không nhiều, chỉ đúng nửa nhịp, chẳng để tâm thì căn bản không nhận ra nổi. Nàng bước tới cửa sân, giơ tay đẩy cửa, bước ra ngoài, rồi nhẹ nhàng khép lại. Không hề sập cửa, không có bất kỳ động tác dư thừa nào. Nhưng riêng chuyện "nhẹ nhàng khép lại" thôi đã là bất thường rồi — Linh Tuyết Phi đóng cửa xưa nay chưa từng cố ý khống chế lực tay bao giờ. Đêm nay nàng đang kìm chế. Nàng đang kìm chế tất cả.|庭院|21:20|苓雪妃:平静|none

Ngươi ngồi bệt trên phiến đá xanh đầy hạt dẻ, ngồi rất lâu rất lâu. Hai gò má vẫn còn vương lại xúc cảm không nên tồn tại kia — mềm mại, ấm áp, bao bọc lấy trọn vẹn khuôn mặt ngươi. Bên tai vẫn còn vang vọng nhịp tim của nàng; bên dưới lớp mặt nạ vân đạm phong khinh kia, trái tim ấy đập cứ như sắp nổ tung. Ngươi ra sức lấy tay xoa xoa mặt, lại xoa thêm lần nữa, vẫn nóng ran. Hít thở sâu mấy hơi mới miễn cưỡng đứng dậy nổi. Về tới phòng, nằm lên giường, nhìn chằm chằm lên trần nhà. Phòng bên cạnh rất yên tĩnh — yên tĩnh đến mức bất thường. Linh Tuyết Phi là người có thói quen ban đêm cố định; thông thường sau khi về phòng sẽ có một quy trình trình tự: cởi áo choàng, rót nước, lau kiếm, dọn giường. Ngươi thuộc lòng thứ tự những âm thanh đó. Nhưng đêm nay chẳng có gì cả. Phòng bên im ắng như tờ, cứ như có người bước vào phòng xong liền đứng chôn chân trong bóng tối, chẳng làm gì hết. Qua rất lâu rất lâu — tới mức ngươi sắp nghi ngờ liệu nàng có đi thẳng ra ngoài luôn rồi không — mới nghe thấy một tiếng nước động cực khẽ. Rồi lại là một khoảng lặng kéo dài. Mãi sau mới truyền tới tiếng vải vóc cọ xát sột soạt, dường như cuối cùng cũng bắt đầu thay đồ đi ngủ, nhưng quá trình ấy kéo dài gấp đôi ngày thường. Ngươi nhắm mắt lại. Hai gò má nóng bừng, tiếng tim đập bên tai mãi chẳng thể nào xua tan. Đó là đêm đầu tiên của ngươi tại Thành Cao Xương, ngủ chẳng hề yên giấc.|客房|22:00|苓雪妃:平静|none

Sáng sớm hôm sau, đàm phán. Ngươi và Đường Mộc Lê ngồi cùng ba thương nhân Hồi Hột suốt cả buổi sáng trong trà lâu bên cạnh bãi giao dịch khoáng thạch. Đường Mộc Lê thay một bộ hoa phục trang trọng, đôi mắt hạnh sắc bén tựa dao; nàng trên bàn đàm phán khác hẳn lúc dạo phố — từng câu từng chữ đều mang đầy tính toán, từng mức giá đưa ra chính xác đến hai chữ số, quần thảo với ba lão thương nhân Hồi Hột cáo già mà chẳng hề lép vế chút nào. Ngươi đóng vai người bảo chứng ngồi bên cạnh, công việc chính là gật đầu, đóng dấu, thỉnh thoảng làm ra vẻ mặt nghiêm túc kiểu "phái Thiên Sơn chúng ta rất đáng tin cậy" hướng về phía đối diện. Linh Tuyết Phi không tham gia đàm phán. Nàng bảo đi "mua nông cụ" rồi.|商铺|09:00|唐沐梨:得意|none

Buổi chiều hợp đồng ký kết xong xuôi, Đường Mộc Lê phấn khích đến mức đuôi mèo gần như vểnh thẳng lên đỉnh đầu. Nàng choàng tay ôm lấy vai ngươi một cái—— "Thành công rồi! Hai ngàn bảy trăm lạng! Ít hơn dự tính ba trăm lạng lận đấy! Đều là công lao của ngươi cả!" Cánh tay nàng gác lên vai ngươi, mái tóc dài màu hồng tím sượt qua tai ngươi. Ngươi vội vã lùi lại nửa bước — chẳng phải ngươi làm bộ làm tịch, mà là khóe mắt ngươi đã liếc thấy ở góc phố đối diện có một bóng đen đứng bất động như tượng đá. Linh Tuyết Phi đang ôm một chiếc cuốc sắt mới tinh, đôi mắt đỏ thẫm xuyên qua nửa con phố ghim thẳng lên người hai ngươi.|街道|13:45|苓雪妃:严肃;唐沐梨:兴奋|none

Sống lưng ngươi lập tức chạy dọc một luồng khí lạnh — đó là ánh nhìn trầm mặc mang ý vị "vi sư nhìn thấy rồi, vi sư nhớ kỹ rồi, vi sư sẽ tính sổ". Đường Mộc Lê hoàn toàn chẳng hay biết, vẫn đang hớn hở kéo ngươi bàn tính xem nên tiêu số tiền tiết kiệm được này thế nào. Ngươi cười cứng đờ, trong lòng chỉ có duy nhất một ý nghĩ: "Xong đời rồi. Lượng luyện tập tối nay chắc chắn phải tăng gấp đôi. Không, gấp ba mất."|街道|14:00|苓雪妃:不满;唐沐梨:兴奋|none
</MAIN_TEXT>

<SUMMARY>
Trong lúc đối luyện, Linh Tuyết Phi vì một gói hạt dẻ rang đường mà chần chừ một thoáng nên bị ngươi kéo ngã theo. Nàng chống cành cây xuống đất, một tay ôm gọn ngươi vào lòng hóa giải nguy hiểm, nhưng mặt ngươi lại úp thẳng vào trước ngực nàng, nghe rõ tiếng trái tim "chẳng câu nệ tiểu tiết" của nàng đang đập điên cuồng như trống trận. Xong việc Linh Tuyết Phi thản nhiên đứng dậy, lấy câu "nhi nữ giang hồ chẳng câu nệ tiểu tiết" cho qua chuyện. Thế nhưng ngươi nhận ra đầu ngón tay nàng run nhẹ, đôi tai thỏ cứng đờ cố giữ bất động, chóp tai ửng đậm màu hơn — cùng sự im lặng kéo dài bất thường ở phòng bên cạnh. Hôm sau Đường Mộc Lê đàm phán thắng lớn, kích động khoác vai ngươi. Linh Tuyết Phi vừa khéo xuất hiện ở bên kia đường, ôm một chiếc cuốc sắt, lặng lẽ nhìn chằm chằm.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Trong lúc đối luyện dưới trăng, Linh Tuyết Phi vì một gói hạt dẻ mà chần chừ một thoáng nên bị ngươi kéo ngã, mặt ngươi úp thẳng vào ngực nàng. Nàng thản nhiên lấy cớ 'chẳng câu nệ tiểu tiết' lấp liếm cho qua — nhưng nhịp tim điên cuồng kia chẳng thể dối ngươi. Linh Tuyết Phi vừa chứng kiến cảnh Đường Mộc Lê khoác vai ngươi, lượng huấn luyện tối nay e rằng phải tăng gấp đôi rồi.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "14:00",
    "用户": {
        "位置变动": "街道"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "上升",
            "位置变动": "街道"
        },
        "唐沐梨": {
            "好感变化": "上升",
            "位置变动": "商铺"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.85,
        "判定依据": "Đối luyện ngã nhào, mặt úp vào ngực, nghe thấy nhịp tim mất kiểm soát"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== ĐOẠN 4: CHẶN ĐỨNG CHỢ ĐÊM · VI SƯ KHÔNG VUI ====================
    {
        id: "LXF_Gaochang_4",
        name: "Thành Cao Xương · Nông cụ của Sư phụ 4",
        priority: 986,
        conditions: {
            currentSpecialEvent: { equals: 'LXF_Gaochang_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Chập tối, Đường Mộc Lê như một con mèo lúc nào cũng tràn đầy năng lượng xuất hiện trước cửa phòng ngươi. "Đi đi đi! Tiệc mừng công! Bổn tiểu thư điều tra kỹ rồi, cuối Phố Bách Giáo có một khu chợ đêm do người Hồi Hột mở, thịt nướng ở đó tuyệt đỉnh luôn!" Nàng túm lấy cánh tay ngươi lôi xềnh xệch ra ngoài, đuôi mèo phấn khích vẫy kêu phần phật. Ngươi vừa định bước ra khỏi cửa phòng—— "Đứng lại." Hai chữ lạnh băng vọng lại từ cuối hành lang. Linh Tuyết Phi chẳng biết đã đứng ở đó tự bao giờ, trong lòng ôm hai cành cây. Đôi tai thỏ của nàng dựng thẳng đứng, đôi mắt đỏ thẫm chẳng mang chút hơi ấm nào lướt qua bàn tay Đường Mộc Lê đang níu lấy cánh tay ngươi. "Bài tập sáng tối, không được bỏ bê."|客房|18:00|苓雪妃:严肃;唐沐梨:兴奋|none

"Lại luyện thêm nữa à?" Đường Mộc Lê chớp chớp mắt, tai mèo tò mò nghiêng sang một bên, "Linh Trưởng lão, mọi người vất vả cả ngày rồi, thư giãn một chút cũng——" "Đường Môn có quy củ của Đường Môn, Thiên Sơn có quy củ của Thiên Sơn." Linh Tuyết Phi ngắt lời nàng, giọng điệu bình thản như đang đọc thực đơn, "Đệ tử của Linh Tuyết Phi ta, luyện công một ngày cũng không được lơ là." Nàng ngừng một nhịp, hờ hững bồi thêm một câu: "Huống chi hạ bàn của hắn nát bét — tối qua đối luyện mới ngã một cú, làm chậm tiến độ rồi." Mang tai ngươi lập tức nóng bừng lên. Cú ngã tối qua — ngươi và nàng đều hiểu rõ mồn một chuyện gì đã xảy ra — thế mà nàng lại nhắc tới ngay trước mặt Đường Mộc Lê! Đường Mộc Lê ném cho ngươi ánh mắt đầy thương cảm, đuôi mèo cụp xuống: "Vậy…… được thôi. Linh Trưởng lão nói sao thì là vậy." Nàng u oán liếc ngươi một cái, "Hôm khác ta lại mời ngươi ăn thịt nướng nhé!"|客房|18:05|唐沐梨:为难;苓雪妃:严肃|none

Sau khi Đường Mộc Lê đi rồi, ngươi lẽo đẽo đi theo Linh Tuyết Phi ra hậu viện. Vầng trăng lại nhô lên từ phía đông, sáng tỏ y hệt tối qua. Linh Tuyết Phi ném cho ngươi một cành cây, tự mình cầm cành còn lại. Ngươi đón lấy, trong lòng có chút thấp thỏm — sau cái "tai nạn" tối qua, ngươi rất khó giữ được tâm thái bình thường trước mặt sư phụ. "Thức thứ bảy Thiên Sơn Kiếm Pháp." Nàng nói, "Góc độ tá lực ở thức thứ bảy của ngươi bị lệch mười lăm độ rồi." Giọng nàng nghe chừng đã khôi phục vẻ lạnh cứng thường lệ. Ngươi thầm thở phào nhẹ nhõm, xem ra sư phụ không định truy cứu chuyện tối qua——|庭院|19:30|苓雪妃:严肃|none

Đối luyện suốt nửa canh giờ. Linh Tuyết Phi đêm nay khác hẳn tối qua — chiêu thức của nàng vẫn chuẩn xác, nhưng lực đạo khống chế vừa khéo đúng mực, không còn đầy tính công kích như đêm trước nữa. Từng chiêu từng thức đều là đang chỉ ra vấn đề giúp ngươi, chứ không phải đang trút giận. Ngươi dần thả lỏng lại, chuyên tâm vào sự chỉ điểm của nàng. "Lúc tá lực cổ tay phải mềm dẻo, chứ không phải đỡ cứng." Nàng dùng cành cây tì lên cành cây của ngươi, "Ngươi nhìn đây——" Nàng đưa tay nắm lấy cổ tay cầm kiếm của ngươi, chỉnh lại góc độ cho ngươi. Ngón tay nàng lành lạnh, thon dài hữu lực, ấn ngay lên nơi mạch đập đang nhảy nhót. Tim ngươi lại bắt đầu đập nhanh. Nàng dường như cũng nhận ra điều gì đó, đầu ngón tay khẽ khựng lại một thoáng — rồi làm như không có chuyện gì mà buông ra. "Làm lại lần nữa." Nàng lùi lại một bước, giọng nói vẫn điềm tĩnh, nhưng ngươi để ý thấy chóp tai thỏ của nàng lại hơi ửng đỏ lên rồi.|庭院|20:30|苓雪妃:平静|none

Luyện công xong, ngươi ngồi dựa vào tường sân thở dốc, toàn thân ê ẩm. Linh Tuyết Phi ngồi trên bậc đá bên cạnh, ánh trăng soi sáng gương mặt nghiêng của nàng, vẻ mặt dịu dàng hơn vừa nãy đôi chút. Ngươi do dự một chút, cuối cùng vẫn mở miệng: "Sư phụ…… hôm nay có phải ngài hơi không vui không ạ?" Nàng quay đầu nhìn ngươi, ánh mắt lạnh nhạt: "Vi sư không vui? Tại sao vi sư phải không vui?" "Chính là…… chính là hôm nay ở ngoài phố, Đường sư tỷ nàng ấy——"|庭院|20:45|苓雪妃:不满|none

"Vi sư chỉ cảm thấy," nàng đứng dậy, từ trên cao nhìn xuống chằm chằm vào ngươi, "ngươi thân là đệ tử phái Thiên Sơn, lại đi cười cười nói nói với một vị khách khanh ngoại phái, xưng huynh gọi đệ, ôm vai bá cổ giữa chốn công cộng, truyền ra ngoài thật mất thể thống." Ngươi há hốc mồm. "Hơn nữa bài tập của ngươi bị thụt lùi," nàng nói tiếp, liệt kê từng điều một, giọng điệu cứ như đang tuyên đọc bản án, "sự kết nối từ thức thứ ba đến thức thứ bảy Thiên Sơn Kiếm Pháp vẫn chưa trôi chảy. Lúc vận khí chu thiên còn tạp niệm. Thân pháp khinh công phù phiếm không vững. Ngươi lấy tư cách gì mà ra ngoài ăn thịt nướng dạo chợ đêm?" Ngươi nghe ra từ trong lời nói của nàng một thứ gì đó mà chính ngươi cũng chẳng nói rõ được — đó không hoàn toàn là lời trách mắng của một vị nghiêm sư. Bên trong ẩn giấu một thứ cảm xúc kín đáo hơn, giằng co hơn, tựa như bàn tay siết chặt rồi lại buông ra, buông ra rồi lại siết chặt.|庭院|21:30|苓雪妃:不满|none

Ngươi im lặng một lát, nói: "Sư phụ nói phải, đệ tử quả thực nên chăm chỉ luyện công." Ngươi ngừng một nhịp, lại bồi thêm một câu: "Nhưng mà hôm nay sư phụ đã mua được nông cụ vừa ý chưa ạ?" Động tác của Linh Tuyết Phi cứng đờ lại một thoáng. Một khoảnh khắc im lặng. Rồi nàng mặt không biểu cảm đáp: "Mua được rồi." "Loại gì thế ạ?" "Cuốc." "Chỉ có một chiếc cuốc thôi sao ạ?" "Chê ít?" "Không không không! Đệ tử không dám!" Ngươi ngậm miệng lại. Nhưng trong lòng vẫn không nhịn được lầm bầm: "Đi ba trăm dặm đường chỉ để mua một chiếc cuốc…… lão sư phụ ở Thiết Tượng Phố phái Thiên Sơn mà nghe thấy chắc khóc thét mất." Nhưng ngươi rất khôn ngoan không nói suy nghĩ này ra miệng. Linh Tuyết Phi cầm áo choàng đứng dậy rời khỏi hậu viện khách điếm, đi được mấy bước bỗng khựng lại, chẳng quay đầu mà quăng lại một câu: "Ngày mai không được để nàng ta khoác vai ngươi nữa."|庭院|22:00|苓雪妃:不满|none
</MAIN_TEXT>

<SUMMARY>
Đường Mộc Lê định kéo ngươi đi chợ đêm ăn mừng, Linh Tuyết Phi chặn ngang lôi ngươi đi luyện thêm. Trong lúc đối luyện nàng không còn gay gắt như đêm trước, nhưng khoảnh khắc chỉnh sửa động tác nắm lấy cổ tay ngươi, cả hai đều cảm nhận được xúc cảm như luồng điện chạy qua. Ngươi hỏi có phải nàng không vui không, nàng lấy cớ "mất thể thống" và "bài tập thụt lùi" để phủ nhận, kể lể từng thiếu sót của ngươi. Cuối cùng khi được hỏi về nông cụ nàng chỉ mua một chiếc cuốc. Trước lúc rời đi nàng buột miệng ném nhanh một câu "Không được để nàng ta khoác vai ngươi nữa".
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Linh Tuyết Phi lấy cớ mất thể thống để che đậy tâm trạng ghen tuông, trước lúc rời đi lại buột miệng bảo không được để Đường Mộc Lê khoác vai ngươi nữa. Mâu thuẫn giữa lời nói và phản ứng cơ thể của nàng ngày một rõ rệt.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "22:00",
    "用户": {
        "位置变动": "庭院"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "上升",
            "位置变动": "庭院"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.75,
        "判定依据": "Chặn đường chợ đêm bắt tập thêm, nắm cổ tay, cấm khoác vai"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== ĐOẠN 5: SÓNG GIÓ QUẠT XẾP · LƯỢNG HUẤN LUYỆN GẤP BA ====================
    {
        id: "LXF_Gaochang_5",
        name: "Thành Cao Xương · Nông cụ của Sư phụ 5",
        priority: 985,
        conditions: {
            currentSpecialEvent: { equals: 'LXF_Gaochang_4' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'nvdizi' },
            "playerStats.武学": { add: 10 }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Sáng sớm ngày thứ ba, ba người thu dọn hành trang chuẩn bị quay về Thiên Sơn. Đường Mộc Lê tâm trạng cực tốt — phi vụ lớn trị giá mấy ngàn lạng bạc đã nằm gọn trong tay, nàng đã bắt đầu tính toán trong đầu xem chia lợi nhuận thế nào rồi. Trước lúc lên đường ở cổng khách điếm, nàng lấy từ trong tay nải ra một chiếc quạt xếp đưa cho ngươi. Nan quạt làm bằng trúc Tương Phi đặc sản đất Xuyên Thục, mặt quạt vẽ một bức tranh công bút, nét bút tinh xảo, nhìn qua liền biết giá trị không nhỏ. "Này, tặng ngươi đấy," nàng cười hì hì nhét chiếc quạt xếp vào tay ngươi, đuôi mèo đắc ý vểnh cao tít, "đây là món Đường Môn năm ngoái nhờ danh công đất Xuyên Thục chế tác riêng, giới hạn ba mươi cây thôi đấy. Ngươi giúp bổn tiểu thư việc lớn, chút tâm ý này chẳng đáng là bao."|客栈|07:30|唐沐梨:得意|none

Ngươi còn chưa kịp từ chối thì đã cảm nhận thấy một ánh nhìn lạnh buốt từ bên cạnh đâm thẳng tới. Linh Tuyết Phi đang đứng cách đó ba bước, đôi mắt đỏ thẫm dừng lại trên chiếc quạt xếp kia, rồi dời đi chỗ khác. Vẻ mặt nàng chẳng hề biến đổi, tai thỏ bất động như tượng, chỉ có dải đai đen trên áo choàng bị nàng vô thức quấn quanh đầu ngón tay xoay hai vòng. "Đa tạ Đường sư tỷ." Ngươi đón lấy chiếc quạt xếp, giọng nói hơi cứng nhắc. "Khách sáo làm gì!" Đường Mộc Lê hào phóng phất tay, quay sang cười ngọt ngào với Linh Tuyết Phi, "Linh Trưởng lão, ta cũng chuẩn bị cho ngài một phần — trà ngon đất Thục, ngài dùng thử xem?" Linh Tuyết Phi vô cảm nhận lấy gói trà ấy, nói đúng hai chữ: "Đa tạ." Rồi xoay người lên ngựa, chẳng thèm ngoái đầu lại mà đi thẳng.|客栈|07:40|唐沐梨:微笑;苓雪妃:平静|none

Đoạn đường quay về yên tĩnh hơn hẳn lúc đi. Đường Mộc Lê có lẽ cũng nhận ra bầu không khí không ổn lắm nên ít nói hẳn đi. Ngươi cưỡi trên lưng ngựa, tay nắm chặt chiếc quạt xếp kia, trong lòng thấp thỏm bất an — Linh Tuyết Phi cưỡi ngựa ngay phía trước ngươi cách ba bước chân, sống lưng thẳng tắp, suốt dọc đường chẳng nói lấy nửa lời. Ngươi thử bắt chuyện hai lần đều bị sự im lặng chặn đứng lại. Thế là ngươi cũng im lặng theo. Ba người cứ thế kẻ trước người sau đi hết hơn trăm dặm đường, trông chẳng khác nào ba tảng đá biết di chuyển.|山道|12:00|唐沐梨:平静;苓雪妃:平静|none

Khi về tới phái Thiên Sơn thì trời đã chạng vạng tối. Đường Mộc Lê chào tạm biệt ngươi ở trước Sơn Môn, cười hì hì hẹn lần sau gặp lại, rồi tung tăng nhảy chân sáo về chỗ ở của mình. Ngươi đưa mắt nhìn nàng đi khuất, xoay người lại — Linh Tuyết Phi đang đứng ngay sau lưng ngươi, chẳng biết xuất hiện từ lúc nào, lặng lẽ không một tiếng động cứ như một bóng ma. Ngươi giật nảy cả mình. "Sư, sư phụ?" Ánh mắt nàng dừng lại trên chiếc quạt xếp trong tay ngươi. Ngươi theo bản năng giấu chiếc quạt ra sau lưng.|山门|18:00|唐沐梨:微笑;苓雪妃:平静|none

"Đưa ra đây." Nàng nói. Ngươi ngoan ngoãn đưa chiếc quạt xếp qua. Linh Tuyết Phi nhận lấy ngắm nghía một hồi — nan quạt trúc Tương Phi, mặt quạt vẽ tranh công bút núi non đất Thục, quả thực là món đồ quý. Nàng lật qua lật lại xem hai lượt, rồi trả chiếc quạt xếp lại cho ngươi. "Cũng được đấy." Nàng nhàn nhạt nói, "Cất kỹ đi." Ngươi há hốc mồm, chẳng ngờ nàng lại nói thế. Ngươi vốn tưởng—— "Tuy nhiên," giọng nàng chuyển ngoặt, đôi mắt đỏ thẫm hơi nheo lại, "bắt đầu từ ngày mai, lượng huấn luyện thường nhật của ngươi tăng gấp ba lần."|山门|18:15|苓雪妃:严肃|none

"Gấp ba lần?!" Ngươi suýt nữa đánh rơi cả chiếc quạt xếp. "Vi sư ở Cao Xương quan sát hai ngày rồi," giọng điệu nàng chuẩn mực đàng hoàng, cứ như đang làm một bản đánh giá giảng dạy công tâm vậy, "thể lực, tốc độ phản ứng và biểu hiện đối luyện của ngươi đều còn kém xa kỳ vọng của vi sư." Nàng ngừng lại một thoáng, khóe môi chẳng khống chế nổi nhếch lên một độ cong cực kỳ nhỏ bé mà chỉ những đệ tử sớm hôm chung sống như ngươi mới bắt gặp được, "Đương nhiên, nếu ngươi thấy luyện công cực khổ quá, có thể đi tìm vị bên Đường Môn kia…… bảo nàng ta dùng quạt xếp quạt mát cho ngươi, có lẽ sẽ thấy mát mẻ hơn đôi chút đấy." Ngươi bị câu nói âm dương quái khí này của nàng làm cho nghẹn họng chẳng thốt nổi nửa lời.|山门|18:30|苓雪妃:微笑|none

</MAIN_TEXT>

<SUMMARY>
Trước lúc lên đường về, Đường Mộc Lê tặng ngươi một chiếc quạt xếp do danh công đất Thục chế tác riêng; Linh Tuyết Phi suốt buổi không biểu cảm nhưng ngầm nắm chặt tay. Sau khi trở về phái Thiên Sơn, Linh Tuyết Phi tuyên bố lượng huấn luyện tăng gấp ba lần, đồng thời dùng giọng điệu âm dương quái khí gợi ý ngươi đi tìm Đường Mộc Lê "dùng quạt xếp quạt mát".
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "18:30",
    "用户": {
        "位置变动": "none"
    },
    "当前NPC": {
        "苓雪妃": {
            "好感变化": "大幅上升",
            "位置变动": "女弟子房"
        },
        "唐沐梨": {
            "好感变化": "上升",
            "位置变动": "女弟子房"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.60,
        "判定依据": "Sóng gió quạt xếp, huấn luyện tăng gấp ba, ghen tuông ngầm"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    {
        id: "Jisi_Letter_1",
        name: "Di thư cố nhân · Cơ Tự 1",
        priority: 899,
        conditions: {
            currentWeek: { min: 12 },
            "npcFavorability.E": { min: 40 }
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '博斯坦村' },
            companionNPC: { push: '姬姒' }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Một buổi chiều tà trong tuần mới, khi ngươi đi ngang qua Tàng Kinh Các thì trông thấy Cơ Tự đang ngồi một mình trên bậc đá trước cửa, tay nắm chặt một phong thư, thẫn thờ xuất thần. Ánh tà dương rải lên người nàng; đôi mắt màu hổ phách ngày thường luôn cười híp mắt kia lúc này lại phủ một tầng sương mỏng, đôi tai hồ ly trắng bạc ỉu xìu rũ xuống, chiếc đuôi hồ ly bồng bềnh cũng lặng lẽ buông thõng sau lưng. Ngươi chưa từng thấy nàng trong bộ dạng này bao giờ — vị Đại sư tỷ vô tư lự ấy thế mà cũng có lúc thất hồn lạc phách đến nhường này.|武侠门派|17:00|姬姒:悲伤|none

"Đại sư tỷ?" Ngươi khẽ gọi. Nàng giật mình hoàn hồn, theo bản năng giấu phong thư ra sau lưng, động tác cuống quýt cứ như vừa bị bắt gặp bí mật nhỏ nào đó: "À…… là ngươi à. Không, không có chuyện gì đâu." Ngươi nhìn dáng vẻ muốn giấu lại càng lộ của nàng, trong lòng vừa hiếu kỳ lại vừa lo lắng. Do dự một lát, ngươi vẫn ngồi xuống bên cạnh nàng. Nàng im lặng một hồi, cuối cùng vẫn đưa phong thư cho ngươi: "Ngươi…… ngươi xem thử đi."|武侠门派|17:05|姬姒:为难|none

Ngươi đón lấy phong thư mở ra — giấy thư đã hơi ngả vàng, các góc cạnh sờn mòn, hiển nhiên đã được đọc đi đọc lại rất nhiều lần. Nét chữ trên thư ngay ngắn thanh tú, viết rằng: "Kính gửi Cơ Tự tiền bối: Tại hạ là hậu nhân của Chu Hoài Viễn, gia tổ có lời dặn dò, con cháu nếu có cơ hội nhất định phải tìm gặp tiền bối, hoàn trả di vật tổ tiên. Tổ tiên lúc sinh tiền thường nhắc tới tiền bối, nói tiền bối là tri kỷ cả đời, vĩnh viễn chẳng quên……" Ánh mắt ngươi dừng lại trên bốn chữ "vĩnh viễn chẳng quên", trong lòng bỗng dâng lên một thứ cảm giác chẳng rõ đầu đuôi ra sao.|武侠门派|17:10|姬姒:悲伤|none

"Chu Hoài Viễn……" Ngươi đọc lên cái tên này, cố gắng giữ giọng mình nghe thật bình tĩnh, "Người này là ai vậy?" Cơ Tự im lặng hồi lâu, giọng nói nhẹ tựa một tiếng thở dài: "Là…… một vị cố nhân của ngô." Đôi tai hồ ly của nàng khẽ run rẩy, "Đó là chuyện từ rất lâu rất lâu về trước rồi……" Nàng ngước nhìn về phương xa, trong đôi mắt màu hổ phách phản chiếu ráng chiều, nhưng lại mang theo nét bi thương mà ngươi chẳng thể hiểu nổi, "Hoài Viễn…… là người đầu tiên ngô quen biết tại phái Thiên Sơn này."|武侠门派|17:20|姬姒:悲伤|none

Người đầu tiên. Ngươi nghiền ngẫm mấy chữ này, trong tim cứ như bị thứ gì đó khẽ chích một cái. "Lúc Hoài Viễn rời đi nói sẽ quay trở lại, kết quả chuyến đi ấy…… lại thành hơn một trăm năm." Giọng nàng càng lúc càng khẽ, "Ngô vẫn luôn tưởng…… vẫn luôn tưởng núi sông cách trở, đường sá đoạn tuyệt, Hoài Viễn sớm đã bỏ mạng dọc đường rồi. Chẳng ngờ…… thực sự đã tới được Trung Nguyên, lại còn lập gia thất, có con cháu hậu nhân……" Nàng cúi đầu xuống, mái tóc dài trắng bạc rủ xuống che khuất vẻ mặt. Ngươi trông thấy đôi vai nàng đang khẽ run rẩy.|武侠门派|17:30|姬姒:悲伤|none

Trong lòng ngươi ngổn ngang trăm mối. Hóa ra trong tim Đại sư tỷ vẫn luôn cất giữ một người như vậy — một người khiến nàng chờ đợi suốt hơn trăm năm trời. Kẻ tên Chu Hoài Viễn kia…… rốt cuộc là hạng người thế nào mà có thể khiến nàng nhớ nhung khôn nguôi đến tận hôm nay? Ngươi há miệng, muốn nói vài lời an ủi, nhưng phát hiện cổ họng cứ như bị thứ gì đó chặn cứng lại. "Đại sư tỷ," ngươi cân nhắc mở lời, "tỷ có định đi gặp mặt không?" "Đương nhiên phải đi chứ." Nàng ngẩng đầu lên, vành mắt hơi ửng đỏ, nhưng lại gượng nở một nụ cười, "Đều là chuyện trăm năm trước rồi, có gì đâu mà phải thương cảm. Có thể gặp được hậu nhân của cố nhân, cũng là một đoạn duyên phận."|武侠门派|17:40|姬姒:微笑|none

Nàng đứng dậy, phủi phủi y phục, rồi quay đầu nhìn ngươi. Trong đôi mắt màu hổ phách kia ánh lên vẻ bất an và mong chờ hiếm thấy: "Ngày hẹn gặp…… chính là ngày mai rồi. Ngươi…… ngươi có bằng lòng đi cùng ngô không?" Ngươi sững người một thoáng. "Ngô…… ngô đi một mình, sợ không kìm được cảm xúc, làm mất thể diện trưởng bối." Giọng nàng mang theo chút bất an hiếm gặp, đuôi hồ ly khẽ vẫy không tự nhiên, "Ngươi đi theo ngô, lỡ như ngô…… lỡ như ngô khóc òa lên, ngươi đỡ lời giúp ngô……" Nàng nói đến cuối cùng, giọng nhỏ đến mức gần như chẳng nghe thấy gì.|武侠门派|17:50|姬姒:害羞|none

Ngươi nhìn dáng vẻ cố tỏ ra kiên cường kia của nàng, vị chua xót trong lòng lại càng đậm đặc thêm. Nhưng ngươi vẫn gật đầu: "Ta đi cùng tỷ." "Được!" Đôi tai hồ ly của nàng lập tức dựng thẳng lên, đuôi hồ ly cũng khôi phục dáng vẻ đung đưa, "Vậy…… vậy sáng sớm mai chúng ta xuất phát! Thôn Bác Tư Thản cũng mất một đoạn đường đấy!" Nàng nói rồi giọng lại nhỏ dần xuống, "Ngô…… ngô phải chuẩn bị kỹ càng một chút. Gặp hậu bối của cố nhân mà, dù sao cũng không thể quá thất lễ được……" Ngươi nhìn dáng vẻ căng thẳng kia của nàng, thầm thở dài trong lòng: "Tỷ ấy…… thực sự rất để tâm đến người kia sao."|武侠门派|18:00|姬姒:害羞|none
</MAIN_TEXT>

<SUMMARY>
Một buổi chiều trong tuần mới, ngươi bắt gặp Cơ Tự ngồi thẫn thờ một mình trước cửa Tàng Kinh Các, vẻ mặt bi thương nắm chặt một phong thư. Thư là do hậu nhân của cố nhân trăm năm trước tên Chu Hoài Viễn gửi tới, muốn hoàn trả di vật tổ tiên. Cơ Tự nhắc tới Chu Hoài Viễn là "người đầu tiên ta quen biết trên đời", chờ đợi hơn một trăm năm nhưng chẳng bao giờ gặp lại nữa. Nàng thỉnh cầu ngươi đi cùng tới chỗ hẹn vì sợ mình mất kiểm soát cảm xúc. Ngươi nhận lời, nhưng trong lòng bỗng dâng lên nỗi chua xót khó tả.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Cơ Tự nhận được thư từ hậu nhân của cố nhân trăm năm trước, hẹn nàng gặp mặt tại Thôn Bác Tư Thản. Thần sắc nàng phức tạp, mời ngươi đi cùng tới chỗ hẹn. Người khiến nàng chờ đợi suốt hơn trăm năm ấy rốt cuộc là ai?",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "18:00",
    "用户": {
        "位置变动": "武侠门派"
    },
    "当前NPC": {
        "姬姒": {
            "好感变化": "不变",
            "位置变动": "武侠门派"
        }
    },
    "剧情基调": {
        "基调归类": "悲伤",
        "置信度": 0.85,
        "判定依据": "Cơ Tự ngồi lẻ loi sầu muộn, hậu nhân cố nhân trăm năm gửi thư"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Jisi_Letter_2",
        name: "Di thư cố nhân · Cơ Tự 2",
        priority: 898,
        conditions: {
            currentSpecialEvent: { equals: 'Jisi_Letter_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Sáng sớm ngày thứ hai, hai người đặt chân lên đường hướng về Thôn Bác Tư Thản. Cơ Tự hôm nay cố ý thay một bộ y phục sạch sẽ gọn gàng, mái tóc dài trắng bạc chải chuốt tỉ mỉ không một sợi rối, trên tai hồ ly còn cài thêm một đóa tuyết liên nho nhỏ. Suốt dọc đường nàng đều có phần mất tập trung, thỉnh thoảng lại sờ sờ phong thư trong ngực, thỉnh thoảng lại xuất thần ngâm nga một khúc điệu. Ngươi đi theo sau lưng nàng, nhìn bộ dạng thất thần mất hồn kia của nàng, trong lòng thấy bức bối khó chịu. "Đại sư tỷ," ngươi không nhịn được mở lời, "khúc nhạc tỷ đang ngâm nga kia là bài gì vậy?"|山道|07:30|姬姒:为难|none

"À, bài này ư," nàng ngoái đầu lại, trên mặt mang theo thần sắc hoài niệm, "là do Hoài Viễn dạy cho ngô đấy. Đồng dao Trung Nguyên." Giọng nàng khe khẽ, cứ như đang hồi tưởng chuyện từ rất lâu về trước, "Hoài Viễn nói đây là khúc hát quê hương, bảo đợi có ngày đưa ngô tới Trung Nguyên, sẽ đưa ngô cùng về thăm quê một chuyến……" Nàng không nói tiếp nữa, chỉ tiếp tục khẽ ngâm nga — hóa ra ngay cả khúc hát người kia dạy nàng cũng nhớ rõ mồn một đến thế.|山道|08:30|姬姒:悲伤|none

"Đại sư tỷ," ngươi cân nhắc câu chữ, "tỷ và Chu Hoài Viễn…… rốt cuộc là quan hệ thế nào?" Bước chân Cơ Tự khựng lại một thoáng. Im lặng hồi lâu, nàng mới lên tiếng: "Hoài Viễn…… là bằng hữu đầu tiên ngô quen biết." Giọng nàng hơi phiêu hốt, "Hồi ấy ngô mới được Trương Công thu nhận, chẳng biết võ công, chẳng hiểu nhân tình thế thái, ngây ngô khờ khạo. Những người khác đều xem thường ngô, chỉ có Hoài Viễn……" Nàng bỗng nhiên ngừng bặt, tai hồ ly hơi ửng đỏ. "Chỉ có Hoài Viễn làm sao cơ?" Ngươi gặng hỏi.|山道|09:30|姬姒:害羞|none

"Chỉ có Hoài Viễn chủ động lại gần ngô," nàng khẽ nói, "dạy ngô luyện kiếm, dạy ngô viết chữ……" Giọng nàng càng lúc càng nhỏ, "Hoài Viễn luôn gọi ngô là 'Tiểu hồ ly', bảo tai của ngô rất đáng yêu, bảo đuôi của ngô xù mềm sờ rất thích……" Ngươi nghe những cách gọi thân mật ấy, trong lòng cứ như đánh đổ cả vò giấm chua. Tiểu hồ ly? Sờ đuôi? Chuyện này…… đây rõ ràng là cử chỉ chỉ có giữa tình nhân với nhau thôi chứ còn gì nữa?|山道|09:45|姬姒:害羞|none

"Hoài Viễn còn nói, đợi đánh xong giặc, sẽ đưa ngô tới Trung Nguyên," Cơ Tự tiếp tục kể, hoàn toàn chẳng để ý thấy sắc mặt ngày một khó coi của ngươi, "bảo ở Trung Nguyên có rất nhiều đồ ăn ngon, ngô nhất định sẽ thích……" Giọng nàng nhuốm vài phần hoài niệm ngọt ngào, đuôi hồ ly cũng vô thức đung đưa lên. Ngươi nhìn dáng vẻ đắm chìm trong hồi ức kia của nàng, trong lòng chua xót đến mức sắp trào ra ngoài. "Thế rồi sau đó thì sao?" Giọng ngươi hơi cứng nhắc. "Sau đó Hoài Viễn phải quay về Trung Nguyên, tới Trường An cầu viện binh." Giọng nàng trầm xuống, "Trước lúc đi, ngô đã tặng miếng ngọc bội đeo bên mình cho Hoài Viễn, bảo Hoài Viễn…… bảo Hoài Viễn nhớ phải quay về."|山道|10:00|姬姒:悲伤|none

Ngọc bội? Tín vật định tình? Trái tim ngươi chùng hẳn xuống. Hóa ra là thế…… hóa ra trong tim Đại sư tỷ vẫn luôn có một người, một người mà nàng đã chờ đợi suốt hơn trăm năm. Ngươi cố gắng giữ vẻ mặt bình tĩnh, nhưng nắm tay siết chặt đã bán đứng tâm trạng của ngươi. "Hoài Viễn nói nhất định sẽ quay về." Giọng Cơ Tự càng lúc càng khẽ, "Bảo đợi mang viện quân quay về rồi, sẽ……" Nàng bỗng nhiên im bặt, không nói tiếp nữa. "Sẽ làm sao?" Ngươi gặng hỏi, trong giọng nói mang theo một tia gấp gáp mà chính ngươi cũng chẳng nhận ra. Cơ Tự lắc đầu: "Không có gì nữa. Đều là chuyện cũ năm xưa cả rồi."|山道|10:15|姬姒:悲伤|none

Ngươi im lặng bước theo sau lưng nàng, trong đầu không ngừng vang vọng những lời nàng vừa nói — "Tiểu hồ ly", "đuôi xù mềm", "cùng đi Trung Nguyên", "ngọc bội"…… Từng câu từng chữ cứ như đang nói với ngươi rằng trong trái tim nàng sớm đã có một người ngự trị rồi. Ngươi hít sâu một hơi, cố nén cảm xúc cuộn trào trong lòng. "Đại sư tỷ," ngươi cất tiếng, giọng cố gắng bình thản, "vị Chu Hoài Viễn kia…… hẳn là một người rất tốt nhỉ." "Ừm." Nàng gật đầu, trong đôi mắt màu hổ phách tràn ngập nhu tình.|山道|11:30|姬姒:微笑|none

Buổi chiều, hai người tới Thôn Bác Tư Thản. Đây là một làng chài yên tĩnh dựng ven hồ, nước hồ xanh biếc như gương, lau sậy đung đưa theo gió. Vọng Nguyệt Trà Lâu nằm ngay bên bờ hồ, là một tiểu lâu hai tầng, buôn bán tàm tạm không mấy náo nhiệt. Cơ Tự đứng trước cửa trà lâu rất lâu, tai hồ ly căng thẳng run rẩy. Ngươi nhìn bộ dạng thấp thỏm được mất kia của nàng, chẳng biết nên nói gì, chỉ đành lặng lẽ đứng bầu bạn bên cạnh nàng. Nàng hít sâu một hơi, đẩy cửa bước vào.|酒肆|14:00|姬姒:紧张|none
</MAIN_TEXT>

<SUMMARY>
Trên đường tới Thôn Bác Tư Thản, Cơ Tự ngâm nga khúc đồng dao do Chu Hoài Viễn dạy, kể cho ngươi nghe chuyện xưa — Chu Hoài Viễn là người duy nhất chủ động tiếp cận nàng, dạy nàng nói năng viết chữ, gọi nàng là "Tiểu hồ ly", còn khen đuôi nàng xù mềm sờ rất thích. Nàng đã tặng ngọc bội cho Chu Hoài Viễn làm tín vật, hẹn ngày tái ngộ. Ngươi nghe những chuyện xưa thân mật ấy, trong lòng dâng lên nỗi chua xót mãnh liệt, nhưng chỉ đành lặng lẽ ở bên cạnh nàng. Khi tới trà lâu, Cơ Tự căng thẳng đến mức tai hồ ly run bần bật.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Cơ Tự kể lại chuyện xưa cùng Chu Hoài Viễn — cách gọi thân mật, miếng ngọc bội định tình, ước hẹn chưa tròn. Trong lòng ngươi chua xót, nhưng chỉ biết lặng lẽ đồng hành.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "14:00",
    "用户": {
        "位置变动": "酒肆"
    },
    "当前NPC": {
        "姬姒": {
            "好感变化": "不变",
            "位置变动": "酒肆"
        }
    },
    "剧情基调": {
        "基调归类": "悲伤",
        "置信度": 0.80,
        "判定依据": "Trên đường hồi tưởng cố nhân, người chơi nảy sinh nỗi chua xót"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Jisi_Letter_3",
        name: "Di thư cố nhân · Cơ Tự 3",
        priority: 897,
        conditions: {
            currentSpecialEvent: { equals: 'Jisi_Letter_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Trong trà lâu không đông người, lác đác vài bàn trà khách đang tán gẫu. Hai người chọn một chỗ cạnh cửa sổ ngồi xuống, gọi một ấm trà, bắt đầu chờ đợi. Cơ Tự đứng ngồi không yên, hết uống trà lại ngó ra ngoài cửa sổ, lát sau lại chỉnh sửa mái tóc. Ngươi chưa từng thấy bộ dạng căng thẳng thế này của nàng bao giờ — vị Đại sư tỷ ngày thường vô tư lự, lúc nào cũng cười hì hì kia, khoảnh khắc này lại giống hệt một tiểu cô nương sắp gặp mặt ý trung nhân. Trong lòng ngươi càng thêm chua xót, nhưng chỉ có thể im lặng ngồi bên cạnh nàng.|酒肆|14:10|姬姒:紧张|none

Đúng lúc này, cửa trà lâu bị đẩy ra. Một nữ tử trẻ tuổi bước vào, độ tuổi đôi mươi, mặc bộ áo xanh thanh nhã, dung mạo thanh tú, khí chất ôn uyển. Ánh mắt nàng quét một vòng trong trà lâu, cuối cùng dừng lại trên đôi tai hồ ly trắng bạc của Cơ Tự, đôi mắt lập tức sáng bừng lên. "Xin hỏi…… ngài là Cơ Tự tiền bối phải không ạ?" Nàng rảo bước tiến lại, giọng hơi run run, "Vãn bối Chu Thanh Uyển, đặc biệt tới bái kiến tiền bối!" Cơ Tự đứng dậy, ánh mắt dừng trên gương mặt nàng, sững sờ xuất thần.|酒肆|14:30|姬姒:惊讶|none

"Ngươi……" Giọng Cơ Tự có phần run rẩy, "Ngươi trông…… giống quá……" "Gia phụ cũng từng nói thế ạ," Chu Thanh Uyển mỉm cười, nhưng vành mắt hơi ửng đỏ, "Người bảo ngũ quan của vãn bối giống hệt tổ tiên hồi còn trẻ." Nàng lấy từ trong ngực ra một bọc vải, hai tay nâng niu đưa cho Cơ Tự: "Đây là di vật tổ tiên để lại, gia phụ dặn đi dặn lại nhất định phải tận tay trao cho ngài." Cơ Tự run rẩy hai tay đón lấy bọc vải, cẩn thận mở ra — bên trong là một miếng ngọc bội và một phong thư đã ố vàng.|酒肆|14:35|姬姒:惊讶|none

"Miếng ngọc bội này……" Giọng Cơ Tự nghẹn lại. Ngươi ghé lại nhìn — đó là một miếng bạch ngọc bội điêu khắc hình đóa tuyết liên, chế tác tinh xảo, toàn thân ôn nhuận, hiển nhiên đã được người ta đeo sát bên mình suốt rất nhiều năm. "Tằng tổ mẫu bảo đây là do ngài tặng cho người." Chu Thanh Uyển khẽ nói. "Tằng tổ mẫu luôn mang theo bên người, chưa từng tháo xuống. Trước lúc lâm chung, người dặn gia phụ chuyển lại cho ngài, bảo…… bảo là vật quy nguyên chủ."|酒肆|14:40|姬姒:悲伤|none

Cơ Tự nâng niu miếng ngọc bội, đôi tai hồ ly trắng bạc run rẩy dữ dội, vành mắt đã đỏ hoe. Nàng dường như hoàn toàn không để ý tới sự kinh ngạc của ngươi, chỉ lẩm bẩm thành tiếng: "Hoài Viễn…… sư tỷ……" Tằng tổ mẫu?! Sư tỷ?! Đầu óc ngươi xoay chuyển điên cuồng — hóa ra Chu Hoài Viễn không phải người yêu của Cơ Tự, mà là sư tỷ của nàng sao?!|酒肆|14:45|姬姒:悲伤|none

"Còn có phong thư này nữa ạ," Chu Thanh Uyển nói tiếp, "là do tằng tổ mẫu tự tay viết trước lúc lâm chung. Người dặn…… chỉ có Cơ Tự tiền bối mới được mở niêm phong." Cơ Tự mở tờ giấy thư ra; ngươi nhìn thấy nét chữ lúc đầu còn tính là ngay ngắn, càng về sau càng run rẩy nguệch ngoạc, hiển nhiên là cố gượng thân thể bệnh nặng lúc hấp hối để viết.|酒肆|15:00|姬姒:悲伤|none

</MAIN_TEXT>

<SUMMARY>
Chu Thanh Uyển mang tới di vật của tổ tiên Chu Hoài Viễn — miếng ngọc bội Cơ Tự tặng năm xưa và một bức tuyệt bút thư. Trong thư Chu Hoài Viễn tự xưng "Ngu tỷ", gọi Cơ Tự là "Ngô muội". Lúc này ngươi mới bừng tỉnh đại ngộ: Chu Hoài Viễn là nữ tử, là sư tỷ của Cơ Tự, giữa hai người là tình tỷ muội chứ chẳng phải tình nhân.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Chân tướng sáng tỏ — Chu Hoài Viễn là nữ tử, là sư tỷ của Cơ Tự. Cơ Tự mở niêm phong bức thư của Chu Hoài Viễn, bắt đầu đọc.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "15:00",
    "用户": {
        "位置变动": "酒肆"
    },
    "当前NPC": {
        "姬姒": {
            "好感变化": "上升",
            "位置变动": "酒肆"
        }
    },
    "剧情基调": {
        "基调归类": "悲伤",
        "置信度": 0.85,
        "判定依据": "Hé lộ thân phận nữ tử của Hoài Viễn, bắt đầu đọc di thư"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Jisi_Letter_4",
        name: "Di thư cố nhân · Cơ Tự 4",
        priority: 896,
        conditions: {
            currentSpecialEvent: { equals: 'Jisi_Letter_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
"Cơ Tự ngô muội, thấy thư như gặp mặt: Điều tiếc nuối lớn nhất đời này của ngu tỷ chính là không thể quay về Thiên Sơn nhìn muội thêm một lần. Năm xưa từ biệt, vốn định đợi triều đình phái binh thu phục Hà Tây, sẽ lại cùng muội trùng phùng. Nào ngờ thế sự vô thường, chuyến đi ấy của ngu tỷ lại thành vĩnh biệt."|酒肆|15:10|姬姒:特殊CG1|none

"Năm ấy ngu tỷ một mạch đi về đông, trải bao gian khổ mới tới được Trường An, mới hay Thiên Tử Đại Đường sớm đã thân lo chẳng xong. Giặc cỏ hoành hành, tông thất gặp nạn, trên dưới triều đình nơm nớp lo âu chẳng yên ngày nào, còn ai đoái hoài tới cố thổ Hà Tây cách xa vạn dặm nữa? Ngu tỷ quỳ ngoài cửa cung ba ngày ba đêm, đến một câu trả lời cũng chẳng đợi được."|酒肆|15:30|姬姒:特殊CG1|none

"Từ đó về sau liền là thời loạn thế. Ngu tỷ đi khắp quá nửa thiên hạ, hễ nơi nào có binh mã đều tới cầu viện. Hoài Nam, Hà Đông, Hà Bắc, Thục Trung…… đám Tiết độ sứ kẻ nào kẻ nấy ôm binh tự trọng, nghe tới hai chữ Hà Tây liền thoái thác đẩy đưa, ai chịu chia binh vạn dặm đi khai thông Lũng Hữu? Kẻ thì qua loa lấp liếm, kẻ thì đóng cửa không tiếp, thậm chí có kẻ còn ngấm ngầm cười nhạo—— 'Chốn biên thùy hoang mạc xa xôi mấy ngàn dặm ngoài kia, liên quan gì tới ta?'"|酒肆|15:50|姬姒:特殊CG2|none

"Ngu tỷ bôn ba khắp chốn suốt hơn hai mươi năm trời, mòn rách biết bao đôi đế giày, nếm trải biết bao ánh mắt lạnh lùng, cuối cùng vẫn là hai bàn tay trắng chẳng thành việc gì. Về sau, bụi giặc ngăn cách, núi cao đường xa, ngu tỷ dẫu có muốn quay về Thiên Sơn cũng chẳng làm nổi nữa rồi."|酒肆|16:10|姬姒:特殊CG2|none

"Mỗi khi nhớ tới chư vị ở phái Thiên Sơn, nhớ tới muội, ngu tỷ liền hổ thẹn khôn nguôi. Năm xưa thề thốt chắc nịch rằng sẽ mang viện quân quay về, nay nhìn lại chẳng qua chỉ là mộng hảo huyền. Ngu tỷ phụ lòng trọng thác của sư môn, phụ lời dặn dò của Trương Công, càng phụ ánh mắt mong ngóng thiết tha của muội. Những năm qua muội lẻ loi giữ vững Thiên Sơn, hẳn có từng oán trách ngu tỷ không?"|酒肆|16:30|姬姒:特殊CG2|none

"Ngu tỷ nay đã là người sắp lìa đời, e rằng chẳng còn bước nổi nữa rồi. Chuyện tịch mịch nhất thế gian là khi cách biệt cùng người; ngu tỷ thường xuyên mơ thấy tuyết trên Thiên Sơn, mơ thấy muội vừa cười vừa chạy về phía ta, tỉnh dậy lại chỉ thấy xà nhà trống trải cùng ánh trăng ngoài cửa sổ."|酒肆|16:50|姬姒:特殊CG3|none

Thư viết tới đây, nét chữ đã xiêu vẹo nghiêng ngả, gần như khó lòng nhận ra. Mấy dòng cuối cùng cứ như đã dốc cạn toàn bộ sức lực: "Kèm theo thư xin gửi lại chiếc trâm cài tóc của ngu tỷ, là cây trâm năm xưa lúc rời Thiên Sơn ta đã cài trên đầu. Ngu tỷ đánh liều cầu xin muội một việc — nếu có cơ hội, hãy chôn chiếc trâm này ở Hậu Sơn phái Thiên Sơn, góc nào cũng được cả. Đời này ngu tỷ đã đi một quãng đường quá xa quá xa rồi, mệt rồi, muốn về nhà rồi."|酒肆|17:10|姬姒:特殊CG3|none

"Ngô muội, chớ vì ngu tỷ mà đau lòng quá lâu; hãy thay ngu tỷ sống thật tốt, thay ngu tỷ ngắm nhìn hoa xuân trăng thu nơi thế gian này. Nếu kiếp sau có duyên, ngu tỷ quyết không đi xa như thế nữa, cứ ở lại Thiên Sơn bầu bạn cùng muội, chẳng đi đâu nữa cả."|酒肆|17:20|姬姒:特殊CG3|none

Cuối thư viết xiêu vẹo mấy chữ: "Ngu tỷ Hoài Viễn tuyệt bút." Chỗ lạc khoản có vài giọt vết nước đã khô — là dấu lệ, hay vết mực, đã chẳng thể phân biệt được nữa rồi.|酒肆|17:30|姬姒:特殊CG3|none
</MAIN_TEXT>

<SUMMARY>
Bức tuyệt bút thư của Chu Hoài Viễn kể hết nỗi tiếc nuối và hổ thẹn cả một đời. Năm xưa nàng đi về đông cầu viện, cuối cùng lại lỡ dở cả một kiếp người; trong thư nàng tự trách hổ thẹn với sư môn, càng phụ lòng Cơ Tự, điều ân hận lớn nhất đời này chính là chẳng thể gặp lại Cơ Tự thêm lần nữa. Cuối thư nàng cầu xin Cơ Tự chôn chiếc trâm cài tóc gửi kèm ở Hậu Sơn phái Thiên Sơn, để linh hồn nàng được trở về cố hương.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Bức tuyệt bút thư của Chu Hoài Viễn kể hết nỗi tiếc nuối và hổ thẹn cả một đời. Năm xưa nàng đi về đông cầu viện, cuối cùng lại lỡ dở cả một kiếp người; trong thư nàng tự trách hổ thẹn với sư môn, càng phụ lòng Cơ Tự, điều ân hận lớn nhất đời này chính là chẳng thể gặp lại Cơ Tự thêm lần nữa. Cuối thư nàng cầu xin Cơ Tự chôn chiếc trâm cài tóc gửi kèm ở Hậu Sơn phái Thiên Sơn, để linh hồn nàng được trở về cố hương.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "17:30",
    "用户": {
        "位置变动": "酒肆"
    },
    "当前NPC": {
        "姬姒": {
            "好感变化": "上升",
            "位置变动": "酒肆"
        }
    },
    "剧情基调": {
        "基调归类": "悲伤",
        "置信度": 0.90,
        "判定依据": "Tuyệt bút thư kể hết tiếc nuối, trăm năm chờ đợi thành vĩnh biệt"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "Jisi_Letter_5",
        name: "Di thư cố nhân · Cơ Tự 5",
        priority: 895,
        conditions: {
            currentSpecialEvent: { equals: 'Jisi_Letter_4' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'tianshanpai' }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Sáng sớm ngày thứ hai, ngươi và Cơ Tự từ biệt Chu Thanh Uyển ở đầu thôn. "Tiền bối," Chu Thanh Uyển cúi gập người thi lễ thật sâu, "tâm nguyện của tổ tiên cuối cùng cũng đã viên mãn. Sau này nếu có dịp, vãn bối nhất định sẽ tới phái Thiên Sơn bái phỏng." "Được." Cơ Tự gật đầu, trong đôi mắt màu hổ phách ánh lên vài phần nhẹ nhõm, "Dọc đường cẩn thận, nếu gặp khó khăn cứ tùy thời tới tìm ngô." Chu Thanh Uyển vành mắt ửng đỏ, nhìn Cơ Tự lần cuối rồi xoay người bước lên xe ngựa, dần khuất bóng trong làn sương sớm.|村落|08:00|姬姒:平静|none

Trên đường quay về, Cơ Tự luôn im lặng chẳng nói một lời. Tay nàng nắm chặt chiếc trâm cài và miếng ngọc bội trong ngực, tai hồ ly thỉnh thoảng lại khẽ giật một cái, dường như đang suy nghĩ điều gì. Ngươi không quấy rầy nàng, chỉ lặng lẽ đồng hành bên cạnh. Quá trưa, cuối cùng hai người cũng về tới phái Thiên Sơn. Cơ Tự không về Nữ Xá, mà đi thẳng về phía Hậu Sơn.|后山|14:00|姬姒:悲伤|none

Ở Hậu Sơn có một sườn núi vắng vẻ mọc đầy hoa dại, có thể phóng tầm mắt nhìn xuống toàn bộ phái Thiên Sơn. Cơ Tự dừng bước trên sườn núi, nhìn quanh một vòng, cuối cùng chọn một vị trí dưới gốc cây thông. "Chỗ này đi." Nàng khẽ nói, "Sư tỷ lúc sinh tiền thích nhất là trèo cao ngắm cảnh phương xa…… chỗ này nhìn thấy cả môn phái, tỷ ấy nhất định sẽ thích." Ngươi gật đầu, lặng lẽ giúp nàng đào đất. Cơ Tự ngồi xổm bên cạnh, đặt miếng ngọc bội và chiếc trâm song song trong lòng bàn tay, thẫn thờ nhìn rất lâu.|后山|14:10|姬姒:悲伤|none

"Sư tỷ," nàng khẽ nói, giọng hơi khàn đặc, "ngô đưa tỷ về rồi đây." Nàng lấy từ trong ngực ra một chiếc khăn tay mộc, cẩn thận dùng khăn gói miếng ngọc bội và chiếc trâm lại, đặt xuống hố đất. "Đây là khăn năm xưa ngô tự tay thêu…… thêu xấu tệ, vậy mà sư tỷ vẫn khen đẹp……" Giọng nàng càng lúc càng thấp, tai hồ ly rũ xuống, chiếc đuôi hồ ly trắng bạc quấn chặt lấy bản thân mình. Ngươi lặng lẽ giúp nàng lấp đất lại, đắp thành một nấm mồ nhỏ.|后山|14:20|姬姒:悲伤|none

Cơ Tự quỳ xuống trước mộ, trịnh trọng dập đầu ba cái. "Sư tỷ," giọng nàng mang theo tiếng nức nở, "tỷ đi suốt một trăm hai mươi ba năm…… cuối cùng cũng về nhà rồi." Những giọt nước mắt trượt dài trên gò má nàng, nhỏ xuống lớp đất mới xới. "Ngô không đợi được tỷ quay về…… nhưng ngô sẽ thay tỷ trông nom phái Thiên Sơn……" Đôi vai nàng khẽ run rẩy, nhưng nàng không hề bật khóc thành tiếng. Ngươi ngồi xổm bên cạnh nàng, khẽ vỗ nhẹ sau lưng nàng, chẳng nói lời nào.|后山|14:30|姬姒:悲伤|none

Qua thật lâu sau, Cơ Tự cuối cùng cũng dứt dòng lệ. Nàng giơ tay áo quệt bừa lên mặt, hít sâu một hơi, đứng dậy. "Được rồi," giọng nàng vẫn còn hơi khàn, nhưng ngữ khí đã bình tĩnh hơn nhiều, "chuyện của sư tỷ…… cuối cùng cũng xong xuôi rồi." Nàng quay đầu lại, đôi mắt màu hổ phách nhìn ngươi, vành mắt vẫn còn đỏ hoe nhưng lại gượng nở một nụ cười, "Cảm ơn ngươi…… đã ở bên ngô làm xong những việc này." "Đại sư tỷ, tỷ không cần cảm ơn ta đâu." Ngươi nghiêm túc nói, "Đây là việc ta nên làm mà."|后山|14:40|姬姒:平静|none

"À đúng rồi," Cơ Tự bỗng nghiêng đầu, "ngô có chuyện này muốn hỏi ngươi." "Chuyện gì thế ạ?" "Hôm qua ở trà lâu……" Khóe môi nàng nhếch lên một độ cong nho nhỏ, "ngươi có phải tưởng Hoài Viễn là…… ừm của ngô không?" Mặt ngươi lập tức đỏ bừng: "Ta, ta đâu có——" "Nói dối," nàng ghé sát lại gần ngươi, "suốt dọc đường ngươi chua lè như giấm ấy, ngô đâu phải người mù. Thừa nhận đi, ngươi ghen rồi."|后山|14:50|姬姒:微笑|none

"Ta……" Ngươi cứng họng chẳng thốt nổi nên lời, chẳng biết giải thích thế nào. Cơ Tự nhìn bộ dạng lúng túng của ngươi, không nhịn được bật cười khanh khách; tiếng cười thanh thúy êm tai ấy xua tan đi bầu không khí bi thương. "Được rồi được rồi, không trêu ngươi nữa." Nàng vỗ vai ngươi một cái, đuôi hồ ly cũng vui vẻ vẫy theo, "Kỳ thực ngô rất vui đấy." "Vui ư?" "Vui vì ngươi biết ghen chứ sao," giọng nàng nhẹ xuống, chóp tai hơi ửng đỏ, "chứng tỏ…… ngươi để tâm tới ngô mà."|后山|15:00|姬姒:害羞|none

Ngươi đứng sững tại chỗ, tim bất giác đập nhanh hơn. Cơ Tự quay mặt đi, giả vờ nhìn về phía ngọn núi đằng xa, nhưng ngươi vẫn thấy tai nàng đỏ lựng lên. "Sư tỷ đi hơn trăm năm…… ngô một mình chờ đợi hơn trăm năm……" Giọng nàng phiêu hốt, "Đôi khi ngô tự hỏi, có phải đời này ngô chỉ có thể sống cô độc một mình thôi không……" Nàng ngừng lại một thoáng, tai hồ ly khẽ rung, "Nhưng bây giờ, tuy sư tỷ không còn nữa," nàng nhìn xuống môn phái dưới chân núi, giọng điệu nhẹ nhõm, "song ngô vẫn còn phái Thiên Sơn, vẫn còn con bé Tiêu Bạch Hô, vẫn còn Vũ Chúc……" Nàng lén liếc nhìn ngươi một cái, "vẫn còn có ngươi nữa."|后山|15:10|姬姒:害羞|none

"Đi thôi!" Nàng nắm phắt lấy tay ngươi kéo chạy xuống núi, "Ngô đói rồi! Chúng ta đi ăn một bữa thật ngon! Ngô khao!" "Đại sư tỷ, tỷ chậm chút——" "Chậm cái gì mà chậm!" Nàng ngoái đầu lại, tai hồ ly vui vẻ rung rinh, "Ngô muốn ăn đùi cừu nướng, thịt kho tàu, canh gà hầm, cá chua ngọt…… À đúng rồi, còn hạt dẻ rang đường nữa!" Ngươi bị nàng lôi chạy loạng choạng, nhưng lại không nhịn được bật cười thành tiếng——|后山|15:20|姬姒:兴奋|none

Chập tối, ngươi và Cơ Tự ngồi trong góc Hỏa Phòng, trước mặt bày đầy đủ loại món ăn. Cơ Tự ăn đến cười tít cả mắt, hai má phồng căng lên, đuôi hồ ly vẫy tít như trống bỏi. Ngươi nhìn dáng vẻ vô tư lự kia của nàng, trong lòng dâng lên một dòng suối ấm áp. "Đại sư tỷ," ngươi không nhịn được mở miệng, "ta có chuyện muốn nói với tỷ." "Hửm?" Nàng nhai đầy miệng thịt, ú ớ đáp lại, "Chuyện gì thế?"|伙房|17:30|姬姒:微笑|none

"Chu Hoài Viễn sư tỷ……" Ngươi nghiêm túc nhìn nàng, "tỷ ấy từng hứa sẽ đưa tỷ tới Trung Nguyên, ngắm hoa đào, ăn điểm tâm quê hương." Động tác của Cơ Tự khựng lại một thoáng, trong đôi mắt màu hổ phách lóe lên một tia hoài niệm. "Ước hẹn mà tỷ ấy chưa thể hoàn thành," ngươi hít sâu một hơi, "sau này…… sau này để ta thay tỷ ấy hoàn thành nhé." Cơ Tự sững sờ, đôi đũa khựng giữa không trung, ngẩn ngơ nhìn ngươi. "Đợi thiên hạ thái bình rồi," ngươi nói, "ta sẽ cùng tỷ tới Trung Nguyên, đi thăm quê hương của Chu sư tỷ một chuyến."|伙房|17:40|姬姒:平静|none

"Ngươi……" Giọng Cơ Tự hơi run rẩy, đôi tai hồ ly rung lên bần bật, "Ngươi nói thật chứ?" "Thật." Ngươi gật đầu, "Ta nói được làm được." Cơ Tự cúi đầu xuống, mái tóc dài trắng bạc rủ xuống che khuất vẻ mặt. Ngươi trông thấy đôi vai nàng đang khẽ run rẩy. "Ngươi…… cái miệng này của ngươi, dẻo quẹo từ bao giờ thế hả……" Giọng nàng nghèn nghẹt mang theo tiếng nức nở, "Toàn nói mấy lời…… chẳng đâu vào đâu……" Nàng ngẩng đầu lên, vành mắt đỏ hoe, nhưng lại cười rạng rỡ hơn bất kỳ lúc nào hết.|伙房|17:45|姬姒:悲伤|none

"Được……" Nàng gật đầu thật mạnh, nước mắt và nụ cười hòa quyện vào nhau, "Vậy ngô sẽ…… sẽ đợi ngươi đưa ngô đi……" Giọng nàng càng lúc càng nhỏ, gò má cũng càng lúc càng đỏ. Đột nhiên, nàng bật dậy khỏi ghế, vòng qua bàn đi tới trước mặt ngươi. Còn chưa đợi ngươi kịp phản ứng, nàng đã kiễng mũi chân lên, in thật nhanh lên má ngươi một nụ hôn — xúc cảm ấm mềm ấy thoang thoảng mùi thơm của thịt. "Đây là…… đây là tiền đặt cọc!"|伙房|17:50|姬姒:害羞|none

Lời còn chưa dứt, nàng đã xoay người bỏ chạy, chiếc đuôi hồ ly trắng bạc phía sau quẫy loạn xạ, suýt chút nữa đá đổ cả chiếc ghế đẩu bên cạnh. "Đại sư tỷ! Thức ăn của tỷ còn chưa ăn hết——" "Không, không ăn nữa! Ngô chợt nhớ ra còn có việc!" Giọng nàng vọng lại từ ngoài cửa, mang theo nét run rẩy, "Ngày, ngày mai gặp!" Ngươi ngồi ngẩn ngơ tại chỗ, tay sờ lên gò má vừa được hôn. Trong Hỏa Phòng chỉ còn lại một mình ngươi cùng bàn thức ăn đầy ắp. An Mộ thò đầu từ trong bếp ra, nhìn chỗ ngồi trống không, lại nhìn vẻ mặt cười ngây ngô của ngươi, mặt mày ngơ ngác khó hiểu: "……Xảy ra chuyện gì vậy?"|伙房|18:00|姬姒:害羞;安慕:平静|none
</MAIN_TEXT>

<SUMMARY>
Ngươi và Cơ Tự tiễn biệt Chu Thanh Uyển rồi quay về phái Thiên Sơn, lập một ngôi mộ áo mũ cho Chu Hoài Viễn ở Hậu Sơn, chôn xuống chiếc trâm cài, miếng ngọc bội và chiếc khăn tay mộc Cơ Tự tự tay thêu năm xưa. Cơ Tự dập đầu từ biệt trước mộ, cuối cùng cũng giải tỏa tâm sự trăm năm. Sau đó nàng lấy lại tinh thần, trêu chọc bộ dạng ghen tuông suốt dọc đường của ngươi, thẳng thắn thừa nhận "vui vì ngươi để tâm tới ta". Nàng cảm khái tuy cố nhân đã khuất, nhưng vẫn còn phái Thiên Sơn, Tiêu Bạch Hô, Vũ Chúc và ngươi làm gia đình mới, quyết định chấn tác trở lại. Ngươi hứa sẽ thay Chu Hoài Viễn hoàn thành ước hẹn đưa nàng đi Trung Nguyên; Cơ Tự cảm động rơi lệ, hôn thật nhanh lên má ngươi một cái gọi là "tiền đặt cọc", rồi thẹn thùng chạy biến mất dạng.
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "18:00",
    "用户": {
        "位置变动": "none"
    },
    "当前NPC": {
        "姬姒": {
            "好感变化": "大幅上升",
            "位置变动": "女弟子房"
        }
    },
    "剧情基调": {
        "基调归类": "悲伤",
        "置信度": 0.75,
        "判定依据": "Lập mộ áo mũ từ biệt, hứa thay cố nhân hoàn thành ước hẹn"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

  
    {
        id: "QTJ_Festival_1",
        name: "Cửu Thiên Huyền Nữ Đản Thần 1 - Ước Hẹn Bạn Xấu",
        priority: 799,
        conditions: {
            currentWeek: { min: 6 },
            "npcFavorability.C": { min: 20 }
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '天山派外堡' },
            companionNPC: { push: '钱塘君' }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Một buổi chạng vạng đầu tuần mới, ngươi vừa luyện công từ Diễn Võ Trường trở về, toàn thân mồ hôi nhễ nhại, đang tính ghé Hỏa Phòng chôm chút đồ ăn lót dạ. Chưa đi được mấy bước, một bóng người quen thuộc đã từ góc tường phóng ra, chiếc đuôi rồng trắng bạc suýt chút nữa quất thẳng vào mặt ngươi. "Hây!" Tiền Đường Quân chống nạnh, đôi đồng tử dọc màu đỏ rực lóe lên tia giảo hoạt, "Tiểu tử ngươi trốn đi đâu thế? Bổn long tìm ngươi nãy giờ!"|演武场|17:30|钱塘君:兴奋|none

"Ta trốn đâu được chứ?" Ngươi dở khóc dở cười gạt cái đầu ghé sát lại của nàng ra, "Đi luyện công đấy, đâu như con rồng lười nào đó ngày nào cũng cúp tiết." "Xì, cái đó gọi là lao dật kết hợp, hiểu không hả?" Tiền Đường Quân chẳng lấy làm xấu hổ chút nào, trái lại còn đắc ý lắc lắc đôi sừng rồng đỏ thẫm bên trán, "Thôi thôi, bớt nói nhảm đi — ngày kia là ngày đản thần của Cửu Thiên Huyền Nữ, Ngoại Bảo có mở miếu hội, ngươi biết chứ?" Đương nhiên là ngươi biết. Hàng năm cứ đến dịp này, Ngoại Bảo lại náo nhiệt liền mấy ngày, hát xã hí, tạp kỹ, đủ thứ sạp hàng ăn vặt, là khoảng thời gian vui vẻ hiếm hoi trong năm của đám dân tị nạn. Mọi năm hai người các ngươi đều rủ nhau xuống núi lêu lổng, ăn hết hàng này sang hàng khác, tiện thể trêu chọc vài kẻ xui xẻo giữa đám đông.|演武场|17:35|钱塘君:得意|none

"Biết chứ, sao thế?" Ngươi cảnh giác lùi lại một bước. Mỗi lần Tiền Đường Quân nói bằng cái giọng điệu này, chắc chắn chẳng có chuyện gì tốt lành. Quả nhiên, nàng vươn tay khoác chặt lấy cổ ngươi, hạ thấp giọng: "Bổn long đã xin phép tỷ tỷ từ trước rồi, ngày kia hai đứa mình cùng xuống núi xem xã hí! Năm nay gánh hát diễn vở 'Cửu Thiên Huyền Nữ Thụ Thiên Thư', nghe bảo còn mời được danh giác từ Y Châu tới, hay cực kỳ luôn!" Ngươi thầm nghĩ: "Lại nữa rồi, năm nào cũng bài này, lôi ta ra Ngoại Bảo lêu lổng, xảy ra chuyện liền đẩy ta ra chịu trận..."|演武场|17:40|钱塘君:兴奋|none

Ngoài miệng ngươi lại đáp: "Được thôi, mấy giờ?" "Dậu sơ một khắc, gặp ở Sơn Môn! Ai đến muộn người đó làm chó!" Tiền Đường Quân vỗ vai ngươi, giọng điệu chợt nghiêm túc hẳn lại: "À phải, xã hí năm nay thực sự rất đặc biệt, ngươi nhất định phải tới đấy." "Đặc biệt? Đặc biệt thế nào?" "Oa ha ha ha, đến lúc đó ngươi tự khắc biết!" Nàng cười đầy vẻ thần bí, đuôi rồng đắc ý lắc qua lắc lại, rồi vút một cái chạy biến mất tăm.|演武场|17:45|钱塘君:大笑|none

Ngươi nhìn theo bóng lưng nàng, luôn cảm thấy có chỗ nào đó là lạ. Tên nhóc này bình thường rủ ngươi đi chơi toàn là lôi xềnh lệch đi thẳng, đời nào cần báo trước tận hai ngày? Hơn nữa vừa nãy lúc nói câu "rất đặc biệt", trong ánh mắt nàng hình như thoáng qua một tia... căng thẳng? Thôi kệ, nghĩ không ra. Ngươi lắc đầu, quay người đi về phía Hỏa Phòng kiếm đồ ăn. Ngươi thầm nhủ: "Kệ nàng vậy, dù sao ngày kia tới rồi sẽ biết. Chẳng biết lại là trò quái quỷ gì nàng ủ mưu đây, tới lúc đó tùy cơ ứng biến là được."|演武场|17:50|none|none

Hai ngày sau, giờ Dậu một khắc. Ánh tà dương nhuộm đỏ cam cả chân trời, ngươi đã sớm đứng đợi ở Sơn Môn. Gió chiều mang theo hơi lạnh núi rừng thổi qua khiến tinh thần sảng khoái hẳn lên. Đợi một khắc, Tiền Đường Quân chưa tới. Đợi hai khắc, vẫn chẳng thấy bóng dáng đâu. "Con rồng thối này..." Ngươi lầm bầm chửi thầm, "Hẹn rõ ràng ai đến muộn làm chó, kết quả mình lại tự đi làm chó trước."|山门|17:15|none|none

Đã đợi gần nửa canh giờ, ngươi thực sự không đợi nổi nữa, quyết định tới Nữ Xá tìm nàng trước. Kết quả vừa bước tới cửa đã bị một nữ đệ tử ngoại môn đi ngang qua chặn lại. "Sư huynh tìm ai thế?" "Tiền Đường Quân, nàng có ở trong không?" "Tiền Đường sư tỷ ấy ạ," nữ đệ tử kia chớp chớp mắt, "tỷ ấy đã xuống núi từ quá ngọ rồi, bảo là ra Ngoại Bảo có việc gấp, nhờ muội hễ gặp huynh thì nhắn lại một tiếng — bảo huynh tự đi trước đi, tỷ ấy đợi huynh ở Ngoại Bảo."|女弟子房|18:15|none|none

Ngươi sững người. Chuyện gì thế này? Hẹn cùng đi, kết quả nàng tự chạy xuống trước? Trong lòng ngươi dâng lên một cơn bực bội vô cớ, nhưng nhiều hơn vẫn là nghi hoặc. Tiền Đường Quân tuy bình thường chẳng đứng đắn, nhưng từ nhỏ đến lớn, duy chỉ có chuyện đi chơi là chưa từng cho ngươi leo cây bao giờ. Hôm nay rốt cuộc làm sao vậy? "Thôi bỏ đi..." Ngươi thở dài một hơi, "Ra Ngoại Bảo tìm nàng hỏi cho ra nhẽ." Hoàng hôn đã lặn về tây, chân trời chỉ còn sót lại vệt nắng tàn cuối cùng. Ngươi một mình bước ra khỏi Sơn Môn, men theo con đường nhỏ trong hẻm núi đi về phía Ngoại Bảo.|山道|18:30|none|none
</MAIN_TEXT>

<SUMMARY>
Đầu tuần mới, hai ngày trước lễ đản thần Cửu Thiên Huyền Nữ, Tiền Đường Quân hẹn ngươi cùng ra Ngoại Bảo xem xã hí, còn thần bí bảo vở diễn năm nay "rất đặc biệt". Đến giờ Dậu ba khắc hôm hẹn, ngươi đứng đợi đúng giờ ở Sơn Môn nhưng chỉ nhận được lời nhắn qua một nữ đệ tử ngoại môn rằng Tiền Đường Quân đã xuống núi trước, bảo ngươi tự ra Ngoại Bảo tìm nàng. Mang đầy bụng nghi hoặc, ngươi một mình bước lên con đường hướng về Ngoại Bảo.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Tiền Đường Quân thất hẹn, tự ý xuống núi trước một mình. Ngươi quyết định tới Ngoại Bảo xem xét thực hư.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "18:30",
    "用户": {
        "位置变动": "山道"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "不变",
            "位置变动": "none"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.75,
        "判定依据": "Ước hẹn miếu hội, Tiền Đường Quân thần bí thất hẹn đi trước"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Đoạn 2: Thịnh cảnh miếu hội ====================
    {
        id: "QTJ_Festival_2",
        name: "Cửu Thiên Huyền Nữ Đản Thần 2 - Thịnh Cảnh Miếu Hội",
        priority: 798,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_Festival_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Băng qua hẻm núi, cảnh tượng nơi Ngoại Bảo khiến ngươi sững sờ. Màn đêm đã buông xuống tứ bề, nhưng tiểu bồn địa này lại đèn đuốc sáng trưng tựa ban ngày. Vô số lồng đèn treo kín hai bên khu chợ, đỏ có, vàng có, ngũ sắc rực rỡ, soi sáng rực cả con phố. Tiếng người huyên náo vang trời, náo nhiệt hơn bất kỳ kỳ miếu hội nào những năm trước. Lũ trẻ cầm kẹo đường hình người chạy tới chạy lui, các cụ già tụm năm tụm ba rảo bước về phía hí đài, trong không khí tràn ngập mùi thơm của thịt cừu xiên nướng và hồ bính, xen lẫn mùi thuốc pháo sau khi đốt.|市集|18:45|none|none

Ngươi chen vào đám đông, ngó nghiêng tứ phía tìm kiếm chiếc đuôi rồng trắng bạc nổi bật kia của Tiền Đường Quân. Nhưng Ngoại Bảo hôm nay thực sự quá chật ních, khắp nơi đều là đầu người nhấp nhô, ngươi xoay vòng hồi lâu vẫn chẳng thấy bóng dáng nàng đâu. "Con rồng thối này rốt cuộc trốn đâu mất rồi..." Ngươi lẩm bẩm trong lòng, vừa tránh né mấy đứa nhóc tinh nghịch chạy loạn, vừa tiến về phía hí đài. Phía xa vang lên tiếng chiêng trống rộn ràng, vở xã hí sắp sửa mở màn rồi.|市集|18:50|none|none

Hí đài được dựng trên quảng trường lớn nhất Ngoại Bảo bằng gỗ thô và vải màu, xung quanh cắm đầy đuốc sáng, hắt lên sân khấu sáng rực như ban ngày. Bên dưới đài đã vây kín trong ba tầng ngoài ba tầng người, già trẻ gái trai đều nghển cổ ngóng chờ khai diễn. Ngươi vất vả lắm mới chen được vào một chỗ nhìn thấy sân khấu, bên tai chợt vọng lại tiếng bàn tán của hai bà thím. "Này, nghe nói chưa? Năm nay đào chính đóng Huyền Nữ Nương Nương đổi người rồi!" "Đổi rồi á? Chẳng phải mời danh giác từ Y Châu tới sao?" "Danh giác dọc đường bị ốm, đổi gấp người khác!" "Đổi ai thế?" "Chẳng rõ nữa, nghe bảo là đệ tử Phái Thiên Sơn, được Trưởng lão trong phái lâm thời điểm danh..."|市集|18:55|none|none

Trong lòng ngươi khựng lại một nhịp. Một dự cảm chẳng lành trào dâng trong đầu. Ngươi nhớ tới câu "năm nay rất đặc biệt" của Tiền Đường Quân, nhớ tới nụ cười thần bí của nàng, nhớ tới hành động bất thường tự ý xuống núi trước... Không đời nào đâu nhỉ?|市集|19:00|none|none
</MAIN_TEXT>

<SUMMARY>
Ngươi tới Ngoại Bảo, thấy miếu hội náo nhiệt phi thường, đèn đuốc sáng trưng tựa ban ngày. Nhưng tìm khắp nơi vẫn chẳng thấy Tiền Đường Quân, ngươi đành một mình đi tới trước hí đài xã hí. Trước giờ khai diễn, ngươi nghe tin danh giác vốn định biểu diễn bị bệnh vắng mặt, năm nay sẽ do đệ tử Phái Thiên Sơn diễn thay.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Xã hí sắp sửa mở màn, nhưng tìm khắp nơi vẫn chẳng thấy Tiền Đường Quân, trong lòng ngươi mơ hồ có dự cảm...",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "19:00",
    "用户": {
        "位置变动": "市集"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "不变",
            "位置变动": "市集"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.75,
        "判定依据": "Thịnh cảnh miếu hội, danh giác vắng mặt đổi sang đệ tử Thiên Sơn"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    // ==================== Đoạn 3: Phấn mặc đăng tràng ====================
    {
        id: "QTJ_Festival_3",
        name: "Cửu Thiên Huyền Nữ Đản Thần 3 - Thịnh Cảnh Miếu Hội",
        priority: 797,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_Festival_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Tiếng chiêng trống bỗng nhiên vang dội, đám đông lập tức im phăng phắc. Một lão giả bước lên hí đài, rướn cổ hô lớn: "Kính thưa bà con phụ lão! Vở xã hí mừng đản thần Huyền Nữ Nương Nương năm nay, do danh giác lâm bệnh bất ngờ, nay do đệ tử Phái Thiên Sơn ta thay mặt đăng đài, mong chư vị rộng lòng lượng thứ! Sau đây xin thỉnh — Cửu Thiên Huyền Nữ Nương Nương!"|市集|19:05|none|none

Bức màn từ từ kéo mở. Ánh đuốc chiếu rọi lên sân khấu, một bóng người từ sau màn bước ra — hai mắt ngươi lập tức trợn tròn. Đó là một nữ tử khoác hý phục lộng lẫy, đầu đội phượng quan, thân choàng hà bí, gương mặt trang điểm tinh xảo, tay cầm một thanh ngọc như ý, quả thật là ung dung hoa quý, tiên khí phiêu phiêu. Nhưng ngươi nhận ra cặp sừng rồng màu đỏ thẫm kia, nhận ra chiếc đuôi rồng trắng bạc kia — dù đã bị tấm hà bí che khuất quá nửa, vẫn trông thấy chóp đuôi đang khẽ lắc lư đầy bất an. Chính là Tiền Đường Quân.|市集|19:10|钱塘君:特殊CG1|none

Đầu óc ngươi ong lên một tiếng. Cái tên bạn xấu ngày thường xuề xòa vô tư lự, hở tí lại dọa một búa bổ ngươi làm đôi kia, lúc này đang đứng trên hí đài, nghiêm chỉnh đóng vai Huyền Nữ Nguyên Quân. Ngươi ra sức dụi mắt mấy cái, xác nhận bản thân không hề nhìn nhầm. Ngươi thầm nghĩ: "Không ngờ tới... hóa ra 'đặc biệt' là thế này đây..."|市集|19:15|钱塘君:特殊CG1|none

Tiền Đường Quân trên đài dường như biến thành một con người hoàn toàn khác. Bước chân nàng vững chãi, dáng người thẳng tắp, trong ánh mắt toát lên khí thế bất nộ tự uy. Nàng cất tiếng hát, giọng hát uyển chuyển êm tai, thế mà lại hay ngoài sức tưởng tượng. Thực ra ngươi biết nàng biết hát hí — hồi nhỏ lúc lêu lổng ở Ngoại Bảo, nàng thỉnh thoảng cũng ngân nga vài câu, nhưng ngươi chưa từng nghe kỹ bao giờ, chỉ coi như nàng thuận miệng hát chơi. Chẳng ngờ lúc hát nghiêm túc lại đạt tới trình độ này.|市集|19:20|钱塘君:特殊CG1|none

Khán giả xung quanh cũng bị chấn động. Thoạt đầu là một khoảng lặng ngắt, sau đó bùng nổ tiếng reo hò tán thưởng vang dội như sấm. "Hay!" "Hát hay quá!" "Cửu Thiên Huyền Nữ Nương Nương hiển linh rồi!" Ánh đuốc hắt lên chiếc phượng quan của nàng, lấp lánh rực rỡ muôn màu. Ngươi đứng giữa đám đông, nhìn bóng dáng vừa quen thuộc lại vừa xa lạ trên đài kia, trong lòng cuộn trào thứ cảm xúc khó tả thành lời. Ngươi thầm nghĩ: "Cái tên này... hóa ra còn giấu nghề nữa cơ đấy."|市集|19:30|钱塘君:特殊CG1|none
</MAIN_TEXT>

<SUMMARY>
Người bước lên sân khấu đóng vai Cửu Thiên Huyền Nữ hóa ra lại là Tiền Đường Quân. Ngày thường xuề xòa vô tư là thế, lúc này nàng khoác hoa phục, trang điểm tinh xảo, nhất cử nhất động đều đoan trang hào phóng, giọng hát uyển chuyển lay động lòng người. Thực ra ngươi biết hồi nhỏ nàng từng học hát hí, nhưng không ngờ nàng dám lên sân khấu thật, mà lại hát hay đến nhường ấy.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Tiền Đường Quân đang đóng vai Cửu Thiên Huyền Nữ trên sân khấu, màn trình diễn kinh diễm cả trường. Ngươi quyết định xem hết vở hí rồi tìm nàng hỏi cho ra nhẽ.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "19:30",
    "用户": {
        "位置变动": "市集"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "不变",
            "位置变动": "市集"
        }
    },
    "剧情基调": {
        "基调归类": "钱塘君剧情1",
        "置信度": 0.80,
        "判定依据": "Tiền Đường Quân hóa trang Cửu Thiên Huyền Nữ đăng đài, chấn động toàn trường"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    // ==================== Đoạn 4: Tiền đài hậu mạc (bản hiệu đính) ====================
    {
        id: "QTJ_Festival_4",
        name: "Cửu Thiên Huyền Nữ Đản Thần 4 - Tiền Đài Hậu Mạc",
        priority: 796,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_Festival_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Vở xã hí diễn tròn một canh giờ. Tiền Đường Quân diễn trọn từ đầu đến cuối, thể hiện câu chuyện Cửu Thiên Huyền Nữ trao thiên thư cho Hoàng Đế, giúp Hiên Viên đại phá Xi Vưu đầy hào hùng bi tráng. Khán giả dưới đài xem đến say mê ngây ngất, không ít cụ già xúc động rưng rưng nước mắt. Ngươi cũng xem đến nhập thần, mấy lần quên cả chớp mắt. Gió đêm thổi qua, ánh đuốc lay động chập chờn, nàng đứng trên đài, tấm hà bí tung bay, quả thực có vài phần phong thái thần nữ hạ phàm.|市集|20:30|钱塘君:平静|none

Tiếng chiêng trống dứt hẳn, đại hí hạ màn. Tiền Đường Quân đứng trên đài hành lễ tạ màn khán giả, dưới đài tiếng vỗ tay vang dậy như sấm. Có người ném hoa lên sân khấu, có kẻ hô to "Cửu Thiên Nương Nương phù hộ". Ngươi nhân lúc đám đông tản ra hỗn loạn, lặng lẽ vòng ra phía sau hí đài.|庭院|20:35|none|none

Hậu trường là một gian lều vải dựng tạm, bên trong chất đầy hý phục đạo cụ. Ngươi vén rèm chui vào, vừa khéo trông thấy Tiền Đường Quân đang ngồi trước gương đồng, phượng quan còn chưa kịp tháo xuống, đã bưng bát trà nguội tu ừng ực vào miệng, uống dính đầy vệt trà quanh mép cũng chẳng buồn lau. Nghe thấy tiếng động, nàng nhìn thấy ngươi qua gương, trong đôi đồng tử dọc màu đỏ rực thoáng qua một tia... đắc ý?|庭院|20:40|钱塘君:得意|none

"Ồ!" Nàng đặt bát trà xuống, xoay người lại, hai tay chống nạnh, cằm hếch cao, cái bộ dạng vênh váo kia sắp tràn ra ngoài đến nơi rồi: "Thế nào thế nào? Màn biểu diễn vừa rồi của bổn long, có phải kinh vi thiên nhân không? Có phải thán vi quan chỉ không? Có phải—" "Phải phải phải," ngươi dở khóc dở cười ngắt lời nàng, "có phải nên lau sạch vết trà bên mép đi không? Thưa Cửu Thiên Huyền Nữ Nương Nương?"|庭院|20:45|钱塘君:大笑|none

Tiền Đường Quân sững ra một chút, đưa tay quệt ngang miệng, quả nhiên dính đầy một tay nước trà. Nàng trừng mắt lườm ngươi một cái, đuôi rồng tức tối quất hai cái, nhưng rất nhanh lại khôi phục vẻ mặt đắc ý dương dương kia: "Oa ha ha ha, chuyện nhỏ chuyện nhỏ! Hôm nay bổn long chính là đào chính số một của xã hí! Số một hiểu không hả? Khán giả cả trường đều hò reo cho bổn long! Ngươi thấy không? Mấy bà lão kia khóc cả rồi kìa! Cảm động đến phát khóc đấy!" "Ta thấy rồi," ngươi tựa vào khung cửa, khoanh tay trước ngực, "ta còn thấy lúc nãy ngươi hành lễ tạ màn, chân đang run lập cập."|庭院|20:50|钱塘君:得意|none

Nụ cười của Tiền Đường Quân cứng đờ trong giây lát. "Nói bậy! Bổn long làm gì có—" "Mỗi lần ngươi căng thẳng, đuôi rồng đều sẽ quất sang bên trái," ngươi thản nhiên nói, "lúc nãy ngươi tạ màn, đuôi rồng quất sang bên trái bảy cái, ta đếm cả rồi." Nàng há miệng định phản bác điều gì đó, nhưng lại chẳng thốt nên lời. Đuôi rồng quả nhiên lại chột dạ khẽ quất sang bên trái một cái.|庭院|20:55|钱塘君:害羞|none

"...Ngươi trở nên đáng ghét thế này từ bao giờ vậy?" Nàng lẩm bẩm, quay người lại tiếp tục tháo chiếc phượng quan trên đầu, "Uổng công bổn long còn muốn dành cho ngươi một bất ngờ." "Bất ngờ thì đúng là bất ngờ thật," ngươi bước lại gần mấy bước, ngồi xuống chiếc rương gỗ bên cạnh nàng, "ta thực sự không ngờ ngươi lại lên sân khấu đấy. Chẳng phải ngươi bảo không bao giờ hát nữa sao?"|庭院|21:00|钱塘君:为难|none

Động tác của Tiền Đường Quân khựng lại. Nàng im lặng giây lát, mái tóc dài màu trắng bạc từ dưới phượng quan xõa xuống, ánh lên sắc sáng dịu dàng dưới ngọn đèn dầu. "...Ngươi vẫn còn nhớ à?" "Nói thừa." Ngươi đáp, "Hồi nhỏ ở Ngoại Bảo, lúc ngươi ngân nga mấy đoạn từ hí đó, ta ngồi ngay bên cạnh nghe còn gì. Tuy hồi đó ngươi hát sai nhịp lạc tông đến thảm hại—" |庭院|21:05|钱塘君:惊讶|none

Nàng sững sờ quay đầu lại nhìn ngươi, trong đôi mắt đỏ rực mang theo một tia cảm xúc mà ngươi không đọc hiểu nổi. "Ngươi... luôn nhớ rõ sao?" "Đương nhiên nhớ." Ngươi nhún vai, "Hai đứa mình lớn lên cùng nhau từ nhỏ, chuyện của ngươi làm sao ta không biết được. Vương ban chủ của gánh hát dạy ngươi hát hí, ngày nào chưa sáng bét ngươi đã phải luyện giọng rồi. Sau này ngươi vào Phái Thiên Sơn, nói gì mà 'luyện võ mới là chính đạo', từ đó không thấy hát nữa."|庭院|21:10|钱塘君:平静|none

Ngươi không nhắc tới chuyện tại sao nàng phải đi phụ việc cho gánh hát. Ngươi biết quãng thời gian ấy — khi nàng chưa được Động Đình Quân nhận lại, sống lăn lóc giữa đám dân tị nạn, ăn không đủ no mặc không đủ ấm, ra gánh hát chạy vặt mới kiếm được miếng cơm qua ngày. Ngươi cũng biết một nửa dòng máu Đảng Hạng kia đã mang lại cho nàng bao nhiêu ánh mắt khinh miệt và sự ức hiếp. Nhưng những chuyện ấy, ngươi chưa bao giờ chủ động nhắc tới. Nàng không nói, ngươi liền không hỏi. Đó là sự ăn ý suốt nhiều năm giữa hai người các ngươi.|庭院|21:15|钱塘君:平静|none

"Hôm nay sao tự nhiên lại hát nữa?" Ngươi hỏi, "Động Đình trưởng lão ép ngươi à?" "Làm gì có chuyện ép!" Tiền Đường Quân trừng mắt nhìn ngươi, nhưng giọng điệu lại dịu xuống: "Là... là danh giác bị ốm, tỷ tỷ bảo bà con ở Ngoại Bảo mong chờ cả năm trời, không thể để họ thất vọng. Trong phái chỉ có ta từng học vở hí này, vả lại..." Nàng ngập ngừng một chút, đuôi rồng lắc lư đầy bất an, "vả lại tỷ tỷ bảo, ta hát còn hay hơn vị danh giác kia."|庭院|21:18|钱塘君:害羞|none

"Vậy tỷ tỷ ngươi nói đúng đấy," ngươi nhìn nàng, nghiêm túc nói, "hôm nay ngươi quả thực hát rất hay. Không phải nịnh nọt ngươi đâu — là hay thật. Ngươi ở trên đài, hoàn toàn khác hẳn ngày thường." Ngón tay Tiền Đường Quân khựng lại giữa mái tóc, cặp sừng rồng lặng lẽ ửng lên sắc hồng nhạt. "...Hôm nay ngươi uống nhầm thuốc à?" Giọng nàng hơi run run, "Sao toàn nói mấy lời sến sẩm thế?" "Ta chỉ nói sự thật thôi mà."|庭院|21:22|钱塘君:害羞|none

Im lặng thoáng qua trong giây lát. Trong lều vải chỉ còn tiếng ồn ào từ bên ngoài vọng vào, và tiếng lép bép khe khẽ của ngọn đèn dầu đang cháy. Rồi Tiền Đường Quân bất ngờ bật cười thành tiếng "phụt", vươn tay vỗ nhẹ lên đầu ngươi một cái: "Thôi thôi, bổn long biết bổn long lợi hại rồi! Không cần ngươi khen!" Nàng đứng dậy, vớ lấy chiếc áo khoác ngoài bên cạnh choàng lên người, khôi phục lại bộ dáng vô tư lự ngày thường: "Đi đi đi! Bổn long hát suốt một canh giờ, đói chết đi được! Miếu hội bên ngoài vẫn đang náo nhiệt lắm, ngươi khao đấy nhé!"|庭院|21:26|钱塘君:大笑|none

"Dựa vào đâu mà ta khao?" "Dựa vào việc ngươi đến muộn!" "Ta đến muộn? Rõ ràng là ngươi—" "Bớt nói nhảm!" Nàng túm chặt lấy cổ tay ngươi kéo thẳng ra ngoài, sức lực lớn đến kinh người: "Đào chính xuất hành, tùy tùng trả tiền, thiên kinh địa nghĩa!"|庭院|21:30|钱塘君:得意|none
</MAIN_TEXT>

<SUMMARY>
Sau khi xã hí kết thúc, ngươi lẻn vào hậu trường tìm Tiền Đường Quân. Nàng chẳng những không thẹn thùng, trái lại còn đắc ý khoe mình là "đào chính số một", còn bị ngươi chọc quê vết trà bên mép và chuyện chân run khi tạ màn. Ngươi vạch trần thói quen đuôi rồng quất sang trái mỗi lúc căng thẳng khiến nàng cứng họng. Là thanh mai trúc mã, ngươi kỳ thực vẫn luôn nhớ chuyện nàng học hát thuở nhỏ, nhưng chưa bao giờ chủ động nhắc lại quãng đời gian khó ấy. Ngươi chân thành khen nàng "hôm nay hát rất hay", sừng rồng nàng ửng đỏ, ngoài miệng mắng ngươi sến sẩm nhưng nhanh chóng trở lại bình thường, kéo ngươi đi dạo miếu hội.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Sự ăn ý giữa ngươi và Tiền Đường Quân khiến cuộc trò chuyện này trở nên ấm áp và tự nhiên. Hiện tại nàng đang kéo ngươi chuẩn bị đi dạo chợ đêm.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "21:30",
    "用户": {
        "位置变动": "市集"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "市集"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.85,
        "判定依据": "Trêu đùa nơi hậu trường, nhận ra đôi bên vẫn nhớ chuyện xưa của nhau"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "QTJ_Festival_5",
        name: "Cửu Thiên Huyền Nữ Đản Thần 5 - Đồng Du Miếu Hội",
        priority: 795,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_Festival_4' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Chợ đêm còn náo nhiệt hơn cả ban ngày. Ánh sáng từ hàng loạt lồng đèn soi rọi cả con phố sáng trưng, khắp nơi vang lên tiếng rao hàng, tiếng cười nói, tiếng va chạm lách cách của xoong nồi bát đĩa. Tiền Đường Quân đã cởi bỏ bộ hý phục, nhưng gương mặt ấy quả thực quá đỗi nổi bật — mái tóc dài trắng bạc ánh lên sắc sáng dịu dàng dưới ánh đèn, cặp sừng rồng đỏ thẫm đặc biệt thu hút giữa đám đông — đi tới đâu cũng có người ngoái đầu nhìn theo. Ngươi bị nàng lôi đi ăn từ đầu phố tới cuối phố, nào là hồ lô đường, thịt cừu xiên nướng, hồ bính, trà bơ, thịt viên chiên... sức chiến đấu của nàng quả thực kinh người, ngươi thậm chí nghi ngờ trong bụng nàng có giấu riêng một cõi càn khôn.|市集|21:40|钱塘君:兴奋|none

"Phù—" Nàng thỏa mãn vỗ vỗ bụng, ợ một tiếng rõ to, "Sảng khoái!" "Ngươi rốt cuộc là rồng hay là lợn thế?" Ngươi nhìn túi tiền xẹp lép của mình, muốn khóc mà chẳng ra nước mắt, "Tiền tiêu hàng tháng của ta tháng này dâng sạch vào bụng ngươi rồi đấy." "Hì hì, mời đào chính danh tiếng đi dạo cùng, làm gì có chuyện không tốn bạc?" Nàng vỗ vai ngươi, vẻ mặt đầy "vô cùng đồng cảm nhưng tuyệt đối không mềm lòng", "Vả lại, ai bảo ngươi là tùy tùng của ta cơ chứ? Đã đánh cược thì phải chịu thua!" "Ta đánh cược với ngươi hồi nào?" "Thì ngươi đến muộn còn gì." "Rõ ràng là ngươi chạy trước—" |市集|21:55|钱塘君:得意|none

Ngươi thực sự dở khóc dở cười. Da mặt tên này e là còn dày hơn cả tường thành. Hai người vừa ăn vừa dạo, đi ngang qua một quầy vớt cá vàng, hai mắt Tiền Đường Quân sáng rực lên: "Oa! Cá vàng! Bổn long muốn vớt!" Nàng ngồi xổm xuống chộp lấy chiếc vợt giấy thọc thẳng xuống chậu — xoẹt! Vợt giấy vừa chạm nước liền rách toạc. "Đồ dỏm gì thế này!" Nàng trừng mắt nhìn cái cán gỗ trên tay, đuôi rồng tức tối xù lông, "Lừa đảo à!" Thế rồi — xoẹt! Xoẹt! Xoẹt! Rách liền ba cái nữa.|市集|22:00|钱塘君:生气|none

Ngươi thực sự nhìn không nổi nữa, cầm lấy chiếc vợt giấy từ tay nàng, ngồi xổm xuống, hít sâu một hơi, đưa vợt giấy nghiêng nghiêng luồn vào trong nước, mượn lực nổi của nước đỡ lấy một chú cá vàng nhỏ, rồi nhanh chóng mà vững vàng vớt lên khỏi mặt nước — thành công rồi. "Trời đất ơi!" Tiền Đường Quân trợn tròn mắt, "Ngươi làm cách nào thế!" "Học hồi nhỏ ở Ngoại Bảo đấy, ngươi quên rồi à?" Ngươi thả chú cá vàng nhỏ vào chiếc túi chủ quầy đưa tới, "Hồi đó ngươi chỉ lo luyện giọng hát, ta rảnh rỗi không có việc gì làm nên đứng bên quầy xem người ta vớt suốt." Ngươi đưa chiếc túi đựng cá vàng cho nàng: "Cho ngươi đấy." "Hả?" "Dù sao ta cũng chẳng nuôi sống được, cho ngươi vậy. Coi như lễ tạ ơn hôm nay được xem hí."|市集|22:05|钱塘君:惊讶|none

Tiền Đường Quân đón lấy chiếc túi, nhìn chằm chằm chú cá đỏ nhỏ đang bơi lội bên trong, hồi lâu chẳng nói tiếng nào. Ánh đèn lồng hắt lên gương mặt nàng, biểu cảm trên mặt nàng có chút là lạ. "...Hừ," nàng ngoảnh mặt đi chỗ khác, nhưng chiếc đuôi rồng lại lén lút vểnh lên, "coi như ngươi còn chút lương tâm."|市集|22:10|钱塘君:害羞|none

Hai người tiếp tục đi về phía trước. Ngang qua một quầy bán trang sức, bước chân nàng chậm lại, ánh mắt dán chặt vào một đôi hoa tai bằng bạc — chế tác tinh xảo, bên dưới treo những chiếc chuông nhỏ, lúc đung đưa sẽ phát ra âm thanh thanh thúy. Ngươi đang định nói gì đó thì phía sau chợt vang lên tiếng bàn tán của mấy thanh niên — "Này, các huynh đệ nhìn cô nương đằng kia kìa, có phải người vừa đóng Cửu Thiên Huyền Nữ trên hí đài không?" "Hình như đúng đấy! Nhìn cặp sừng rồng kia kìa!" "Oa, người thật nhìn còn đẹp hơn trên đài nữa!" "Nam nhân đi bên cạnh nàng ta là ai thế?" "Chẳng biết, trông cũng xứng đôi đấy chứ." "Phải đấy phải đấy, trai tài gái sắc thế kia, chẳng lẽ là một đôi?"|市集|22:15|none|none

Bước chân ngươi khựng lại một nhịp. Khóe mắt liếc sang Tiền Đường Quân, muốn xem nàng phản ứng thế nào — kết quả nàng lại điềm nhiên như không, thậm chí còn quay đầu lại, nhướng mày, dùng ánh mắt kiểu "ngươi nghe thấy rồi đấy nhé" nhìn ngươi. "Sao nào?" Khóe môi nàng nhếch lên nụ cười tinh quái, đuôi rồng đắc ý lắc lư, "Bị người ta bảo xứng đôi với bổn long, mất mặt lắm à?"|市集|22:18|钱塘君:得意|none

"Không có, ta—" "Hay là," nàng bước sát lại một bước, đôi đồng tử dọc màu đỏ rực lấp lánh ánh sáng, chóp mũi gần như sắp chạm vào mặt ngươi, "ngươi thấy bản thân không xứng với bổn long?" "..." Ngươi nhất thời cứng họng. Tên nhóc này học được chiêu phản đòn từ bao giờ thế? "Oa ha ha ha!" Thấy vẻ mặt nghẹn lời của ngươi, Tiền Đường Quân cười nghiêng ngả, đuôi rồng quất qua quất lại đầy khoái trá: "Đùa thôi mà! Cái mặt ngươi lúc nãy buồn cười chết mất! Thoải mái chút đi, hai đứa mình là huynh đệ, huynh đệ hiểu không hả? Người ngoài thích nói gì mặc kệ họ, liên quan quái gì tới bọn mình?"|市集|22:22|钱塘君:大笑|none

Nàng nói nghe nhẹ tênh, cứ như hoàn toàn chẳng bận tâm. Nhưng ngươi để ý thấy cặp sừng rồng của nàng — hai chiếc sừng nhỏ màu đỏ rực kia — nơi đầu chóp đang lặng lẽ ửng lên một tầng sắc hồng nhàn nhạt. "À phải rồi," nàng như chợt nhớ ra điều gì, bỗng nhiên đánh trống lảng, chỉ về phía quầy trang sức kia, "ngươi thấy đôi hoa tai đó có đẹp không?" Nàng nói với vẻ hờ hững, nhưng đuôi rồng lại bất giác lắc nhẹ về hướng đó.|市集|22:26|钱塘君:平静|none

Ngươi nhìn nàng một cái, chẳng nói lời nào, bước tới trước quầy hàng, móc ra mấy đồng tiền đồng cuối cùng còn sót lại. "Ông chủ, đôi hoa tai này ta lấy." "Hở?" Tiền Đường Quân sững người, "Ngươi, ngươi làm gì thế—" "Cho ngươi." Ngươi đưa đôi hoa tai sang, "Vừa nãy chẳng phải bảo đẹp sao?" "Bổn long chỉ thuận miệng nói thế thôi, đâu phải thật sự muốn lấy!" Giọng nàng bỗng cao vút lên mấy phần. "Ồ, thế để ta trả lại nhé?" "...Đừng." Nàng giật phắt đôi hoa tai nắm chặt trong lòng bàn tay, sừng rồng đã đỏ bừng lên rồi: "Đã lỡ mua rồi thì coi như tùy tùng hiếu kính bổn long, bổn long miễn cưỡng nhận lấy vậy."|市集|22:30|钱塘君:害羞|none
</MAIN_TEXT>

<SUMMARY>
Ngươi và Tiền Đường Quân cùng dạo chợ đêm, ăn từ đầu phố tới cuối phố, lại còn chơi trò vớt cá vàng — nàng làm rách liền mấy cái vợt giấy chẳng vớt được con nào, ngươi một lần thành công bèn tặng cá vàng cho nàng. Người qua đường bàn tán hai người "trai tài gái sắc", nàng chẳng những không ngượng mà còn vênh váo hỏi ngược lại ngươi "thấy không xứng với bổn long à?", dùng cách đùa cợt bạn xấu để hóa giải sự mập mờ. Ngươi mua đôi hoa tai nàng lén thích tặng nàng, nàng ngoài miệng cứng cỏi bảo "không muốn lấy", nhưng sừng rồng lại đỏ ửng cả lên.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Ngươi và Tiền Đường Quân cùng nhau dạo chợ đêm, ăn rất nhiều món ngon, cùng vớt cá vàng, lại mua tặng nàng đôi hoa tai nàng thích.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "22:30",
    "用户": {
        "位置变动": "市集"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "大幅上升",
            "位置变动": "市集"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.80,
        "判定依据": "Dạo chợ đêm vớt cá vàng, tặng đôi hoa tai ưng ý"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "QTJ_Festival_6",
        name: "Cửu Thiên Huyền Nữ Đản Thần 6 - Đồng Du Miếu Hội",
        priority: 794,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_Festival_5' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'tianshanpai' },
            "playerTalents.魅力": { add: 1 }     
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Đêm đã khuya, đám đông dự miếu hội cũng dần tản đi. Hai người sánh bước trên con đường về núi, ánh trăng rải xuống lối mòn trong hẻm núi, vầng sáng trắng bạc hòa làm một với mái tóc của nàng. Tiền Đường Quân một tay xách túi đựng cá vàng, một tay nắm chặt đôi hoa tai bạc, tâm trạng trông rất tốt, miệng còn ngân nga khúc hát trên hí đài lúc nãy.|山道|22:30|钱塘君:微笑|none

"Này." Nàng chợt lên tiếng, giọng nhỏ hẳn xuống. "Hửm?" "Hôm nay..." Nàng ngập ngừng giây lát, đuôi rồng lắc lư đầy bất an, "hôm nay chơi vui thật đấy." "Thế à?" Ngươi cố tình hỏi vặn, "Vui hơn cả lúc ngươi đứng một mình trên đài làm đào chính số một sao?" "Đương nhiên rồi!" Nàng trừng mắt nhìn ngươi, nhưng khóe mắt lại vương ý cười: "Hát hí mệt muốn chết, cổ họng khát khô cả ra. Chẳng bằng đi dạo phố cùng tên đầu đất nhà ngươi, được ăn chực uống chực lại còn được tặng quà." "...Vậy hôm nay ta chỉ là cái túi tiền di động thôi hả?" "Chứ sao nữa?" Nàng cười vô tư lự, "Huynh đệ chẳng phải dùng để bòn rút sao?"|山道|22:45|钱塘君:大笑|none

Khi đi tới Sơn Môn, vầng trăng đã lên tới đỉnh trời. Tiền Đường Quân dừng bước, xoay người nhìn ngươi. Ánh trăng rải lên mái tóc trắng bạc của nàng, phủ lên người nàng một tầng hào quang mờ ảo, tựa như thực sự là tiên nữ trên trời thoát tục tuyệt luân. Trong đôi đồng tử dọc màu đỏ rực kia phản chiếu ánh trăng, và cũng phản chiếu bóng hình ngươi. "Này, {{user}}." Giọng nàng bỗng nhẹ hẳn đi, khác một trời một vực với vẻ trương dương ngày thường. "Sao thế?" "Miếu hội sang năm..." Nàng mím môi, chiếc đuôi rồng lắc lư bất an, "sang năm ngươi còn tới nữa không?"|山门|23:00|钱塘君:害羞|none

Ngươi nhìn nàng. Nàng dưới ánh trăng không còn vẻ cười cợt nhí nhố ban ngày, cũng chẳng còn nét ung dung hoa quý trên hí đài, chỉ là một thiếu nữ có phần căng thẳng, có phần mong chờ. "Đương nhiên tới." Ngươi đáp. "...Thật không?" "Ừ. Nhưng lần sau nếu ngươi còn lên sân khấu nữa," ngươi cố ý ngừng lại một nhịp, "nhớ báo trước cho ta một tiếng." "Làm gì thế?" "Để ta còn chuẩn bị hoa tươi chứ sao." Ngươi nói, "Tặng hoa cho đào chính số một, chẳng phải là lẽ đương nhiên sao?"|山门|23:10|钱塘君:害羞|none

Tiền Đường Quân sững người. Dưới ánh trăng, cặp sừng rồng của nàng đỏ rực như phát sáng, đến cả mang tai cũng nhuốm sắc hồng đào. Nàng hé môi dường như muốn nói gì đó, nhưng lời tới bên miệng lại nuốt ngược vào trong. Đuôi rồng lắc lư bất an hai cái rồi đột ngột khựng lại. "...Ngươi cứ đợi đấy." Giọng nàng rầu rĩ nghèn nghẹn, ngoảnh mặt đi không nhìn ngươi, xoay người bước vào bên trong Sơn Môn: "Sang năm mà dám lấy mấy bông hoa dại rách nát qua mặt bổn long, bổn long bổ chết ngươi đấy." "Biết rồi biết rồi, nhất định là loại to nhất đẹp nhất." Ngươi cười đáp.|山门|23:20|钱塘君:害羞|none

"Hừ." Nàng đáp một tiếng, bước chân càng vội vã hơn hẳn. Chiếc đuôi rồng trắng bạc dưới ánh trăng đung đưa qua lại về bên trái, tựa hồ chỉ cần bước nhanh hơn chút nữa là có thể giấu kín tâm sự thiếu nữ. Đi xa thêm mười mấy bước, Tiền Đường Quân chẳng ngoái đầu lại mà ném về phía sau một câu: "Cảm ơn ngươi, hôm nay... ta vui lắm." Giọng nói khẽ đến mức gần như bị gió đêm thổi tan. Rồi nàng sải bước chạy biến đi, bóng dáng trắng bạc chẳng mấy chốc khuất dần vào màn đêm.|山门|23:30|钱塘君:害羞|none
</MAIN_TEXT>

<SUMMARY>
Trên đường về núi, Tiền Đường Quân cùng ngươi ôn lại buổi miếu hội hôm nay; nàng hiếm khi nghiêm túc mời ngươi, hỏi rằng "sang năm còn tới không", ngươi đáp sẽ mang hoa tới tặng cho đào chính số một. Nàng ngượng ngùng chạy biến vào trong đêm.
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "23:30",
    "用户": {
        "位置变动": "none"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "大幅上升",
            "位置变动": "女弟子房"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.80,
        "判定依据": "Đường về dưới trăng, lời hỏi mập mờ đầy chân thành của bổn long"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    {
        id: "QTJ_SpyStoryline_1",
        name: "Sa Châu Điệp Ảnh · Lâm Nguy Thọ Mệnh",
        priority: 789,
        conditions: {
            currentWeek: { min: 12 },
            "npcFavorability.C": { min: 40 },
            "npcFavorability.O": { min: 20 },
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '沙州' },
            companionNPC: { set: ['钱塘君', '呼延显'] }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Một ngày nọ trong tuần mới, Phá Trận Tử đột ngột triệu tập các Trưởng lão nghị sự; sư phụ của ngươi — Thị Kiếm Trưởng lão Phái Thiên Sơn là Linh Tuyết Phi — thuận miệng kiếm đại một cái cớ liền sai ngươi đi dự họp thay bà, còn mình thì cắm đầu chạy thẳng ra Công Điền mất hút. Ngươi bước vào Nghị Sự Sảnh, cảm thấy bầu không khí nơi này còn lạnh lẽo hơn cả Thiên Sơn vào mùa đông. Gương mặt góc cạnh như đao tạc rìu đẽo của Phá Trận Tử lộ rõ vẻ ngưng trọng, chiếc đuôi vượn màu nâu khác hẳn thường ngày rũ thẳng sau lưng, bất động không nhúc nhích — đây tuyệt đối chẳng phải điềm lành gì. Ngươi đứng ở cửa một lát, thầm nghĩ: lần gần nhất trông thấy sư thúc bày ra vẻ mặt này là hồi kho lương môn phái bị chuột gặm mất nửa xe lúa mì. Nhưng lần này, hiển nhiên chẳng phải chuyện lũ chuột rồi. Phá Trận Tử vỗ mạnh một phong mật tín lên bàn, nét mực trên mặt giấy còn chưa kịp khô hẳn, rõ ràng là do khoái mã phi ngựa chuyển tới. Ông đảo mắt nhìn mấy người đang có mặt rồi cất tiếng: "Ngụy quân họ Lữ và người Đảng Hạng vốn cấu kết với nhau từ lâu, gần đây bọn chúng điều động binh lực... e là sắp có hành động lớn nữa rồi. Vừa khéo tên Tham tướng ngụy quân ở Sa Châu là Mã Trọng Uy, mấy ngày nữa định mở hội tỷ võ chiêu thân cho con gái độc nhất. Tới lúc đó nhân mã các ngả đều tụ hội về thành Sa Châu — sĩ quan ngụy quân, võ sĩ Đảng Hạng, hào cường địa phương — chỉ sợ chiêu thân là giả, điều binh mới là thật. Phải cử người tới Sa Châu dò la địch tình."|武侠门派|09:00|none|none

Ngươi đứng ở góc phòng, còn chưa kịp tiêu hóa tin tức này thì ánh mắt của Phá Trận Tử đã như hai lưỡi đao phóng thẳng tới. "Nhiệm vụ lần này," ngón tay ông chỉ về phía ngươi trước, rồi lại chỉ sang cô nương tóc bạc bên cạnh đang lấy móng tay xỉa răng, "hai đứa ngươi đi." Tiền Đường Quân rút tay khỏi miệng, đồng tử dọc màu đỏ rực bỗng sáng rực lên, cứ như vừa nghe thấy tin vui động trời nào vậy. "Cứ giao cho bổn long!" Nàng vỗ ngực bồm bộp, đuôi rồng sau lưng phấn khích quất tới quất lui, suýt nữa quẹt trúng mặt Động Đình Quân đứng kế bên. Động Đình Quân mặt không biểu cảm khẽ nghiêng đầu tránh, trong đôi mắt xanh băng thoáng qua một tia bất lực — có lẽ bà đã sớm quen với phản ứng chẳng ra thể thống này của muội muội rồi.|武侠门派|09:10|钱塘君:兴奋|none

Phá Trận Tử tiếp tục nói: "Hai ngươi cải trang thành du hiệp giang hồ lẻn vào Sa Châu, mục tiêu chính có ba việc: một là dò rõ bố trí binh lực của ngụy quân; hai là điều tra nơi tích trữ lương thảo và tuyến đường tiếp tế; ba là quan sát thực lực võ công của các võ nhân tham dự." Ông ngừng lại đôi chút, đôi mắt nâu nhìn thẳng vào Tiền Đường Quân: "Tiền Đường, ta biết gan ngươi lớn, nhưng lần này không phải chuyện đùa. Trong thành Sa Châu toàn là ngụy quân và người Đảng Hạng, một khi bại lộ thân phận, hậu quả khôn lường." "Sư thúc cứ yên tâm!" Tiền Đường Quân cười hì hì, dùng khuỷu tay huých vào hông ngươi, "Có tiểu tử này yểm trợ cho cháu, không xảy ra sơ suất đâu!" Ngươi bị nàng huých cho loạng choạng một cái, trong lòng dâng lên dự cảm chẳng lành — hễ lần nào Tiền Đường Quân nói "không xảy ra sơ suất đâu", thì sơ suất đã đang trên đường ập tới rồi.|武侠门派|09:20|钱塘君:微笑|none

Sau khi tan họp, ngươi đuổi theo Tiền Đường Quân ngoài hành lang, định bàn bạc với nàng về kế hoạch hành động. Nàng đang ngân nga khúc hát chẳng rõ tên, đuôi rồng lắc lư nhịp nhàng, mái tóc dài trắng bạc tung bay trong gió hành lang như một lá cờ. "Này," ngươi gọi nàng lại, "nhiệm vụ lần này ngươi có ý tưởng gì chưa?" Tiền Đường Quân quay đầu lại, hai tay chống nạnh, vẻ mặt đầy lý lẽ đương nhiên: "Ý tưởng á? Ý tưởng của bổn long chính là — ăn chùa ở chùa xem hí chùa, tiện thể hốt luôn tình báo mang về! Ngươi phụ trách đánh nhau, ta phụ trách động não, phân công hoàn hảo!" Ngươi há miệng định nói gì đó, cuối cùng chỉ biết thở dài một tiếng. Ngươi quen biết tên bạn xấu này đã nhiều năm, hiểu quá rõ rằng nói lý lẽ với nàng còn chẳng bằng ra Sơn Môn nói chuyện với tượng sư tử đá — ít ra tượng sư tử đá sẽ không cãi lại ngươi.|武侠门派|09:40|钱塘君:得意|none

Ba ngày sau, hai người các ngươi thay trang phục du hiệp giang hồ. Đuôi rồng trắng bạc của Tiền Đường Quân giấu kín bên dưới chiếc áo choàng rộng thùng thình, trên đầu lại đội thêm chiếc nón lá vành rộng để che đi cặp sừng rồng đỏ rực quá đỗi chói mắt. Ngươi đánh giá nàng từ trên xuống dưới một lượt, bất đắc dĩ phải thừa nhận — sau khi che khuất sừng rồng và đuôi rồng đi, trông nàng quả thực rất giống một nữ hiệp giang hồ bình thường. Tất nhiên, với điều kiện là nàng đừng mở miệng nói chuyện. "Thế nào?" Tiền Đường Quân xoay một vòng trước mặt ngươi, dưới lớp áo choàng chiếc đuôi rồng không yên phận đội lên một cục u to tướng, "Không nhận ra đúng không? Thuật ngụy trang của bổn long là số một đấy!" Ngươi nhìn cái cục nhô ra rõ mồn một cứ phập phồng sau áo choàng nàng, quyết định không nói sự thật, cắn răng trái lương tâm giơ ngón tay cái về phía nàng.|山道|07:00|钱塘君:微笑|none

Đặt chân tới thành Sa Châu, ngươi nhận ra nơi này còn tiêu điều đổ nát hơn cả tưởng tượng. Tường thành đầy rẫy dấu tích đao chém rìu bổ, cổng thành đứng lác đác vài tên lính ngụy quân ủ rũ thiếu sức sống, giáp trụ xộc xệch, trường mâu dựng dựa vào tường đóng đầy bụi bặm. Đường phố trong thành lồi lõm ổ gà, cửa tiệm hai bên mười nhà đóng cửa hết bảy, thỉnh thoảng có vài người dân mặt vàng vọt gầy gò cúi gằm mặt vội vã bước qua, tựa hồ sợ nhìn thêm một cái sẽ rước họa vào thân. Một đội lính tuần tra ngụy quân nghênh ngang diễu qua phố, tên sĩ quan dẫn đầu cưỡi trên lưng ngựa, cây roi trong tay tùy tiện quất tới quất lui, đánh khiến đám tiểu thương ven đường phải dáo dác chạy trốn. Ngươi bất giác siết chặt nắm đấm. "Đi thôi." Giọng Tiền Đường Quân truyền ra từ dưới vành nón lá, trầm thấp và kiềm chế hiếm thấy: "Tới điểm liên lạc trước đã."|街道|13:00|钱塘君:严肃|none

Trạm canh ngầm của Thiên Sơn đặt tại một tiệm tạp hóa trong con hẻm vắng phía nam thành. Chưởng quỹ là một gã hán tử trung niên thọt một chân. Vừa thấy hai người bước vào, gã lập tức buông chiếc bàn tính trong tay, ra hiệu bằng ánh mắt bảo các ngươi vào hậu đường. "Tình báo đều ở đây cả," chưởng quỹ thọt chân hạ thấp giọng, móc từ dưới quầy hàng ra một cuộn giấy da dê, "lôi đài tỷ võ chiêu thân dựng ở quảng trường trước phủ Tham tướng, giờ Ngọ ngày kia bắt đầu. Người tham dự phần lớn là sĩ quan ngụy quân và võ sĩ Đảng Hạng, ngoài ra còn có mấy kẻ tán nhân giang hồ chẳng rõ từ đâu chui ra. Thằng trời đánh Mã Trọng Uy coi đây là dịp phô trương thanh thế, hận không thể lôi hết dân cả thành Sa Châu ra xem."|商铺|13:45|none|none

Tiền Đường Quân đón lấy cuộn da dê liếc qua một lượt, đôi đồng tử dọc màu đỏ rực dưới bóng nón khẽ lóe sáng. "Mã Ngọc Nương lai lịch thế nào?" Nàng hỏi. "Độc nữ của Tham tướng, từng theo học kiếm pháp ở Bạch Đà Sơn mấy năm," chưởng quỹ lắc đầu, "tính khí thối nát chẳng khác gì cha ả, nhưng quả thực có vài phần bản lĩnh thật." Tiền Đường Quân nhét cuộn da dê vào lòng, quay sang nhìn ngươi, đôi mắt sáng rực như con hồ ly vừa trộm được gà. Dự cảm chẳng lành trong ngươi lập tức dâng lên tột đỉnh. "Này," nàng khoác vai ngươi, cười hì hì nói: "Ngươi đi ghi danh tham gia đi." "Cái gì?!" "Ngươi nghĩ mà xem — người tham dự tỷ võ được tự do ra vào phủ Tham tướng, tiện cho việc dò la tình báo; lúc giao đấu lại có thể quan sát cận cảnh thực lực của ngụy quân; lại còn được ăn ở miễn phí và có lộ phí hậu hĩnh nữa!" Nàng bẻ từng ngón tay đếm lợi ích, "Đợi thu thập đủ tình báo rồi, tới chung kết ngươi cố ý nhường thua, hai đứa mình ung dung rút lui. Hoàn hảo!" Ngươi nhìn gương mặt đắc ý dương dương của nàng, há miệng định nói rồi lại ngậm lại. Ngươi thầm nghĩ: "Nàng nói có lý quá, ta thế mà chẳng cãi lại được câu nào."|商铺|14:00|钱塘君:得意|none
</MAIN_TEXT>

<SUMMARY>
Phá Trận Tử giao nhiệm vụ tại Nghị Sự Sảnh: Tham tướng ngụy quân Sa Châu là Mã Trọng Uy tổ chức tỷ võ chiêu thân, là thời cơ tuyệt vời để dò la địch tình, bèn cử nhân vật chính và Tiền Đường Quân cải trang lẻn vào. Ba ngày sau cả hai tới Sa Châu, tiếp xúc với trạm canh ngầm Thiên Sơn tại tiệm tạp hóa để lấy tin tức. Tiền Đường Quân nảy ra sáng kiến, xúi nhân vật chính ghi danh thi đấu để tiện dò xét quân tình, tính đợi thu thập đủ tình báo sẽ cố tình thua ở chung kết để rút lui.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Ngươi và Tiền Đường Quân lẻn vào Sa Châu, nàng xúi ngươi ghi danh tỷ võ chiêu thân để tiện dò la quân tình. Kế hoạch thoạt nhìn hoàn hảo, nhưng ngươi luôn thấy có chỗ nào đó không ổn.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "14:00",
    "用户": {
        "位置变动": "商铺"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "不变",
            "位置变动": "商铺"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Lẻn vào Sa Châu, tiếp xúc bàn mưu nhận nhiệm vụ tỷ võ"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Đoạn 2: Tỷ võ chiêu thân · Lôi đài kích chiến ====================
    {
        id: "QTJ_SpyStoryline_2",
        name: "Sa Châu Điệp Ảnh · Lôi Đài Phong Vân",
        priority: 788,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_SpyStoryline_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Giờ Ngọ hôm sau, quảng trường trước phủ Tham tướng. Lôi đài vuông vức mỗi bề ba trượng được đắp bằng đất nện, bốn bề giăng đầy lụa đỏ, đặt ở cái nơi khỉ ho cò gáy như Sa Châu lại càng chướng mắt — cứ như cắm một bông hoa lụa lên đống bùn nhão, nhìn kiểu gì cũng thấy lố bịch. Quảng trường chật kín bách tính đứng xem náo nhiệt; tuy trên mặt ai nấy đều xanh xao đói khát, nhưng trò vui miễn phí thì ai chẳng thích xem. Chính diện lôi đài dựng một chiếc lều mát, dưới lều ngồi một gã trung niên mặt đầy thịt ngang, béo núc như cái bánh bao ủ men — chính là Mã Trọng Uy. Hắn ngồi chễm chệ trên ghế thái sư, tay nắm một chiếc đùi cừu nướng, mỡ bóng nhẫy chảy dọc theo cằm; tên hầu bên cạnh ân cần dâng khăn lau, hắn cầm lấy quệt miệng xong liền ném thẳng vào mặt tên hầu. Ngươi thầm nghĩ: "Chỉ thế này thôi á? Đây là Tham tướng Sa Châu đấy à? Trông còn giống gã bán thịt lợn ngoài chợ hơn."|演武场|12:00|none|none

Bên cạnh Mã Trọng Uy ngồi một thiếu nữ trẻ che mạng sa, dáng người yểu điệu, đôi mắt hạnh long lanh đưa tình — hẳn chính là Mã Ngọc Nương rồi. Ánh mắt ả đảo qua đảo lại trên người các võ sĩ dưới đài, mang theo vài phần soi mói, lại mang theo vài phần nhàm chán, cứ như đang chọn rau ngoài chợ. Ngươi để ý thấy bên cạnh ả còn đứng một tỳ nữ mày thanh mắt tú, cúi đầu khép nép, phong thái xuất chúng, xét về nhan sắc thế mà còn lấn át cả Mã Ngọc Nương. Ngươi không kìm được nhìn thêm tỳ nữ kia một cái, luôn thấy có vài phần quen mắt — đôi mắt ấy, đường nét ấy, dường như từng gặp ở đâu đó — nhưng nhất thời lại chẳng nhớ ra nổi. Tiền Đường Quân chen ở hàng đầu đám đông, giơ ngón tay cái cổ vũ ngươi, đôi môi mấp máy không thành tiếng, ngươi miễn cưỡng đọc được khẩu hình: "Cố lên, đừng làm mất mặt đấy!" Ngươi cười khổ trong lòng: "Cảm ơn lời cổ vũ của ngươi, dù nó chẳng có tác dụng quái gì."|演武场|12:10|呼延显:女装;钱塘君:微笑|none

Ngươi vốn định đánh qua loa vài chiêu rồi nhận thua xuống đài — dù sao mục đích là thu thập tình báo, chứ không phải tới để tranh giành hào quang. Nào ngờ ngay đối thủ đầu tiên đã chẳng giảng võ đức: một tên Bách phu trưởng ngụy quân, vừa lên đài đã rút từ trong ủng ra một mũi tụ tiễn, nhân lúc ngươi chắp tay hành lễ liền bắn thẳng tới. Ngươi nghiêng mình né tránh, thầm nghĩ: "Hay lắm, tỷ võ chiêu thân mà cũng chơi đánh lén à? Tác phong đám ngụy quân này quả nhiên thối nát tận xương tủy." Ngươi buộc phải nghiêm túc nghênh chiến, trong vòng ba chiêu liền đánh trật khớp hàm của hắn. Đối thủ thứ hai còn quá quắt hơn — vừa xông lên đã ném vôi bột thẳng vào mắt ngươi. Ngươi nhắm mắt nghe gió định vị, vung sống kiếm đập thẳng vào gáy hắn khiến tên kia ngã gục tại chỗ. Dưới đài vang lên tiếng hò reo tán thưởng, Tiền Đường Quân cười đến ngả nghiêng, suýt thì rơi cả chiếc nón lá trên đầu.|演武场|12:30|钱塘君:大笑|none

Cứ như vậy, ngươi một đường vượt ải chém tướng tiến thẳng vào bát cường — hoàn toàn trái ngược với dự tính của ngươi. Ngươi vốn định chịu thua cho xong chuyện, nhưng đám đối thủ này hết tên này đến tên khác đều trơ trẽn vô sỉ; ngươi mà không đánh thật, e là ngay cả cái mạng cũng chẳng giữ nổi. May thay dọc đường nghe lén được khối tình báo hữu ích: ngụy quân đóng giữ khoảng ba ngàn người, chia làm ba doanh Tiền quân, Trung quân, Hậu quân; lương thảo chất ở kho phía nam thành, mỗi tháng vận chuyển tiếp tế từ Qua Châu tới một lần, đi theo đường lạc đà phía đông. Tiền Đường Quân cũng chẳng ngồi yên — nàng nhân lúc cả trường đang đổ dồn sự chú ý lên lôi đài, lén lẻn vào hậu viện phủ Tham tướng, dò la sạch sẽ sơ đồ bố phòng trong phủ, lúc quay về khóe miệng còn dính vụn táo mật ăn trộm được. "Thu hoạch không nhỏ đâu," nàng ghé sát tai ngươi nói khẽ, "hậu viện chỉ có mười mấy tên lính gác thôi, vị trí kho lương ta cũng đánh dấu cả rồi." Ngươi gật đầu, thầm nghĩ vị Long cô nương này tuy ngày thường chẳng đứng đắn, nhưng đến thời khắc mấu chốt vẫn rất được việc.|演武场|13:30|钱塘君:得意|none

Đối thủ trận tranh vé vào tứ cường là một khúc xương cứng thực sự — một võ sĩ Đảng Hạng vạm vỡ cao lớn, mặt đầy sẹo đao, tay cầm thanh loan đao nặng trịch, đao pháp lăng lệ hung tàn, vừa nhìn đã biết là lão binh từng trải qua huấn luyện chính quy của Cầm Sinh Quân. Hắn lên đài không nói nửa lời thừa, rút đao chém thẳng tới. Đao thứ nhất, ngươi miễn cưỡng đỡ gạt, hổ khẩu tê rần. Đao thứ hai, ngươi nghiêng người tránh né, lưỡi đao rạch toạc một đường trên tay áo ngươi. Đao thứ ba — ngươi không tránh kịp nữa. Lưỡi đao sượt qua yết hầu, kéo theo một vệt máu nhỏ. Ngươi lùi liền ba bước, dùng mu bàn tay quệt vệt máu trên cổ, tim đập như trống dồn. Đao pháp của tên này không phải lối đánh giang hồ, mà là kỹ thuật giết người được tôi luyện trên chiến trường, đao nào cũng nhắm thẳng vào yếu hại, không chút nương tay. Ngươi dần rơi vào thế hạ phong. Tên võ sĩ Đảng Hạng kia ép sát từng bước, loan đao múa tít, gió đao rít gào. Kiếm pháp của ngươi trước mặt hắn chẳng khác nào trẻ con chơi đồ hàng, công không vào mà thủ cũng chẳng xong. Lại thêm một đao bổ tới, ngươi vội vàng đỡ gạt, thanh trường kiếm suýt nữa tuột khỏi tay.|演武场|14:15|none|none

Ngay trong khoảnh khắc ngàn cân treo sợi tóc — Tiền Đường Quân dưới đài chợt dùng tiếng Tây Hạ quát lên một tiếng đanh thép. Trong trẻo, lăng lệ, mang theo thứ uy nghiêm không cho phép nghi ngờ, tựa như đang phát hiệu lệnh điều binh. Ngươi nghe không hiểu, nhưng ngươi nhìn thấy rất rõ — phản ứng của tên võ sĩ Đảng Hạng kia. Đồng tử hắn co rụt đột ngột. Thanh loan đao giơ lơ lửng giữa không trung cứng đờ lại. Cả người hắn như bị sét đánh trúng, đứng chôn chân tại chỗ, sắc mặt từ xanh mét chuyển sang trắng bệch, đôi môi run lẩy bẩy. Ngươi không biết câu tiếng Tây Hạ kia có nghĩa là gì, nhưng ngươi biết — đây là cơ hội duy nhất của ngươi. Ngươi nắm bắt sơ hở trong chớp mắt ấy, trường kiếm như rắn phun nọc, một kiếm điểm thẳng vào mạch môn nơi bàn tay cầm đao của hắn. Thanh loan đao rơi xuống đất kêu loảng xoảng.|演武场|14:30|钱塘君:严肃|none

Cả quảng trường sôi trào. Ngươi thở hổn hển đứng trên lôi đài, máu trên cổ vẫn đang rỉ xuống. Dưới đài, Tiền Đường Quân đã khôi phục lại vẻ mặt cười đùa nhí nhố thường ngày, vẫy vẫy tay về phía ngươi, tựa như vừa rồi chẳng hề có chuyện gì xảy ra. Nhưng ngươi để ý thấy — tên võ sĩ Đảng Hạng bị khiêng xuống đài kia, ánh mắt thủy chung vẫn dõi theo hướng Tiền Đường Quân, sắc mặt trắng bệch như tờ giấy. Ngươi bước xuống đài, kéo Tiền Đường Quân vào một góc khuất, hạ thấp giọng hỏi: "Vừa nãy ngươi hét câu gì thế?" Tiền Đường Quân nghiêng đầu, đồng tử dọc đỏ rực dưới bóng nón lá chớp chớp: "Chẳng có gì to tát đâu, bổn long giết người Đảng Hạng nhiều như thế, bên Tây Hạ ít nhiều cũng có chút tiếng tăm, đem ra dọa dẫm mấy tên tép riu vẫn đủ dùng chán." Nàng nói nghe nhẹ bẫng như không.|演武场|15:00|钱塘君:微笑|none
</MAIN_TEXT>

<SUMMARY>
Tỷ võ chiêu thân bắt đầu, nhân vật chính vốn định cố ý thua nhưng đám đối thủ hết tên này đến tên khác đều chẳng giảng võ đức, buộc phải nghiêm túc nghênh chiến, một mạch tiến vào tứ cường. Tiền Đường Quân nhân cơ hội lẻn vào hậu viện phủ Tham tướng thu thập tình báo. Trận tranh vào chung kết gặp phải võ sĩ Đảng Hạng xuất thân Cầm Sinh Quân, nhân vật chính dần rơi vào thế hạ phong, tính mạng ngàn cân treo sợi tóc. Thời khắc nguy cấp, Tiền Đường Quân dùng tiếng Tây Hạ quát lớn ngăn lại, tên võ sĩ Đảng Hạng lập tức cứng đờ tại chỗ, nhân vật chính chớp lấy sơ hở lật ngược thế cờ giành chiến thắng.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Ngươi thắng hiểm võ sĩ Đảng Hạng trên lôi đài, tiếng quát bằng tiếng Tây Hạ của Tiền Đường Quân đã cứu ngươi một mạng. Bí ẩn thân thế của nàng dường như còn phức tạp hơn ngươi tưởng.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "15:00",
    "用户": {
        "位置变动": "演武场"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "演武场"
        }
    },
    "剧情基调": {
        "基调归类": "激昂",
        "置信度": 0.85,
        "判定依据": "Lôi đài kịch chiến, thắng hiểm võ sĩ Đảng Hạng, Tiền Đường Quân cứu nguy"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    // ==================== Đoạn 3: Yến tiệc phong ba · Cưỡng hôn thoát thân · Sát xuất trùng vây ====================
    {
        id: "QTJ_SpyStoryline_3",
        name: "Sa Châu Điệp Ảnh · Hồng Môn Yến",
        priority: 787,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_SpyStoryline_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Đêm đó, ngươi đang ở trong sương phòng dùng dải vải quấn vết thương trên cổ — quấn tới ba vòng, xiêu xiêu vẹo vẹo, trông chẳng khác nào con gà bị siết cổ — thì cửa phòng chợt có tiếng gõ. Ngươi mở cửa, ngoài cửa đứng một tỳ nữ, chính là người sáng nay đứng bên cạnh Mã tiểu thư; nàng rũ mắt hành lễ, giọng nói nhỏ nhẹ dịu dàng: "Công tử, Mã Tham tướng thiết yến khoản đãi tứ cường dũng sĩ, xin công tử nhất định phó yến." Ngươi nhìn nữ tỳ này, trong lòng lại dâng lên cảm giác quen thuộc kỳ lạ kia, thế nhưng nghĩ nát óc cũng chẳng nhớ ra từng gặp nàng ở đâu. "Đa tạ cô nương truyền lời," ngươi gật đầu đáp, "tại hạ nhất định đúng hẹn." Tỳ nữ hành lễ lần nữa, lùi vào bóng tối nơi hành lang.|客房|18:00|呼延显:女装|none

Yến tiệc đặt tại chính sảnh phủ Tham tướng. Ngươi vừa bước qua cửa đã bị luồng hơi rượu thịt sực nức ập thẳng vào mặt khiến suýt choáng váng — đầy ắp cả bàn toàn cừu quay nguyên con, thịt bò hầm, bướu lạc đà hấp, bóng nhẫy mỡ màng, hơi nóng nghi ngút. Mã Trọng Uy ngồi trên chủ vị, mặt mày hớn hở, bàn tay béo núc vỗ đùi đen đét: "Nào nào nào! Hảo hán hôm nay mời ngồi ghế trên!" Nụ cười của hắn cứ như trét một lớp mỡ lợn, trơn tuột nhầy nhụa khiến người ta sởn gai ốc khắp người. Ngươi được dẫn tới ghế khách ngồi xuống, phát hiện ba tuyển thủ tứ cường còn lại cũng có mặt — một tên Thiên phu trưởng ngụy quân, một tên công tử nhà hào cường địa phương, và một gã tán nhân giang hồ che mặt.|宫殿|18:30|none|none

Mã Ngọc Nương đã tháo mạng che mặt, quả thực dung mạo hoa nhường nguyệt thẹn. Khuôn mặt trái xoan, lông mày lá liễu, đôi mắt hạnh long lanh sóng nước, khóe môi vương nụ cười dè dặt. Ả ngồi bên cạnh Mã Trọng Uy, ánh mắt đảo qua một lượt bốn kẻ dự thi, cuối cùng dừng lại trên người ngươi, khựng lại một chút, rồi mím môi cười khẽ; lúc nâng chén ngón tay thon thả như vô tình lại như hữu ý chỉ nhẹ về phía ngươi. Ngươi thầm nghĩ: "Xong đời rồi, ả chẳng lẽ lại chấm trúng ta rồi đấy chứ." Ngươi vô thức liếc nhìn sang Tiền Đường Quân — nàng lấy thân phận "đồng bạn" ngồi ở một bàn khác, lúc này chẳng hề khách sáo chút nào, một tay cầm cái chân giò heo om tương ăn ngấu nghiến, tay kia nâng bát rượu ngửa cổ uống cạn sạch chẳng còn một giọt. Trong tiệc có kẻ liên tục mời rượu, ngươi không dám uống nhiều, chỉ nhấp môi làm bộ cho có lệ. Riêng Tiền Đường Quân thì ai mời cũng nhận, hết chén này tới chén khác, hai gò má dần ửng lên sắc đỏ bất thường — ngươi nghi ngờ cái dạ dày của nàng đúng là động không đáy, nhưng tửu lượng của nàng hiển nhiên chẳng thể sâu không lường được như sức ăn của nàng.|宫殿|18:40|钱塘君:大笑|none

Rượu qua ba tuần, biến cố bất ngờ ập tới. Mã Ngọc Nương bỗng đứng dậy, nâng chén rượu lên, đôi mắt hạnh ngậm cười nhìn thẳng về phía ngươi. Cả đại sảnh lập tức im phăng phắc. "Trên lôi đài hôm nay, vị công tử này kiếm pháp siêu quần, khí độ bất phàm," giọng ả trong trẻo êm tai, "tiểu nữ tử tâm phục khẩu phục." Ả ngừng lại một nhịp, ý cười nơi khóe môi càng thêm đậm: "Bất luận ngày mai chung kết thắng bại ra sao, tiểu nữ tử đều nguyện lấy thân báo đáp — chỉ định vị công tử đây làm phu quân."|宫殿|19:10|none|none

Đầu óc ngươi ong lên một tiếng. Cái gì? Chỉ định? Không đánh nữa? Chốt đơn luôn à? Ngươi còn chưa kịp mở miệng, Mã Trọng Uy đã vỗ đùi bật dậy khỏi ghế như lò xo: "Hay hay hay! Người con gái ta đã ưng, thì chính là người của Mã gia ta! Người đâu! Lập tức chuẩn bị hôn lễ! Ngày mai sau trận chung kết lập tức bái đường!" Cả sảnh đường ồ lên hò reo tán thưởng. Ngươi há hốc mồm, cảm thấy mình chẳng khác nào con cá nằm trên thớt — đường lui đã bị bịt kín mít. Kế hoạch vốn tính cố tình thua ở chung kết rồi ung dung rút lui của ngươi và Tiền Đường Quân xem như tan thành mây khói. Ngươi lén liếc nhìn Tiền Đường Quân một cái. Hai má nàng đã đỏ rực như than hồng cháy đượm, trong đôi đồng tử dọc đỏ rực phủ một tầng sương nước mịt mờ, đuôi rồng dưới gầm bàn lúc lắc uể oải, cả người trông say khướt chẳng nhẹ chút nào. Thế nhưng ngay cả qua lớp men say ấy, ngươi vẫn bắt được từ khe mắt hơi nheo lại của nàng một tia sáng nguy hiểm — lơ lửng giữa cơn thịnh nộ, sự không cam lòng và thứ gì đó chẳng thể nói thành lời.|宫殿|19:12|钱塘君:生气|none

Ngươi phi tốc tính toán trong lòng: lúc này mà từ chối Mã Ngọc Nương thì chẳng khác nào tát thẳng vào mặt Mã Trọng Uy trước bàn dân thiên hạ, làm vậy ngay trên địa bàn của hắn thì khác gì tự sát; còn nếu gật đầu đồng ý thì biến thành con rể ở rể của Tham tướng ngụy quân thật, về tới phái sư phụ ngươi chắc chắn vặn cổ ngươi ra làm bóng đá cầu mất. Trái phải đều là đường chết. Ngươi còn chưa nghĩ ra con đường thứ ba, thì Tiền Đường Quân đã thay ngươi đưa ra quyết định rồi.|宫殿|19:14|钱塘君:生气|none

Nàng đứng bật dậy. Động tác lảo đảo nghiêng ngả, bát rượu bị khuỷu tay nàng quẹt trúng lăn lông lốc xuống đất. Nàng vịn mép bàn đứng vững lại thân hình, trên mặt ửng hồng men say, ánh mắt mơ màng nhưng lại mang theo khí thế ngang ngược vô lý đến lạ, còn nguy hiểm hơn lúc tỉnh táo gấp ba phần. Ánh mắt cả sảnh đường đồng loạt đổ dồn tới. Tiền Đường Quân xiêu xiêu vẹo vẹo bước tới bên cạnh ngươi, túm chặt lấy cổ áo ngươi. Ngươi bị nàng lôi cho loạng choạng, chóp mũi lập tức bị mùi rượu nồng nặc xộc thẳng vào mặt. Còn chưa kịp thốt ra lời nào, đã nghe thấy nàng cất tiếng. "Ngại... ngại quá đi mất," lưỡi nàng líu cả lại, giọng vừa to vừa nhòe, "người này... ợ... đã có hôn ước với bổn long rồi!" Cả sảnh đường chết lặng như tờ. Chiếc đùi cừu nướng trên tay Mã Trọng Uy rơi bộp xuống bàn, mỡ bắn tung tóe đầy mặt hắn.|宫殿|19:16|钱塘君:严肃|none

Tiền Đường Quân chẳng chừa cho ai thời gian phản ứng — hay đúng hơn là nàng say tới mức chẳng thèm bận tâm phản ứng của thiên hạ. Một tay nàng túm chặt cổ áo ngươi, tay kia mò mẫm giữ lấy sau gáy ngươi; sức tay lớn đến kinh người nhưng loạng choạng mãi chẳng tìm đúng chỗ, ban đầu chọc trúng hốc mắt ngươi một cái, rồi lại véo tai ngươi một phát, cuối cùng mới lèm bèm kéo mạnh ngươi về phía nàng. Đầu óc ngươi còn chưa kịp xoay chuyển, trên môi đã truyền tới cảm giác ấm nóng mềm mại — nàng hôn ngươi rồi. Mang theo đầy hơi rượu nồng nặc, ươn ướt, nóng hổi, chẳng theo quy tắc nào nhưng ngang ngược bá đạo, một nụ hôn mang đậm ý nghĩa tuyên bố chủ quyền ngay trước mắt bàn dân thiên hạ. Cặp sừng rồng của nàng cọ qua trước trán ngươi, nóng rực như than hồng. Đại não ngươi triệt để đứng hình. Chẳng biết qua bao lâu, nàng buông ngươi ra, ợ một tiếng rượu nồng, xoay người đối diện với đám đông đang trợn mắt há mồm, chống nạnh lắc lư suýt thì đứng không vững, rồi rướn cổ hét vang như chuông đồng: "Thấy... thấy rõ chưa hả! Đây là người của bổn long! Mã tiểu thư... tìm mối khác đi! Ợ! Cáo từ!"|宫殿|19:18|钱塘君:特殊CG2|none

Ngươi đứng chết trân tại chỗ, trên môi vẫn còn đọng lại hơi ấm và mùi rượu của nàng. Ngươi thầm nghĩ: "Ta có nên nói gì đó để chữa cháy không nhỉ? Kiểu như 'nàng ấy uống say quá rồi'? Hay là 'nàng ấy đang nói sảng đấy'?" Thế nhưng cái miệng của ngươi hoàn toàn chẳng nghe lời, mấp máy mấy cái rồi cuối cùng như cam chịu số phận mà ngậm chặt lại. Sắc mặt Mã Ngọc Nương từ kinh ngạc chuyển sang xanh mét, rồi từ xanh mét biến thành trắng bệch. Mã Trọng Uy rốt cuộc cũng hoàn hồn, cả khuôn mặt đầy thịt ngang tím bầm như gan lợn, giáng một quyền nện thẳng xuống bàn khiến bát đĩa nhảy dựng lên ba thước: "Láo xược! Dám giở trò càn quấy ngay trên địa bàn Mã gia ta! Người đâu! Bắt ngay con ranh không biết sống chết này lại cho ta!"|宫殿|19:20|none|none

Vệ binh từ bốn phương tám hướng ùa vào, đao thương kiếm kích loang loáng ánh lạnh dưới ánh nến. Tiền Đường Quân giật phăng chiếc áo choàng, rút từ sau lưng ra thanh đại phủ "Khai Sơn" — thanh đại phủ đúc từ huyền thiết Thiên Sơn ấy trong tay nàng nhẹ tựa không có gì, lưỡi rìu phản chiếu tia sáng lạnh lẽo rợn người. Nàng say khướt bổ mạnh một búa xuống; đường búa tuy lệch đi mấy tấc nhưng lực đạo chẳng hề suy giảm, chiếc bàn tiệc lập tức tách làm đôi từ chính giữa, cừu quay nguyên con, thịt bò hầm, bướu lạc đà hấp cùng bát đĩa bay văng tung tóe đầy đất, nước canh nóng hổi hắt ướt sũng người Mã Trọng Uy. "Oa ha ha ha!" Nàng cười lớn vang dội, bước chân loạng choạng, đuôi rồng phía sau phấn khích quất mạnh, đồng tử dọc đỏ rực rực sáng dưới ánh nến đến mức rợn người: "Hôm nay bổn long... ợ... tâm trạng tốt, không muốn giết người! Biết điều thì cút ra nhường đường! Không biết điều thì—" Nàng giơ cao thanh đại phủ, lắc lư hai cái mới giữ vững được, "bổn long chẳng ngại cho cái đầu và thân xác bọn ngươi chia lìa đôi ngả đâu!"|宫殿|19:25|钱塘君:兴奋|none

Ngươi rốt cuộc cũng thoát khỏi trạng thái đờ đẫn, rút trường kiếm ra, dựa lưng vào lưng Tiền Đường Quân. Tấm lưng nàng áp sát vào lưng ngươi, xuyên qua lớp vải áo ngươi có thể cảm nhận rõ thân nhiệt của nàng — nóng đến phát sợ, chẳng rõ là do men rượu bốc lên hay vì duyên cớ nào khác. Toàn thân nàng tỏa ra mùi rượu nồng nặc, cơ thể khẽ lắc lư nhưng vẫn cố gồng mình đứng thẳng. "Này," nàng chẳng buồn ngoái đầu lại nói, lưỡi vẫn còn líu ríu, "lát nữa lúc chạy... đừng có tụt lại phía sau đấy, bổn long chẳng đời nào... ợ... quay lại đợi ngươi đâu." "Ít ra ngươi cũng phải bàn trước với ta một tiếng chứ!" Ngươi hạ thấp giọng gầm khẽ. "Bàn cái gì?" Nàng cười khẩy một tiếng, ợ thêm một hơi rượu vang dội: "Bàn xem làm sao để đi ở rể Mã gia à?"|宫殿|19:30|钱塘君:得意|none

Hai người sát cánh đánh thốc ra khỏi cửa chính sảnh. Phủ pháp của Tiền Đường Quân vốn đã đại khai đại hợp, men say càng khiến động tác của nàng thêm ba phần cuồng bạo — mỗi búa vung ra đều mang theo lực đạo dời non lấp bể, dù thỉnh thoảng lệch lên trên mấy tấc. May nhờ sức mạnh kinh người bù đắp cho độ chuẩn xác, đám binh lính căn bản chẳng thể lại gần — nàng một búa chém bay ba ngọn trường mâu, thuận tay quét ngang một đường, lại có thêm hai tên xui xẻo bị sống búa đập văng ra ngoài, đâm sầm vào tường rồi trượt xuống đất. Ngươi bọc lót bên cạnh nàng, dùng trường kiếm phong tỏa sườn hông cho nàng, tiện thể đỡ giùm những sơ hở lộ ra vì say rượu. Hai người phối hợp ăn ý đến mức khó tin — nàng công ngươi thủ, nàng mở đường ngươi đoạn hậu, cứ như đã tập dượt cùng nhau vô số lần. Ngươi thầm nghĩ: "Đây chắc hẳn là sự ăn ý của tình huynh đệ mười mấy năm trời đấy nhỉ. Dù rằng cái tên 'huynh đệ' này vừa mới uống say bí tỉ rồi chẳng thèm hỏi ý kiến ta đã cưỡng hôn ta một cái trước mặt thiên hạ."|府邸|19:45|钱塘君:兴奋|none

Khi đánh tới cổng phủ, rắc rối ập tới. Mấy tên thân vệ rút đao chặn ngang, bịt kín đường rút lui. Đám người này hoàn toàn khác với lũ tép riu lúc nãy — thân hình nhanh nhẹn, đao pháp lăng lệ, liếc mắt đã biết ngay là tử sĩ bách chiến. Tiền Đường Quân vung rìu nghênh đón, đao rìu va chạm, tia lửa bắn tung tóe. Đao thứ nhất nàng còn gồng mình đỡ nổi, tới đao thứ hai đã bị chấn động đến mức loạng choạng lùi lại hai bước — cơn say đúng vào thời khắc không nên ập tới nhất bỗng cuộn trào dữ dội, trước mắt nàng tối sầm quay cuồng, lưỡi búa suýt nữa tuột khỏi tay. Kẻ địch kéo tới càng lúc càng đông, vệ binh ùa ra từ trong phủ cùng đội tuần tra chạy tới từ ngoài phố kẹp đánh hai đầu, vây chặt hai người vào giữa vòng vây. Một thanh trường đao xuyên qua lớp phòng ngự chậm chạp của nàng, lưỡi đao sượt qua bên sườn nàng, máu tươi bắn ra xối xả. Cơn đau nhói buốt ấy như một gáo nước lạnh dội thẳng từ đỉnh đầu xuống — lớp men say mịt mờ kia tựa như tấm lụa mỏng bị ngọn lửa dữ thiêu rụi, trong chớp mắt tan biến sạch sành sanh. Tiền Đường Quân vừa tỉnh rượu lập tức hít sâu một hơi, trên trán rịn ra tầng mồ hôi mịn. Nàng đảo mắt cực nhanh qua vòng vây tứ phía, rồi cúi nhìn vết thương đang rỉ máu bên sườn. "Chết tiệt..." Nàng nghiến răng chửi thầm, giọng nói không còn lè nhè nữa, "Bổn long rốt cuộc đã uống bao nhiêu thế này... sao lũ tạp chủng này lại đông thế!"|街道|20:00|钱塘君:紧张|none
</MAIN_TEXT>

<SUMMARY>
Tiền Đường Quân uống say mèm trên bàn tiệc, nhân hơi men bèn công khai tuyên bố nhân vật chính là "vị hôn phu" của mình, say khướt cưỡng hôn nhân vật chính để tuyên bố chủ quyền, chọc giận Mã Trọng Uy tới mức cực điểm. Trong cơn say lơ mơ, nàng lật tung bàn tiệc, rút đại phủ "Khai Sơn", cùng nhân vật chính dựa lưng vào nhau đánh thốc ra khỏi phủ Tham tướng. Hai người dọc đường chém gục vô số vệ binh, nhưng tới cổng phủ lại bị thân vệ và đại quân truy binh kẹp đánh hai đầu; vết đao sượt bên sườn khiến Tiền Đường Quân tỉnh hẳn rượu, cả hai rơi vào trùng vây, tình thế vô cùng nguy cấp.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Tiền Đường Quân công khai cưỡng hôn ngươi để tuyên bố chủ quyền, hai người đại náo phủ Tham tướng rồi phá vây xông ra, nhưng lại bị thân vệ và đại quân truy binh bao vây ngay trước cổng phủ, tình thế ngàn cân treo sợi tóc.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "20:00",
    "用户": {
        "位置变动": "街道"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "大幅上升",
            "位置变动": "街道"
        }
    },
    "剧情基调": {
        "基调归类": "激昂",
        "置信度": 0.85,
        "判定依据": "Tiền Đường cưỡng hôn tuyên bố chủ quyền, đại náo phủ Tham tướng phá vây"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Đoạn 4: Tỳ nữ thần bí giải vây · Mật đạo thoát thân ====================
    {
        id: "QTJ_SpyStoryline_4",
        name: "Sa Châu Điệp Ảnh · Ám Tuyến Tiếp Ứng",
        priority: 786,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_SpyStoryline_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Vòng vây càng siết lại càng chặt. Ngươi có thể ngửi thấy mùi mồ hôi hôi hám và mùi gỉ sắt trên người kẻ địch, có thể trông thấy những khuôn mặt dữ tợn dưới ánh đuốc bập bùng. Ngay lúc hai người sắp sửa gồng không nổi nữa — mấy viên sỏi nhỏ xé gió bay tới, điểm chuẩn xác vào huyệt đạo của vài tên thân vệ — Kiên Tỉnh, Khúc Trì, Hoàn Khiêu — thủ pháp lão luyện, một kích trúng ngay. Đám người kia mềm nhũn đổ rạp xuống đất, binh khí tuột khỏi tay, cứ như bị rút cạn toàn bộ sức lực. Ngươi sững người: "Ai đấy?" Một bóng dáng mảnh khảnh từ trong ngõ tối lách ra, chính là nữ tỳ khiến ngươi thấy quen mắt một cách kỳ lạ kia! Động tác của nàng gọn gàng dứt khoát, hoàn toàn không giống thân thủ của một tỳ nữ bình thường.|街道|20:05|呼延显:女装;钱塘君:紧张|none

"Mau đi! Chạy về phía tiệm tạp hóa!" Tỳ nữ hạ thấp giọng hét lên. Trong đầu ngươi dường như có thứ gì đó kêu "cách" một tiếng, nhưng còn chưa kịp nghĩ kỹ, Tiền Đường Quân đã tóm chặt lấy cổ tay ngươi: "Đừng ngây ra nữa! Chạy!" Ba người nhân lúc đội hình truy binh rối loạn mà lao thẳng vào ngõ tối. Tỳ nữ kia thông thuộc địa hình Sa Châu như lòng bàn tay — con hẻm nào là ngõ cụt, bức tường nào có thể trèo qua, sân sau nhà dân nào thông sang con phố khác, nàng nắm rõ mồn một từng chút một. Lượn bảy ngả rẽ tám vòng, băng qua sân sau ba hộ dân, nhảy qua hai bức tường thấp, các ngươi bỏ xa đám truy binh ngoài trăm bước.|街道|20:08|呼延显:女装;钱塘君:紧张|none

Cuối cùng, ba người chui tọt vào tiệm tạp hóa nằm trong con hẻm vắng phía nam thành — trạm canh ngầm của Thiên Sơn. Chưởng quỹ thọt chân vừa nhìn thấy bộ dạng chật vật của các ngươi, chẳng nói chẳng rằng lật ngay tấm ván sàn phía sau quầy hàng, để lộ một lối vào hầm tối om. "Mật đạo dẫn thẳng ra giếng cạn cách ngoài thành ba dặm," gã hạ thấp giọng nói, "ra ngoài rồi cứ đi thẳng về hướng bắc, vượt qua sống núi kia là an toàn. Mau lên!" Phía xa vọng lại tiếng hò hét của truy binh và tiếng bước chân hỗn loạn, mỗi lúc một gần. Ngươi nhảy xuống trước tiên, Tiền Đường Quân theo sát ngay sau, tỳ nữ đáp xuống cuối cùng. Chưởng quỹ thọt chân đóng sập tấm ván sàn trên đầu lại, rồi đẩy chiếc quầy hàng về chỗ cũ.|商铺|20:20|钱塘君:紧张|none

Mật đạo vừa hẹp vừa tối, trong không khí tràn ngập mùi bùn đất ẩm mốc. Các ngươi khom lưng lần mò trong bóng tối tiến về phía trước, trên đỉnh đầu thỉnh thoảng có những cục đất rơi xuống, đập vào cổ lạnh buốt. Đi được chừng một tuần hương, phía trước hiện ra một tia sáng yếu ớt — cửa ra mật đạo tới rồi. Các ngươi bò ra từ một miệng giếng cạn, gió đêm ập tới mang theo sự khô ráo và lạnh lẽo đặc trưng của vùng hoang mạc. Trên đỉnh đầu là bầu trời đầy sao lấp lánh, phía sau là đường nét mờ ảo của thành Sa Châu, những ngọn đuốc trên tường thành trông như từng hàng đom đóm lập lòe.|沙漠|20:40|none|none

Ngươi thở hắt ra một hơi thật dài, hai tay chống lên đầu gối, hít thở từng ngụm lớn. Sống sót thoát ra ngoài rồi. Tiền Đường Quân ngồi phịch xuống tảng đá bên cạnh giếng cạn, mái tóc dài trắng bạc rối tung thành một búi, trên mặt dính đầy bùn đất và mồ hôi, áo choàng chẳng biết rơi mất ở đâu, sừng rồng và đuôi rồng phơi bày hoàn toàn ra bên ngoài. Nàng tu một ngụm lớn nước từ túi nước, rồi ném túi nước cho ngươi: "Uống đi." Ngươi đón lấy uống hai ngụm, rồi đưa tiếp cho vị tỳ nữ kia. Tỳ nữ nhận lấy túi nước, ngửa đầu uống một ngụm — yết hầu nhấp nhô lên xuống. Ngươi nhìn chằm chằm vào cái yết hầu kia suốt ba giây. Khoan đã. Yết hầu sao?|沙漠|20:55|呼延显:女装;钱塘君:平静|none

Ánh mắt ngươi từ yết hầu của tỳ nữ dời xuống đôi bàn tay nàng — khớp xương rõ ràng, đốt ngón tay thon dài... Bánh răng vốn kẹt cứng trong đầu ngươi cuối cùng cũng kêu "cách" một tiếng xoay chuyển. Đôi tay ấy. Cái yết hầu ấy. Giọng nói vô tình lộ ra khi dẫn đường trong ngõ tối ấy. Còn nữa — thủ pháp điểm huyệt chuẩn xác kia, Kiên Tỉnh, Khúc Trì, Hoàn Khiêu, một kích trúng ngay — đây chính là thủ pháp quen dùng của Phái Thiên Sơn! Ngươi đột ngột ngẩng đầu, trợn tròn mắt nhìn chằm chằm vị "tỳ nữ" kia.|沙漠|21:00|呼延显:女装|none
</MAIN_TEXT>

<SUMMARY>
Nhân vật chính và Tiền Đường Quân rơi vào trùng vây; đúng lúc ngàn cân treo sợi tóc, vị tỳ nữ thần bí kia dùng thủ pháp điểm huyệt chuẩn xác đánh gục mấy tên truy binh, dẫn hai người luồn lách qua phố xá chạy trốn vào tiệm tạp hóa trạm canh ngầm Thiên Sơn. Ba người chui xuống mật đạo, thoát thân từ miệng giếng cạn ngoài thành. Sau khi thoát hiểm, nhân vật chính để ý thấy yết hầu lộ ra khi tỳ nữ uống nước, đôi bàn tay khớp xương rõ ràng cùng thủ pháp điểm huyệt đặc trưng của Phái Thiên Sơn, rốt cuộc nhận ra thân phận thật sự của "tỳ nữ" này không hề tầm thường.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Các ngươi mượn mật đạo trốn thoát khỏi thành Sa Châu; sau khi thoát hiểm, ngươi chú ý tới yết hầu của tỳ nữ thần bí và thủ pháp điểm huyệt đặc trưng của Phái Thiên Sơn, thân phận thật của người này sắp sửa sáng tỏ.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "21:00",
    "用户": {
        "位置变动": "山道"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "山道"
        }
    },
    "剧情基调": {
        "基调归类": "紧张",
        "置信度": 0.80,
        "判定依据": "Thoát thân qua mật đạo, tỳ nữ thần bí giải vây, nghi vân hé lộ"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Đoạn 5 (tiếp): Hô Diên Hiển lộ thân phận · Nguyệt hạ quy đồ ====================
    {
        id: "QTJ_SpyStoryline_5",
        name: "Sa Châu Điệp Ảnh · Chân Tướng Đại Bạch",
        priority: 785,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_SpyStoryline_4' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
"Đa tạ cô nương đã ra tay tương cứu, dám hỏi cô nương—" Ngươi vừa mở miệng dò hỏi, "tỳ nữ" liền đưa tay giật phăng búi tóc giả trên đầu xuống, rồi lấy tay áo quệt loạn xạ một lượt lớp phấn son trên mặt. Son phấn bị bôi nhòe nhoẹt tèm lem, để lộ ra bên dưới một gương mặt quen thuộc không thể quen thuộc hơn — mày kiếm mắt sao, môi mỏng hơi nhếch, khóe miệng treo nụ cười đáng ăn đòn đến tột đỉnh. Lọn tóc đỏ đặc trưng trước trán bật tung ra từ dưới mái tóc giả, đôi tai sói màu xám cũng dựng thẳng lên từ kẽ tóc, khẽ rung rinh nhàn nhã dưới ánh trăng. Hô Diên Hiển. Đại sư huynh Phái Thiên Sơn. Đầu óc ngươi trống rỗng trong giây lát.|沙漠|21:02|呼延显:微笑|none

"A Di Đà Phật," Hô Diên Hiển chắp hai tay trước ngực, vẻ mặt đầy từ bi, giọng điệu ung dung cứ như đang thưởng trà trong thiền phòng chứ chẳng phải vừa thoát ra từ vòng vây truy binh: "'Nhất thiết chúng sinh, tòng vô thủy lai, chủng chủng điên đảo.' Hai vị thí chủ vừa rồi điên đảo đặc sắc vô cùng, tiểu tăng đứng bên cạnh quan sát, thu hoạch không nhỏ." Hắn nói xong còn ra vẻ nghiêm túc gật gù, đôi mắt màu hổ phách cong thành hai vầng trăng khuyết, đuôi sói màu xám sau lưng vẫy thong thả nhịp nhàng, điệu bộ nhàn tản như đang đi dạo. Ngươi để ý thấy chiếc váy tỳ nữ trên người hắn đã bị xé toạc mấy đường, để lộ ra bộ tăng bào màu đen bên trong, nhưng hắn chẳng hề để tâm, thậm chí còn đưa tay chỉnh lại cổ áo — chỉnh cổ của chiếc váy tỳ nữ chứ không phải tăng bào.|沙漠|21:04|呼延显:微笑|none

"Ngươi—!" Phản ứng của Tiền Đường Quân nhanh hơn ngươi gấp bội, vung ngay thanh đại phủ "Khai Sơn" chém thẳng về phía Hô Diên Hiển. Hô Diên Hiển nghiêng mình né tránh, động tác trôi chảy tựa mây trôi nước chảy, gấu váy tỳ nữ bị gió búa xé rách một đường; hắn cúi xuống liếc nhìn một cái, tặc lưỡi: "Chiếc váy này là tiểu tăng mượn ở phòng may vá phủ Tham tướng đấy, vải lụa tơ tằm xịn, tiếc thật." "Tiếc cái đầu ngươi!" Tiền Đường Quân đuổi theo bồi thêm một búa nữa, "Ngươi ở trong phủ Tham tướng suốt từ đầu tới cuối đúng không! Trơ mắt nhìn bọn ta suýt bị chém thành thịt băm mà ngươi cứ nấp bên cạnh xem kịch đúng không!"|沙漠|21:06|钱塘君:生气;呼延显:微笑|none

Hô Diên Hiển lùi liên tiếp ba bước, chẳng chút hoảng loạn móc từ trong lòng ra một chuỗi tràng hạt, lần một hạt rồi cười nói: "Tiền Đường sư muội nói thế là sai rồi. 《Kim Cang Kinh》 có câu: 'Phàm sở hữu tướng, giai thị hư vọng.' Tiểu tăng đâu phải đang xem kịch — tiểu tăng đang quán tướng. Quán xem hai vị thí chủ giữa nghịch cảnh ứng biến ra sao, trong tuyệt cảnh phá cục thế nào, đây là tu hành, không phải xem kịch." Hắn lần thêm hạt thứ hai, bổ sung: "Hơn nữa tiểu tăng quán rất chăm chú, chẳng hề lơ đãng chút nào. Nhất là chiêu lấy một nụ hôn đẩy lui cường địch của sư muội, nhân duyên thù thắng, công đức vô lượng." Tiền Đường Quân tức đến mức sừng rồng đỏ rực, lại vung thêm một búa nữa. Hô Diên Hiển nhẹ nhàng nhảy vọt lên một tảng đá lớn, nhìn xuống từ trên cao, đuôi sói sau lưng đung đưa thong dong: "Sư muội bớt giận, sân tâm đứng đầu tam độc, hại thân hại thần—" "Ngươi còn tụng kinh nữa là ta nhét cái đuôi sói của ngươi vào mồm ngươi đấy!"|沙漠|21:08|钱塘君:生气;呼延显:微笑|none

"Tiểu tăng nói câu nào cũng là lời thật cả," Hô Diên Hiển từ trên tảng đá nhảy xuống, chắp hai tay sau lưng, bước đi khoan thai, dáng vẻ nhàn nhã tựa đang dạo chơi nơi Hậu Sơn: "Nguyên văn lời sư phụ ta là: 'Minh ám song tuyến, hỗ vi ỷ giác.' Hai người các ngươi khuấy động phong vân ngoài sáng, tiểu tăng tiếp ứng dẫn đường trong tối. Vạn nhất xảy ra sơ suất — sự thật chứng minh quả thực đã xảy ra sơ suất — tiểu tăng chính là cọng rơm cứu mạng cuối cùng." Hắn ngừng lại đôi chút, trong đôi mắt màu hổ phách lóe lên tia sáng nghiêm túc: "Huyệt đạo của đám truy binh kia là do tiểu tăng điểm. Vị trí mật đạo là do tiểu tăng dẫn các ngươi tìm thấy. Ám hiệu bên chỗ chưởng quỹ thọt chân cũng là do tiểu tăng khớp trước cả rồi." Hắn giang rộng hai tay, vẻ mặt vô tội hết sức: "Tiểu tăng vẫn luôn âm thầm bảo vệ hai vị đấy chứ, chỉ tại hai vị bị đuổi hăng say quá nên không để ý thôi."|沙漠|21:10|呼延显:微笑;钱塘君:生气|none

Lưỡi búa của Tiền Đường Quân khựng lại giữa không trung, lồng ngực phập phồng dữ dội. Nàng hiển nhiên biết Hô Diên Hiển nói toàn sự thật — nếu không có hắn điểm huyệt giải vây và dẫn đường vào mật đạo, e là nàng và ngươi lúc này đã bị treo trước cổng phủ Tham tướng bêu đầu thị chúng rồi. Nhưng biết là một chuyện, chấp nhận hay không lại là chuyện khác. "Thế sao ngươi không nói sớm hả!" Nàng nghiến răng ken két, "Báo hại bổn long lo sợ hãi hùng—" "《Duy Ma Cật Kinh》 có viết: 'Bất tận hữu vi, bất trụ vô vi.'" Hô Diên Hiển chèn vào đúng lúc, "Tiểu tăng mà để lộ thân phận từ trước thì vở kịch này còn diễn sao nổi nữa. Sư muội thử nghĩ xem, giả sử muội biết trước tiểu tăng đang tiếp ứng trong tối, liệu muội có liều mạng đến thế không? Liệu muội có—" Khóe miệng hắn khẽ nhếch lên, đôi tai sói dựng thẳng hướng về phía trước: "—liệu muội có bất chấp thân mình để bảo vệ vị sư đệ này của chúng ta đến thế không?"|沙漠|21:12|呼延显:微笑;钱塘君:不满|none

"Ngươi—!" Tiền Đường Quân thẹn quá hóa giận ném phăng thanh đại phủ tới. Hô Diên Hiển nghiêng mình né gọn, thanh đại phủ chém đứt ngang một thân cây khô to bằng miệng bát phía sau lưng hắn, cây đổ rầm xuống đất, bụi cát bốc lên mù mịt. Hắn đứng giữa làn bụi cát, tăng bào — không đúng, chiếc váy tỳ nữ — bay phần phật trong gió đêm, nụ cười trên mặt vẫn bất động như bàn thạch: "Sư muội, sân tâm—" "Còn nhắc chữ sân tâm nữa ta nhổ luôn cả đôi tai sói của ngươi!"|沙漠|21:14|钱塘君:生气;呼延显:微笑|none

Ngươi nhân lúc Tiền Đường Quân truy sát Hô Diên Hiển, ném ngay câu hỏi vẫn luôn thắc mắc từ nãy tới giờ: "Đại sư huynh, rốt cuộc huynh trà trộn vào phủ Tham tướng bằng cách nào thế?" Hô Diên Hiển dừng bước, chỉnh lại chiếc váy tỳ nữ rách bươm trên người, vẻ mặt đương nhiên hết sức: "Tiểu tăng mang gương mặt này, trang điểm sơ qua, thay bộ y phục rồi đứng vào đó, ai mà nhận ra nổi?" Ngươi nhìn kỹ dung mạo vốn đã tuấn mỹ như nữ tử của hắn, khoác nữ trang lên quả thực chẳng hề lạc quẻ chút nào. Ngươi bất giác rùng mình một cái. Tiền Đường Quân cũng rùng mình một cái. "Dâm tăng biến thái, ngươi đáng bị đày xuống địa ngục rút lưỡi." Tiền Đường Quân buông lời nhận xét. "A Di Đà Phật," Hô Diên Hiển chắp tay thi lễ, "'Dĩ phương tiện lực, vị ngũ tỳ khưu thuyết.' Tiểu tăng chẳng qua dùng phương tiện pháp môn thị hiện nữ tướng, độ hóa chúng sinh—" "Độ hóa cái con khỉ! Ngươi chỉ thích cảm giác mặc đồ nữ thôi thì có!" "Sư muội nói vậy oan cho tiểu tăng quá rồi," hắn làm ra vẻ ấm ức, nhưng đuôi sói lại vẫy tít hơn nữa, "tiểu tăng mặc nữ trang thuần túy vì nhiệm vụ thôi. Tất nhiên..." Hắn cúi đầu ngắm nghía bản thân, ra vẻ suy tư bổ sung thêm một câu: "Chất vải này mặc cũng thoải mái thật đấy."|沙漠|21:17|呼延显:微笑;钱塘君:生气|none

Tiền Đường Quân lại ném thêm một hòn đá nữa. Lần này trúng ngay bả vai hắn. Hô Diên Hiển xuýt xoa xoa bả vai, nhưng nụ cười trên mặt vẫn chẳng hề lay chuyển. Hắn rút từ trong lòng ra một cuộn giấy da dê — không phải bản tình báo sơ sài do chưởng quỹ tiệm tạp hóa đưa, mà là một xấp dày cộp, chi chít chữ tiểu khải nhỏ như đầu ruồi. "Nói chuyện chính sự đi," giọng điệu hắn đột ngột đổi khác, tia sáng bất cần đời trong đôi mắt màu hổ phách thu liễm lại đôi phần, thay vào đó là vẻ nghiêm túc hiếm thấy trên gương mặt hắn: "Tiểu tăng ẩn nấp trong phủ Tham tướng suốt nửa tháng, toàn bộ tình báo đều ở đây cả. Bố trí binh lực ngụy quân, tuyến đường điều chuyển lương thảo, danh sách tướng lĩnh các doanh, lịch tuần tra đổi gác — đầy đủ không sót thứ gì." Hắn ngừng lại một nhịp, rồi rút thêm từ trong tay áo ra một phong thư, sáp niêm phong trên bì thư đã được bóc ra cẩn thận rồi niêm lại như cũ: "Còn cái này nữa — mật thư qua lại giữa Mã Trọng Uy và Cầm Sinh Quân Tây Hạ. Bọn chúng định trước khi vào thu sẽ liên thủ tấn công phòng tuyến phía nam của Quy Nghĩa Quân."|沙漠|21:20|呼延显:微笑;钱塘君:不满|none

Ngươi và Tiền Đường Quân nhìn nhau một cái, đều thấy rõ vẻ ngưng trọng trong mắt đối phương. Sức nặng của tập tình báo này vượt xa dự liệu ban đầu của hai người — nếu thứ các ngươi thu thập được chỉ là những mảnh ghép rời rạc, thì thứ trong tay Hô Diên Hiển chính là bức tranh ghép hoàn chỉnh. Tiền Đường Quân đón lấy xấp da dê lật xem qua, đồng tử dọc đỏ rực càng xem càng sáng, cuối cùng ngẩng đầu nhìn Hô Diên Hiển, miệng mấp máy dường như định nói gì đó — đại khái là mấy câu kiểu "làm khá lắm" — nhưng rốt cuộc chỉ hừ nhẹ một tiếng, nhét xấp da dê vào trong lòng. "Cũng tạm được." Nàng đáp. Hô Diên Hiển mỉm cười, lần một hạt tràng hạt: "Một tiếng 'cũng tạm được' của sư muội chính là lời tán thưởng lớn nhất đối với tiểu tăng rồi." "Khéo mồm khéo miệng." Tiền Đường Quân ngoảnh mặt đi, nhưng tần suất vẫy của đuôi rồng rõ ràng chậm hẳn lại — đây là dấu hiệu tâm trạng nàng đã khá hơn.|沙漠|21:23|钱塘君:不满;呼延显:微笑|none

Hô Diên Hiển đeo lại chuỗi tràng hạt lên cổ, vươn vai giãn cốt, lớp tăng bào bên dưới chiếc váy tỳ nữ theo động tác mà lộ ra một đoạn. Hắn ngẩng đầu ngắm bầu trời đầy sao, đôi tai sói khẽ rung rinh trong gió đêm, giọng điệu lại quay về vẻ nhẹ nhàng bất cần đời: "Xong xuôi cả rồi, chuyện chính sự bàn xong thì lên đường thôi. Tiểu tăng ở trong phủ Tham tướng ăn chay suốt nửa tháng trời — đám người kia đến cơm chay cũng nấu chẳng ra hồn, đậu phụ cứng đến mức ném chết người được — giờ đói đến mức bụng dán vào lưng rồi. Về tới nơi, tiểu tăng phải xuống Hỏa Phòng ăn liền ba bát mì, không, năm bát." Vừa nói hắn vừa sải bước đi trước dẫn đầu, bóng lưng dưới ánh trăng kéo dài thành một vệt thon thả. Chiếc đuôi sói màu xám vẫy qua vẫy lại, nhịp điệu khoan khoái như đang đánh nhịp. Đi được mấy bước, hắn chẳng buồn ngoái đầu lại mà bồi thêm một câu: "À phải, sư muội — tiểu tăng xin thề, chuyện tối nay tuyệt đối không hé răng với bất kỳ ai trong môn phái đâu." Hắn ngập ngừng một chút, tai sói khẽ xoay chuyển: "Đặc biệt là tuyệt đối không nói cho Động Đình Quân sư thúc biết."|沙漠|21:26|呼延显:微笑|none

"Ngươi mà dám mách tỷ tỷ ta," giọng Tiền Đường Quân vang lên từ phía sau, nghiến răng nghiến lợi đầy sát khí, "bổn long sẽ nhổ trụi cái đuôi sói của ngươi xuống làm chổi lông gà, xâu chuỗi tràng hạt của ngươi thành lắc chân, rồi treo cái váy rách kia của ngươi ngay trước Sơn Môn thị chúng—" "Thiện tai thiện tai," giọng Hô Diên Hiển bay ngược lại, vẫn giữ nguyên cái điệu bộ cười cợt nhởn nhơ kia: "Trí tưởng tượng của sư muội vẫn phong phú như thuở nào. Cơ mà tiểu tăng có một thắc mắc nho nhỏ—" Hắn quay đầu lại, đôi mắt màu hổ phách lấp lánh dưới ánh trăng, mang theo một tia hiếu kỳ chân thành: "Vừa rồi sư muội bảo nụ hôn ấy là 'kế sách ứng biến', đúng chứ?" "Đương nhiên là kế sách ứng biến!" "Vậy tại sao sư muội lại bận tâm đến thế việc tiểu tăng có kể cho người khác biết hay không?" Hắn hơi nghiêng đầu, đôi tai sói dựng thẳng về phía trước: "Nếu thực sự chỉ là kế sách ứng biến, nói ra ngoài thì có hề chi? 《Trung Luận》 viết: 'Nhân duyên sở sinh pháp, ngã thuyết tức thị không.' Đã là không, hà tất phải chấp trước?"|沙漠|21:28|呼延显:微笑;钱塘君:生气|none

Im lặng. Một khoảng lặng kéo dài. Ngươi nghe thấy tiếng thở của Tiền Đường Quân trở nên nặng nề, đuôi rồng phía sau cứng đờ trọn vẹn hai nhịp thở, rồi đột ngột bung xù lên với tốc độ ngươi chưa từng thấy bao giờ — "HÔ—DIÊN—HIỂN—!!!" Một tiếng gầm giận dữ tựa tiếng rồng ngâm xé toạc màn đêm, làm kinh động cả đàn chim đêm phương xa bay tán loạn. Hô Diên Hiển cười ha hả, co giò bỏ chạy thục mạng. Tiền Đường Quân xách đại phủ đuổi theo sát gót, mái tóc dài trắng bạc và đuôi rồng tung bay dưới ánh trăng, miệng chửi rủa không ngớt. Ngươi đứng yên tại chỗ, nhìn hai con người kia rượt đuổi nhau quanh những gốc cây khô và tảng đá giữa hoang mạc — một kẻ cười ngặt nghẽo, một kẻ tức đến bốc khói bảy khiếu — ánh trăng kéo dài bóng họ thật dài, tựa như một vở rối bóng vừa hoang đường vừa náo nhiệt. Ngươi thầm nghĩ: "Vậy rốt cuộc hắn có nói với Động Đình Quân không? Còn nữa — câu hỏi cuối cùng của hắn... sao Tiền Đường Quân lại chẳng trả lời nổi thế nhỉ?" Những thắc mắc ấy ngươi quyết định chôn chặt tận đáy bụng, mãi mãi không bao giờ hỏi thành lời. Có những chuyện không hỏi sẽ an toàn hơn nhiều. Nhất là khi câu hỏi đó liên quan tới một cô nương sức mạnh kinh người đang lăm lăm thanh đại phủ trên tay.|沙漠|21:30|钱塘君:生气;呼延显:微笑|none
</MAIN_TEXT>

<SUMMARY>
Nữ tỳ thần bí gỡ bỏ lớp ngụy trang, để lộ chân diện mục của Đại sư huynh Phái Thiên Sơn Hô Diên Hiển — hắn phụng mệnh Phá Trận Tử sớm lẻn vào phủ Tham tướng làm nội ứng, nam cải nữ trang trà trộn vào đội ngũ tỳ nữ suốt nửa tháng, thu thập được lượng tình báo tường tận vượt xa mong đợi, bao gồm bố trí binh lực ngụy quân, tuyến đường lương thảo, thậm chí cả mật thư câu kết chuẩn bị liên hợp tấn công của Mã Trọng Uy và Cầm Sinh Quân Tây Hạ. Hô Diên Hiển suốt chặng đường dùng kinh Phật ngụy biện đối phó màn truy sát của Tiền Đường Quân, từ câu "Phàm sở hữu tướng giai thị hư vọng" trong 《Kim Cang Kinh》 tới "Nhân duyên sở sinh pháp ngã thuyết tức thị không" trong 《Trung Luận》, chọc Tiền Đường Quân tức muốn nổ phổi. Câu hỏi chí mạng cuối cùng của hắn — "Nếu thực sự chỉ là kế sách ứng biến, nói ra thì có hề chi" — khiến Tiền Đường Quân hoàn toàn câm nín, nổi trận lôi đình đuổi chém khắp hoang mạc.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Hô Diên Hiển lộ rõ thân phận, dùng kinh Phật ngụy biện ung dung đối phó cơn thịnh nộ truy sát của Tiền Đường Quân, đồng thời giao nộp lượng tình báo cực kỳ trọng yếu. Câu hỏi chí mạng cuối cùng hắn ném ra từ 《Trung Luận》 khiến Tiền Đường Quân hoàn toàn phá phòng tuyến — nếu nụ hôn ấy thực sự chỉ là kế sách ứng biến, sao phải bận tâm người khác có biết hay không?",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "21:30",
    "用户": {
        "位置变动": "山道"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "山道"
        },
        "呼延显": {
            "好感变化": "上升",
            "位置变动": "山道"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.75,
        "判定依据": "Hô Diên Hiển lộ thân phận, dùng kinh Phật ngụy biện ứng phó cơn giận dữ"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Đoạn 6: Nguyệt hạ quy đồ · Đối thoại mập mờ · Trở về Thiên Sơn ====================
    {
        id: "QTJ_SpyStoryline_6",
        name: "Sa Châu Điệp Ảnh · Nguyệt Hạ Quy Đồ",
        priority: 784,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_SpyStoryline_5' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Náo loạn đủ rồi, ba người bước lên đường trở về. Hô Diên Hiển cực kỳ biết điều mà đi tuốt đằng trước "dò đường", tức là đi cách hẳn hai mươi trượng, chừa lại không gian riêng tư cho ngươi và Tiền Đường Quân. Tiền Đường Quân bước đi bên cạnh ngươi, mái tóc dài trắng bạc bị gió đêm thổi bay phần phật, đuôi rồng phía sau đung đưa chậm rãi, ngoan ngoãn hơn hẳn lúc vừa truy sát Hô Diên Hiển. Hai người đi một quãng đường, chẳng ai nói tiếng nào. Trong không khí chỉ có tiếng ủng giẫm lên nền cát sột soạt, và tiếng sói hú vọng lại từ phương xa.|沙漠|21:40|钱塘君:平静;呼延显:微笑|none

Tiền Đường Quân rốt cuộc không nhịn được mở lời trước — nàng bắt đầu truy vấn biểu hiện của ngươi trên bàn tiệc. "Này này này, ta thấy cả rồi nhé," nàng dùng khuỷu tay huých vào hông ngươi, cười hì hì ghé sát lại, đồng tử dọc đỏ rực cong thành hai vầng trăng khuyết, "lúc Mã tiểu thư kia liếc mắt đưa tình với ngươi, trong lòng ngươi sướng rơn đúng không? Hửm? Có phải đang cười thầm không?" Ngươi vội vàng xua tay: "Làm gì có! Lúc đó trong đầu ta chỉ toàn nghĩ xem làm sao thoát thân, đâu còn tâm trí để ý chuyện đó—" "Lừa ma chắc!" Nàng đấm một cái lên vai ngươi, lực đạo chẳng nhẹ chẳng nặng, "Mã tiểu thư nhà người ta hoa nhường nguyệt thẹn, lại còn là độc nữ của Tham tướng, đi ở rể sang đó ăn sung mặc sướng, ngươi dám bảo mình không động lòng chút nào?" "Ta mà động lòng thật thì giờ này đã chẳng đứng đây hóng gió lạnh với ngươi rồi, giờ phải đang ở trong động phòng phủ Tham tướng—" Ngươi chưa dứt lời, sau gáy đã ăn ngay một cái bạt tai.|沙漠|22:00|钱塘君:不满|none

"Á! Sao lại đánh người thế?" Ngươi xoa sau gáy phản đối. Tiền Đường Quân chống nạnh, đuôi rồng phía sau quất đen đét: "Ngươi thử nhắc lại chữ động phòng một lần nữa xem! Bổn long một búa bổ ngươi làm đôi! Nửa trên tặng cho Mã tiểu thư, nửa dưới bổn long giữ lại!" Ngươi thầm nghĩ: "Tại sao cứ nhất định phải giữ lại nửa dưới của ta cơ chứ?" Nhưng vì an nguy tính mạng bản thân, ngươi biết điều nuốt lời vào bụng, đổi ngay sang chủ đề khác: "Nói đi cũng phải nói lại — màn vừa rồi của ngươi trên bàn tiệc hôm nay, rốt cuộc là có ý gì thế?" Ngươi cố giữ giọng điệu nghe như đang nói chuyện thời tiết, chứ không phải đang truy hỏi một vấn đề khiến tim mình đập thình thịch: "Trước mặt Mã Trọng Uy và cả sảnh tân khách, ngươi bảo ta là vị hôn phu của ngươi, rồi còn—" Ngươi ngập ngừng một chút, phát hiện mình chẳng thốt nổi mấy chữ "hôn ta", đành khua tay ra hiệu qua loa, "—rồi còn làm thế kia. Chuyện đó tính sao đây?" Tiền Đường Quân chẳng những không ngượng ngùng, trái lại còn ghé sát vào, cười hì hì vỗ vai ngươi, vẻ mặt đầy kiểu "ngươi làm quá lên thế làm gì": "Sao nào? Không bằng lòng à? Bao nhiêu người muốn được bổn long hôn một cái còn chẳng có phúc ấy đâu nhé! Ngươi cứ coi như bị chó cắn một miếng đi!" "Chó á?" "À nhầm — rồng! Bị rồng cắn một miếng! Tóm lại là ngươi hời to rồi! Không được phép phàn nàn!"|沙漠|22:10|钱塘君:得意|none

Ngươi bị da mặt dày của Tiền Đường Quân chặn họng đến cứng lời, nàng lại chợt lên tiếng, nhưng giọng nói nhẹ hơn vừa nãy mấy phần, tựa như thuận miệng buột ra một câu vô tình: "Này, ngươi bảo — hai đứa mình có tính là cặp cộng sự ăn ý nhất toàn Phái Thiên Sơn không?" Ngươi ngẫm nghĩ rồi nghiêm túc đáp: "Trước hôm nay có lẽ ta còn hơi do dự một chút. Nhưng hôm nay — ngươi đỡ giùm ta hai đao, ta đoạn hậu giúp ngươi một lần, ngươi bổ bàn tiệc phủ Tham tướng làm đôi, ta dụ truy binh vào ngõ cụt — ta thấy, khắp Phái Thiên Sơn này chẳng tìm ra được đôi thứ hai phối hợp ăn ý hơn chúng ta đâu." Đuôi rồng của Tiền Đường Quân khẽ đung đưa, biên độ lớn hơn vừa nãy đôi chút. "Thế sau này có nhiệm vụ gì, đều phải dắt theo bổn long đấy." Giọng điệu nàng bình thản như đang nói một chuyện hiển nhiên vậy.|沙漠|22:30|钱塘君:微笑|none

"Không được phép bắt cặp với người khác." Nàng bổ sung. "Nhất là nữ." Ngươi nghiêng đầu nhìn nàng: "Sao lại không được bắt cặp với nữ? Bắt cặp với Thi Diên Niên vào Tàng Kinh Các sắp xếp sách vở cũng không được? Bắt cặp với An Mộ xuống Hỏa Phòng phụ bếp cũng không được?" "Không được!" Tiền Đường Quân chém đinh chặt sắt, "Thi Diên Niên cái con mọt sách đó sẽ lôi ngươi vào Tàng Kinh Các không chui ra nổi, An Mộ cái cô đầu bếp nhỏ kia sẽ lén nấu món riêng cho ngươi ăn — tóm lại đều không được! Ngươi là cộng sự của bổn long, của riêng bổn long!" Nàng vỗ ngực bồm bộp, đồng tử dọc đỏ rực rực sáng dưới ánh trăng đến chói mắt. Ngươi giơ hai tay lên làm bộ đầu hàng: "Được được được, của ngươi của ngươi, tất cả đều là của ngươi. Thế nhỡ Phá Trận Tử sư bá phân công ta bắt cặp với người khác thì sao?" "Thì bổn long đi tìm sư bá nói lý! Sư bá mà không đồng ý, bổn long thắt nơ cái đuôi vượn của ông ấy luôn!" Phía trước cách hai mươi trượng vọng lại tiếng cười nén nhịn của Hô Diên Hiển, hẳn là hắn đang tưởng tượng cảnh đuôi vượn của Phá Trận Tử bị thắt nơ.|沙漠|23:00|钱塘君:得意;呼延显:微笑|none

"Huống chi, người khác làm sao đáng tin bằng bổn long được!" Tiền Đường Quân vỗ ngực, đuôi rồng phía sau vung lên một vòng cung tuyệt đẹp, "Ngươi nhìn hôm nay xem, nếu không nhờ bổn long cơ trí, giờ này ngươi đã thành con rể ở rể Mã gia rồi! Vả lại—" Nàng ngừng lại một nhịp, biên độ lắc lư của đuôi rồng lớn hơn đôi chút, "ngươi đang là 'vị hôn phu' của bổn long đấy nhé! Chưa thành thân mà đã dám ra ngoài trêu hoa ghẹo nguyệt, coi chừng ta thiến ngươi đấy!" Nàng nói xong tự mình bật cười trước, tiếng cười vang vọng khắp hoang mạc trống trải, làm kinh động một bầy chim đêm phương xa. Ngươi bó tay toàn tập trước tên bạn xấu vô tư lự lại mặt dày vô sỉ này, chỉ đành xin tha: "Thôi thôi, ngươi tha cho ta đi, lúc thì đòi bổ ta làm đôi, lúc lại đòi thiến ta, ai mà dám làm 'vị hôn phu' của ngươi cơ chứ."|沙漠|00:00|钱塘君:大笑|none

Tiền Đường Quân nghiêng đầu nhìn ngươi một cái. Đôi đồng tử dọc đỏ rực lấp lánh dưới ánh trăng, tựa như hai viên hồng ngọc được mài giũa tinh xảo. Giọng điệu nàng nhẹ tênh như đang trò chuyện về thời tiết hôm nay: "Thế nhỡ đâu bổn long nói thật thì sao?" Nàng đứng ngay bên cạnh ngươi, mái tóc dài trắng bạc tung bay trong gió đêm, đuôi rồng phía sau khẽ khàng đung đưa. Ánh trăng phác họa đường nét gương mặt nàng; trên khuôn mặt diễm lệ ấy vương mấy phần ý cười, lại mang theo mấy phần cảm xúc mà ngươi không tài nào hiểu thấu — một thứ tâm tình sâu lắng hơn, dịu dàng hơn, cẩn trọng hơn. Ngươi nhìn chằm chằm nàng, nhất thời chẳng biết phải nói gì.|沙漠|02:00|钱塘君:微笑|none

Rồi Tiền Đường Quân bật cười ha hả. Tràng cười ấy tới vừa nhanh vừa mãnh liệt, tựa như cánh cổng xả lũ bị kéo toang, cuốn phăng bầu không khí vi diệu vừa rồi sạch sành sanh. Nàng đấm một quyền lên ngực ngươi: "Nhìn cái bản mặt ngươi kìa! Lại mắc lừa rồi! Oa ha ha ha!" Nàng cười đến ngả nghiêng: "Bổn long biết ngay là ngươi sẽ ngây ra mà! Con người ngươi đúng là dễ lừa chết đi được!" Phía trước vọng lại tiếng Hô Diên Hiển: "Này — hai người lề mề cái gì thế! Không đi nữa là trước bình minh không tới kịp dịch trạm đâu!" "Tới đây tới đây!" Tiền Đường Quân sải bước tiến về phía trước, bước chân nhẹ nhõm như đang khiêu vũ. Ngươi bước theo nhịp chân nàng, ba người suốt dọc đường cười đùa trêu chọc, bước lên con đường trở về Phái Thiên Sơn. Nơi tận cùng hoang mạc, chân trời phương đông đã hửng lên một vệt sáng trắng bạc.|沙漠|05:00|钱塘君:大笑;呼延显:微笑|none
</MAIN_TEXT>

<SUMMARY>
Ba người bước lên đường trở về. Hô Diên Hiển biết điều đi tuốt phía trước "dò đường", Tiền Đường Quân truy hỏi xem nhân vật chính có động lòng trước Mã Ngọc Nương không, lại lấy lý do "bị rồng cắn một miếng" để lấp liếm chuyện cưỡng hôn, yêu cầu sau này mọi nhiệm vụ đều phải dẫn nàng theo, cấm bắt cặp với nữ đệ tử khác. Lúc nhìn nhau dưới trăng nàng chợt buông câu hỏi "nhỡ đâu bổn long nói thật thì sao", đợi nhân vật chính sững người lại cười lớn bảo chỉ là nói đùa.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Nhiệm vụ Sa Châu Điệp Ảnh hoàn thành mỹ mãn. Trên đường về dưới trăng, ngươi và Tiền Đường Quân trải qua một đoạn đối thoại đầy vi diệu; đuôi rồng của nàng quấn lấy cổ tay ngươi, và ngươi chẳng hề giãy ra. Trở về Phái Thiên Sơn, mọi thứ dường như trở lại như xưa — nhưng dường như cũng có điều gì đó đã khác.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Kết thúc",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "05:00",
    "用户": {
        "位置变动": "沙漠"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "大幅上升",
            "位置变动": "沙漠"
        },
        "呼延显": {
            "好感变化": "上升",
            "位置变动": "沙漠"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.80,
        "判定依据": "Đường về dưới trăng, sự mập mờ của câu nói nhỡ bổn long nói thật"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Đoạn 7 (Phiên ngoại): Trở về Thiên Sơn · Giao thoa tuyến Linh Tuyết Phi ====================
    {
        id: "QTJ_SpyStoryline_7",
        name: "Sa Châu Điệp Ảnh · Quy Lai",
        priority: 783,
        conditions: {
            currentSpecialEvent: { equals: 'QTJ_SpyStoryline_6' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'nvdizi' },
            "playerStats.声望": { add: 10 }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Lặn lội suốt mấy ngày trời, cuối cùng các ngươi cũng bình an đặt chân tới chân núi phía nam Thiên Sơn; vượt qua sống núi cuối cùng bị gió tuyết gọt mòn, trông thấy từ xa tấm bia đá xanh sứt mẻ nơi cửa cốc khắc hai chữ "Quy Nghĩa", ngươi suýt chút nữa thì mềm nhũn hai chân khuỵu thẳng xuống đất. Đó là cảm giác của kẻ lãng tử dạo một vòng trước Quỷ Môn Quan, rốt cuộc cũng sờ tới được ngưỡng cửa nhà mình.|山道|14:00|none|none

Băng qua Ngoại Bảo, bước vào Sơn Môn, theo lệ thường phải tới Nghị Sự Sảnh báo cáo thu hoạch chuyến đi trước; ngươi vừa bước qua ngưỡng cửa liền phát hiện bốn vị Trưởng lão hiếm hoi có mặt đông đủ cả. Phá Trận Tử ngồi chễm chệ thẳng lên chiếc bàn vuông bày sa bàn diễn tập, trong tay còn nắm mấy quân cờ đại diện cho bố trí binh lực, dáng vẻ trầm tư; trên chiếc ghế cao bên phải ngồi ngay ngắn là Động Đình Quân, bà cố ý lót thêm hai lớp đệm vải dày để với tới mặt bàn, thần sắc trang nghiêm; lọt thỏm trong chiếc ghế thái sư bên trái là Huyền Thiên Thanh, vị Kỳ Hoàng Trưởng lão này quấn chiếc áo choàng dày sụ, ôm lò sưởi tay, thỉnh thoảng khẽ ho một hai tiếng. Còn nơi góc tối khuất nhất trong Nghị Sự Sảnh, tựa vào cột chính là vị sư phụ trông cứ như bị bắt cóc ép tới đây của ngươi. Linh Tuyết Phi khoanh hai tay trước ngực dựa vào cây cột, vạt áo choàng đen còn dính hai chấm bùn vàng chưa kịp phủi sạch, đôi tai thỏ màu đen ủ rũ rũ rượi xuống. Bà khép hờ đôi mắt, toàn thân tỏa ra một luồng khí tức cực kỳ mất kiên nhẫn kiểu "mau cho xong việc để ta còn về trồng ruộng".|议事厅|14:30|破阵子:平静;苓雪妃:平静|none

Ngươi bước lên hồi báo. Động Đình Quân rút cây bút lông từ trong tay áo nhỏ nhắn ra, bắt đầu tra hỏi từng li từng tí, từ binh lực, đổi gác cho tới tuyến lương thảo, nghiêm cẩn chẳng khác nào một viên chưởng quỹ tính sổ. Hô Diên Hiển cười hì hì đứng bên cạnh hùa theo đỡ lời cho ngươi, đem tình cảnh thảm hại bị truy đuổi như chó mất nhà của các ngươi thổi phồng thành "chiến lược kìm chân địch". Khi ngươi kể tới khoảnh khắc bị lưỡi loan đao của võ sĩ Đảng Hạng sượt qua cổ họng, mí mắt Linh Tuyết Phi ở góc phòng giật mạnh một cái. Lúc ngươi kể tới đoạn bị vệ binh vây khốn, đường lui bị cắt đứt, tấm lưng tựa vào cây cột của bà lặng lẽ căng cứng lại. Tất cả những biến hóa ấy tinh vi tựa tuyết rơi không tiếng động; ngoài ngươi ra, chỉ có Huyền Thiên Thanh đang ung dung nhấp trà dường như nhận ra điều gì đó, đôi mắt màu xám nhạt liếc nhẹ về phía cây cột. Hồi báo xong xuôi, Phá Trận Tử vỗ đùi cái bốp, đuôi vượn khoái trá vểnh lên: "Khá lắm tiểu tử, mạng đủ cứng! Tình báo ghi lại cả rồi, chuyện phòng vụ để mai tính tiếp, giải tán hết đi! Thiên Thanh, huynh kiếm cho tiểu tử này ít Kim Sang Dược..."|议事厅|15:00|破阵子:大笑;苓雪妃:严肃|none

"Không cần." Hai chữ lạnh băng ném thẳng xuống đất. Mọi người còn chưa kịp hoàn hồn, Linh Tuyết Phi nơi góc phòng đã sải bước thẳng tới, túm chặt lấy cổ tay ngươi. Ngón tay Linh Tuyết Phi lạnh như tảng băng, nhưng lực nắm lại tựa gọng kìm sắt; ngươi ngay cả một tiếng "cáo lui" cũng chẳng kịp hô, đã bị bà lôi tuột ra khỏi Nghị Sự Sảnh, kéo một mạch thẳng về phòng của bà; bà trở tay đóng sầm cửa lại, ấn phịch ngươi ngồi xuống chiếc đôn tròn. Chẳng có lời hỏi han ân cần nào, bà sầm mặt lục trong tủ ra đủ thứ bình bình lọ lọ, vươn tay giật phăng dải vải cũ bẩn thỉu quấn quanh cổ ngươi. Khi kéo tung dải vải ra, nhìn thấy vết đao da thịt lật ngược suýt chút nữa cắt đứt mạch máu nơi cổ, động tác của bà chợt khựng lại.|女弟子房|15:30|苓雪妃:严肃|none

Trong phòng tĩnh lặng như tờ. Ngươi thậm chí còn nghe thấy tiếng gió ngoài cửa sổ thổi qua cành cây khô. Đôi mắt đỏ thẫm của Linh Tuyết Phi nhìn chằm chằm vào vết thương ấy, nơi đáy mắt có thứ cảm xúc mãnh liệt nào đó đang cuộn trào, nhưng sau cùng, bà chỉ mím chặt đôi môi, chẳng nói chẳng rằng cúi đầu giúp ngươi lau rửa, bôi thuốc. Rượu thuốc xót đến mức ngươi hít khí lạnh liên hồi; động tác ngày thường của bà vốn thô bạo lắm, hôm nay lại bất ngờ nương nhẹ lực tay, đầu ngón tay thỉnh thoảng chạm qua bên cổ ngươi khẽ run run. Băng bó xong xuôi, bà ném dải vải thấm máu vào chậu đồng, xoay người lại, khoanh tay trước ngực, từ trên cao lạnh lùng nhìn xuống thẩm vấn ngươi.|女弟子房|15:40|苓雪妃:严肃|none

"Lúc tên võ sĩ Đảng Hạng kia ra đao, cách ứng phó của ngươi sai ở chỗ nào?" "Khi bị vây khốn, tại sao hơi thở tán loạn, bộ pháp cũng chẳng thành chương pháp?" "Kiếm pháp của ngươi, ngoài việc nát bét như một bãi bùn nhão, còn có điểm nào đáng khen không?" Chẳng có lấy một câu quan tâm, từng chữ từng câu đều tựa băng đao có gai, đâm thẳng vào nửa cái mạng ngươi suýt đánh rơi trong thực chiến. Ngươi ngoan ngoãn kiểm điểm lại từng bước, chỗ nào không đáp nổi chỉ biết cười gượng. Bà nghe xong, vẻ sắc lạnh trong mắt dần tan đi, hóa thành một tiếng thở dài cực khẽ. "Ngươi còn mạng trở về được là nhờ vận may." Bà xoay lưng lại không nhìn ngươi, "Nhưng vận may không phải lúc nào cũng cứu nổi cái thằng ngốc như ngươi đâu. Ngày mai tập thêm hai canh giờ, vi sư đích thân dạy ngươi cách phá giải loan đao của Cầm Sinh Quân." Ngươi sững sờ tại chỗ. Đệ nhất cao thủ Thiên Sơn lánh đời nhiều năm, hiếm hoi lắm mới chịu đích thân xuống sân mớm chiêu cho ngươi?|女弟子房|15:50|苓雪妃:严肃|none

Chưa đợi ngươi tạ ơn, bà đã bước tới bên bếp lò đất nung đỏ nhỏ ở gian trong, bưng ra một chiếc nồi đất nóng hổi. Vừa mở vung ra, một làn hương thịt và dược liệu nồng nàn xộc thẳng vào mũi. Những trái kỷ tử đỏ mọng căng tròn, xương ống dê hầm nhừ tủy béo, nước canh ninh đến sánh mịn trắng ngà như sữa. "Uống đi, còn nóng đấy." Bà đẩy bát canh tới trước mặt ngươi, dời ánh mắt đi chỗ khác, "Hao tổn nguyên khí thì bồi bổ vào. Để nguội rồi chỉ có nước bưng ra cho chó ăn thôi." Ngoài miệng cay nghiệt hết chỗ nói, nhưng độ lửa của nồi canh này, không ninh nhỏ lửa suốt ba bốn canh giờ tuyệt đối chẳng thể ra nổi. Rõ ràng bà đã tính chuẩn ngày ngươi trở về, sớm đã ngồi canh bên bếp lò ninh từ lâu rồi. Ngươi bưng bát lên, uống một ngụm canh nóng vào bụng, hơi ấm tức thì lan tỏa từ dạ dày, dễ chịu đến mức ngươi thở phào một hơi dài. Linh Tuyết Phi ngồi phía đối diện bàn, nâng chén trà nguội nhấp một ngụm, đôi tai thỏ rũ xuống khẽ giãn ra đôi chút.|女弟子房|16:00|苓雪妃:平静|none

Đúng ngay khoảnh khắc thầy trò hai người hiếm hoi có được chút tĩnh lặng ấm áp này, "Rầm" một tiếng, cửa phòng bị ai đó đạp tung ra. "Oa ha ha ha! Tìm ngươi nãy giờ!" Kèm theo tràng cười trương dương đặc trưng, Tiền Đường Quân ào vào như một cơn lốc. Đuôi rồng của nàng vung vẩy đen đét, đặt phịch mông chen thẳng lên chiếc đôn ngươi đang ngồi, quá nửa thân người gần như dính chặt vào ngươi, thò đầu dòm thẳng vào bát canh của ngươi: "Lén lút sau lưng bổn long ăn món gì ngon thế hả?" Chưa đợi ngươi che bát giữ phần, nàng đã chuyển mục tiêu, vươn một móng vuốt kéo banh cổ áo ngươi ra, hơi thở ấm nóng phả ngay bên cổ ngươi: "Chà chà, cho bổn long xem nào. Ái chà, băng bó đẹp hơn hẳn kiểu ngươi tự quấn đấy." Nàng vừa nói, chiếc đuôi rồng trắng bạc tự nhiên vòng qua chân đôn, quấn lấy bắp chân ngươi thân mật cọ cọ.|女弟子房|16:10|钱塘君:大笑;苓雪妃:平静|none

Đôi tai thỏ của Linh Tuyết Phi giật bắn lên. Bàn tay đang cầm chén trà của bà khựng lại giữa không trung, đôi mắt đỏ thẫm lạnh lẽo quét qua mấy ngón tay đang kéo cổ áo ngươi của Tiền Đường Quân, quét qua chiếc đuôi rồng đang quấn lấy bắp chân ngươi, rồi cuối cùng dán chặt vào hai bờ vai đang kề sát rạt của hai người. Nhiệt độ trong phòng tựa như tức thì tụt thẳng về giữa mùa đông giá rét. "Tiền Đường." Linh Tuyết Phi cất tiếng, giọng điệu chẳng hề lên xuống nhưng tỏa ra luồng hàn khí khiến người ta tê rần da đầu, "Đồ đệ cưng của ta vừa bò từ Quỷ Môn Quan về, khí huyết lưỡng khuy. Ngươi có thể đừng giống hệt lũ thổ phỉ mà ở đây sờ soạng cổ áo nó được không?" Đổi lại là kẻ khác, hẳn đã bị tiếng quát lạnh lẽo này dọa cho hồn xiêu phách lạc. Khổ nỗi Tiền Đường Quân lại là kẻ sinh ra đã chẳng biết hai chữ "da mặt" viết thế nào, chẳng những không buông tay mà còn lấn tới khoác chặt lấy cánh tay ngươi, kéo theo chiếc đuôi rồng trắng bạc cũng lắc lư hăng hơn nữa. "Dì Linh à — đừng keo kiệt thế chứ!" Tiền Đường Quân kéo dài giọng làm nũng, cười hì hì giở trò ăn vạ: "Cháu chỉ xem một chút thôi mà, có nuốt chửng mất đồ đệ của dì đâu!"|女弟子房|16:20|钱塘君:微笑;苓雪妃:严肃|none

Một tiếng "Dì Linh" hỗn hào chẳng phân lớn nhỏ này thành công chặn đứng tràng giáo huấn đang nghẹn nơi cổ họng Linh Tuyết Phi. Bà nhìn gương mặt cười toe toét vô tư lự của Tiền Đường Quân, trước mắt chợt thoáng qua bóng dáng vị sư huynh Chưởng môn quá cố Trương Thiên Nghĩa. Bà âm thầm thở dài nơi đáy lòng, cơn giận kia tưởng chừng sắp bị nỗi bất lực này dập tắt. Thế nhưng khi khóe mắt bà lần nữa quét qua cánh tay Tiền Đường Quân đang áp sát lấy ngươi, cùng chiếc đuôi rồng đang quấn quanh chân ngươi chẳng chịu rời, đôi chân mày lại chẳng kìm được mà nhíu chặt lại. "Khoan đã." Linh Tuyết Phi bỗng sững người, trong lòng chợt thấy không ổn: "Rốt cuộc ta đang khó chịu cái gì vậy? Tiền Đường chẳng qua chỉ là một con nhóc hoạt bát nhảy nhót, bình thường vốn quen ăn nói chẳng giữ lễ tiết, lúc này ghé sát xem vết thương của đồ đệ cũng chỉ là đùa giỡn bình thường giữa đồng môn. Mình thân là bậc trưởng bối, dựa vào đâu mà thấy cảnh tượng này chướng mắt lạ thường? Dựa vào đâu mà thấy trong ngực như nghẹn một cục bông chua chát, lên chẳng được xuống chẳng xong khó chịu đến thế? Nhìn cô nương trẻ tuổi khác thân thiết với đồ đệ của mình... chẳng lẽ nào, là đang ghen sao?"|女弟子房|16:30|苓雪妃:严肃|none

Ý nghĩ hoang đường này vừa lóe lên, một tia hoảng loạn hiếm thấy lập tức đánh vỡ lớp mặt nạ băng giá mà Linh Tuyết Phi duy trì suốt bao năm qua. Đôi tai thỏ màu đen như bị điện giật, run rẩy không kìm nổi một cái rồi vội vã rũ cụp xuống, hòng che đậy cơn binh hoang mã loạn trong lòng chủ nhân. "Đùa đủ rồi thì xuống Hỏa Phòng ăn cơm đi." Bà mặt không biểu cảm tựa lưng trở lại thành ghế, dời ánh mắt khỏi hai cánh tay đang áp sát vào nhau của hai người, "Muộn nữa là An Mộ dọn hàng đấy." Giọng điệu ấy giữ trọn vẻ điềm tĩnh chuẩn mực của bậc trưởng bối tiễn vãn bối, thế nhưng ngươi nhìn thấy rõ mồn một rằng đường môi bà mím chặt cứng, đầu ngón tay buông thõng bên người đang vô thức cạy vào đường viền áo choàng.|女弟子房|16:40|苓雪妃:紧张|none

Tiền Đường Quân hoàn toàn chẳng hay biết gì, lôi xềnh lệch ngươi đi ra ngoài, tới cửa còn chẳng quên ngoái đầu hô toáng: "Sư thúc đi cùng luôn nhé! Hôm nay An Mộ làm thêm món mới đấy!" "Không đi." Linh Tuyết Phi mí mắt còn chẳng buồn nhấc lên. Ngươi bị Tiền Đường Quân nửa lôi nửa kéo lạch bạch bước ra khỏi cửa phòng, ngoài hành lang tràn ngập tiếng càu nhàu ríu rít của nàng: "Oa, phòng của Dì Linh có bị hở gió không thế, sao còn lạnh hơn cả bên ngoài nữa, bọn mình mau xuống Hỏa Phòng ăn chút gì nóng hổi đi..." Cánh cửa phòng phía sau kêu "két" một tiếng khép lại, ngăn cách hết thảy ồn ào bên ngoài. Linh Tuyết Phi ngồi một mình trong căn phòng bỗng chốc tĩnh lặng hẳn đi, bất giác cũng cảm thấy hơi lành lạnh. Ánh mắt bà rơi xuống chiếc bát canh thuốc bổ đã bị ngươi uống quá nửa, trên mặt canh vẫn còn nổi một hạt kỷ tử đỏ mọng. Bà trầm mặc hồi lâu, cuối cùng đưa tay nâng chiếc bát rỗng vẫn còn vương chút hơi ấm ấy lên, đầu ngón tay khẽ khàng vuốt ve dọc theo miệng bát, đôi tai thỏ màu đen trong tĩnh lặng khẽ run lên một nhịp.|女弟子房|17:00|钱塘君:兴奋;苓雪妃:平静|none
</MAIN_TEXT>

<SUMMARY>
Nhóm nhân vật chính hoàn thành nhiệm vụ trinh sát Sa Châu và bình an trở về Phái Thiên Sơn. Bốn vị Trưởng lão hiếm hoi có mặt đông đủ tại Nghị Sự Sảnh lắng nghe báo cáo. Linh Tuyết Phi bị Phá Trận Tử ép tới dự thính, suốt buổi giữ vẻ lạnh nhạt uể oải, nhưng khi nhân vật chính nhắc tới hiểm cảnh sinh tử lại mấy lần lộ ra phản ứng tinh tế. Sau khi báo cáo kết thúc, Linh Tuyết Phi chặn ngay nhân vật chính trước mặt mọi người, lôi thẳng về phòng mình tự tay xử lý vết thương, đồng thời dùng lối truy vấn hà khắc để kiểm điểm lỗ hổng võ học của đồ đệ trong thực chiến, phá lệ hứa sẽ đích thân truyền thụ kỹ pháp phá giải loan đao Cầm Sinh Quân. Tiếp đó Linh Tuyết Phi bưng ra nồi canh thuốc bổ đã ninh sẵn từ lâu cho nhân vật chính bồi bổ nguyên khí, thầy trò hiếm hoi có được giây phút ấm áp. Tiền Đường Quân xông vào tương tác thân mật với nhân vật chính khiến Linh Tuyết Phi nảy sinh bất mãn; dưới tiếng làm nũng gọi "Dì Linh" của Tiền Đường Quân bà đành bất lực nhượng bộ, nhưng khi ở một mình lại mơ hồ nhận ra cảm xúc khác lạ của bản thân khi thấy đồ đệ thân cận với cô nương trẻ tuổi, trong lòng dấy lên một tia hoảng loạn mà chính bà cũng không sao gọi tên nổi.
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "17:00",
    "用户": {
        "位置变动": "none"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "女弟子房"
        },
        "苓雪妃": {
            "好感变化": "上升",
            "位置变动": "女弟子房"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Hồi báo về phái, Linh Tuyết Phi ghen ngầm, thầy trò ấm áp"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Hồi thứ nhất: Ngọt Ngào Và Cay Đắng ====================
    {
        id: "Yuzhu_HamiOasis_Dilemma_1",
        name: "Vũ Chúc · Ốc Đảo Cáp Mật 1",
        priority: 699,
        conditions: {
            currentWeek: { min: 12 },
            "npcFavorability.H": { min: 40 }
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '哈密绿洲' },
            companionNPC: { push: '雨烛' }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Một buổi sớm đầu tuần mới, khu chợ hoa quả tại Ốc Đảo Cáp Mật thức giấc trong ánh bình minh dịu nhẹ. Trong không khí quyện hương thơm ngọt ngào của dưa chín, lẫn cùng mùi phân lừa và mồ hôi nồng nặc — thứ mùi sau cùng khiến ngươi bất giác nhíu mày. Ngươi và Vũ Chúc vâng lệnh tới đây thu mua hoa quả, bổ sung dự trữ cho môn phái. Nói là "vâng lệnh", thực chất chỉ là trưởng lão Phá Trận Tử buột miệng nhắc qua một câu, vậy mà mắt Vũ Chúc đã sáng rỡ như vớ được bảo vật, níu tay áo ngươi lắc đúng ba mươi bảy lượt cho đến khi ngươi chịu gật đầu dẫn nàng hạ sơn mới thôi.|市集|08:00|雨烛:兴奋|none

"Ca ca mau nhìn kìa! Quả dưa kia to quá!" Vũ Chúc tựa như chú chim nhỏ ríu rít, nhảy nhót tung tăng giữa các sạp hàng; mái tóc vàng óng ánh dưới nắng mai, đôi cánh thanh sắc sau lưng khẽ phe phẩy một cách vô thức. Hiếm khi được đi xa một chuyến, nàng thấy thứ gì cũng lạ lẫm tò mò — vừa rồi nàng còn nhìn chằm chằm vào ông lão bán kẹo kéo suốt nửa tuần hương, suýt nữa khiến người ta sợ toát mồ hôi lạnh.|市集|08:15|雨烛:兴奋|none

"Vũ Nhi," ngươi bất lực gọi nàng, "chúng ta tới đây để mua dưa, không phải để——" Lời còn chưa dứt, Vũ Chúc đã chẳng biết mò từ đâu ra một miếng dưa Cáp Mật cắt sẵn, vùi cả mặt vào gặm, hai má phồng lên như chú chuột đồng tham ăn. Nàng ngẩng đầu lên, khóe miệng dính đầy nước dưa ngọt lịm, đôi mắt xanh biếc ánh lên vẻ kinh ngạc vui sướng: "Ngọt quá! Ngọt ơi là ngọt! Ca ca cũng nếm thử đi!"|市集|08:25|雨烛:大笑|none

Ngươi thầm nghĩ: "Con bé này... tiền còn chưa trả người ta kìa." Thế nhưng nhìn dáng vẻ thỏa mãn ấy của nàng, ngươi vẫn lặng lẽ móc túi lấy mấy đồng tiền đồng, đưa cho lão nông bán dưa đang cười toe toét bên cạnh. Lão nông da dẻ đen sạm, nếp nhăn trên mặt xếp thành từng rãnh cười rạng rỡ: "Tiểu cô nương thật có phúc phần, đây là lứa dưa mật đầu mùa năm nay đấy, ngọt lịm luôn!"|市集|08:30|雨烛:微笑|none

Vũ Chúc vừa đi vừa ăn, chợt dừng bước, nghiêng đầu nhìn ngươi. Nàng đưa miếng dưa trên tay sang, trên thịt dưa vẫn còn hằn rõ dấu răng của nàng: "Ca ca ăn bên này đi, chỗ Vũ Nhi cắn qua là ngọt nhất đấy." Ngươi sững người một thoáng, nhất thời chẳng biết nên cảm động trước tấm lòng chia ngọt sẻ bùi của nàng, hay nên than thở về thói quen giữ vệ sinh của nàng nữa. Ngươi thầm nghĩ: "Thôi kệ, dù sao cũng là sư huynh muội đồng môn, ăn thì ăn vậy?"|市集|08:40|雨烛:微笑|none

Ngươi vừa định hạ miệng, phía cuối chợ chợt vang lên một trận huyên náo. "Bắt lấy hắn! Tên trộm nhỏ!" "Đừng để hắn chạy thoát!" Đám đông tựa mặt nước bị ném đá vào, dạt tỏa ra bốn phía. Ngươi kéo Vũ Chúc lại, cảnh giác nhìn về phía náo loạn — chỉ thấy một thiếu niên gầy trơ xương đang bị mấy tên tráng hán đè sấp xuống đất, hai tay vẫn nắm chặt một chiếc túi tiền không buông.|市集|09:10|none|none

"Dám ăn trộm tiền của lão tử!" Một lão già xông tới, vớ lấy chiếc đòn gánh định quật thẳng xuống người thiếu niên. Chính là lão Vương bán dưa cho hai người lúc nãy; lúc này nụ cười trên mặt lão đã tan biến sạch sẽ, thay vào đó là vẻ phẫn nộ dữ tợn: "Đánh gãy tay hắn! Cho hắn biết kết cục của kẻ trộm cắp!"|市集|09:12|none|none

Thiếu niên bị đè rạp dưới đất, mặt úp vào bụi vàng, tấm lưng gầy guộc da bọc xương dưới ánh nắng gắt trông thật chói mắt. Hắn chẳng giãy giụa, cũng chẳng van xin, chỉ ghì chặt túi tiền hơn nữa, tựa hồ đó là cả sinh mạng của mình. Chiếc đòn gánh giơ cao vút lên——|市集|09:15|none|none

"Dừng tay!" Giọng Vũ Chúc vang lên ngay bên cạnh ngươi. Ngươi quay đầu lại, thấy nàng đã lao vọt ra ba bước, đôi cánh khẽ dang rộng, sợi Liên Vũ Tác chẳng biết tự bao giờ đã nằm gọn trong tay, ánh lên sắc bạc lạnh lẽo. Nụ cười trên gương mặt nàng đã biến mất tự lúc nào, đôi mắt xanh biếc ngập tràn lo âu: "Không được đánh người! Sẽ đánh chết người ta mất!"|市集|09:20|雨烛:紧张|none

Ngươi vội chụp lấy cổ tay nàng kéo lại: "Khoan đã, xem rõ đầu đuôi sự tình trước." Ngươi thầm nhủ: "Con bé này mềm lòng vốn là chuyện tốt, nhưng chuyện giang hồ đâu có đơn giản như vậy... hấp tấp ra tay, khéo lại hóa làm hỏng việc." Vũ Chúc cuống đến đỏ hoe vành mắt, đôi cánh run lên bần bật: "Nhưng hắn sẽ bị đánh chết mất!" "Ta biết," ngươi hạ giọng, "nhưng chúng ta là người của Thiên Sơn Phái, không thể tùy tiện xen vào chuyện địa phương... cứ hỏi cho ra nhẽ đã."|市集|09:25|雨烛:为难|none

Chiếc đòn gánh vẫn lơ lửng giữa không trung. Lão Vương thở hồng hộc, trừng mắt nhìn thiếu niên dưới đất: "Hỏi cái gì mà hỏi! Tang vật rành rành ngay trên tay, còn gì để hỏi nữa!" Người vây xem kéo tới ngày một đông, kẻ hò reo cổ vũ, kẻ khoanh tay đứng nhìn lạnh lùng, kẻ ghé tai xì xào bàn tán — nhưng tuyệt nhiên chẳng một ai bước ra can ngăn. Ngươi thầm nghĩ: "Mỗi người đều có lập trường của riêng mình, mỗi người đều có nỗi khổ riêng. Còn chúng ta..." Ngươi liếc nhìn Vũ Chúc. Nàng cắn chặt môi, vành mắt đỏ ửng, bị ngươi giữ rịt không nhúc nhích được. Đôi cánh sau lưng nàng run rẩy dữ dội, hệt như chú chim nhỏ muốn tung cánh mà bị trói chặt đôi chân.|市集|09:30|雨烛:悲伤|none
</MAIN_TEXT>

<SUMMARY>
Ngươi và Vũ Chúc vâng lệnh tới Ốc Đảo Cáp Mật thu mua hoa quả; lần đầu ăn dưa mật, Vũ Chúc vui mừng như chú chuột nhỏ. Chẳng bao lâu sau, một thiếu niên gầy gò bị bắt quả tang trộm túi tiền của lão nông bán dưa họ Vương, lão Vương giận dữ giơ đòn gánh định đánh gãy tay hắn. Vũ Chúc muốn lao ra ngăn cản, ngươi giữ nàng lại nhắc phải xem rõ thực hư trước. Đám đông xung quanh lạnh nhạt đứng xem, khiến Vũ Chúc đau lòng rơi vào thế tiến thoái lưỡng nan.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Thiếu niên trộm tiền bị bắt, sắp sửa bị đánh gãy tay. Vũ Chúc muốn ra tay ngăn cản nhưng ngươi giữ nàng lại. Đám đông lạnh lùng vây xem, đòn gánh giơ cao — hai người phải quyết định thế nào?",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "09:30",
    "用户": {
        "位置变动": "市集"
    },
    "当前NPC": {
        "雨烛": {
            "好感变化": "不变",
            "位置变动": "市集"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Tại chợ Ốc Đảo Cáp Mật, vụ trộm tiền gây ra thế khó xử lưỡng nan"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Hồi thứ hai: Khốn Cục Không Đúng Không Sai ====================
    {
        id: "Yuzhu_HamiOasis_Dilemma_2",
        name: "Vũ Chúc · Ốc Đảo Cáp Mật 2",
        priority: 698,
        conditions: {
            currentSpecialEvent: { equals: 'Yuzhu_HamiOasis_Dilemma_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
"Khoan đã." Ngươi bước lên một bước, "Lão trượng, đánh người thì dễ, nhưng có thể cho vãn bối hỏi vài câu trước chăng?" Lão Vương ngờ vực nhìn ngươi, tay vẫn giơ cao đòn gánh: "Ngươi là ai?" "Kẻ giang hồ qua đường thôi." Ngươi chắp tay thi lễ, "Chỉ muốn hỏi rõ, trong túi tiền kia có bao nhiêu bạc mà đáng để đánh gãy tay một con người?"|市集|09:35|none|none

"Ba lượng bảy tiền!" Lão Vương gầm lên, gân xanh nổi cuồn cuộn trên cổ, "Lão tử trồng dưa cả đời, năm nay thu hoạch mới bán được giá hời một chuyến! Số tiền này là để mua thuốc cho lão cha ta! Ông ấy nằm liệt giường ba năm nay rồi, chỉ trông vào món tiền này để giữ mạng!" Giọng lão run lên bần bật, vành mắt bỗng đỏ hoe: "Cha ta bảy mươi tám tuổi rồi... không chữa trị nữa, e chẳng qua nổi mùa đông năm nay..."|市集|09:40|none|none

Giữa đám đông vang lên một tràng thở dài. Đôi cánh của Vũ Chúc ngừng run, nàng ngơ ngác nhìn lão Vương, vẻ phẫn nộ trên mặt dần hóa thành hoang mang. Ngươi thầm nhủ: "Quả nhiên chẳng đơn giản chút nào." Ngươi ngồi xổm xuống, nhìn thiếu niên đang bị ghì chặt dưới đất: "Còn ngươi? Trộm tiền để làm gì?"|市集|09:45|雨烛:惊讶|none

Thiếu niên ngẩng đầu lên, lúc này ngươi mới nhìn rõ mặt hắn — chỉ trạc mười ba mười bốn tuổi, gò má hóp sâu, môi nứt nẻ khô khốc, hốc mắt trũng xuống nhưng lại mang một đôi mắt quật cường lạ thường. Hắn chẳng buồn nhìn ngươi, chỉ gắt gao nhìn chằm chằm túi tiền trong tay, giọng khàn đặc như giấy nhám: "Muội muội ta... sốt cao ba ngày rồi... không mua thuốc ngay, nó sẽ chết mất..."|市集|09:50|none|none

"Bớt cái thói bịa chuyện đi!" Lão Vương nhổ toẹt một bãi nước bọt, "Thằng ăn trộm nào mà chẳng biết kiếm cớ!" "Ta không nói dối!" Thiếu niên chợt vùng vẫy dữ dội, bị mấy tên tráng hán đè mạnh hơn nữa, "Ta tên A Ngưu! Cha mẹ ta bị quân Cầm Sinh giết rồi! Chỉ còn lại hai anh em ta thôi! Nó mới tám tuổi! Nó chẳng làm gì sai cả! Nó chỉ... chỉ bị ốm thôi..." Giọng hắn nhỏ dần, sau cùng vỡ òa thành tiếng nức nở.|市集|09:55|none|none

Cả khu chợ lặng phắc. Đòn gánh trên tay lão Vương vẫn giơ cao, nhưng động tác đã cứng đờ lại. Vũ Chúc đứng bên cạnh ngươi, đôi mắt xanh biếc đong đầy mù mịt. Nàng mấp máy môi định nói điều gì, rốt cuộc lại phát hiện mình chẳng thốt nổi nên lời. Ngươi thầm nghĩ: "Kẻ trộm đồ là người xấu, kẻ bị trộm là người tốt — đó vốn là đạo lý giản đơn nhất trần đời. Thế nhưng lúc này, kẻ làm việc xấu có nỗi khổ cùng đường, người lương thiện cũng mang gánh nặng sinh tử..."|市集|10:00|雨烛:为难|none

"Hắn nói dối đấy!" Trong đám đông có kẻ hô lên, "Lời ấy ai mà chẳng bịa được!" "Đúng thế! Đánh chết hắn đi!" "Đừng đánh nữa, trông thằng bé tội nghiệp quá..." "Tội nghiệp cái nỗi gì! Tội nghiệp lão Vương kìa! Cha lão còn đang nằm chờ thuốc cứu mạng đấy!" Tiếng bàn tán xôn xao nổi lên tứ phía, ồn ào như vỡ chợ, chẳng ai thuyết phục được ai.|市集|10:05|none|none

A Ngưu chợt ngóc đầu lên từ kẽ hở đám người, gắt gao nhìn lão Vương, trán dập xuống đất đến bật máu: "Cầu xin ông... bảo ta làm gì cũng được... ta làm trâu làm ngựa cho ông... ta làm công cho ông cả đời cũng cam lòng... xin ông cho ta mua thuốc mang về... muội muội ta sắp chết rồi..." Trán hắn dập xuống nền đất cứng hết cái này đến cái khác, vang lên những tiếng trầm đục. Máu từ khóe trán rỉ xuống, nhỏ giọt trên mặt đất khô khốc, thấm nhanh vào cát bụi, chỉ để lại những vệt thẫm màu sẫm.|市集|10:10|none|none

Tay lão Vương run lẩy bẩy. Lệ già giàn giụa trên gương mặt nhăn nheo, đôi mắt đục ngầu ngập tràn đau khổ: "Cha ta... cha ta cũng sắp chết rồi... dựa vào đâu... dựa vào đâu mà ta phải nhường cho ngươi..." Giọng lão nghẹn ngào hóa thành tiếng khóc: "Ta trồng dưa cả một đời... chưa từng hại ai bao giờ... tại sao lại đổ lên đầu ta..." Chiếc đòn gánh trượt khỏi tay lão, rơi phịch xuống đất, tung lên một làn bụi mù.|市集|10:15|none|none
</MAIN_TEXT>

<SUMMARY>
Ngươi bước lên hỏi rõ ngọn ngành, mới hay thiếu niên trộm tiền tên A Ngưu là cô nhi bị quân Cầm Sinh sát hại song thân, trộm tiền là để cứu cô em gái tám tuổi đang sốt cao thoi thóp. Còn số bạc của lão Vương cũng là tiền cứu mạng để mua thuốc cho người cha già bảy mươi tám tuổi nằm liệt giường suốt ba năm. Cả hai "kẻ bị hại" đều có nỗi khổ không thể tránh khỏi.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Hai con người cùng cần món tiền cứu mạng, đúng sai phải trái đâu dễ rạch ròi trắng đen",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "10:15",
    "用户": {
        "位置变动": "市集"
    },
    "当前NPC": {
        "雨烛": {
            "好感变化": "不变",
            "位置变动": "市集"
        }
    },
    "剧情基调": {
        "基调归类": "悲伤",
        "置信度": 0.75,
        "判定依据": "Hé lộ nỗi khổ cùng cực của cả hai nạn nhân, khốn cục không lời giải"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    {
        id: "Yuzhu_HamiOasis_Dilemma_3",
        name: "Vũ Chúc · Ốc Đảo Cáp Mật 3",
        priority: 697,
        conditions: {
            currentSpecialEvent: { equals: 'Yuzhu_HamiOasis_Dilemma_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Thân mình Vũ Chúc run lên cầm cập. Ngươi nhìn nàng — sắc mặt nàng trắng bệch, đôi môi khẽ run, trong con ngươi xanh biếc đong đầy nỗi sợ hãi và bàng hoàng. Thế giới giản đơn trong lòng nàng đang từng mảnh sụp đổ. Trong nhận thức xưa nay của nàng, ăn trộm là sai, giúp người là đúng, người tốt ắt được thiện báo, kẻ xấu ắt chịu trừng phạt. Thế nhưng ngay lúc này đây — ai là người tốt? Ai là kẻ xấu? Ai đúng? Ai sai?|市集|10:17|雨烛:害怕|none

"Tránh ra tránh ra!" Một tràng huyên náo từ rìa đám đông dội tới, bảy tám tên lưu manh du côn chen lấn tiến vào; kẻ đi đầu là một gã đại hán mặt đầy thịt ngang, tay lăm lăm thanh mã tấu: "Nghe nói có kẻ gây sự hả? Ồ, lão Vương, ông làm sao thế?" Ánh mắt gã liếc qua A Ngưu dưới đất, lại đảo qua lão Vương, sau cùng dừng lại trên sạp dưa Cáp Mật chất cao như núi nhỏ, hai mắt lập tức sáng rực: "Thế này đi, ta giúp ông dạy dỗ thằng ranh này một trận, còn đống dưa này ông đưa hết cho ta, coi như sòng phẳng. Thế nào?"|市集|10:20|none|none

Sắc mặt lão Vương càng trắng bệch: "Đây... đây là thu hoạch cả năm của ta..." "Thế ông muốn làm sao?" Tên mặt thịt ngang cắm phập mũi đao xuống đất, "Báo quan à? Quan gia thèm lo cho một lão bán dưa như ông chắc? Hay ông định tự mình động thủ? Được thôi, đánh chết người thì ông đền nổi mạng không?" Ánh mắt gã đảo quanh đám đông, cười gằn âm hiểm: "Lý Tam ta nói một tiếng ở khu đất này vẫn còn trọng lượng lắm. Nể mặt nhau thì mọi người cùng yên ổn. Còn không nể mặt..." Gã bỏ lửng câu nói, nhưng lưỡi đao dưới nắng đang lóe lên hàn quang rợn người.|市集|10:22|none|none

Ngươi thầm chửi thề: "Khốn kiếp, lũ đục nước béo cò tới rồi." Ngươi khẽ đặt tay lên chuôi kiếm bên hông, âm thầm đếm số người đối phương — bảy tên, đứa nào cũng mang hung khí. Ngươi và Vũ Chúc hợp sức hai người, đánh nhau chắc chắn thắng được, nhưng đây là địa bàn Ốc Đảo Cáp Mật, Thiên Sơn Phái chẳng tiện công khai gây hấn với thổ địa địa phương, huống hồ sau lưng bọn chúng biết đâu còn có người Đảng Hạng chống lưng. Ngươi đang mải tính kế đối phó, Vũ Chúc bỗng cất tiếng.|市集|10:24|雨烛:严肃|none

"Để ta trả." Giọng nàng rất nhẹ, nhưng giữa đám đông ồn ào lại vang lên rõ mồn một. Mọi ánh mắt lập tức đổ dồn về phía nàng — cô thiếu nữ tóc vàng mắt biếc, sau lưng mọc đôi cánh thanh sắc đang từ từ tháo dải lụa xanh bên hông xuống. "Vũ Nhi ở đây có chút tiền," nàng cúi đầu, giọng hơi run, "chắc là... chắc là đủ mua thuốc cho muội muội của A Ngưu..."|市集|10:27|雨烛:为难|none

Ngươi sững sờ đứng nhìn. Ngươi biết rõ đó là số tiền tiêu vặt nàng dành dụm suốt hai năm trời, vốn định để mua một chiếc dải buộc tóc thật đẹp, nhưng mãi vẫn chẳng nỡ tiêu. Nàng từng chỉ vào chiếc dây buộc tóc ngoài chợ nói với ngươi: "Đợi Vũ Nhi gom đủ tiền, sẽ mua chiếc đẹp nhất kia buộc lên tóc, tiểu cô mẫu nhất định sẽ khen Vũ Nhi xinh đẹp cho xem!"|市集|10:30|雨烛:悲伤|none
</MAIN_TEXT>

<SUMMARY>
Trước lựa chọn lưỡng nan, quan niệm thiện ác của Vũ Chúc hoàn toàn sụp đổ. Tệ hơn nữa, tên du côn Lý Tam kéo đồng bọn thừa cơ đục nước béo cò, muốn tống tiền sạp dưa của lão Vương. Vũ Chúc bèn đưa ra quyết định — dốc hết số tiền tiết kiệm suốt hai năm của bản thân để giải quyết mọi chuyện.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Trước đám du côn thừa cơ đục nước béo cò, Vũ Chúc quyết định bỏ toàn bộ tiền tích cóp để giải quyết tất cả — nhưng liệu như vậy có thật sự giải quyết được vấn đề chăng?",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "10:30",
    "用户": {
        "位置变动": "市集"
    },
    "当前NPC": {
        "雨烛": {
            "好感变化": "不变",
            "位置变动": "市集"
        }
    },
    "剧情基调": {
        "基调归类": "紧张",
        "置信度": 0.65,
        "判定依据": "Du côn đục nước béo cò, Vũ Chúc dốc sạch tiền tích cóp"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    {
        id: "Yuzhu_HamiOasis_Dilemma_4",
        name: "Vũ Chúc · Ốc Đảo Cáp Mật 4",
        priority: 696,
        conditions: {
            currentSpecialEvent: { equals: 'Yuzhu_HamiOasis_Dilemma_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Bên trong dải lụa mộc của Vũ Chúc là toàn bộ gia tài nàng tích cóp — ba lượng bạc, mấy xâu tiền đồng lẻ tẻ cùng vài mảnh bạc vụn. Nàng đưa tiền cho ngươi: "Ca ca, giúp Vũ Nhi đi mua thuốc cho muội muội A Ngưu được không?" Đoạn, nàng tháo đôi chuông bạc bên tai xuống — đó là quà sinh nhật Cơ Tự tặng nàng, xưa nay nàng nâng niu như báu vật. Rồi nàng lại tuốt luôn chuỗi vòng bạc trên cổ tay do các trưởng lão góp tiền tặng xuống nốt.|市集|10:35|雨烛:悲伤|none

"Tiểu cô nương, cháu làm thế này là..." Lão Vương sững người. Vũ Chúc chẳng nhìn lão, chỉ đặt từng món từng món vào tay lão: "Đã đủ chưa ạ?" Giọng nàng khẽ run, đôi mắt xanh biếc phủ một tầng sương mờ, "Vũ Nhi không còn gì nữa rồi... chừng này cộng lại... chắc cũng đáng giá ba lượng bạc... ông cầm lấy mua thuốc cho lão gia nhà ông đi ạ..." Lão Vương thu nhận trang sức, trên mặt vẫn đầy vẻ hậm hực bất bình, nhưng rốt cuộc cũng chịu thả A Ngưu ra.|市集|10:40|雨烛:悲伤|none

Bọn du côn Lý Tam thấy cục diện như vậy, biết chẳng còn xơ múi được gì, bèn lầm bầm chửi rủa rồi tản đi. Ngươi và Vũ Chúc đưa A Ngưu tới tiệm thuốc gần đó bốc thuốc. Vũ Chúc trao gói thuốc cho A Ngưu: "Mau về đi, muội muội ngươi đang đợi đấy." A Ngưu ngẩng đầu nhìn hai người một cái — trong đôi mắt quật cường ấy có cảm kích, có hổ thẹn, lại có thứ cảm xúc phức tạp mà ngươi chẳng đọc thấu nổi. Ngươi cứ ngỡ hắn sẽ nói một tiếng cảm ơn, hoặc dập đầu lạy tạ, hay chí ít cũng gật đầu một cái. Thế nhưng hắn chẳng nói lấy nửa lời. Hắn giật lấy gói thuốc, quay người chạy biến, chẳng hề ngoái đầu, mất hút vào giữa biển người. Chạy được vài bước, ngươi loáng thoáng nghe thấy hắn lẩm bẩm một câu gì đó——|市集|11:00|none|none

"Lo chuyện bao đồng."|市集|11:30|none|none

Ngươi đứng sững tại chỗ, chẳng biết phải phản ứng thế nào. Ngươi thầm nghĩ: "Làm việc thiện không cầu báo đáp, nghe thì cao thượng lắm, nhưng suy cho cùng — cũng giống như ném hòn đá xuống giếng sâu, nghe mỗi tiếng vang, đến bọt nước còn chẳng nhìn thấy." Khi hai người quay lại sạp dưa, phát hiện lão Vương cũng đã bỏ đi tự bao giờ. Trên mặt đất chỉ còn sót lại dải lụa xanh kia — chắc là rơi xuống đất bị giẫm bẩn nên lão Vương chê dơ không thèm lấy. Vũ Chúc ngồi xổm xuống đó, nhặt dải lụa lên, dùng tay áo lau từng chút bùn đất bám trên mặt vải.|市集|11:35|雨烛:悲伤|none

"Đi thôi." Ngươi khẽ nói, "Đến lúc phải về rồi." Vũ Chúc gật đầu, đứng dậy theo sau lưng ngươi. Nàng chẳng còn nhảy nhót tung tăng như lúc mới tới, chẳng còn ríu rít nói cười, đến đôi cánh cũng rũ xuống, y hệt chú chim nhỏ vừa dầm cơn mưa rào. Hai người bước ra khỏi khu chợ, rẽ lên con đường trở về, đi qua con kênh Thất Tuyền, qua ruộng dưa đồng lúa, qua một dải ốc đảo xanh tươi. Suốt dọc đường nàng chẳng mở miệng nói lấy một lời.|绿洲|12:00|雨烛:悲伤|none

Mặt trời ngả về tây, kéo bóng hai người dài thượt trên mặt đất. Vũ Chúc bỗng dừng bước. "Ca ca." Giọng nàng khẽ khàng, như sợ làm kinh động điều gì. "Ừm?" "Vũ Nhi... có phải đã làm sai rồi không?" Nàng ngẩng đầu lên, đôi mắt xanh biếc tràn ngập mù mịt và bất lực, "Vũ Nhi muốn giúp tất cả mọi người... thế nhưng... dường như chẳng giúp được ai cả. Lão Vương vẫn giận dữ, A Ngưu cũng chẳng cảm ơn Vũ Nhi... Vũ Nhi đã cho đi tất cả mọi thứ, vậy mà dường như... chẳng có gì tốt đẹp hơn lên cả."|山道|15:30|雨烛:悲伤|none

Ngươi chẳng biết phải trả lời ra sao. Ngươi thầm nghĩ: "Nàng nói toàn sự thật. Lão Vương tuy đã cầm đồ, nhưng lúc bỏ đi vẫn lầm bầm chửi 'xui xẻo', một tiếng cảm ơn cũng chẳng buồn nói. A Ngưu thậm chí còn buông thẳng một câu 'lo chuyện bao đồng'. Vũ Chúc đã dốc hết tất cả, nhưng chẳng đổi lại được gì."|山道|15:45|雨烛:悲伤|none

"Ca ca," giọng Vũ Chúc càng lúc càng nhỏ, "cái gì mới là đúng? Cái gì mới là sai?" Nàng cúi đầu nhìn chằm chằm mũi chân mình, "Trộm đồ là không đúng... nhưng nếu không trộm, muội muội A Ngưu sẽ chết... Người bị trộm cũng rất đáng thương... nhưng kẻ đi trộm cũng rất đáng thương..." Giọng nàng bắt đầu run rẩy, "Vũ Nhi... không hiểu nổi nữa rồi..."|山道|16:00|雨烛:悲伤|none
</MAIN_TEXT>

<SUMMARY>
Vũ Chúc dùng toàn bộ tiền tích cóp cùng những món trang sức trân quý của mình để tháo gỡ khốn cục trước mắt — mua thuốc cho A Ngưu và bồi thường tổn thất cho lão Vương. Thế nhưng kết cục lại ngoài sức tưởng tượng: A Ngưu cầm được thuốc liền buông một câu "lo chuyện bao đồng" rồi chạy mất, lão Vương cũng lầm bầm "xui xẻo" bỏ đi. Vũ Chúc cho đi tất cả mà chẳng nhận nổi một lời cảm ơn. Trên đường về, nàng rốt cuộc sụp đổ.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Vũ Chúc đã trao đi tấm lòng thiện lương, nhưng kết quả lại chẳng được như ý, khiến nàng rơi vào nỗi hoang mang sâu sắc",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "16:00",
    "用户": {
        "位置变动": "山道"
    },
    "当前NPC": {
        "雨烛": {
            "好感变化": "不变",
            "位置变动": "山道"
        }
    },
    "剧情基调": {
        "基调归类": "悲伤",
        "置信度": 0.90,
        "判定依据": "Vũ Chúc dốc hết tất cả mà không ai cảm kích, thiện ý rơi vào khoảng không"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    {
        id: "Yuzhu_HamiOasis_Dilemma_5",
        name: "Vũ Chúc · Ốc Đảo Cáp Mật 5",
        priority: 695,
        conditions: {
            currentSpecialEvent: { equals: 'Yuzhu_HamiOasis_Dilemma_4' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'tianshanpai' },
            "playerTalents.心性": { add: 1 }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Nàng ngồi thụp xuống, ôm chặt lấy đầu gối, vùi mặt vào khuỷu tay. Đôi cánh rũ xuống vô lực, ánh lên thứ sắc quang ảm đạm dưới nắng chiều tà. Ngươi đứng bên cạnh nàng, chẳng biết nên mở lời thế nào. Một lát sau, giọng nói nghèn nghẹt của nàng vọng ra từ trong vòng tay: "Ca ca... Vũ Nhi kể cho huynh nghe một bí mật, được không?" "Được."|山道|16:30|雨烛:悲伤|none

"Thật ra... Vũ Nhi cũng là đứa trẻ được nhặt về." Nàng không ngẩng đầu, giọng nói như vọng tới từ một nơi xa xăm nào đó, "Thúc phụ kể rằng, Vũ Nhi được tìm thấy trong một ngôi làng bị mã phỉ cướp phá tan hoang. Cả làng đều chết hết... chỉ còn mỗi mình Vũ Nhi sống sót." Nàng khựng lại một nhịp, "Nếu... nếu hồi đó không có trưởng lão đi ngang qua, không có Thiên Sơn Phái... có lẽ Vũ Nhi cũng sẽ biến thành giống như A Ngưu bây giờ." Ngươi sững người. Ngươi chưa từng nghe nàng nhắc qua chuyện này bao giờ. Ở Thiên Sơn Phái, nàng luôn cười híp mắt, giống như chú chim nhỏ vui tươi, là nguồn vui của tất cả mọi người — ngươi chưa từng nghĩ tới, chú chim nhỏ ấy năm xưa cũng từng là con chim non dầm trong giông bão, chờ đợi cái chết hoặc sự cứu rỗi giữa đống tro tàn.|山道|16:40|雨烛:悲伤|none

"Vũ Nhi và A Ngưu, kỳ thực là cùng một loại người." Giọng nàng nhẹ hẳn đi, mỏng manh như một tiếng thở dài, "Chỉ là Vũ Nhi may mắn hơn... được nhặt về Thiên Sơn Phái..." Cuối cùng nàng cũng ngẩng mặt lên, trong đôi mắt xanh biếc đong đầy nước mắt nhưng vẫn quật cường chẳng chịu để rơi xuống: "Thế nhưng Vũ Nhi đã giúp hắn... tại sao hắn lại chẳng vui? Vũ Nhi đã làm sai điều gì sao?"|山道|16:50|雨烛:悲伤|none

"Vũ Nhi," ngươi cất tiếng, nhưng lại nhận ra mình chẳng biết nói gì cho phải. Ngươi lặng im giây lát, rồi đưa tay ra, khẽ xoa mái tóc vàng của nàng. Nàng khẽ giật mình một cái, đoạn tựa như con thú nhỏ mang thương tích, lao sầm vào lòng ngươi, ôm chặt lấy ngươi, vùi mặt vào trước ngực ngươi. Đôi cánh khép lại phía sau lưng ngươi, như muốn bao bọc lấy cả hai người vào trong. Ngươi cảm nhận được một khoảng ấm nóng nơi vạt áo trước ngực — đó là nước mắt của nàng.|山道|17:00|雨烛:悲伤|none

"Vũ Nhi mệt quá..." Giọng nàng nghèn nghẹt, đượm tiếng khóc nức nở, "Chẳng hiểu nổi điều gì nữa rồi... Ca ca, huynh ôm Vũ Nhi một lát được không?"|山道|17:05|雨烛:悲伤|none

Ngươi không nói gì, chỉ lặng lẽ siết vòng tay ôm nàng chặt hơn một chút. Nắng chiều kéo bóng hai người dài thật dài, hòa vào nhau như hai hình hài nương tựa khăng khít. Đỉnh tuyết Thiên Sơn phía xa ánh lên sắc vàng đỏ rực rỡ dưới ráng chiều, tựa như con đường trời do thần minh trải xuống. Ngọn gió thổi từ phía núi tuyết tới mang theo hơi se lạnh, lẫn cả hương vị của phương xa. Hai người cứ ôm nhau như thế rất lâu. Đến khi Vũ Chúc rốt cuộc ngẩng đầu lên khỏi ngực ngươi, đôi mắt nàng đã sưng đỏ như hai quả hồ đào. Nàng dùng tay áo lau bừa mặt mũi, khụt khịt mũi, gắng gượng nặn ra một nụ cười: "Cảm ơn ca ca... Vũ Nhi đỡ hơn nhiều rồi." Nàng khựng lại một chút, rồi nói thêm: "Tuy vẫn chẳng hiểu gì hết... nhưng mà... có ca ca ở đây, Vũ Nhi không sợ nữa đâu."|山道|17:15|雨烛:平静|none

Nàng vươn vai một cái, đôi cánh cũng theo đó mà duỗi căng ra, lấp lánh sắc xanh dịu dàng dưới nắng tà. Nàng ngoảnh đầu lại, nghiêng nghiêng nhìn ngươi: "Ca ca, chúng ta về nhà thôi? Vũ Nhi thèm món sườn xào chua ngọt của An Mộ làm rồi... Hơn nữa, Vũ Nhi phải để dành tiền mua dải buộc tóc mới — phải đẹp hơn cái lần trước nhiều!" Mắt nàng lại sáng lên lấp lánh; tuy vành mắt vẫn còn đỏ hoe, nhưng luồng sinh khí quen thuộc ấy đã quay trở về rồi.|山道|17:20|雨烛:微笑|none

Ngươi thầm nghĩ: "Con bé này... hồi phục cũng nhanh thật đấy." Ngươi phủi bụi trên người, bước theo sau nàng tiến về phía núi. Nàng đi phía trước, nhảy chân sáo tung tăng, mái tóc vàng dài tung bay trong ráng chiều. Đi được mấy bước, nàng bỗng quay đầu lại: "Ca ca, lần sau lại dẫn Vũ Nhi xuống núi chơi nữa nhé? Vũ Nhi vẫn muốn ăn dưa Cáp Mật — thứ đó ngọt thật là ngọt luôn!"|山道|17:25|雨烛:兴奋|none

Ngươi không đáp, chỉ mỉm cười lắc đầu. Ngươi thầm nhủ: "Con bé này đúng là vô tâm vô phế — không, không phải." Ngươi dõi theo bóng lưng nàng, nhìn đôi cánh thanh sắc khẽ rung rinh trong nắng chiều, chợt nhớ tới lời nàng vừa nói: Vũ Nhi và A Ngưu là cùng một loại người. Đúng vậy, đều là những cô nhi bị vận mệnh ruồng bỏ, đều là những kẻ sống sót bước ra từ đống đổ nát. Khác biệt duy nhất chỉ nằm ở chỗ: nàng chọn tin vào điều thiện, còn hắn chọn tin vào nỗi phẫn uất. "Còn như việc làm thiện rốt cuộc có ý nghĩa hay chăng..." Ngươi ngẩng đầu nhìn đỉnh tuyết Thiên Sơn sừng sững phía xa. "Có lẽ, cứ làm rồi khắc biết thôi."|山道|17:30|none|none
</MAIN_TEXT>

<SUMMARY>
Vũ Chúc thổ lộ với ngươi thân thế cô nhi từng được nhặt về từ ngôi làng tan hoang, bật khóc hỏi ngươi "làm điều thiện rốt cuộc có ý nghĩa gì không". Ngươi ôm nàng vào lòng, cùng nàng đi qua khoảnh khắc chông chênh ấy. Sau cùng nàng lau khô nước mắt, nói chỉ cần có ngươi bên cạnh thì không sợ nữa, rồi lại ríu rít nhắc chuyện ăn sườn xào chua ngọt và dành tiền mua dải buộc tóc mới. Ngươi chợt thấu tỏ bản chất thiện lương thuần khiết của nàng.
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "17:30",
    "用户": {
        "位置变动": "none"
    },
    "当前NPC": {
        "雨烛": {
            "好感变化": "大幅上升",
            "位置变动": "山门"
        }
    },
    "剧情基调": {
        "基调归类": "悲伤",
        "置信度": 0.75,
        "判定依据": "Vũ Chúc thổ lộ thân thế cô nhi, được ôm an ủi rồi vực dậy tinh thần"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    {
        id: "SYN_Teaching_1",
        name: "Nghĩa Học Dạy Thay · Thi Diên Niên 1",
        priority: 599,
        conditions: {
            currentWeek: { min: 6 },
            "npcFavorability.F": { min: 20 }
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '天山派外堡' },
            companionNPC: { push: '施延年' }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Một buổi sáng sớm đầu tuần mới, ngươi vâng lệnh ra Ngoại Bảo phụ giúp khuân vác lương thực mới chuyển tới. Dưới chân Thiên Sơn đầu thu gió mát hiu hiu, con đường đất nơi Ngoại Bảo vẫn còn đọng sương đêm hôm qua, giẫm lên nghe lạo xạo. Ngươi vừa huýt sáo khe khẽ vừa bước về phía kho lương, lúc ngang qua cửa Nghĩa Học Đường — bỗng một trận ồn ào kinh thiên động địa từ bên trong dội thẳng ra ngoài: tiếng nghiên mực vỡ toang, bàn ghế xô đẩy ầm ầm, xen lẫn tiếng la hét inh ỏi của lũ trẻ. Ngươi thầm nghĩ: "Đám oắt con này lại bắt đầu làm loạn rồi đây."|村落|07:30|none|none

Ngươi đang định đi vòng qua cho khuất mắt — bớt xen vào chuyện bao đồng vốn là phép sinh tồn đầu tiên ngươi học được ở Thiên Sơn Phái — nào ngờ ngẩng đầu lên liền thấy một người đang đứng ngay trước cửa Nghĩa Học Đường. Thi Diên Niên. Nàng mặc bộ trường bào đen giản dị viền xanh quen thuộc, trước ngực ôm một cuộn sách "Thiên Sơn Điển Tịch Sao" dày cộp, đôi mắt hạnh xanh biếc gắt gao nhìn chằm chằm cánh cửa lớn, hai môi mím thành một đường thẳng tắp. Đôi cánh nhỏ màu xanh lục bên tai nàng đang vỗ liên hồi với tần suất chóng mặt — giao tiếp với nàng lâu ngày, ngươi thừa hiểu đó là dấu hiệu cho thấy nàng đang căng thẳng đến cực điểm.|村落|07:50|施延年:紧张|none

"Thi sư tỷ?" Ngươi bước tới. "Á——!" Nàng giật mình suýt đánh rơi cả chồng sách, cuống quýt chụp lại khiến chiếc trâm ngọc xanh trên đầu lệch hẳn sang một bên, "Là {{user}} sao? Sao, sao đệ lại ở đây... không, ý Diên Niên là, đệ tới thật đúng lúc!" Nàng vội vã chỉnh trang y phục, hắng giọng một tiếng, lấy lại dáng vẻ đoan trang dè dặt ngày thường: "Sự tình là thế này. Hồ tiên sinh của Nghĩa Học Đường hôm qua xuống Y Châu thu mua văn phòng tứ bảo, hẹn sáng nay quay về. Nhưng trời đã sáng tỏ rồi mà Hồ tiên sinh vẫn chưa thấy tăm hơi đâu..."|村落|07:55|施延年:紧张|none

Nàng dứt lời chưa kịp, trong Nghĩa Học Đường lại vang lên một tiếng rầm long trời lở đất. Nghe cứ như có kẻ vừa lật tung cả một chiếc bàn lớn. Đôi cánh của Thi Diên Niên cứng đờ một nhịp, nhưng nàng nhanh chóng trấn tĩnh lại, hơi hất cằm lên, trong mắt lấp lánh ánh sáng khí khái của kẻ sĩ: "Tuân Tử có câu 'Học bất khả dĩ dĩ'. Hồ tiên sinh tuy vắng mặt, việc học hành há có thể bỏ bê? Diên Niên tuy bất tài, cũng chẳng đành lòng ngồi nhìn lũ trẻ lãng phí quang âm. Diên Niên quyết định — dạy thay." Nàng nói lời nghĩa chính từ nghiêm, âm thanh vang dội đầy khí phách. Thế nhưng ngươi tinh mắt nhận ra mấy đốt ngón tay đang ôm chặt cuộn sách của nàng đã siết đến trắng bệch cả ra rồi.|村落|08:00|施延年:严肃|none

Ngươi đánh giá nàng từ trên xuống dưới một lượt. Thi Diên Niên, pho từ điển sống được cả Thiên Sơn Phái công nhận, từng cuốn sách trong Tàng Kinh Các nằm ở ngăn nào kệ nào nàng đều thuộc làu như cháo chảy. Thế nhưng ngươi cũng thừa biết vị tài nữ đầy bụng kinh luân này ngày thường đến việc xuống Hỏa Phòng lấy cơm cũng vì mải đọc sách mà đi nhầm cửa; lần trước thậm chí còn vừa đi vừa đọc rồi đâm sầm thẳng vào Nam Xá, khiến mấy vị sư huynh đệ đang cởi trần bên trong sợ đến hồn bay phách lạc. Bảo nàng đi quản một lũ khỉ con kia... trong lòng ngươi đã âm thầm cầu siêu cho nàng rồi.|村落|08:05|施延年:平静|none

"Tỷ chắc chắn chứ?" Ngươi hỏi. "Chắc chắn." Nàng hít sâu một hơi, ánh mắt kiên định — rồi giọng bỗng nhỏ hẳn xuống, cúi đầu mân mê chiếc trâm cài tóc, "Chỉ là... Diên Niên có một lời thỉnh cầu bất đắc dĩ." "Hửm?" "Đệ có thể... vào cùng Diên Niên không?" Giọng nàng mỗi lúc một khẽ, đôi cánh vỗ càng lúc càng nhanh, "Một mình Diên Niên... e rằng chẳng trấn áp nổi cục diện... chỉ, chỉ cần đứng phía sau, góp đủ quân số là được rồi..." Ngươi thầm kêu trời: "Ái chà, hóa ra định bắt ta làm bức tượng gỗ trấn trường diện đây mà." Ngoài miệng ngươi vẫn đáp: "Được thôi, chuyện khuân lương thực để lát nữa tính sau."|村落|08:10|施延年:害羞|none

Thi Diên Niên mừng như vớ được báu vật, trịnh trọng chắp tay thi lễ với ngươi: "Đại ân không nói lời tạ! Xong việc, Diên Niên xin pha trà ngon hậu tạ!" Đoạn nàng quay người đối diện cánh cửa lớn của Nghĩa Học Đường, hít sâu một hơi, hai tay ôm ngay ngắn cuộn sách trước ngực, từng bước từng bước tiến lên. Bóng lưng nàng trông bi tráng dị thường, cứ như chẳng phải đi dạy học cho lũ nhóc con, mà là dấn thân vào một bữa tiệc Hồng Môn yến vậy.|村落|08:15|施延年:严肃|none

Ngay khoảnh khắc nàng đẩy cửa bước vào — vèo một tiếng, một cục giấy thấm đẫm mực đen bay tới chẳng lệch ly nào, đập thẳng vào chính giữa trán nàng. Cả Nghĩa Học Đường lập tức im phăng phắc trong một giây. Rồi một thằng nhóc gan to bằng trời cất tiếng la oai oái trước tiên: "Oa! Là tỷ tỷ mọt sách ở Tàng Kinh Các kìa!" Trên trán Thi Diên Niên dính nguyên một mảng mực đen sì, đôi cánh đông cứng giữa không trung, đôi mắt hạnh xanh biếc chậm rãi chớp hai cái. Ngươi bước theo sau nàng vào trong, đảo mắt nhìn quanh — chao ôi, Nghĩa Học Đường trông chẳng khác nào vừa bị mã phỉ cướp phá một lượt: bàn ghế nghiêng ngả xiêu vẹo, dưới đất vương vãi đầy giấy vụn cùng vết mực, một thằng nhóc đang cưỡi trên ghế dài vung thước kẻ giả làm tướng quân xung phong, hai con bé trong góc dùng bút lông vẽ mặt hoa lên má nhau, lại còn một thằng nhóc béo ú đang đứng trên bục giảng gặm bánh bao, vụn bánh rơi lả tả khắp sàn.|村落|08:20|施延年:惊讶|none

Thi Diên Niên đứng ngay cửa, trên trán còn nguyên vết mực đen, lặng thinh quan sát chiến trường trước mặt. Hồi lâu sau, nàng chậm rãi mở miệng; giọng nhỏ như muỗi kêu, nhưng lại mang theo quyết tâm như Nhục Trảm Cốt Đoạn: "Chư vị... chư vị đồng học... hôm nay Diên Niên thay Hồ tiên sinh thụ giảng, xin mời... xin mời an tọa..." Thế nhưng chẳng có lấy một đứa trẻ nào thèm đoái hoài tới nàng. Đứa cưỡi ghế tiếp tục xung phong, đứa vẽ mặt tiếp tục quẹt, thằng béo gặm bánh bao thậm chí còn vẫy tay gọi nàng: "Tỷ tỷ mọt sách ơi! Làm một miếng không?" Ngươi tựa vào khung cửa, nhìn bóng lưng Thi Diên Niên siết chặt cuộn sách, đôi cánh run nhè nhẹ, bộ dạng thà chết không sờn bước lên bục giảng mà thầm thở dài: "Trận chiến còn chưa khai hỏa, chủ soái phe ta đã trúng tên lạc ngay từ vòng gửi xe rồi."|村落|08:30|施延年:为难|none
</MAIN_TEXT>

<SUMMARY>
Đi ngang qua Nghĩa Học Đường ở Ngoại Bảo, ngươi bắt gặp Thi Diên Niên định dạy thay do Hồ tiên sinh ra ngoài chưa về. Nàng căng thẳng tột độ, kéo ngươi vào cùng để lấy thêm dũng khí. Vừa đẩy cửa lớp học, nàng đã bị cục giấy thấm mực bắn trúng trán; cả lớp hỗn loạn như bãi chiến trường, lũ trẻ chẳng coi nàng ra gì, còn gọi nàng là "tỷ tỷ mọt sách". Thi Diên Niên vẫn để nguyên vết mực trên trán, hiên ngang bước lên bục giảng nghênh chiến đám tiểu yêu tinh.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Thi Diên Niên quyết định dạy thay, nhưng đám trẻ ở Nghĩa Học Đường hoàn toàn mất kiểm soát. Nàng để nguyên vết mực trên trán bước lên bục giảng, trận đại chiến giữa văn nhân và tiểu quỷ sắp sửa bùng nổ.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "08:30",
    "用户": {
        "位置变动": "村落"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "不变",
            "位置变动": "村落"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.65,
        "判定依据": "Thi Diên Niên mang vết mực trên trán quyết tâm dạy thay, bị lũ trẻ vây hãm"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Nghĩa Học Dạy Thay · Thi Diên Niên Hồi thứ hai: Đàn Gảy Tai Trâu ====================
    {
        id: "SYN_Teaching_2",
        name: "Nghĩa Học Dạy Thay · Thi Diên Niên 2",
        priority: 598,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Teaching_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Thi Diên Niên bước lên bục giảng, dùng cuộn sách gõ nhẹ ba tiếng lên mặt bàn. Kể cũng lạ, đám trẻ quả nhiên im bặt được vài giây — chẳng phải vì kính sợ, thuần túy chỉ là tò mò chẳng hiểu sao vị tỷ tỷ bình thường chỉ biết cắm đầu đọc sách trong Tàng Kinh Các hôm nay bỗng dưng lại chạy tới đây. Thi Diên Niên chớp ngay mấy giây quý giá ấy, cố thu gọn đôi cánh ra vẻ trang trọng, cất tiếng: "Hôm nay Diên Niên thay Hồ tiên sinh giảng bài. Trước hết chúng ta ôn lại bài cũ — xin mời giở sách 'Luận Ngữ · Học Nhi thiên'."|村落|08:35|施延年:严肃|none

"Tử viết: 'Học nhi thời tập chi, bất diệc duyệt hồ? Hữu bằng tự viễn phương lai, bất diệc lạc hồ? Nhân bất tri nhi bất uấn, bất diệc quân tử hồ?'" Giọng Thi Diên Niên tuy nhẹ nhưng tròn vành rõ chữ, êm tai như châu sa mâm ngọc. Hiển nhiên nàng đã chuẩn bị vô cùng công phu, thậm chí còn mang theo cả bản chú giải tự tay sao chép. "Ý nghĩa câu này là — học xong rồi thường xuyên ôn tập, chẳng phải cũng là chuyện đáng vui mừng lắm sao? Chữ 'thuyết' thông với chữ 'duyệt', là biến đổi tự dạng cổ kim. Chữ 'học' mà Khổng Tử nói ở đây không chỉ gói gọn trong sách vở, mà còn bao hàm..."|村落|08:40|施延年:平静|none

"Tiên sinh tỷ tỷ!" Một cô bé thắt bím tóc sừng dê ngồi hàng đầu giơ tay ngắt lời nàng, "'Học Nhi' là ai vậy ạ? Là bạn của Khổng Tử hả tỷ?" Thi Diên Niên khựng lại một chút: "Không... 'Học Nhi' không phải tên người, đó là tên thiên mục. Sách 'Luận Ngữ' gồm hai mươi thiên, mỗi thiên đều lấy câu đầu hoặc chữ đầu đặt tên..." "Vậy ai là bạn của Khổng Tử?" Một thằng nhóc khác ngồi cạnh xen ngang. "Khổng Tử... đệ tử của Khổng Tử rất đông, có Nhan Hồi, Tử Lộ, Tử Cống..." "Nhan Hồi có biết vẽ tranh giỏi không tỷ?" "Không phải, Nhan Hồi ông ấy..." "Thế Tử Lộ là con đường nào? Xe ngựa đi qua được không?" Đôi cánh Thi Diên Niên khẽ giật một cái. Ngươi tựa lưng vào tường, âm thầm toát mồ hôi hộ nàng.|村落|08:45|施延年:尴尬|none

"Khụ." Thi Diên Niên hắng giọng, cố gắng kéo câu chuyện trở về đúng quỹ đạo, "Chúng ta quay lại chính đề. 'Học nhi thời tập chi' — Khổng Tử cho rằng nền tảng của học vấn nằm ở việc lặp đi lặp lại việc ôn tập, ngày tháng tích lũy. Đúng như Trịnh Huyền chú rằng: 'Tập, trùng tập dã. Học giả dĩ thời tụng tập chi', lại như Khổng An Quốc chú trong 'Luận Ngữ Tập Giải' của Hà Yến viết: 'Học giả dĩ thời tụng tập chi, tụng tập dĩ thời, học vô phế nghiệp, sở dĩ vi thuyết dịch dã...'" Nàng càng giảng càng hăng say, đôi mắt xanh biếc sáng rực lên, một tay cầm quyển sách, một tay vung vẩy giữa không trung, dẫn kinh cứ điển tuôn ra như suối. Đây vốn là sở trường tuyệt đối của nàng, hễ đã nhập tâm là chẳng gì cản nổi.|村落|08:50|施延年:兴奋|none

Thế nhưng phản ứng bên dưới bục giảng lại trái ngược hoàn toàn. Thằng nhóc cưỡi ghế ban nãy đã gục mặt xuống bàn ngáy khò khò, nước dãi chảy ướt cả mặt bàn; hai cô bé vẽ mặt hoa bắt đầu lấy mực vẽ hình tiểu nhân đánh nhau lên giấy; thằng béo lại móc từ cặp sách ra thêm một chiếc bánh bao nữa, nhai ngon lành thơm phức. Nguy hại hơn cả là thằng nhóc nghịch ngợm nhất hàng cuối — nó cuộn quyển sách lại thành ống, nhắm thẳng sau gáy bạn ngồi trước mà thổi đạn giấy, trăm phát trăm trúng khiến nạn nhân quay đầu chửi rủa, còn nó thì ngửa mặt lên trời làm bộ vô tội. Cả lớp học đang trượt dài xuống vực thẳm với tốc độ mắt thường cũng thấy rõ.|村落|08:55|施延年:特殊CG1|none

Cuối cùng Thi Diên Niên cũng phát giác ra sự khác thường. Nàng ngừng giảng, nhìn xuống cảnh tượng thê thảm chẳng nỡ nhìn bên dưới, đôi cánh bất an phất nhẹ hai cái. "Các đồng học... xin hãy chuyên tâm nghe giảng..." Giọng nàng bắt đầu có phần hụt hơi, "Diên Niên vừa nhắc tới tập giải của Hà Yến, Khổng An Quốc chú giải 'học vô phế nghiệp', chữ 'phế' này hết sức then chốt——" "Tiên sinh tỷ tỷ!" Thằng béo giơ nửa chiếc bánh bao lên hỏi, "'Hà Yến' là ai vậy tỷ? Có phải họ hàng của ông Hà bán bánh nướng bên cạnh nhà không? Còn 'tập giải' là cái gì, giải tán tập thể hả tỷ?"|村落|09:00|施延年:特殊CG1|none

Cả lớp học nổ ra một tràng cười rộ. Mặt Thi Diên Niên lập tức đỏ bừng, đôi cánh vỗ mạnh mấy cái liên tiếp — nào ngờ cú vỗ ấy lại quét trúng chiếc nghiên mực trên bục giảng; choang một tiếng, nghiên mực cùng nửa đĩa mực đen lộn nhào xuống đất, bắn tung tóe lên cả vạt váy nàng. "Á——!" Nàng kinh hô một tiếng, cuống quýt cúi xuống nhặt nghiên mực, kết quả lại giẫm nhầm vào gấu váy mình, cả người chúi nhủi về phía trước, suýt nữa ngã sấp mặt nếu không kịp bám vào mép bàn giảng. Tiếng cười bên dưới càng rộ lên vang dội hơn nữa.|村落|09:03|施延年:特殊CG1|none

Ngươi bước từ góc tường tới, lặng lẽ nhặt chiếc nghiên mực dưới đất đặt lại lên mặt bàn. Thi Diên Niên cúi gằm mặt, mái tóc đen dài rũ xuống che khuất dung nhan, đôi cánh buông thõng bất động. Ngươi thấy tay nàng đang run nhè nhẹ, trên vạt váy vẫn từng giọt từng giọt nhỏ xuống những vệt mực đen. Nàng thì thầm câu gì đó, ngươi nghe không rõ, ghé sát lại mới nghe được—— "Diên Niên... giảng dở lắm sao?" Giọng nói nghèn nghẹt, mang theo nỗi ấm ức và bất cam đặc trưng của kẻ đọc sách.|村落|09:06|施延年:悲伤|none

Ngươi thầm nghĩ: "Giảng hay hay dở không phải trọng điểm, trọng điểm là tỷ đang ngồi nói chuyện Hà Yến tập giải với một đám nhóc tám chín tuổi, trật đường ray hoàn toàn rồi." Nhưng nhìn bộ dạng thất thần ấy của nàng, ngươi thực sự chẳng nỡ nói thẳng ra. Ngươi đảo mắt nhìn khắp lớp học; đám trẻ tuy vẫn đang ồn ào, nhưng phần lớn chẳng phải cố tình phá phách — chúng chỉ đơn giản là nghe không hiểu, thấy chán ngắt mà thôi. Thằng nhóc cưỡi ghế ngáp đến mức quai hàm sắp trật khớp, mấy đứa vẽ mặt thì lót luôn sách xuống mông làm đệm ngồi, đến cả thằng béo cũng đang ngậm bánh bao chớp chớp mắt nhìn Thi Diên Niên, vẻ mặt ngơ ngác vô tội hết sức.|村落|09:10|施延年:悲伤|none

"Thi sư tỷ," ngươi hạ giọng, "chúng ta ra ngoài một lát đi." Thi Diên Niên ngẩng đầu lên, trong đôi mắt xanh biếc phủ một tầng sương ẩm, nhưng nàng cố kìm lại không để rơi lệ, chỉ khẽ gật đầu. Nàng quay người nhìn đám trẻ bên dưới, gắng gượng nặn ra một nụ cười: "Các đồng học nghỉ ngơi một lát nhé... Diên Niên đi một chút rồi quay lại ngay." Bước ra khỏi cửa Nghĩa Học Đường, gió thu thổi tới khiến vết mực loang lổ trên người Thi Diên Niên dưới ánh nắng càng thêm phần chói mắt. Nàng đứng trên bậc thềm, quay lưng về phía ngươi, hai tay nắm chặt cuộn sách, đôi cánh rũ xuống thật thấp.|村落|09:15|施延年:悲伤|none
</MAIN_TEXT>

<SUMMARY>
Thi Diên Niên chính thức lên lớp, giảng "Luận Ngữ · Học Nhi thiên" theo lối cổ điển uyên bác. Nàng dẫn kinh cứ điển từ Trịnh Huyền chú tới Hà Yến tập giải, càng giảng càng say sưa — thế nhưng lũ trẻ hoàn toàn chẳng hiểu gì, đứa tưởng "Học Nhi" là tên người, đứa hỏi "Hà Yến" có phải họ hàng ông bán bánh nướng bên cạnh hay không. Lớp học nhanh chóng mất kiểm soát: đứa ngủ gục, đứa vẽ bậy, đứa thổi đạn giấy. Thi Diên Niên càng cuống càng vụng, vô tình vỗ cánh làm đổ lọ mực bắn lem nhem đầy váy áo, đành ngậm ngùi bước ra ngoài lớp học trong nỗi tự ti sâu sắc.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Lối giảng dạy kinh điển của Thi Diên Niên thất bại hoàn toàn, nàng đầy mình vết mực rời khỏi lớp học. Ngươi phải làm sao để giúp nàng tìm ra phương pháp giảng dạy đúng đắn?",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "09:15",
    "用户": {
        "位置变动": "村落"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "不变",
            "位置变动": "村落"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.75,
        "判定依据": "Lối giảng dẫn kinh cứ điển thất bại, lớp học vỡ trận dính đầy mực"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Nghĩa Học Dạy Thay · Thi Diên Niên Hồi thứ ba: Kể Chuyện Phá Cục ====================
    {
        id: "SYN_Teaching_3",
        name: "Nghĩa Học Dạy Thay · Thi Diên Niên 3",
        priority: 597,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Teaching_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Thi Diên Niên quay lưng về phía ngươi, đứng trên bậc thềm trước cửa Nghĩa Học Đường. Gió thu thổi tung vạt áo dính mực của nàng, trông chẳng khác nào một lá cờ viết hỏng. Im lặng hồi lâu, nàng mới khẽ cất tiếng: "Diên Niên... có phải không thích hợp làm thầy dạy học không?" Ngươi không vội trả lời. Nàng hít sâu một hơi, giọng điệu mang theo chút tự giễu gượng gạo: "Diên Niên đầy bụng kinh luân, vậy mà đến mấy đứa trẻ cũng chẳng dạy nổi. Cổ nhân dạy 'nhân tài thi giáo, tuần tự tiệm tiến', ngay cả đạo lý này Diên Niên cũng chẳng làm tròn, thật đáng..."|村落|09:17|施延年:悲伤|none

"Thi sư tỷ," ngươi ngắt lời nàng, "tỷ có từng nghĩ qua vấn đề không nằm ở chỗ tỷ giảng dở — mà là tỷ giảng sai đối tượng rồi không?" "Hửm?" Nàng xoay người lại, đôi mắt xanh biếc ánh lên vẻ nghi hoặc. "Bài giảng vừa rồi của tỷ, đem về Tàng Kinh Các giảng cho đám ngoại môn đệ tử nghe, bảo đảm ai nấy đều nghe đến mê mẩn. Nhưng bọn chúng chỉ là một lũ nhóc tám chín tuổi — ngay cả hai chữ 'Luận Ngữ' còn nhận chưa đủ mặt chữ, tỷ lại đi bàn chuyện Trịnh Huyền chú, Hà Yến tập giải với chúng, chẳng khác gì..." Ngươi vắt óc nghĩ lấy một ví dụ, "chẳng khác gì tỷ lấy khẩu quyết Thiên Sơn tâm pháp đi dạy gà mái đẻ trứng vậy, khớp vào đâu nổi."|村落|09:20|施延年:惊讶|none

"Gà mái... đẻ trứng?" Thi Diên Niên sững sờ, đôi cánh khẽ run lên một cái. Ngươi vội vã chữa cháy: "Ý đệ là — lũ trẻ kia chẳng phải không muốn học, mà là nghe không hiểu. Tỷ cần đổi sang một cách thức mà chúng có thể hiểu được." "Cách gì cơ?" "Kể chuyện." Ngươi nói, "Tỷ nghĩ xem, vì sao lão tiên sinh kể chuyện ngoài Ngoại Bảo lại được hoan nghênh đến vậy? Là bởi lão giấu đại đạo lý vào trong từng câu chuyện — nào là đại hiệp Trương Nghị Triều của Quy Nghĩa Quân trảm yêu trừ ma, nào là nữ hiệp Côn Luân ngự kiếm phá địch, lũ trẻ nghe mà mắt sáng rực. Tỷ giảng lời thánh hiền hay như thế, sao chẳng thử biến thành truyện kể xem?"|村落|09:23|施延年:平静|none

Thi Diên Niên chớp mắt mấy cái, đôi cánh bất giác khẽ phe phẩy một nhịp, tựa hồ trong đầu vừa có luồng sáng lóe lên rực rỡ. "Kể chuyện..." Nàng lẩm bẩm lặp lại, ngón tay vô thức mân mê chiếc trâm cài tóc — đó là thói quen mỗi khi nàng lâm vào trầm tư. "Diên Niên hiểu rồi!" Nàng bỗng ngẩng phắt đầu lên, trong đôi mắt xanh biếc lóe sáng một tia linh quang, "'Học nhi thời tập chi' — điều Khổng Tử muốn nói chính là đạo lý kiên trì bất giải, ôn cố tri tân. Diên Niên hoàn toàn có thể lấy chuyện của một bậc hào kiệt võ lâm ra để..."|村落|09:26|施延年:兴奋|none

Nàng lẩm nhẩm đọc nhẩm thành tiếng: "Trương Nghị Triều... Trương Nghị Triều khởi nghĩa đánh đuổi Thổ Phồn, thu phục sáu châu Hà Tây, biết bao oanh liệt! Thế nhưng ông cũng chẳng phải một ngày mà thành đại anh hùng — thuở thiếu thời ông ngày đêm khổ luyện võ công binh pháp, chính là minh chứng sống động nhất của câu 'học nhi thời tập chi'!" Nàng càng nói càng phấn khích, đôi cánh vỗ phành phạch tạo thành gió, cuộn sách trên tay suýt nữa bay tuột ra ngoài.|村落|09:28|施延年:兴奋|none

"Khoan khoan khoan," ngươi vội ấn giữ cuộn sách của nàng lại, "bình tĩnh nào, coi chừng đôi cánh của tỷ — lần trước ở Tàng Kinh Các lúc tỷ phấn khích quá đà, cánh tỷ quạt đổ luôn cả một hàng giá sách đấy." "Lần, lần đó chỉ là ngoài ý muốn thôi!" Mặt nàng thoắt cái đỏ ửng, vội vàng thu gọn đôi cánh lại, "Diên Niên chỉ là nhất thời... khụ." Nàng hắng giọng lấy lại tư thế đoan trang ngày thường — tuy hiệu quả đã bị vết mực đầy người làm giảm đi quá nửa.|村落|09:30|施延年:害羞|none

Nàng cúi đầu ngẫm nghĩ giây lát, rồi ngẩng lên, ánh mắt trở nên nghiêm túc và sáng tỏ lạ thường: "{{user}}, Diên Niên đã thông suốt rồi. Một lời vừa rồi của đệ, thắng cả mười năm Diên Niên khổ đọc kinh chú." Ngươi thầm nghĩ: "Đừng nói quá thế chứ, hôm kia đệ đọc sách còn nhận nhầm chữ 'viết' thành chữ 'nhật' bị Hô Diên đại sư huynh cười nhạo suốt nửa canh giờ kìa." Ngoài miệng chỉ đáp: "Chỉ là một chủ ý thôi, thành hay bại còn phải xem bản lĩnh của tỷ."|村落|09:33|施延年:微笑|none

"Diên Niên nhất định dốc hết toàn lực." Nàng hướng về phía ngươi thi lễ một vái — kiểu lễ cực kỳ trịnh trọng, khom lưng chín mươi độ, hai tay nâng cuộn sách ngang ngực — "'Thính quân nhất tịch thoại', Diên Niên xin lĩnh giáo." Ngươi bị vẻ trang trọng đột ngột của nàng dọa giật mình: "Ấy đừng đừng, đệ chỉ buột miệng nói chơi thôi, chẳng dám nhận đại lễ này đâu." "Đáng nhận chứ," nàng đứng thẳng dậy, trong đôi mắt xanh biếc ánh lên nét dịu dàng hiếm thấy, "Nhất tự chi sư, diệc thị sư dã. Diên Niên ghi lòng tạc dạ." Ngươi thầm nghĩ: "Nhất tự chi sư cái nỗi gì... ta chỉ bày bừa một kế vặt thôi mà." Thế nhưng nhìn dáng vẻ phấn chấn trở lại của nàng — sống lưng thẳng tắp, trong mắt lấp lánh ánh sáng — ngươi cũng chẳng nói thêm gì, chỉ dùng ống tay áo lau giúp nàng mảng mực chướng mắt nhất trên vạt váy.|村落|09:36|施延年:微笑|none

Thi Diên Niên hít sâu một hơi, vuốt lại mái tóc dài rối bù, cài ngay ngắn lại chiếc trâm ngọc xanh bị lệch, rồi đẩy cửa bước vào Nghĩa Học Đường. Ngươi đi theo sau lưng nàng. Đám trẻ vẫn đang ồn ào, nhưng thấy nàng bước vào đều im bặt vài giây — nói là kính sợ thì chẳng bằng nói là tò mò chẳng biết "tỷ tỷ mọt sách lần này lại định bày trò gì". Thi Diên Niên bước lên bục giảng, khẽ đặt cuộn sách xuống mặt bàn, đảo mắt nhìn một lượt những cái đầu to đầu nhỏ bên dưới mà chẳng vội mở lời. Lặng đi chừng hai nhịp thở, nàng bỗng nở nụ cười rạng rỡ, giọng nói êm dịu mà rõ ràng: "Các đồng học — các em có muốn nghe kể chuyện không?"|村落|09:40|施延年:微笑|none

Cả lớp lặng phắc. Miếng bánh bao trong miệng thằng béo dừng lại giữa chừng chẳng kịp cắn xuống, thằng nhóc cưỡi ghế mở tròn xoe mắt, ngay cả tên ma vương hàng cuối chuyên thổi đạn giấy cũng hạ "binh khí" trong tay xuống. Hơn hai mươi cặp mắt đồng loạt đổ dồn lên người nữ tử trẻ tuổi vẫn còn dính mực trên bục giảng. "Chuyện gì ạ?" "Chuyện gì thế?" "Có phải chuyện đánh đấm chém giết không tỷ?" Thi Diên Niên khẽ mỉm cười, trong đôi mắt xanh biếc lóe lên tia tinh quái — ngươi chưa từng thấy biểu cảm này trên mặt nàng bao giờ, trông hơi giống bộ dạng Tiền Đường Quân mỗi khi ấp ủ trò nghịch ngợm. "Câu chuyện này ấy à——" Nàng hạ thấp giọng xuống đôi phần, mang theo nhịp điệu lấp lửng đặc trưng của người kể chuyện chốn trà lâu, "là một câu chuyện có thật. Hơn một trăm năm trước, ở một nơi rất xa rất xa nơi này, có một thiếu niên tên là Trương Nghị Triều..."|村落|09:45|施延年:微笑|none
</MAIN_TEXT>

<SUMMARY>
Ngươi điểm tỉnh Thi Diên Niên — vấn đề không phải nàng giảng dở, mà là giảng quá sâu so với lứa tuổi. Ngươi gợi ý nàng dùng lối kể chuyện như lão tiên sinh ngoài Ngoại Bảo để lồng ghép đạo lý. Thi Diên Niên bừng tỉnh ngộ, quyết định dùng truyền kỳ của đại hiệp Trương Nghị Triều thuộc Quy Nghĩa Quân để diễn giải câu "Học nhi thời tập chi". Nàng cảm kích gọi ngươi là "nhất tự chi sư", rồi phấn chấn quay lại lớp học mở đầu bằng câu hỏi: "Các em có muốn nghe kể chuyện không?" khiến lũ trẻ lập tức bị cuốn hút.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Nhờ lời gợi ý của ngươi, Thi Diên Niên chợt lóe sáng linh cảm, quyết định dùng truyện kể võ lâm để truyền thụ kinh điển. Nàng bước lên bục giảng, mở đầu bằng truyền kỳ Trương Nghị Triều — lũ trẻ lập tức bị thu hút.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "09:45",
    "用户": {
        "位置变动": "村落"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "上升",
            "位置变动": "村落"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.70,
        "判定依据": "Một lời điểm tỉnh lối dạy bằng kể chuyện khiến nàng bừng tỉnh đại ngộ"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Nghĩa Học Dạy Thay · Thi Diên Niên Hồi thứ tư: Tiên Sinh Tỷ Tỷ ====================
    {
        id: "SYN_Teaching_4",
        name: "Nghĩa Học Dạy Thay · Thi Diên Niên 4",
        priority: 596,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Teaching_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
"Chuyện kể rằng một trăm ba mươi năm trước, sáu châu Hà Tây bị người Thổ Phồn chiếm đóng, bá tánh người Hán rơi vào cảnh trâu ngựa, ngày ngày bị áp bức lăng nhục——" Giọng Thi Diên Niên chẳng lớn, nhưng cả Nghĩa Học Đường lặng ngắt như tờ. Hơn hai mươi đứa trẻ đồng loạt ngẩng cao đầu, mắt không chớp lấy một cái nhìn chằm chằm vào nàng trên bục giảng. "Đúng vào lúc ấy, có một thiếu niên đã đứng lên. Chàng tên là Trương Nghị Triều." Đôi cánh của nàng khẽ xòe nhẹ, sắc xanh lục ánh lên dìu dịu trong nắng mai rọi qua khung cửa sổ, "Từ nhỏ gia cảnh chàng nghèo khó, nhưng ngày nào trời chưa sáng đã thức dậy luyện đao, luyện đao xong liền đọc thuộc binh thư; đọc một lần chưa thuộc thì đọc mười lần, mười lần chưa thuộc thì đọc trăm lần. Đông lạnh hè nóng không nghỉ một ngày, mưa gió chẳng sờn."|村落|09:47|施延年:平静|none

"Thế ấy mới gọi là—— 'Học nhi thời tập chi, bất diệc duyệt hồ?'" Nàng chuyển mạch uyển chuyển, đôi mắt xanh biếc quét qua bên dưới, trên môi nở nụ cười nhàn nhạt, "Không phải học qua một lần là đủ, mà là lặp đi lặp lại việc học, lặp đi lặp lại việc luyện tập. Cũng giống như các em tập viết chữ vậy, viết một lượt chưa đẹp thì viết hai lượt, hai lượt chưa đẹp thì viết mười lượt. Sở dĩ sau này Trương Nghị Triều trở thành đại anh hùng, chính là vì thuở nhỏ chàng chịu khổ công hơn bất kỳ ai." Thằng béo giơ tay hỏi: "Thế chàng ấy luyện bao lâu ạ?" "Hai mươi năm." "Oa——!" Đám trẻ đồng thanh trầm trồ kinh ngạc. "Hai mươi năm, ngày ngày không dứt," giọng Thi Diên Niên ung dung mà kiên định, "Về sau chàng dẫn ba trăm dũng sĩ khởi nghĩa, đánh một mạch từ Sa Châu tới Y Châu, đánh đuổi sạch sẽ quân Thổ Phồn, thu phục lại sáu châu đất cũ!"|村落|09:52|施延年:兴奋|none

"Lợi hại quá!" Cả lớp vỗ tay hoan hô vang dội. Tên ma vương chuyên thổi đạn giấy kia thế mà cũng hạ ống giấy xuống, trợn tròn mắt hỏi: "Thế sau đó thì sao ạ? Sau đó thế nào nữa hả tỷ?" "Chuyện về sau ấy à——" Thi Diên Niên hơi khựng lại một nhịp, ánh mắt hướng về dãy tuyết sơn Thiên Sơn sừng sững ngoài khung cửa sổ, "Hậu nhân của Trương Nghị Triều là Trương Thừa Tổ, đã dẫn theo ba trăm tráng sĩ trung nghĩa tới dãy Thiên Sơn này, dựng nên nơi mà các em đang đặt chân dưới đất đây — Thiên Sơn Phái." Giọng nàng dịu xuống nhẹ nhàng, "Ngôi nhà các em ở, con đường các em đi, hạt lương các em ăn, thảy đều do một nhóm người 'học nhi thời tập chi' từ hơn trăm năm trước đổ máu xương gây dựng nên cả."|村落|09:56|施延年:平静|none

Trong lớp học tĩnh lặng lạ thường. Ngay cả đứa nghịch ngợm nhất cũng thôi không nói năng gì. Cô bé thắt bím tóc sừng dê cúi nhìn nền đất dưới chân mình, dường như bỗng cảm thấy mảnh đất đang đứng nặng trĩu ân tình hơn hẳn. Thi Diên Niên thừa thắng xông lên: "Bởi vậy mới nói 'Hữu bằng tự viễn phương lai, bất diệc lạc hồ' — sau khi Trương Nghị Triều thu phục đất cũ, hào kiệt bốn phương ngưỡng mộ nghĩa cử của chàng mà nườm nượp tìm tới đầu quân. Bằng hữu đồng chí hướng từ phương xa tìm tới, niềm vui ấy cũng hệt như cảm giác khi các em kết giao được bạn mới ở Ngoại Bảo vậy."|村落|10:00|施延年:微笑|none

"Câu cuối cùng," Thi Diên Niên khép cuộn sách lại, đôi mắt xanh biếc chăm chú nhìn từng gương mặt nhỏ bé bên dưới, "'Nhân bất tri nhi bất uấn, bất diệc quân tử hồ?' Năm xưa Trương Nghị Triều sai sứ về Trường An cầu viện, văn võ bá quan cả triều chẳng ai coi nghĩa quân ra gì, đều cho rằng bất quá chỉ là lũ võ phu chốn biên thùy. Vậy Trương Nghị Triều có vì thế mà giận dữ bỏ cuộc hay không?" "Không ạ!" Lũ trẻ đồng thanh hô vang — tiếng hét vang rền làm đàn chim sẻ đậu trên bậu cửa sổ giật mình bay tán loạn. Thi Diên Niên bị thanh thế dời non lấp biển ấy làm giật nảy mình, đôi cánh bung mạnh một cái khiến trâm cài tóc lại lệch sang bên, nhưng khóe miệng nàng cong lên thật cao, tươi tắn hơn bất kỳ lần nào ngươi từng thấy.|村落|10:03|施延年:微笑|none

Chuông tan học vang lên. Thế nhưng chẳng một đứa trẻ nào nhúc nhích — ngày thường đám tiểu yêu này hễ nghe tiếng chuông là chạy biến như ngựa đứt cương, hôm nay đứa nào đứa nấy đều bám rịt lấy chỗ ngồi không chịu về. "Tiên sinh tỷ tỷ ơi, sau đó thế nào nữa? Sau đó Trương Nghị Triều ra sao ạ?" "Tiên sinh tỷ tỷ, kiếm pháp của chàng có lợi hại lắm không?" "Tiên sinh tỷ tỷ, ngày mai tỷ có tới nữa không?" Ào một cái, bảy tám đứa nhỏ ùa lên vây kín lấy nàng, đứa kéo tay áo, đứa níu vạt váy, líu lo hỏi không ngớt. Thằng nhóc lúc trước ném giấy thấm mực vào trán nàng túm lấy gấu váy nàng, ngẩng mặt lên nói đầy nghiêm túc: "Tiên sinh tỷ tỷ, ngày mai em sẽ ngồi bàn đầu! Em muốn nghe chuyện Trương Nghị Triều đánh nhau cơ!"|村落|10:05|施延年:惊讶|none

Thi Diên Niên bị lũ trẻ vây chặt giữa vòng tròn, đôi cánh cuống quýt phe phẩy, hai gò má đỏ ửng như trái táo chín. Nàng lúng túng tay chân, né trái tránh phải nhưng lại chẳng nỡ đẩy những cái đầu nhỏ đang ngước lên chờ đợi câu trả lời ra. "Diên Niên, Diên Niên ngày mai... nếu Hồ tiên sinh vẫn chưa về, Diên Niên sẽ lại tới..." Lời còn chưa dứt, đám trẻ đã reo hò vang trời: "Tuyệt quá! Tiên sinh tỷ tỷ vạn tuế!" "Tiên sinh tỷ tỷ là nhất!" Thằng béo móc trong lòng ra một chiếc bánh bao bị đè bẹp dúm, chìa đôi bàn tay bóng mỡ lên: "Tiên sinh tỷ tỷ, cho tỷ ăn này! Đây là cái bánh bao cuối cùng của em đấy!" Thi Diên Niên nhìn chiếc bánh bao được ủ ấm bằng thân nhiệt, thấm đẫm mồ hôi tay trẻ con kia, trong đôi mắt xanh biếc chợt dâng lên làn nước mỏng. Nàng khựng lại một thoáng, đoạn trịnh trọng đưa cả hai tay ra đón nhận, như thể đang nâng niu một món bảo vật hiếm có trên đời. "Đa tạ... đa tạ em."|村落|10:07|施延年:平静|none

Lũ trẻ lục tục kéo nhau ra về, có đứa còn đi ba bước ngoái lại một lần, lưu luyến vẫy bàn tay nhỏ xíu hét to "Tiên sinh tỷ tỷ ngày mai gặp nhé". Nghĩa Học Đường yên tĩnh trở lại, ánh nắng từ khung cửa sổ rọi vào, chiếu lên nền đất đầy giấy vụn cùng vết mực, cũng chiếu lên gò má phớt hồng của Thi Diên Niên. Nàng đứng bên bục giảng, cúi nhìn chiếc bánh bao trong tay, chóp cánh khẽ rung, rồi — nàng bước về phía ngươi, dừng lại ngay trước mặt.|村落|10:10|施延年:害羞|none

"Từ nhỏ Diên Niên theo tổ phụ đọc sách," giọng nàng trở nên nhẹ bẫng, đôi cánh khép lại khẽ khàng, "tổ phụ thường bảo, kẻ đọc sách điều cốt yếu nhất không phải là ôm cả bụng kinh sử — mà là khiến người thiên hạ đều hiểu được đạo lý. Thuở ông làm quan ở Vị Châu, mỗi lần xử án đều tự mình dịch lại luật lệ bằng lời lẽ bình dân chốn chợ búa, đọc to cho bá tánh đứng xem cùng nghe. Đồng liêu đương thời đều cười nhạo ông làm mất thể diện quan trường, ông chỉ đáp một câu: 'Bá tánh nếu ngay cả luật pháp còn nghe chẳng hiểu, nói gì tới công đạo?'" Nàng ngẩng đầu lên, đôi mắt xanh biếc ánh lên làn sương mỏng, nhưng khóe môi vẫn khẽ cong, "Về sau tổ phụ bị kẻ gian vu oan đày ải, tới lúc nhắm mắt cũng chẳng đợi được ngày minh oan. Diên Niên kế thừa cả một gian nhà đầy sách, nhưng chỉ học được mỗi thói khoe chữ... Hôm nay đứng trước đám trẻ kia, cuối cùng Diên Niên cũng hiểu ra mình đã sai ở đâu rồi."|村落|10:12|施延年:悲伤|none

Nàng khựng lại một nhịp, hít sâu một hơi, thần sắc trở lại đoan chính như thường. "Cổ nhân có tích 'Nhất tự chi sư' — Trịnh Cốc sửa câu 'tạc dạ sổ chi khai' cho Tề Kỷ thành 'tạc dạ nhất chi khai', chỉ đổi một chữ mà thành danh cú thiên cổ. Hôm nay đệ dạy Diên Niên ba chữ 'kể chuyện thôi', tuy chẳng phải công lao sửa một chữ, nhưng lại giúp Diên Niên ngộ ra điều Chí Thánh Tiên Sư thực sự muốn nói — cũng ngộ ra điều cả đời tổ phụ muốn làm." Khóe môi nàng khẽ cong lên — đó là nụ cười thuần khiết, hoàn toàn không chút gượng gạo hay giữ kẽ nào mà ngươi hiếm khi được thấy trên gương mặt nàng. "Đạo lý thánh hiền vốn dĩ phải giống như một câu chuyện vậy, để ai nấy đều nghe hiểu được. Bằng không đọc thêm bao nhiêu sách vở đi nữa, rốt cuộc cũng chỉ là..." Nàng nghĩ ngợi một chút, bỗng phì cười thành tiếng, "cũng chỉ là lấy Thiên Sơn tâm pháp đi dạy gà mái đẻ trứng mà thôi."|村落|10:13|施延年:微笑|none

Ngươi thoáng sững sờ — nàng thế mà lại nhớ kỹ cái ví dụ dở hơi do ngươi buột miệng bịa ra ban nãy, lại còn nghiêm túc mang ra dùng lại y nguyên nữa chứ. Điều này chẳng giống Thi Diên Niên đoan trang dè dặt ngày thường chút nào, nhưng nụ cười trên gương mặt nàng lúc này trong trẻo tinh khiết như dòng suối khe núi, khiến ngươi bất giác nghĩ rằng, biết đâu đây mới chính là con người thật của nàng. Một lúc lâu sau, nàng lại khe khẽ nói thêm một câu — giọng nhẹ như tiếng gió thu lướt qua trang sách: "Diên Niên... rất vui vì hôm nay là đệ đi cùng Diên Niên tới đây. Nếu là người khác, e rằng Diên Niên... chẳng nói ra những lời này đâu." Ngươi nhìn nàng, nhất thời chẳng biết đáp lời thế nào. Ngươi vắt óc sắp xếp câu chữ, hít một hơi mở miệng định nói điều gì đó thật đứng đắn...|村落|10:14|施延年:害羞|none

"Cơ mà Thi sư tỷ à——" ngươi chỉ vào tay nàng, "cái bánh bao kia tỷ định ăn thật đấy à? Trên đó toàn mồ hôi tay của thằng béo đấy." Thi Diên Niên cúi nhìn chiếc bánh bao ấm sực trong lòng bàn tay, đôi cánh cứng đờ mất một giây, rồi mặt càng đỏ lựng hơn nữa. Nàng mấp máy môi, tựa hồ đang trải qua một cuộc đấu tranh tư tưởng kịch liệt giữa "khí tiết kẻ sĩ" và "kiến thức vệ sinh", sau cùng nghiến răng một cái — cẩn thận cất chiếc bánh bao vào trong túi tay áo. "Thánh nhân dạy 'lai nhi bất vãng phi lễ dã', Diên Niên há nỡ phụ tấm lòng thơ trẻ?" "Thế tỷ định 'vãng' lại kiểu gì?" "Ngày mai Diên Niên... sẽ mang cho nó một cái bánh bao sạch sẽ." Nàng nói bằng vẻ mặt nghiêm trang tuyệt đối, nhưng ngươi tinh mắt nhận ra đôi cánh sau lưng nàng đang run khe khẽ — hiển nhiên đang dốc toàn lực trấn áp cơn ghê sợ bản năng đối với cái bánh bao đẫm mồ hôi tay kia.|村落|10:15|施延年:害羞|none

</MAIN_TEXT>

<SUMMARY>
Thi Diên Niên mượn chuyện Trương Nghị Triều khởi nghĩa để diễn giải lại "Luận Ngữ", khiến lũ trẻ nghe mà sục sôi nhiệt huyết; tan học cả đám vây kín gọi nàng là "Tiên sinh tỷ tỷ". Nàng bùi ngùi nhận ra trước đây mình chỉ biết khoe chữ, hôm nay mới thực sự hiểu tâm nguyện cả đời của tổ phụ, và gọi ngươi là "nhất tự chi sư".
</SUMMARY>

<SIDE_NOTE>
{
     "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Nhờ ngươi trợ giúp, Thi Diên Niên hoàn thành xuất sắc buổi dạy thay, cảm khái khôn nguôi mà gọi ngươi là 'nhất tự chi sư'",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "10:15",
    "用户": {
        "位置变动": "none"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "大幅上升",
            "位置变动": "村落"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.80,
        "判定依据": "Lối dạy bằng kể chuyện thành công rực rỡ, lũ trẻ tung hô Tiên sinh tỷ tỷ vạn tuế"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },
    {
        id: "SYN_Teaching_5",
        name: "Nghĩa Học Dạy Thay · Thi Diên Niên 5",
        priority: 595,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Teaching_4' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'tianshanpai' },
            "playerStats.学识": { add: 3 }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Hai người sóng vai bước ra khỏi Nghĩa Học Đường, đặt chân lên con đường hồi sơn. Ngoại Bảo ngày thu được nắng chiều phủ lên một lớp sắc vàng ấm áp, trên bức tường đất phơi đầy ớt đỏ và bắp ngô, vài con gà mái già đang mổ thóc bên vệ đường, chẳng hay biết mình vừa bị một đệ tử Thiên Sơn Phái lôi ra làm ví dụ minh họa. Phía xa vọng lại tiếng nô đùa của lũ trẻ sau giờ tan học, xen lẫn tiếng hát non nớt của đứa nào đó: "Học nhi thời tập chi—— bất diệc duyệt hồ——" lạc tông lạc nhịp đến thảm thương, nhưng hát to lắm, vui sướng lắm. Hai người dừng bước giây lát, lắng nghe tiếng trẻ đồng thanh vọng lại từ đằng xa, ăn ý nhìn nhau mỉm cười.|村落|10:30|施延年:微笑|none

Đi được một quãng, Thi Diên Niên móc từ túi áo ra chiếc khăn tay vải mộc, thấm chút nước suối ven đường rồi cúi đầu tỉ mỉ lau từng chút vết mực bắn trên mu bàn tay. Ngươi nhìn dáng vẻ chăm chú cẩn thận ấy của nàng, chợt nhận ra mảng mực lớn trên vạt váy dưới nắng đã khô quánh lại loang lổ, trông y hệt một bức tranh trừu tượng. Ngươi thầm nghĩ: "Chẳng biết về rồi có giặt sạch nổi không, chiếc váy này e rằng hỏng bét mất rồi." Đang nghĩ ngợi thì Thi Diên Niên dường như cũng để ý tới, cúi xuống nhìn vạt váy mình, khẽ thở dài: "Chiếc váy này do Diên Niên tự tay cắt may từ năm kia... khâu suốt bảy ngày mới xong đấy." Giọng nàng bình thản, nhưng đôi cánh khẽ rũ xuống một nhịp.|山道|10:40|施延年:平静|none

"Về lấy nước cơm ngâm qua một đêm thử xem," ngươi buột miệng nói, "lần trước đệ luyện võ làm mực văng lên áo, sư tỷ An Mộ bên Hỏa Phòng chỉ cho mẹo ấy — ngâm nước cơm qua đêm trước, rồi vò với bồ kết, cơ bản đều giặt sạch được." Thi Diên Niên ngẩng đầu lên, đôi mắt xanh biếc sáng bừng: "Thật sao?" "Thử xem, dù sao cũng chẳng mất gì." Nàng gật đầu, rồi chẳng hiểu nghĩ tới chuyện gì, bỗng nghiêng đầu khẽ hỏi: "Đệ... ngay cả cách tẩy vết mực cũng biết à?" "Cũng chẳng phải cái gì cũng biết, chỉ là nhớ lặt vặt mấy mẹo vặt đời thường thôi." Ngươi gãi đầu. Đôi cánh nàng khẽ vỗ nhẹ hai cái, giọng càng khẽ hơn: "Diên Niên thì chẳng được vậy... Hôm kia Diên Niên nấu cháo, quên trông lửa, cháy khét lẹt cả một nồi, bị sư tỷ bên Đan Phòng cằn nhằn suốt nửa ngày."|山道|10:50|施延年:害羞|none

Ngươi suýt nữa phì cười, nhưng nhìn vẻ mặt nghiêm túc "cấm cười" của nàng đành cố nín nhịn lại. "Thế sau này Thi sư tỷ có nấu cháo nữa thì gọi đệ một tiếng, đệ trông lửa giúp tỷ." Lời vừa thốt ra ngươi mới thấy câu ấy nghe là lạ thế nào, cứ như ẩn chứa một lời ước hẹn nào đó mà chính ngươi cũng chưa nghĩ thấu. Thi Diên Niên cũng thoáng khựng lại, đôi cánh rung lên một hồi, hai gò má ửng lên hai vệt hồng nhạt mỏng manh. Nàng mấp máy môi định nói điều gì, sau cùng chỉ cúi đầu, khẽ đáp một tiếng "Ừm". Tiếng "ừm" ấy ngắn ngủn, nhẹ tênh như chiếc lá rơi xuống mặt nước, gần như chẳng phát ra thành tiếng.|山道|11:00|施延年:害羞|none

Suốt quãng đường còn lại cả hai chẳng nói thêm gì nhiều. Băng qua khu chợ Ngoại Bảo, bước vào con đường nhỏ xuyên hẻm núi dẫn lên môn phái, vách đá hai bên cắt ánh nắng chính ngọ thành một dải sáng hẹp rọi xuống lối mòn lát đá. Thi Diên Niên đi trước ngươi nửa bước, đôi cánh thỉnh thoảng khẽ phe phẩy, hắt lên bậc đá những vệt bóng lúc sáng lúc tối. Sắp tới Sơn Môn, Thi Diên Niên chợt dừng chân; ánh nắng từ phía trước ùa tới, bao phủ lấy cả thân hình nàng trong một quầng sáng ấm áp. Nàng xoay người nhìn ngươi, đôi mắt xanh biếc ngược sáng trở nên trong suốt lạ kỳ, tựa như hai giọt nước biếc được mặt trời soi thấu. "{{user}}." Giọng nàng thật khẽ. "Ừm?" "Hôm nay Diên Niên học được một điều." "Học được điều gì thế?" Ngươi hỏi. Nàng cúi nhìn cuộn sách trong lòng, rồi ngẩng lên nói bằng vẻ mặt nghiêm túc khôn cùng: "Cổ nhân có câu 'Chung Kỳ ký ngộ, tấu lưu thủy dĩ hà tàm' — trước đây Diên Niên chỉ thấy câu đó thật sáo rỗng, tri âm đâu dễ gặp đến thế. Hôm nay mới hay... Bá Nha gặp Tử Kỳ, chẳng qua chỉ là có người chịu nói với mình một lời thật lòng mà thôi." Nàng ngừng lại một nhịp, nói tiếp: "{{user}}, đệ chính là Tử Kỳ của Diên Niên."|山道|11:10|施延年:严肃|none

Nàng dứt câu ấy xong, vành tai liền đỏ ửng. Đôi cánh bất giác vỗ nhẹ hai cái, nàng dường như bị chính lời nói của mình làm hoảng, vội vàng chữa lời: "Ý Diên Niên là — Tử Kỳ khéo nghe tiếng đàn của Bá Nha, đệ khéo nhìn ra chỗ thiếu sót của Diên Niên, đạo lý giống nhau... thuần túy là tri âm trên phương diện học vấn, tuyệt không phải, không phải có ý gì khác..." Ngươi nhìn bộ dạng càng tô càng đen, nói năng lắp bắp của nàng mà nhịn không nổi cười: "Hóa ra đệ chỉ là thằng tiểu đồng chuyên đi bắt lỗi cho Thi sư tỷ thôi à." "Diên Niên không có ý đó——!" Giọng nàng cao vút lên nửa cung, mặt đỏ bừng tới tận mang tai; nàng cắn môi, tựa như vừa hạ quyết tâm gì đó, đôi mắt xanh biếc nhìn thẳng vào ngươi: "Đệ không phải tiểu đồng." Nàng dừng một nhịp, đôi cánh khẽ run, "Cả Tàng Kinh Các ai cũng khen Diên Niên bác văn cường thức, nhưng chưa từng có một ai chỉ ra cho Diên Niên biết mình còn thiếu sót ở đâu. Chỉ có đệ——" Nàng quay mặt đi chỗ khác, giọng nhỏ như sợ ngọn gió nghe thấy, "chỉ có đệ chịu nói lời thật lòng, lại còn cùng Diên Niên ngộ ra những đạo lý chẳng có trong sách vở. Tiểu đồng nào làm được những chuyện ấy."|山道|11:20|施延年:害羞|none

Ngươi nhất thời nghẹn lời, chẳng biết đáp lại sao cho phải; Thi Diên Niên chợt lại hướng về phía ngươi thi lễ một vái thật trịnh trọng: "{{user}}, hôm kia Diên Niên mới có được một hũ trà tuyết cúc, nghe bảo là lứa đầu tiên phơi khô năm nay, hương vị tuyệt hảo. Diên Niên vẫn chưa tìm được người cùng phẩm trà. Ngày mai... nếu đệ rảnh rỗi, có bằng lòng tới Tàng Kinh Các ngồi chơi một lát chăng? Diên Niên pha trà, còn đệ... giúp Diên Niên trông lửa." Ngươi trông thấy đôi cánh của nàng khẽ mở rộng, rung nhẹ trong nắng mai, tựa như một chú thanh điểu cuối cùng đã quyết định tung cánh bay lên.|山道|11:30|施延年:害羞|none
</MAIN_TEXT>

<SUMMARY>
Trên đường về, ngươi chỉ nàng cách tẩy vết mực, nàng tự thú chuyện nấu cháo cháy nồi, ngươi buột miệng bảo sau này sẽ trông lửa giúp nàng, khiến cả hai cùng đỏ mặt. Trước Sơn Môn, nàng mượn điển tích Bá Nha – Tử Kỳ gọi ngươi là tri âm rồi cuống quýt giải thích chữa ngượng. Ngươi tự giễu mình chỉ là tiểu đồng bắt lỗi, nàng lại nghiêm túc phản bác rằng cả môn phái chỉ có ngươi giúp nàng khai ngộ. Lúc chia tay, nàng mượn cớ mới có trà tuyết cúc để hẹn ngươi ngày mai tới Tàng Kinh Các thưởng trà.
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "11:30",
    "用户": {
        "位置变动": "藏经阁"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "大幅上升",
            "位置变动": "藏经阁"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.65,
        "判定依据": "Mượn điển tích Bá Nha Tử Kỳ gọi ngươi là tri âm, hẹn ngày tới thưởng trà"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Thoại Bản · Thi Diên Niên Hồi thứ nhất: Lĩnh Sai ====================
    {
        id: "SYN_Qiuzi_1",
        name: "Phong Ba Thoại Bản · Lĩnh Sai",
        priority: 589,
        conditions: {
            currentWeek: { min: 12 },
            "npcFavorability.F": { min: 40 },
            "npcFavorability.E": { min: 20 }
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '龟兹' },
            companionNPC: { concat: ['施延年', '姬姒'] }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Một tuần mới lại tới. Đúng lúc ngươi đang lười biếng thả hồn trong buổi khóa sớm thì sai sự liền rơi thẳng xuống đầu. Phủ Thành chủ Quy Tư sai tín sứ đưa tới một phong thư: trong phủ có một lô cổ quyển đời Đường bị ẩm mốc sâu mọt, nét chữ nhòe mờ khó phân biệt, kính xin Thiên Sơn Phái cử một đệ tử tinh thông văn mặc tới hiệu đính tu bổ, kèm theo một danh sách nhờ bản phái mua giúp các bản sách quý ngoài phố phường. Bức thư truyền khắp một vòng trong phái, ngươi ghé vào hàng cuối nghe lỏm được đại khái, đang thầm nghĩ chuyện này tám phần chẳng liên quan gì tới mình — thì cái đuôi vượn của trưởng lão Phá Trận Tử sau lưng bỗng quất nhẹ một cái, chỉ đích danh một cái tên.|武侠门派|07:00|none|none

"Thi Diên Niên——" Phá Trận Tử gấp phong thư lại, đưa về phía Thi Diên Niên, "Chuyến sai sự này, con đi. Bụng con nhiều chữ nghĩa, tay chân khéo léo, lại quản lý Tàng Kinh Các, việc hiệu đính cổ quyển chẳng ai xứng hơn con." Ngươi nhìn theo ánh mắt ông — Thi Diên Niên đang ngồi ngay ngắn ở hàng dưới, trong lòng ôm nửa cuộn điển tịch đọc dở, nghe gọi bèn ngẩng đầu, đôi mắt hạnh xanh biếc chớp hai cái. "...Diên Niên lĩnh mệnh." Nàng đứng dậy hành lễ, động tác chuẩn mực không chút sơ suất, chỉ có ngươi nhìn thấy đôi cánh nhỏ xanh lục bên tai nàng đang khẽ phe phẩy như háo hức thử sức.|武侠门派|07:10|施延年:严肃|none

"Khoan đã!" Cơ Tự bỗng đứng phắt dậy, tua kiếm bên hông khẽ đung đưa, "Các thế lực tại Quy Tư phức tạp hỗn tạp, Thi sư muội thân là nhi nữ chân yếu tay mềm, một mình đi xa lắm điều bất tiện. Ngô nguyện đi cùng hộ tống!" Nàng nói lời nghĩa chính từ nghiêm, sang sảng đầy khí phách. Tiếc thay ngươi đã quá quen thân với nàng, liếc mắt một cái liền nhìn thấu ngay tâm tư — lúc vị Đại sư tỷ này nói chữ "hộ tống", đôi tai hồ ly đã dựng thẳng đứng, chóp đuôi cũng căng cứng cả lên rồi. Ngươi quá rõ cơn phấn khích này từ đâu mà ra: mấy hôm trước chẳng biết nàng nghe phong thanh ở đâu về món thịt cừu nướng với bánh hồ bính ở Quy Tư, lải nhải bên tai ngươi không dưới chục lượt, nay sai sự tự tìm tới cửa, sao nàng nhịn nổi cho được. Phá Trận Tử liếc nàng một cái, chẳng buồn vạch trần, chỉ thản nhiên bồi thêm một câu: "Đi cùng cũng được. Chớ có đi lạc ngoài chợ."|武侠门派|07:15|姬姒:兴奋;施延年:害羞|none

Sau cùng, ánh mắt Phá Trận Tử lướt qua đám đông, rơi thẳng xuống người ngươi. Ngươi đang mải tính toán tan hội sẽ chạy ra Hỏa Phòng giành phần cháo nóng đầu tiên, chân đã lén xoay về phía cửa, nào ngờ thình lình bị ông gọi giật lại. "{{user}}." "Có đệ tử." "Con cũng đi. Khuân sách, chỉ đường, kiêm luôn việc trông chừng Đại sư tỷ của con — nếu tỷ ấy lại đi lạc trong thành nữa, con vẽ ngay tại chỗ một tấm dư đồ đưa cho tỷ ấy." Trong Nghị Sự Sảnh vang lên mấy tiếng cười nén không nổi. Cơ Tự đỏ bừng mặt: "Ngô từng đi lạc bao giờ đâu! Đó gọi là... đó gọi là khám phá địa hình!" Tiếng cười càng rộ lên to hơn. Trong bụng ngươi hiểu rõ mười mươi: chuyến sai sự này coi như hết đường trốn.|武侠门派|07:20|姬姒:尴尬|none

Tan hội vừa khéo đúng giờ cơm. Cơ Tự sánh bước cùng ngươi đi về phía Hỏa Phòng, dọc đường miệng nàng chẳng ngơi nghỉ phút nào: "Chuyến này ít nhất cũng mất mười ngày. Ngô có lời dặn trước: một, ngủ sớm dậy sớm; hai, chớ tham mát, gió đêm hại gân cốt nhất; ba, tiền bạc phải giấu sát người, dưới chân núi lòng người khó lường, khó tránh gặp phải kẻ móc túi." Nói tới điều thứ ba, nàng móc từ trong ngực ra một chiếc túi tiền thêu hoa, nghĩ ngợi một lát lại móc tiếp chiếc thứ hai, nghĩ nữa rồi móc luôn chiếc thứ ba — nhét hết cả vào trong vạt áo trước ngực, còn vỗ vỗ mấy cái, đắc ý hất cằm: "Ngô đã chuẩn bị ba lớp bảo hiểm. Mặc cho kẻ móc túi cao minh đến đâu, cũng đừng hòng lấy được của ngô nửa đồng tiền kẽm." Ngươi nhìn vạt áo phồng căng cộm lên một cục của nàng, thực sự nhịn không nổi mà buông lời: "Đại sư tỷ, tỷ nhét phồng thế kia thì con cừu béo lộ liễu nhất cả thành Quy Tư chính là tỷ đấy — bọn móc túi khỏi cần tốn công tìm luôn." Bước chân Cơ Tự khựng lại, rướn cổ cãi: "Cái, cái này gọi là hữu bị vô hoạn!"|武侠门派|11:30|姬姒:得意|none

Sáng sớm hôm sau, trước Sơn Môn. Thi Diên Niên đeo tay nải hành lý, sau lưng còn cõng thêm một sọt sách bằng tre — một cuốn "Thuyết Văn", một cuốn "Tây Vực Phong Vật Khảo", hai cuộn Quy Tư cựu chí, bút than, dùi sắt, hồ dán, giấy dầu, túi hương chống ẩm đầy đủ chẳng thiếu thứ gì, người ngoài không biết lại tưởng nàng xuống Quy Tư mở hiệu sách. Thấy ngươi bước tới, nàng nghiêm túc thi lễ ngang vai với ngươi: "Chuyến này làm phiền đệ rồi. Dọc đường Diên Niên có chỗ nào sơ suất, còn mong đệ chiếu cố nhiều." Ngươi ôm quyền đáp lễ: "Khách sáo làm gì. Nhưng đệ khuân sách thì được, chứ Đại sư tỷ mà chạy mất hút thì đừng mong đệ đuổi kịp — khinh công của tỷ ấy giỏi hơn đệ nhiều." Thi Diên Niên che miệng cười khẽ, đôi cánh xanh khẽ rung.|山门|07:30|施延年:微笑|none

Cơ Tự từ đầu kia Sơn Môn đi tới, một tay đặt trên chuôi kiếm, một tay cầm tấm dư đồ, đôi mày nhíu chặt thành một cục. "Kỳ lạ... Quy Tư đáng lẽ ở phía tây bắc cách đây bốn trăm dặm... sao ngô nhìn con đường quan đạo này cứ như dẫn về hướng đông nam..." Ngươi ghé sang nhìn thử, hóa ra nàng cầm ngược tấm dư đồ. Ngươi chẳng động thanh sắc xoay ngược bản đồ lại, chỉ cho nàng xem: "Đại sư tỷ, Quy Tư ở hướng này cơ." "...Ngô biết rồi." Nàng mặt không đổi sắc gấp tấm bản đồ nhét vào tay áo, sải bước hiên ngang đi về đúng hướng.|山道|07:45|姬姒:尴尬;施延年:平静|none

Cả ba bắt đầu lên đường. Hai bên sơn đạo toàn cỏ khô vàng úa, gió từ trên sườn dốc thổi xuống cuốn theo cát bụi mịn. Thi Diên Niên đi đầu tiên, vừa đi vừa nhẩm đọc bài gì đó, bước chân nhẹ nhàng; Cơ Tự đi bọc hậu, chốc chốc lại ngó trước ngó sau, ra dáng bậc cao nhân lão luyện giang hồ. Ngươi vác hành lý đi ở giữa, nghe Đại sư tỷ phía sau lần thứ vô số nhấn mạnh "Ra ngoài bôn ba phải luôn giữ lòng cảnh giác" — dứt lời chưa dứt, nàng đã bước hụt một chân vào hố nông bên đường, thân người nghiêng ngả. Ngươi nhanh tay lẹ mắt đỡ lấy nàng. Nàng đứng vững lại, tai hồ ly khẽ giật, gượng gạo rặn ra một tiếng: "...Đa tạ." Đoạn lại thấy vừa mới khoe khoang mạnh miệng quay lưng đã suýt ngã thật mất mặt, bèn vội vã sải bước vượt lên đầu hàng, đi nhanh hơn bất kỳ ai, chỉ tuyệt nhiên chẳng dám ngoảnh lại nhìn ngươi.|山道|08:00|姬姒:尴尬;施延年:微笑|none
</MAIN_TEXT>

<SUMMARY>
Phủ Thành chủ Quy Tư gửi thư mời Thiên Sơn Phái cử người tới hiệu đính cổ tịch bị ẩm mốc, Phá Trận Tử giao việc này cho Thi Diên Niên. Cơ Tự xung phong đi cùng hộ tống nhưng kỳ thực vì thèm đặc sản Quy Tư; ngươi cũng bị chỉ danh đi theo khuân sách và dẫn đường. Trên đường ra Hỏa Phòng, Cơ Tự lải nhải quy tắc đi xa rồi móc ra ba chiếc túi tiền tự khen ba lớp bảo hiểm, bị ngươi trêu chọc; sáng hôm sau ba người rời môn phái lên đường tới Quy Tư.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Phủ Thành chủ Quy Tư gửi thư mời Thiên Sơn Phái cử người tới hiệu đính cổ quyển; Thi Diên Niên lĩnh mệnh lên đường, Cơ Tự và ngươi đồng hành.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "08:00",
    "用户": {
        "位置变动": "山门"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "不变",
            "位置变动": "山门"
        },
        "姬姒": {
            "好感变化": "不变",
            "位置变动": "山门"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.80,
        "判定依据": "Lĩnh sai lên đường, Cơ Tự cầm ngược dư đồ lại nhét tận ba túi tiền"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Thoại Bản · Thi Diên Niên Hồi thứ hai: Nhập Thành ====================
    {
        id: "SYN_Qiuzi_2",
        name: "Phong Ba Thoại Bản · Nhập Thành",
        priority: 588,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Qiuzi_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Trải qua mấy ngày lặn lội, cuối cùng cũng tới thành Quy Tư. Tường thành cao lớn vững chãi, khí thế còn bề thế hơn Cao Xương ba phần. Ba người tiến vào từ cổng bắc, ập vào tai trước tiên là tiếng búa đập chan chát từ phố rèn Thiên Chùy — đinh đinh đang đang suốt ngày đêm không nghỉ, nghe đồn quá nửa đao kiếm trong thành đều xuất xưởng từ con phố này. Thương nhân người Hồ dắt lạc đà đi ngang qua ngươi, chuông lạc đà leng keng; những Hồ cơ che mạng đứng trên lầu cao cất tiếng rao bán rượu nho; xiên thịt trên lò nướng ven đường xèo xèo tươm mỡ, hương thơm ngào ngạt đủ sức câu mất hồn người. Ngươi hít sâu một hơi, thầm nghĩ: "Quy Tư quả nhiên chẳng phải chốn tầm thường."|街道|10:00|none|none

"Thi sư muội, muội ngửi xem—— đằng kia kìa!" Cơ Tự bỗng túm lấy tay áo Thi Diên Niên, chỉ về một sạp nướng góc phố; mùi thơm nức mũi của món cật cừu nướng đang thuận chiều gió chui thẳng vào mũi nàng. Chưa đợi ngươi kịp lên tiếng, nàng đã bước vọt đi ba bước rồi lại cố phanh gấp, ngoảnh đầu lại nói bằng vẻ mặt nghiêm trang: "Ngô, ngô chỉ qua hỏi giá một chút thôi. Ra ngoài đi xa phải so sánh giá cả ba nhà, đó mới là đạo trị gia." Ngươi và Thi Diên Niên mỗi người một bên, xốc nách lôi vị Đại sư tỷ chỉ định "hỏi giá" này quay trở lại. "Cật cừu nướng hai văn một xiên——" Cơ Tự bị hai người kẹp nách kéo đi mà vẫn cố ngoái đầu hét với lại, "năm văn ba xiên bán không——"|市集|10:15|姬姒:兴奋;施延年:平静|none

Cuối cùng Cơ Tự vẫn chẳng cưỡng nổi sức hấp dẫn của món cật cừu nướng, khiến cả bọn nán lại trước sạp hàng mất gần nửa canh giờ. Nàng lại chọn thêm một hàng bánh hồ bính, đứng bàn luận với chủ sạp từ độ lửa nướng bánh cho tới xuất xứ hạt vừng, mặc cả hăng say mày râu nhảy múa, sau cùng chốt giá ba văn tiền, đắc ý đến mức đuôi hồ ly vẫy tít mù. Lúc rời đi, nàng vẫn chẳng quên quay lại dặn dò đầy nghiêm túc: "Làm ăn phải giữ chữ tín, già trẻ không lừa. Hôm nay ngươi bán cho ngô giá phải chăng, ngày sau buôn bán ắt sẽ hưng thịnh." Chủ sạp cười híp mắt gật đầu lia lịa, chẳng rõ có nghe hiểu được mấy phần. Ngươi và Thi Diên Niên đứng phía sau, trao cho nhau một ánh mắt ngầm hiểu không cần nói thành lời.|市集|10:45|姬姒:得意;施延年:平静|none

Ăn uống no nê xong xuôi, ba người không trì hoãn thêm nữa, men theo đại lộ chính đi thẳng về hướng đông, tới trước cổng Phủ Thành chủ. Trình danh thiếp xong, cánh cổng lớn từ từ mở rộng. Thành chủ đích thân ra nghênh đón — một lão ông râu tóc hoa râm, vận cẩm bào thêu hoa đoàn viên, hành lễ vô cùng chu đáo, lưng khom còn thấp hơn cả hậu bối Thiên Sơn Phái: "Chư vị đường xa vất vả tới đây, thực lòng cảm kích! Chút việc vặt tàng thư của tiểu lão nhi mà phải phiền tới cao đồ Thiên Sơn Phái, thật lấy làm hổ thẹn." Hàn huyên đôi câu xong, ông tự mình dẫn đường băng qua hai lớp sân vườn, tới trước kho tàng quyển. Cánh cửa vừa mở, một luồng mùi ẩm mốc xộc thẳng ra ngoài — mấy chục giá cổ quyển nằm im lìm bên trong, vết sâu đục lốm đốm, có những trục cuốn đến dây buộc cũng mục nát đứt rời. Ngươi thầm ước lượng một lượt trong bụng: chuyến sai sự này, nhanh nhất cũng phải tốn mười ngày nửa tháng.|府邸|11:30|none|none

Thi Diên Niên chẳng lộ nửa nét ngại khó. Nàng đặt hành lý xuống, xắn tay áo, rửa tay sạch sẽ trước tiên, rồi thắp nửa nén hương trước thư án xong mới bắt đầu mở hòm kiểm đếm sách, động tác nhẹ nhàng như sợ làm kinh động tới ai. Ngươi ngồi xổm bên cạnh phụ việc, thấy nàng lúc thì nhíu mày, lúc lại giãn mặt — chỉ là kiểm kê một hòm cổ quyển mốc meo thôi, thế mà nàng làm ra khí thế cứ như đang duyệt binh thiên quân vạn mã vậy. "Cuốn này là bản sao đầu đời Đường," nàng chợt cất tiếng, đầu chẳng buồn ngẩng lên, "giấy là giấy gai Ích Châu, mực là mực tùng yên, chép thiên 'Hán Thư · Tây Vực Truyện', không khớp với danh sách ghi chép của quý phủ. Phải tách riêng ra một mục để khảo đính lại." Ngươi đứng bên nghe mà ù ù cạc cạc, chỉ làm tròn phận sự đưa hồ dán và bút than.|府邸|11:45|施延年:严肃|none

Buổi trưa, sau khi dùng bữa tại phủ Thành chủ, cả ba ra ngoài dạo phố cho thoáng khí. Phố cổ Hán Phong nằm ngay phía tây thành, hai bên đường đá xanh san sát hiệu sách, phường tranh cùng trà lâu. Đi ngang qua một sạp sách nọ, chủ sạp đang gân cổ rao bán, tiếng rao át cả nửa con phố: "Thoại bản ăn khách nhất Quy Tư hiện nay—— 'Hãn Hải Quy Nghĩa Lục'! Đệ nhất đại phái Tây Vực Hãn Hải Minh! Nữ kiếm khách tai hồ ly Kỷ Vô Song, một kiếm đơn thương xông thẳng mười ba sơn trại! Đao quang kiếm ảnh, nhi nữ tình trường, bảo đảm đọc một lần là không buông xuống nổi——"|市集|13:30|none|none

"Nữ kiếm khách tai hồ ly?" Bước chân Cơ Tự đóng đinh tại chỗ, đôi tai hồ ly dựng thẳng đứng lên một tiếng roẹt, "Mọc tai hồ ly giống hệt ngô sao? Ngô phải mua về khảo nghiệm xem thử, kẻ trong sách kia có biết hành hiệp trượng nghĩa, giữ lễ trì chính hay không." Nàng nói mua là mua ngay, móc chiếc túi tiền thêu hoa ra mặc cả qua lại với chủ sạp. Ngươi bật cười, thuận tay cũng nhặt một quyển phòng khi ban đêm buồn chán mang ra đọc giải khuây. Lúc trả tiền, ngươi vô tình liếc thấy Thi Diên Niên — nàng đứng cách hai bước chân, bước chân khẽ khựng lại, vành tai ửng lên một lớp hồng mỏng, môi mấp máy định nói gì đó rồi rốt cuộc lại lặng thinh.|市集|13:45|姬姒:兴奋;施延年:紧张|none

"Thi sư tỷ không mua một quyển à?" Ngươi giơ quyển sách trên tay lên. Thi Diên Niên giật bắn mình như bị bỏng, vội vã dời ánh mắt đi, cúi đầu chỉnh lại cổ tay áo: "Diên Niên... Diên Niên không thích đọc thoại bản." Lúc nói câu ấy, đôi cánh xanh sau lưng nàng gượng gạo thu lại. Cơ Tự thì đã ôm cuốn thoại bản đi xa rồi, vừa đi vừa lẩm bẩm: "Hãn Hải Minh? Cái tên nghe cũng uy phong đấy. Chẳng biết Kỷ Vô Song này dùng kiếm pháp gì..." Ngươi cất sách đi, nghiêng đầu bảo Thi Diên Niên: "Thi sư tỷ, hết giờ nghỉ trưa rồi, quay về tiếp tục hiệu đính sách thôi." Nàng khẽ đáp "Ừm" một tiếng rồi bước theo sau.|市集|14:00|施延年:害羞;姬姒:兴奋|none
</MAIN_TEXT>

<SUMMARY>
Ba người tới Quy Tư, Cơ Tự bị món cật cừu nướng níu chân lại còn mặc cả dặn dò chủ sạp. Trình danh thiếp vào Phủ Thành chủ, Thi Diên Niên rửa tay thắp hương mở hòm điểm sách, nghiêm trang như lâm triều. Buổi trưa dạo phố cổ Hán Phong, thấy sạp sách rao bán "Hãn Hải Quy Nghĩa Lục", Cơ Tự liền mua về khảo nghiệm, ngươi cũng tiện tay mua một quyển, còn Thi Diên Niên đỏ ửng vành tai chẳng nói lời nào.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Các ngươi tới Quy Tư, Cơ Tự như cá gặp nước nơi chợ phiên. Tại sạp sách, mỗi người đều mua một quyển thoại bản ăn khách nhất 'Hãn Hải Quy Nghĩa Lục'.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "14:00",
    "用户": {
        "位置变动": "市集"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "不变",
            "位置变动": "市集"
        },
        "姬姒": {
            "好感变化": "不变",
            "位置变动": "市集"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.80,
        "判定依据": "Nhập thành dạo chợ, Cơ Tự trả giá mua thoại bản"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Thoại Bản · Thi Diên Niên Hồi thứ ba: Dạ Đọc ====================
    {
        id: "SYN_Qiuzi_3",
        name: "Phong Ba Thoại Bản · Dạ Đọc",
        priority: 587,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Qiuzi_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Đêm xuống, dịch quán phía bắc thành. Ban ngày hiệu đính sách đến mỏi nhừ cổ tay, ngươi tắm rửa xong xuôi liền ngả lưng lên giường, ngoài cửa sổ tiếng chuông lạc đà vang lên lúc khoan lúc nhặt, càng khiến người ta buồn ngủ rũ rượi. Ngươi sực nhớ tới cuốn "Hãn Hải Quy Nghĩa Lục" mua ban ngày, bèn với tay lấy từ đầu giường, ghé bên ngọn đèn dầu lật xem giết thời gian. Mấy chương đầu vẫn là truyện giang hồ đứng đắn đàng hoàng — Minh chủ Hãn Hải Minh tụ nghĩa trên núi tuyết, nữ kiếm khách tai hồ ly Kỷ Vô Song một mình xông pha mười ba sơn trại, viết lách có đầu có đũa, đao quang kiếm ảnh chẳng kém gì võ hiệp chính thống.|客房|19:30|none|none

Ngươi đọc đến mí mắt nặng trĩu, đang định ném sách sang bên đi ngủ — nào ngờ lật sang một chương mới, ngòi bút bỗng đổi chiều ngoạn mục. Trang trước vừa viết Kỷ Vô Song dùng kiếm khiêu chiến sơn phỉ, trang sau đã nhảy thẳng sang cảnh động phòng hoa chúc, miêu tả tinh tế nhập vi, hương diễm lộ liễu khôn cùng. Ngươi giật nảy mình ngồi bật dậy thẳng lưng, làm ngọn đèn dầu cũng chao đảo theo hai lượt, cơn buồn ngủ bay sạch không còn một mống. Nửa sau cuốn sách này thế mà lại kích thích đến thế này sao.|客房|20:00|none|none

Đọc kỹ xuống dưới nữa, càng đọc ngươi càng thấy sai sai — nhân vật trong sách toàn dùng hóa danh, nhưng chi tiết lại chính xác đến rợn người: bố cục lầu kinh của Hãn Hải Môn, cách phân chia cơm nước, ngay cả chuyện "chiếc thang lấy sách trên lầu kinh có gắn ròng rọc" cũng viết giống Thiên Sơn Phái y như đúc. Lại thêm vị "Hàn Đàm Trưởng Lão" nắm giữ hình phạt, thân hình trẻ thơ, điểm huyệt nhanh như chớp, lúc dùng hình mí mắt còn chẳng thèm nhếch lên một cái. Ngươi càng đọc càng thấy những dòng miêu tả này quen mắt lạ lùng.|客房|20:10|none|none

Nào là Đại sư tỷ tai hồ ly tham ăn "Kỷ Vô Song", kiếm không rời thân nhưng mù đường hết thuốc chữa; vị tăng nhân trẻ đới phát tu hành, mặt đẹp hơn nữ nhi, đi đâu cũng lưu tình; nữ kiếm khách tai thỏ lạnh lùng tuyệt luân, kiếm thuật đứng đầu Lũng Hữu nhưng vì tâm ma mà phong tâm bỏ kiếm... Ngươi khép sách lại, nhẩm điểm qua một lượt mấy cái hóa danh ấy trong đầu, chỉ thấy cái tên nào cũng quen thuộc đến giật mình — những người này, ngươi biết mặt tất thảy.|客房|20:20|none|none

Ngươi đánh liều thức trắng đêm đọc hết cả cuốn sách. Nhân vật chính trong thoại bản gần như có cảnh ân ái giường chiếu với toàn bộ nhân vật trên dưới Hãn Hải Môn — với nữ kiếm khách tai thỏ "Lăng Sương" có đoạn ẩn dụ luân lý sư đồ, với vị tăng nhân tai sói có màn long dương nơi thiền phòng, thậm chí ngay cả "Hàn Đàm Trưởng Lão" mang hình hài thiếu nữ cũng có một trường đoạn. Văn phong viết cực kỳ triền miên nóng bỏng, thế nhưng từ ngữ lại hết sức điển nhã, chỗ nào cũng dẫn kinh cứ điển. Đoạn lộ liễu nhất chính là cảnh nhân vật chính cùng Đại sư tỷ "Kỷ Vô Song" quấn quýt bên suối nước nóng dưới ánh trăng. Ngươi gập sách lại, chỉ thấy sau gáy lạnh toát.|客房|21:00|none|none

Lật tới trang cuối cùng, ngươi kiểm kê lại một lượt các nhân vật xuất hiện. Tất cả nhân vật có tên có họ trong cả cuốn sách, duy chỉ có một người từ đầu chí cuối chưa từng có bất kỳ cảnh thân mật nào với nhân vật chính — cô nương "Nhan Khanh" ở Tàng Kinh Các. Nàng xuất hiện nhiều nhất, lời thoại dày đặc nhất, nhưng ngòi bút lại viết sạch sẽ trong trẻo nhất. Người khác ai cũng có cảnh ân ái trần trụi, riêng nàng chỉ mài mực, chép sách, cùng nhân vật chính trò chuyện dưới ánh đèn, đến vạt tay áo còn chưa từng chạm nhau lấy một lần. Ngươi đang lấy làm lạ, bèn lật ngược lại một chương——|客房|21:20|none|none

Dưới ánh đèn, nhân vật chính cùng Nhan Khanh ngồi đối diện nhau, Nhan Khanh nhấc bút mài mực, chợt ngẩng đầu nói một câu: "Ngươi chính là Tử Kỳ của Nhan Khanh." Ngươi rầm một tiếng khép phắt cuốn sách lại. Câu nói này ngươi quá đỗi thuộc lòng. Mấy tháng trước, vào ngày đi dạy thay ở Nghĩa Học Đường, trên đường về núi Thi Diên Niên đã từng nói với ngươi — đó rõ ràng là kỷ niệm riêng tư chỉ có hai người biết với nhau, vậy mà lại xuất hiện nguyên văn không sai một chữ trong cuốn thoại bản này.|客房|21:25|none|none

Ngươi mở sách ra lần nữa, ghé sát ánh đèn dầu soi kỹ từng con chữ: văn điệu nửa văn ngôn nửa bạch thoại, thói quen dẫn kinh cứ điển, nét tao nhã thấm đẫm giữa từng hàng chữ — mười phần đều là bút pháp của Thi Diên Niên. Đám viết thuê ngoài chợ chẳng thể viết nổi thứ văn chương này, càng chẳng tài nào bịa ra nổi những chi tiết ấy. Ngươi nhìn chằm chằm hai chữ "Nhan Khanh" hồi lâu: "Thi sư tỷ, tỷ giấu kỹ thật đấy." Ngoài cửa sổ trống canh đã điểm canh hai, vậy mà ngươi chẳng còn chút buồn ngủ nào.|客房|21:30|none|none
</MAIN_TEXT>

<SUMMARY>
Đêm khuya lật xem "Hãn Hải Quy Nghĩa Lục", nửa đầu vẫn là chuyện giang hồ đàng hoàng, nửa sau bỗng trở nên hương diễm lộ liễu khôn tả. Ngươi phát hiện hóa danh trong sách ứng khớp từng người với Thiên Sơn Phái, chi tiết chính xác đến rợn người; cả cuốn sách duy chỉ có "Nhan Khanh" ở Tàng Kinh Các được viết hết sức trong sáng, mà câu "Ngươi chính là Tử Kỳ của Nhan Khanh" nàng nói với nhân vật chính lại chính là lời riêng tư Thi Diên Niên từng nói với ngươi ngày đi dạy thay. Văn phong bút pháp rõ rành rành là của Thi Diên Niên.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Đọc thoại bản ban đêm, ngươi phát hiện hóa danh trong sách khớp từng người với Thiên Sơn Phái; câu nói 'Ngươi chính là Tử Kỳ của Nhan Khanh' chỉ thẳng về phía Thi Diên Niên.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "21:30",
    "用户": {
        "位置变动": "客房"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "不变",
            "位置变动": "客房"
        },
        "姬姒": {
            "好感变化": "不变",
            "位置变动": "客房"
        }
    },
    "剧情基调": {
        "基调归类": "紧张",
        "置信度": 0.70,
        "判定依据": "Đọc thoại bản ban đêm nhìn thấu huyền cơ, tác giả nghi là Thi Diên Niên"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Thoại Bản · Thi Diên Niên Hồi thứ tư: Đối Thư ====================
    {
        id: "SYN_Qiuzi_4",
        name: "Phong Ba Thoại Bản · Đối Thư",
        priority: 586,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Qiuzi_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Sáng sớm hôm sau, ba người dùng bữa điểm tâm xong liền cùng tới Phủ Thành chủ. Thi Diên Niên đi đầu tiên, vẫn lẩm nhẩm đọc nhẩm như thường lệ; Cơ Tự tụt lại phía sau, trong ngực ôm cuốn "Hãn Hải Quy Nghĩa Lục", vừa đi vừa đọc. Nàng đọc rất chậm, đọc cũng rất gian nan — ngươi trông thấy đôi tai hồ ly của nàng đỏ bừng, cứ đọc được hai trang lại phải gập sách niệm thầm hai câu "phi lễ vật thị", thế nhưng vẫn cố nén ngượng lật mở ra xem tiếp. E rằng đây là lần đầu tiên Cơ Tự đọc thứ tiểu thuyết diễm tình như vậy, vừa thẹn thùng lại vừa chẳng nhịn nổi tò mò.|街道|07:30|姬姒:害羞;施延年:平静|none

Ngươi đi bên cạnh Cơ Tự, ban đầu còn thấy nàng đỏ mặt, dần dà mặt chẳng đỏ nữa, đôi mày lại càng nhíu chặt, tai hồ ly cũng từng chút dựng đứng lên, mấy đốt ngón tay bấu chặt trang sách trắng bệch cả ra. Ngươi thấy có điều chẳng ổn, bèn nghiêng đầu hỏi: "Đại sư tỷ, trong sách viết gì mà khiến tỷ tức giận thế?" Cơ Tự rầm một tiếng khép phắt cuốn sách lại, lồng ngực phập phồng lên xuống: "Tức chết ngô mất! Ả nữ nhân này dung mạo hình hài giống ngô nhiều phần, vậy mà hành sự lại khinh phù lãng đãng đến thế, chẳng còn chút phong phạm hiệp nữ nào! Thanh danh của giới hiệp nữ chúng ta đều bị một mình ả làm cho ô uế hết cả rồi!" Nàng càng nói càng giận, đuôi hồ ly dựng cứng đờ: "Nếu để ngô bắt gặp kẻ viết sách này, nhất định phải tìm hắn lý luận một trận, hỏi xem hắn mang tâm địa gì!"|街道|07:35|姬姒:生气|none

Ngươi nghe thấy chẳng ổn, nhưng không vội vạch trần ngay, chỉ tảng lờ ghé sát lại cùng nàng đối chiếu từng trang. "Đại sư tỷ, tỷ xem kỹ lại xem — bố cục của Hãn Hải Minh này: lầu kinh ba tầng, Hỏa Phòng ở phía đông, Nữ Xá ở phía tây. Giống hệt Thiên Sơn Phái chúng ta chẳng sai một ly." Cơ Tự bán tín bán nghi, lật sách lại trang tổng cương, nheo mắt đối chiếu từng chữ một, bước chân cũng chậm hẳn lại.|街道|07:40|姬姒:惊讶|none

"Còn vị 'Hàn Đàm Trưởng Lão' chưởng quản hình phạt này, thân hình trẻ thơ, điểm huyệt nhanh như điện, lúc dùng hình mí mắt còn chẳng buồn nhếch..." Cơ Tự càng đối chiếu càng kinh hãi, giọng hạ thấp hẳn xuống, "Sao càng nhìn càng giống Động Đình trưởng lão vậy?" Ngươi gật đầu, chẳng nói năng gì, chỉ ra hiệu nàng lật tiếp xuống dưới. Ngón tay lật sách của nàng bắt đầu run rẩy, sắc mặt từng chút tái nhợt đi.|街道|07:45|姬姒:紧张|none

Ngươi lại chỉ thêm một chỗ: "Còn vị nữ kiếm khách tai thỏ lạnh diễm 'Lăng Sương' này——" Cơ Tự buột miệng thốt lên: "Giống Linh sư muội..." Lời vừa ra khỏi miệng, chính nàng cũng sững người lại. Bao nhiêu tình tiết khó coi trong sách lập tức có chỗ đối chiếu rành rành.|街道|07:48|姬姒:紧张|none

Ngươi thản nhiên bồi thêm câu cuối cùng: "Trong sách còn có một vị Đại sư tỷ tai hồ ly tóc bạc, chỉ vì một miếng thịt nướng mà làm trễ nải lộ trình..." Cơ Tự ôm cuốn sách đứng chết trân như tượng đá. Cuốn sách tuột khỏi tay nàng, rơi "bộp" xuống nền đá xanh, trang sách lật mở ra vừa khéo là chương Kỷ Vô Song cùng nhân vật chính triền miên bên suối nước nóng dưới trăng. Nhân vật nữ hiệp "khinh phù lãng đãng" mà nàng vừa mắng xối xả, nguyên mẫu lại chính là bản thân nàng.|街道|07:50|姬姒:尴尬|none

Đôi tai hồ ly của Cơ Tự từ từ xẹp xuống, chóp tai đỏ lựng như sắp nhỏ máu. Hồi lâu sau nàng mới nghẹn ra được một câu: "Ngô... ngô còn tưởng chỉ là trùng hợp dung mạo bên ngoài..." Ngươi nín cười cúi xuống nhặt sách lên, phủi sạch bụi rồi nhét lại vào lòng nàng. Thi Diên Niên đi trước một đoạn rồi quay lại tìm, nhìn ngươi rồi lại nhìn Cơ Tự, đôi mắt hạnh xanh biếc ngập tràn khó hiểu: "Đại sư tỷ? Sao sắc mặt tỷ khó coi thế?"|街道|07:55|姬姒:害羞;施延年:平静|none

Cơ Tự lắc đầu lia lịa: "Không, không có gì! Mau đi thôi kẻo muộn!" Nàng nhét phắt cuốn sách vào trong ống tay áo, sải bước đi nhanh hơn bất kỳ ai. Đi được một lúc lâu, nàng lại chậm bước lại, ghé sát bên ngươi, giọng run rẩy: "Kẻ viết sách này... không phải người dưới núi. E là ở ngay trong người nhà chúng ta đấy." Ngươi liếc nhìn nàng một cái, chẳng vạch trần cái tên ấy ra.|街道|08:00|姬姒:害怕|none
</MAIN_TEXT>

<SUMMARY>
Sáng hôm sau trên đường tới Phủ Thành chủ, Cơ Tự đọc thoại bản đến tức tối; ngươi hỏi mới hay nàng đang giận nhân vật "Kỷ Vô Song" trong sách quá đỗi lẳng lơ. Ngươi cùng nàng đối chiếu từng chi tiết — mọi miêu tả trong sách đều khớp hoàn toàn với người của Thiên Sơn Phái, khiến Cơ Tự sững sờ nhận ra "Kỷ Vô Song" nàng chửi nãy giờ chính là mình, còn tác giả chắc chắn nằm ngay trong nội bộ bản phái.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Trên đường đi ngươi cùng Cơ Tự đối chiếu cuốn sách, hóa danh trong sách khớp sạch với người của Thiên Sơn Phái, khiến Cơ Tự muộn màng nhận ra mà chết sững tại chỗ.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "08:00",
    "用户": {
        "位置变动": "街道"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "不变",
            "位置变动": "街道"
        },
        "姬姒": {
            "好感变化": "不变",
            "位置变动": "街道"
        }
    },
    "剧情基调": {
        "基调归类": "紧张",
        "置信度": 0.70,
        "判定依据": "Đối chiếu ra hết người Thiên Sơn Phái, Cơ Tự muộn màng nhận ra chết sững"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Thoại Bản · Thi Diên Niên Hồi thứ năm: Ngửa Bài ====================
    {
        id: "SYN_Qiuzi_5",
        name: "Phong Ba Thoại Bản · Ngửa Bài",
        priority: 585,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Qiuzi_4' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Buổi chiều cùng ngày, thư phòng Phủ Thành chủ. Ba người vẫn hiệu đính tu bổ cổ tịch như thường lệ; Cơ Tự đang chép mục lục bên giá sách kế bên, ngòi bút sột soạt vang đều. Ngươi ôm hai cuộn sách cũ ghé sát bên Thi Diên Niên, làm bộ đưa hồ dán rồi hạ giọng bắt chuyện: "Thi sư tỷ, cuốn 'Hãn Hải Quy Nghĩa Lục' ấy đệ đọc xong rồi, viết hay thật đấy." Bàn tay lật trang của Thi Diên Niên khẽ khựng lại, nàng ậm ừ một tiếng mà chẳng ngẩng đầu. Ngươi giữ vẻ mặt bình thản, hạ giọng thấp thêm nửa phần: "Cô nương Nhan Khanh ở Tàng Kinh Các trong sách có nói với nhân vật chính một câu—— tỷ bảo có khéo không cơ chứ, giống hệt từng chữ từng lời hôm về núi sư tỷ từng nói với đệ."|府邸|14:00|施延年:紧张|none

Cả người Thi Diên Niên cứng đờ bên thư án. Nỗi hổ thẹn và căng thẳng đồng loạt dồn hết lên mặt, tay run lên một cái khiến chiếc dùi đóng sách đâm thẳng vào đầu ngón tay — máu rỉ ra thành giọt, chiếc dùi rơi "keng" xuống sàn. Nàng chẳng màng tới đau đớn, đôi cánh xanh vung mạnh mở ra rồi khép lại, chóp cánh quệt trúng chân thư án làm đổ nhào cả một tập mục lục.|府邸|14:05|施延年:特殊CG2|none

Cơ Tự nghe động tĩnh liền ló đầu ra từ sau giá sách. Thấy đầu ngón tay Thi Diên Niên rướm máu, dùi sắt rơi dưới đất, vẻ mặt lại sắp sửa òa khóc đến nơi, Cơ Tự lập tức tưởng rằng ngươi vừa buông lời hỗn láo bắt nạt sư muội — nàng đặt phịch cuộn sách xuống, xắn tay áo lao thẳng sang đây: "Giỏi lắm, nhữ thế mà dám ức hiếp Thi sư muội——" Ngươi vừa định giải thích, Thi Diên Niên chợt mở miệng. Giọng nàng run rẩy đứt quãng, nhưng từng chữ từng lời đều cắn rõ ràng: "Đại sư tỷ... không liên quan tới đệ ấy đâu."|府邸|14:08|施延年:特殊CG2|none

Thi Diên Niên đứng dậy, hướng về phía hai người cúi rạp mình vái chào, đầu cúi thấp tới mức chiếc trâm cài tóc suýt nữa trượt rơi: "'Hãn Hải Quy Nghĩa Lục', chính là do Diên Niên viết. Quyển nào cũng thế." Cả thư phòng lặng ngắt đến mức nghe rõ tiếng gió thổi ngoài cửa sổ. Lời trách mắng của Cơ Tự nghẹn ứ nơi cổ họng, hai ống tay áo xắn dở lơ lửng giữa không trung, nhất thời chẳng biết nên buông xuống hay xắn tiếp. Ngươi cũng chẳng ngờ nàng lại tự mình nhận hết, sững người một thoáng rồi ngược lại thấy nhẹ nhõm trong lòng.|府邸|14:10|施延年:特殊CG2|none

Thi Diên Niên từ từ đứng thẳng người dậy, giọng nói dần bình ổn trở lại: "Năm kia hạ sơn tới Y Châu mua văn phòng tứ bảo, tình cờ đi ngang qua một tòa trà lâu, đúng lúc gặp người kể chuyện đang kể đoạn chuyện cũ thời Tùy Đường; chẳng hay từ lúc nào nghe mê mẩn, nhớ lại những ngày thơ ấu nghe kể chuyện ở hiệu sách Vị Châu. Về núi rồi nhất thời ngứa tay, bèn đem người và chuyện quanh mình viết thành thoại bản để giải khuây — nào ngờ càng viết càng say mê, một phát chẳng dừng lại nổi. Bản thảo ban đầu chỉ truyền tay nhau chép trong đám nữ đệ tử, chẳng hiểu sao lại lọt xuống dưới núi, lọt vào mắt xanh của thư thương Quy Tư rồi bị in thành sách. Đến lúc Diên Niên hay tin thì 'Hãn Hải Quy Nghĩa Lục' đã nổi khắp Tây Vực, muốn thu hồi cũng chẳng kịp nữa rồi." Nàng cụp mắt xuống, giọng thấp dần: "Diên Niên không hề có ác ý gì. Chỉ là... viết thành thói quen rồi. Trong đầu tự động nghĩ ra đoạn kế tiếp. Nghĩ xong mà không viết xuống giấy thì trằn trọc chẳng ngủ yên được."|府邸|14:15|施延年:特殊CG2|none

Cuối cùng Cơ Tự cũng hoàn hồn, cái tính cổ hủ cứng nhắc lại bốc lên ngùn ngụt: "Phi lễ vật thị, phi lễ vật ngôn! Hành vi này của Thi sư muội thật làm nhục nhã tư văn, bại hoại phong hóa! Nếu để trưởng lão biết được——" Nàng nói được nửa chừng, bỗng nhớ ra điều gì, giọng nhỏ hẳn lại. Ngươi thấy ánh mắt nàng láo liên, đoán ngay nàng cũng vừa nhớ tới nguyên mẫu vị "Hàn Đàm Trưởng Lão" trong sách — thực sự để Hình phạt Trưởng lão biết chuyện, kẻ đầu tiên chẳng chạy thoát e rằng chính là tác giả cuốn sách.|府邸|14:20|姬姒:生气;施延年:害羞|none

Bài giáo huấn bị tắc tịt, Cơ Tự bèn chuyển mũi dùi sang nhân vật "Kỷ Vô Song" trong sách — nữ tử kia quấn quýt cùng nhân vật chính bên suối nước nóng dưới trăng, chỉ bị đối phương khẽ vuốt ve "cốc thực" liền mềm nhũn đầu hàng, mất sạch khí tiết. "Ngô tuy tham ăn thật, nhưng cũng đâu tới mức ham ăn đến độ ấy!" Ngươi nghe mà thấy sai sai quá đỗi, bèn hỏi vặn lại một câu: "Đại sư tỷ, tỷ đọc có hiểu trong sách viết cái gì thật không đấy? Tỷ có biết 'cốc thực' là cái gì không?" Cơ Tự hùng hồn đáp: "Chẳng lẽ không phải đồ ăn sao?"|府邸|14:25|姬姒:不满;施延年:害羞|none

Mặt Thi Diên Niên thoắt cái đỏ bừng như gấc. Nàng ấp úng hồi lâu, giọng nhỏ đến mức gần như chẳng nghe thấy: "Cốc thực... là, là nơi thầm kín của nữ tử..." Cơ Tự chết sững như gà gỗ. Thì ra những chuyện Kỷ Vô Song "khinh phù lãng đãng" trong sách còn hạ lưu hơn điều nàng tưởng tượng gấp trăm lần. Chết người hơn cả là: đoạn triền miên bên suối nước nóng dưới trăng kia rõ ràng viết về Kỷ Vô Song và nhân vật chính — mà nguyên mẫu nhân vật chính lại đang đứng sờ sờ ngay trước mặt nàng đây.|府邸|14:30|施延年:害羞;姬姒:惊讶|none

Đôi tai hồ ly của Cơ Tự từ chóp tai dần dần đỏ rực lên, chiếc đuôi "bùm" một tiếng xù to như chiếc quạt bồ. Nàng chẳng dám nhìn ngươi, quay phắt mặt úp vào tường, bờ vai run nhẹ: "Ngô... ngô còn tưởng thứ đó là món gì ăn ngon lắm..." Giọng vừa thẹn vừa giận, lẫn cả chút nức nở chực khóc. Ngươi nhịn cười đến quặn cả ruột nhưng tuyệt chẳng dám phát ra tiếng — da mặt vị Đại sư tỷ này lúc này mỏng manh vô cùng.|府邸|14:35|姬姒:紧张|none

Xét theo tình nghĩa, nàng phải che chở hậu bối; xét theo môn quy, nàng phải bẩm báo trưởng lão; xét theo tính nết, nàng lại chẳng nỡ tố giác một tiểu sư muội lớn lên ngay dưới mí mắt mình. Cơ Tự quay lưng lại, nghẹn giọng buông một câu: "Chuyện này... đợi ngô nghĩ ra một chương trình xử lý!" Nói đoạn liền bỏ chạy bán sống bán chết ra khỏi thư phòng.|府邸|14:40|姬姒:尴尬|none

Cơ Tự vừa che mặt lao ra khỏi cửa, ngươi liền ghé sát lại bên Thi Diên Niên, hạ giọng đủ để chỉ hai người nghe thấy: "Thi sư tỷ, đệ sẽ không đi tố giác tỷ, cũng chẳng ép tỷ đốt sách đâu. Huống hồ — tỷ viết quả thực rất hay, đốt đi thì phí lắm. Chỉ có điều, lần sau viết loại thoại bản này nữa, có thể tìm đệ bàn bạc thử một chút." Thi Diên Niên ngẩng đầu lên; trong đầu nàng đã diễn tập đủ ba lần kết cục thảm khốc nhất — đốt sách, úp mặt vào tường, trục xuất khỏi sư môn — duy chỉ chưa từng nghĩ tới kết cục này. Đôi cánh xanh bỗng xòe rộng rồi thu lại, giọng run rẩy: "Bàn, bàn bạc sao?"|府邸|14:50|施延年:惊讶|none

Ngươi gật đầu, tiện thể góp thêm một lời chỉ điểm chuyên môn: "Mỗi lần tỷ muốn phản bác nhưng lại ngại không dám mở miệng, tay tỷ thường giơ lên ngang sống mũi một nửa rồi lại hạ xuống — cứ như định đẩy gọng kính, xong lại sực nhớ mình chẳng đeo kính vậy. Chắc tự tỷ cũng chẳng để ý đâu — cô nương Nhan Khanh trong sách cũng nên có động tác nhỏ này mới phải." Thi Diên Niên ngẩn người, cúi xuống nhìn bàn tay mình, lúc này mới nhận ra xưa nay chưa từng có ai nhắc với nàng điều đó. Nàng vội vàng móc bút than ra, ghi chép ngay lên trang giấy bên bàn, viết xong lại ngẩng đầu nhìn ngươi, trong mắt ngập tràn vẻ tán thưởng và cảm kích.|府邸|15:00|施延年:微笑|none
</MAIN_TEXT>

<SUMMARY>
Chiều hôm sau lúc hiệu đính sách, ngươi khẽ vạch trần Thi Diên Niên; nàng hoảng hốt đâm dùi vào tay khiến Cơ Tự xông vào giáo huấn, Thi Diên Niên đành chủ động thừa nhận. Cơ Tự lôi "Kỷ Vô Song" ra mắng rồi ngây thơ tưởng "cốc thực" là món ăn, được Thi Diên Niên ấp úng giải thích đó là chỗ thầm kín nữ nhi, khiến Cơ Tự xù lông úp mặt vào tường bỏ chạy với câu "đợi ngô nghĩ ra chương trình". Sau khi Cơ Tự đi khuất, ngươi cam đoan không tố giác, ngỏ ý cùng nàng bàn bạc bản thảo mới và chỉ ra thói quen đưa tay như đẩy kính của nàng, khiến nàng vội vàng ghi chép lại.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Ngươi vạch trần Thi Diên Niên chính là tác giả 'Hãn Hải Quy Nghĩa Lục', nàng chủ động thú nhận. Vụ hiểu lầm chữ 'cốc thực' của Cơ Tự tạo nên màn cười ra nước mắt, còn ngươi khẳng định sẽ không tố giác và nguyện làm độc giả đầu tiên của nàng.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "15:00",
    "用户": {
        "位置变动": "府邸"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "上升",
            "位置变动": "府邸"
        },
        "姬姒": {
            "好感变化": "不变",
            "位置变动": "府邸"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.70,
        "判定依据": "Ngửa bài thú nhận, hiểu lầm cốc thực gây cười cao trào, kết thành bí mật chung"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Thoại Bản · Thi Diên Niên Hồi thứ sáu: Duyệt Bản Thảo ====================
    {
        id: "SYN_Qiuzi_6",
        name: "Phong Ba Thoại Bản · Duyệt Bản Thảo",
        priority: 584,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Qiuzi_5' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Tối hôm đó trở về dịch quán, Thi Diên Niên quả nhiên ôm một xấp bản thảo dày cộp tìm tới thật. Dưới ngọn đèn dầu, nàng đặt tập bản thảo lên bàn ngươi, nghiêm nghị nói: "Đây là những hồi mục Diên Niên mới viết, phiền đệ duyệt hiệu giúp." Nói là duyệt hiệu, kỳ thực nàng viết cẩn thận tỉ mỉ hơn bất kỳ ai, ngươi muốn bới móc tìm lấy vài lỗi sai chính tả cũng khó. Thế nhưng — vừa lật trang đầu tiên ra là ngươi hiểu ngay, vị tài nữ này ngoài miệng chẳng nói, trong lòng lại coi câu "lần sau có thể tìm đệ bàn bạc" của ngươi là thật rồi, đường hoàng xem ngươi như người đồng sáng tác.|客房|19:30|施延年:严肃|none

Mấy đêm liền sau đó, Thi Diên Niên dứt khoát ôm cả văn phòng tứ bảo sang phòng ngươi, đặt một ngọn đèn dầu, bày nghiên bút rồi ngồi ngay tại thư án của ngươi mà viết. Nàng viết cực nhanh, một buổi tối có thể viết liền ba hồi, viết xong trang nào đưa ngươi đọc trang ấy, ngươi vừa đọc vừa khoanh chấm góp ý, nàng lại căn cứ theo lời phê của ngươi mà chép sửa lại — xấp bản thảo trên đầu bàn cứ thế cao dần lên từng ngày. Cơ Tự cũng từng sang "dự thính" mấy lượt, nhưng cứ nghe được nửa đoạn là lại bịt chặt tai hồ ly chạy biến.|客房|20:00|施延年:微笑;姬姒:平静|none

Thi Diên Niên hễ đã bắt tay vào viết bản thảo là hệt như biến thành một con người khác vậy; đôi lúc văn tứ ùa tới, bàn tay đang định mài mực dừng sững giữa không trung, mặc kệ thỏi mực gác bên thành nghiên, ngưng thần giây lát rồi lại hạ bút như bay; có lúc tranh luận với ngươi cách dùng một chữ, nhất quyết chẳng nhượng nửa bước, dẫn kinh cứ điển rành rành; viết tới đoạn gay cấn, đầu chẳng buồn ngẩng lên, chỉ khẽ buông một tiếng "Chớ lên tiếng". Tim đèn kết hoa hết lần này tới lần khác mà nàng chẳng hề hay biết. Nỗi thẹn thùng, ánh mắt người ngoài, tiếng trống canh ngoài cửa sổ, thảy đều bị gạt ra bên ngoài khoảng trời riêng ấy.|客房|20:30|施延年:平静|none

Tối hôm ấy, ba người ngồi hóng mát trong sân dịch quán; suy nghĩ mấy ngày trời, cuối cùng Cơ Tự cũng nghĩ xong "chương trình xử lý" của nàng. Nàng nghiêm mặt tuyên bố: "Chuyện thoại bản kia, ngô coi như chưa từng hay biết." Ngay sau đó nàng lại gượng gạo giao ước ba điều với hai người: "Thứ nhất, tuyệt đối không được viết về các nữ đồng chưa hành lễ cập kê trong môn phái; thứ hai, bản thảo mới bắt buộc phải qua mắt ngô — nếu có chỗ nào tổn hại thanh danh Thiên Sơn Phái thì phải xóa sửa."|庭院|20:00|姬姒:严肃;施延年:平静|none

Đến điều thứ ba, nàng ấp úng hồi lâu, đuôi hồ ly quét qua quét lại đầy bất an, sau cùng đỏ mặt rặn ra một câu: "Hai người các ngươi một kẻ dám viết một kẻ dám bịa, nếu không có người đứng bên giám sát, ai biết sẽ viết ra thứ văn tự hoang đường gì — ngô, ngô phải đích thân có mặt đốc thúc!" Ngươi và Thi Diên Niên nhìn nhau một cái, nhớ tới dáng vẻ chật vật chạy trối chết của Đại sư tỷ mấy đêm vừa qua, suýt chút nữa chẳng nín được cười.|庭院|20:15|姬姒:尴尬;施延年:害羞|none

Qua thêm mấy đêm nữa, lúc duyệt bản thảo ngươi bỗng nhận ra có chỗ chẳng đúng lắm. Lô bản thảo này viết ít nhất cũng hơn mười nhân vật, thế nhưng gần như tất cả nữ nhân vật đều có cảnh ân ái giường chiếu với nhân vật chính trong sách — mà tính nết, tác phong, thậm chí cả vài tật xấu nhỏ của nhân vật chính kia rõ ràng giống ngươi như đúc. Ngươi đặt tập bản thảo xuống, hỏi thẳng điều đã nghẹn mấy hôm nay: "Thi sư tỷ, tỷ viết về người của Thiên Sơn Phái, sao thiên nào cũng có mặt đệ thế? Đến cả cảnh giữa Đại sư huynh và đệ mà tỷ cũng viết được — đệ nói rõ trước nhé, đệ không có sở thích đó đâu. Đệ chỉ không hiểu, vì sao tỷ nhất định phải chọn đệ làm nhân vật chính trong sách?"|客房|20:30|施延年:平静|none

Thi Diên Niên giơ ngón tay lên, vẻ mặt nghiêm túc đếm rành rọt ba lý do chọn nhân vật chính: "Thứ nhất, đệ là đệ tử mới nhập môn, lai lịch trong sạch, không bị chuyện cũ ràng buộc; thứ hai, hiện tại đệ chưa có chức sự cố định, đi đâu cũng hợp lý, rất tiện để sắp đặt tình tiết." Điều thứ ba — nàng khựng lại một nhịp, giọng hạ thấp xuống — "{{user}} sư đệ xưa nay khiêm nhường ôn hòa, dễ gần thân thiện, tính tình ôn nhuận như ngọc, là tấm gương mẫu mực tuyệt vời." Ngươi nghe mà ngượng chín mặt, nàng trái lại còn nghiêm túc bổ sung thêm một câu: "Diên Niên chọn nhân vật chính, chẳng chỉ nhìn tướng mạo bên ngoài, mà còn coi trọng nội hàm tu dưỡng bên trong nữa."|客房|20:40|施延年:严肃|none

Cơ Tự chẳng biết tựa cửa nghe lỏm từ bao giờ, gật đầu tán thành: "Ừm, lời này quả không sai." Nói xong chính nàng cũng thấy hơi kỳ, bèn hắng giọng nói thêm một câu: "Ý ngô là... viết sách khảo chứng phải nghiêm cẩn như thế."|客房|20:45|姬姒:尴尬;施延年:平静|none

Ngươi chẳng bị câu chen ngang của Cơ Tự làm phân tâm, lại lật bản thảo về một trang cũ, chỉ thẳng vào hai chữ "Nhan Khanh" trong sách: "Vậy vì sao duy chỉ có nàng ấy — Nhan Khanh lấy nguyên mẫu từ chính tỷ — lại chẳng có bất kỳ một cảnh vượt lễ nào cả?" Những ngón tay của Thi Diên Niên từ từ khép lại, đôi cánh xanh lặng lẽ buông thõng xuống. Nàng chẳng trả lời. Tim đèn trong phòng nổ "tách" một tiếng, ánh sáng chập chờn rung rinh trên gương mặt nàng. Ngươi chợt thấy hơi hối hận vì sự đường đột của bản thân.|客房|20:55|施延年:害羞|none

"Không còn sớm nữa rồi." Thi Diên Niên gom tập bản thảo thành một xấp ôm vào lòng, giọng nói thấp khẽ, "Diên Niên để hôm khác trả lời đệ vậy." Nàng bước tới cửa, lại ngoảnh đầu liếc nhìn ngươi một cái, đôi cánh xanh khẽ run lên, rốt cuộc chẳng thốt thêm lời nào. Cánh cửa khép lại nhẹ nhàng. Ngươi nhìn chằm chằm ngọn đèn dầu trên bàn, trong lòng đã mơ hồ có một đáp án sắp sửa gọi tên.|客房|21:00|施延年:害羞|none
</MAIN_TEXT>

<SUMMARY>
Cơ Tự đặt ra ba điều ước thúc giám sát. Thi Diên Niên đưa bản thảo mới cho ngươi duyệt hiệu hết đêm này qua đêm khác. Đêm nay ngươi rốt cuộc cất tiếng hỏi: vì sao chương nào cũng có bóng dáng ngươi, duy chỉ có Nhan Khanh lại viết thật thanh khiết? Nàng đưa ra ba lý do khảo chứng để lảng tránh, lại được Cơ Tự chen ngang, sau cùng vẫn chẳng trả lời câu hỏi "vì sao riêng Nhan Khanh không viết", chỉ hẹn hôm khác đáp lời.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Thi Diên Niên giao bản thảo mới cho ngươi duyệt hiệu; đọc qua một lượt bản thảo xong ngươi liền đặt câu hỏi: vì sao thiên nào cũng có ngươi, duy chỉ Nhan Khanh là bỏ trống? Nàng chỉ đáp ngày mai sẽ trả lời.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "21:00",
    "用户": {
        "位置变动": "客房"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "上升",
            "位置变动": "客房"
        },
        "姬姒": {
            "好感变化": "不变",
            "位置变动": "客房"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Sinh hoạt duyệt bản thảo hằng ngày, nhân vật chính đặt câu hỏi về bí ẩn Nhan Khanh"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Thoại Bản · Thi Diên Niên Hồi thứ bảy: Thổ Lộ ====================
    {
        id: "SYN_Qiuzi_7",
        name: "Phong Ba Thoại Bản · Thổ Lộ",
        priority: 583,
        conditions: {
            currentSpecialEvent: { equals: 'SYN_Qiuzi_6' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'tianshanpai' },
            "playerTalents.魅力": { add: 3 }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Mấy ngày sau đó, Thi Diên Niên chẳng hề sang phòng ngươi viết bản thảo nữa. Sáng sớm tinh mơ mỗi ngày, bản thảo viết tối hôm trước đã được bọc vuông vắn gọn gàng trong mảnh vải xanh, đặt ngay ngắn trước cửa phòng ngươi — rõ ràng nàng đã tới, nhưng lại chẳng chịu gõ cửa. Ban ngày hiệu đính sách nàng vẫn có mặt, chỉ là ít nói hẳn đi; thỉnh thoảng ánh mắt vô tình chạm nhau, đôi cánh xanh khẽ khép lại một nhịp rồi nàng cúi đầu tiếp tục sắp xếp cổ tịch, cứ như chưa từng có chuyện gì xảy ra. Trong lòng ngươi ngày càng thấy khó chịu. Đêm đó mình hỏi thẳng thừng quá — "vì sao riêng Nhan Khanh không viết", câu hỏi có lẽ chẳng sai, chỉ là chọn sai thời điểm mà thôi. Ngươi không chắc nàng có đang giận hay không, cũng chẳng dám hỏi lại, chỉ lặng lẽ xếp mấy tập bản thảo đã duyệt xong xuống dưới đáy chồng giấy trên bàn, coi như gác chuyện này sang một bên.|藏经阁|21:00|施延年:悲伤|none

Trở về Thiên Sơn Phái rồi, sinh hoạt lại quay về nhịp điệu cũ — khóa sớm, luyện võ, làm tạp vụ; Thi Diên Niên gặp ngươi vẫn mỉm cười chắp tay chào như thường, chỉ có câu chuyện đêm đó dường như đã bị cả hai ngầm ăn ý để lại nơi dịch quán thành Quy Tư rồi. Mãi cho tới một buổi tối sau giờ khóa chiều tan học, nàng bỗng từ sau cây cột hành lang gọi giật ngươi lại: "Sư đệ... Tàng Kinh Các mới nhập về mấy cuộn Tây Vực tân chí, Diên Niên muốn nhờ đệ qua xem giúp một chút." Ngươi theo nàng bước xuyên qua dãy hành lang chìm trong màn đêm, đẩy cửa bước vào Tàng Kinh Các. Nàng châm một ngọn đèn, pha hai chén trà, nhưng mấy cuộn Tây Vực tân chí đã hẹn lại chẳng lấy lấy một quyển, mà đi thẳng tới dãy giá sách sâu nhất bên trong, ngồi xổm xuống, nâng từ góc đáy cùng lên một chiếc hộp gỗ cũ kỹ. Chiếc hộp mở ra, bên trong là một cuốn sách mỏng manh, trên bìa chẳng đề tựa sách. Nàng đặt nó lên thư án, vành tai ửng lên sắc hồng nhạt: "Diên Niên... tới trả lời câu hỏi hôm nọ của đệ đây."|藏经阁|21:15|施延年:害羞|none

Nàng lại vô thức đưa tay ấn nhẹ lên cuốn sách mỏng ấy, như sợ nó bay mất. "Thật ra... trong xấp bản thảo đưa đệ mấy hôm trước, Diên Niên còn giấu lại một quyển. Chẳng dám đưa cho đệ xem. Trước đây đệ hỏi, vì sao cả cuốn sách duy chỉ không có Nhan Khanh — kỳ thực ta đã viết rồi." Nàng ép giọng thấp xuống hơn nữa, "Cuốn sách mỏng này, chính là quyển viết về Nhan Khanh."|藏经阁|21:20|施延年:害羞|none

"Quyển này, viết bốn lần, đốt bốn lần." Nàng đứt quãng kể, "Mỗi lần viết chưa tới vài trang, liền cảm thấy người trong sách ở quá gần mình, chẳng còn cảm giác chân thực, mơ màng như đang nằm mộng — viết được một chữ, ngược lại phải xóa đi ba chữ. Đây là bản thứ năm, chẳng nỡ đốt nữa." Ngươi đón lấy lật mở ra xem — cuốn sách mỏng nhẹ hẫng không chút trọng lượng, bên trong chỉ còn lác đác vài trang giấy.|藏经阁|21:25|施延年:平静|none

Trong cuốn sách mỏng viết về cảnh Nhan Khanh cùng nhân vật chính ngày ngày giữ gìn Tàng Kinh Các, một người đọc sách, một người mài mực thêm hương, tình nồng ý đượm nhất cũng chỉ dừng lại ở đôi chút kề cận âu yếm. Những trang giấy phía sau đều bị xé bỏ, đứt đoạn lưng chừng. Ngươi nhìn chằm chằm trang giấy cuối cùng ấy rất lâu. Nàng viết thấu dục vọng của tất cả mọi người, duy chỉ chẳng giữ nổi tâm tư của chính mình.|藏经阁|21:30|施延年:悲伤|none

Đầu Thi Diên Niên càng cúi thấp hơn, đôi cánh xanh sau lưng thu chặt lấy thân mình. "Những cảnh của Nhan Khanh, Diên Niên chẳng viết tiếp nổi. Hễ hạ bút xuống thảy đều hóa thành mộng huyễn bào ảnh, ngẫm ra chỉ tại người khó tự dối lòng..." Nàng bỗng ngẩng đầu lên, trong mắt phủ một làn sương mỏng, "Đây... chính là quyển sách Diên Niên chẳng dám giao cho đệ duyệt hiệu. Hôm nay bày ra trước mặt đệ, đã là dốc cạn cả gan dạ bình sinh của Diên Niên rồi."|藏经阁|21:40|施延年:害羞|none

Ngươi trầm mặc giây lát, nhẹ nhàng khép cuốn sách mỏng lại, đặt về bên tay nàng. Ngươi hơi ngượng ngùng nói: "Đã nhận lời giúp tỷ đồng sáng tác — nếu thấy thiếu cảm giác chân thực, câu chuyện của Nhan Khanh trong sách, chúng ta có thể cùng nhau tìm tư liệu, cùng nhau cấu tứ." Lời vừa thốt ra, chính ngươi mới giật mình nhận ra có gì đó sai sai: câu chuyện của Nhan Khanh vốn dĩ viết về tỷ ấy với ngươi, mời nàng "cùng nhau tìm tư liệu, cấu tứ" nào khác gì bày tỏ tâm ý ngay trước mặt? Mang tai ngươi khẽ nóng bừng lên, sợ lại đường đột với nàng thêm lần nữa, vội muốn nói chữa lại nhưng lại sợ càng tô càng đen.|武侠门派|21:50|施延年:害羞|none

Đôi cánh xanh của Thi Diên Niên khẽ run lên một nhịp, vành tai ửng lên sắc hồng phớt. Nàng ôm cuốn sách mỏng vào lòng, ôm nâng niu hết mực, hồi lâu sau mới khẽ đáp một tiếng: "...Được." Tiếng đáp ấy nhẹ tênh, như sợ làm kinh động ánh trăng ngoài song cửa. Ngoài cửa sổ ánh trăng dịu dàng vằng vặc, giữa gian phòng ngập tràn hương sách, cả hai chẳng ai nói thêm lời nào nữa.|武侠门派|22:00|施延年:害羞|none
</MAIN_TEXT>

<SUMMARY>
Sau buổi khóa chiều, Thi Diên Niên mời ngươi tới Tàng Kinh Các, lôi từ góc khuất ra một cuốn sách giấu riêng ngoài xấp bản thảo duyệt hiệu — chính là quyển viết về Nhan Khanh. Viết bốn lần đốt bốn lần, bản thứ năm chỉ còn sót lại vài trang cuối: hai người trong sách cùng canh giữ Tàng Kinh Các, kề cận vấn vương rồi lại đứt đoạn giữa chừng. Nàng dốc hết can đảm cho ngươi xem bí mật thiếu nữ hoài xuân ấy, ngươi nhận lời cùng nàng tìm tư liệu cấu tứ, còn nàng khe khẽ đáp một tiếng "Được".
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "22:00",
    "用户": {
        "位置变动": "藏经阁"
    },
    "当前NPC": {
        "施延年": {
            "好感变化": "大幅上升",
            "位置变动": "藏经阁"
        }
    },
    "剧情基调": {
        "基调归类": "暧昧",
        "置信度": 0.90,
        "判定依据": "Bí mật thiếu nữ hoài xuân được hé lộ, hẹn ước cùng tìm tư liệu, tình cảm ấm dần lên"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Bản Đồ Giả · Động Đình Quân - Hồi 1: Lĩnh Sai ====================
    {
        id: "DTJ_Dikaner_1",
        name: "Phong Ba Bản Đồ Giả · Động Đình Quân 1",
        priority: 499,
        conditions: {
            currentWeek: { min: 6 },
            "npcFavorability.B": { min: 20 }
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '迪坎儿村' },
            companionNPC: { push: '洞庭君' }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Một tuần mới bắt đầu. Trời còn chưa sáng hẳn, ngươi đang ép dẻo bên rìa Diễn Võ Trường thì đã nghe tin tức truyền theo dòng người tập khóa sáng: môn phái sắp cử người hạ sơn tới Thôn Địch Khảm Nhi phát lương cứu tế, kiêm luôn việc thanh tra một vụ tố giác bản đồ kho báu giả. Có thương nhân buôn chuyến tuyên bố mua phải bản đồ kho báu Lâu Lan giả từ ngôi làng ấy, lời đồn 「ngôi làng được Phái Thiên Sơn cứu tế chuyên đi lừa đảo」 đã theo thương lộ lan tới tận Y Châu. Việc hệ trọng liên quan tới thanh danh môn phái, tất phải phái Trưởng lão xuống điều tra cặn kẽ.|演武场|06:00|none|none

Theo lệ thường, sai sự thế này chẳng tới lượt người khác — phát lương, thương lộ, giao thiệp thảy đều là việc ngoại vụ, Ngoại vụ Trưởng lão Phá Trận Tử năm nào cũng đích thân dẫn đội, quen đường quen nẻo. Song năm nay lại nảy sinh biến cố. Ngươi kéo một đệ tử quen biết lại dò hỏi, đối phương hạ thấp giọng: 「Trưởng lão Phá Trận Tử ư? Đi chẳng nổi nữa rồi.」 「Sao thế?」 「Bị Trưởng lão Động Đình bắt tại trận rồi.」|演武场|06:10|none|none

Tin tức chẳng mấy chốc đã được bổ sung trọn vẹn đầu đuôi. Vào giờ luyện công tối qua, Động Đình Quân đào ra được một bầu rượu dưới đáy lò luyện kiếm, bê cả tro lẫn bầu thẳng lên Nghị Sự Sảnh, nhân tang vật chứng rành rành. 「Trưởng lão Phá Trận Tử tại chỗ liền mềm nhũn ra,」 đệ tử kể chuyện vẽ rồng vẽ rắn sống động như thật, 「nào là 『Sư muội hạ thủ lưu tình, vi huynh chỉ nhấp có một ngụm』.」 「Một ngụm cái nỗi gì? Tháng trước ta đã ngửi thấy mùi rượu thoang thoảng bên lò kiếm rồi!」 「Trưởng lão Động Đình mí mắt chẳng thèm nhấc: diện bích mười ngày, thi hành ngay lập tức.」 Trong đám người vang lên một tràng hít khí lạnh, ngay sau đó là những tiếng cười trộm nén nhịn đầy hả hê.|武侠门派|06:30|none|none

Cười thì cười, sai sự chẳng đợi người. Nghị Sự Sảnh bàn bạc hết một nén nhang, kết luận đưa ra thuận lý thành chương: ai bắt người xuống thì người nấy thế chỗ. Hình phạt Trưởng lão Động Đình Quân tiếp nhận sai sự phát lương kiêm thanh tra, lĩnh sổ sách, kiểm điểm xe lương, ngay trong ngày lên đường. Ngươi đứng sau đám đông nghe xong chuyện phiếm, đang định chuồn về ngủ bù một giấc——|武侠门派|07:00|none|none

「{{user}}.」 Động Đình Quân chẳng biết từ lúc nào đã đứng ngay sau lưng ngươi, ôm sổ sách, ngước đầu nhìn ngươi, 「Ngươi theo ta hạ sơn.」 Ngươi ngó trái ngó phải, đám đệ tử vừa nãy còn chen chúc chật kín phút chốc đã tản đi sạch bóng. 「Ta? Sao lại là ta?」 「Theo lệ cần một đệ tử tháp tùng.」 Nàng lật một trang sổ sách, đầu cũng chẳng ngẩng, 「Vừa nãy cả sân, chỉ có ngươi nghe chăm chú nhất — tâm tư kín đáo, dọc đường dễ sai bảo.」 Cái lý lẽ gì kỳ cục vậy? Ngươi há miệng còn chưa kịp thốt ra tiếng, Động Đình Quân đã chốt hạ dứt khoát: 「Gánh lương, hộ vệ, ghi sổ, toàn bộ giao cho ngươi. Người trẻ tuổi nên rèn luyện nhiều thêm.」|武侠门派|07:15|洞庭君:严肃|none

Nửa khắc sau, trước Sơn Môn. Động Đình Quân khoác chiếc áo choàng chắn gió — là cỡ nhỏ nhất do môn phái phát đồng loạt, nhưng khoác lên thân hình bề ngoài chỉ chừng mười bốn tuổi như nàng, nhìn kiểu gì cũng giống mặc trộm y phục người lớn. Dưới chân nàng kê thêm một tảng đá, cố rướn tầm mắt vượt qua ngực ngươi, giữ khuôn mặt nghiêm nghị tuyên bố: 「Chuyến đi này có ba điều quy củ. Một, không được tụt lại phía sau; hai, không được quấy nhiễu dân lành; ba——」 Nàng khựng lại, chóp tai hơi ửng đỏ, 「không được đối xử với bổn Trưởng lão như trẻ nhỏ.」|山门|07:30|洞庭君:严肃|none

Trong lúc nàng răn dạy, cái đuôi rồng phủ vảy mịn dưới lớp áo choàng chẳng chịu an phận thò ra ngoài, chóp đuôi khẽ đung đưa qua lại — ngươi ở cạnh Tiền Đường Quân lâu ngày nên thừa biết đuôi rồng khẽ lắc là dấu hiệu tâm trạng đang cực kỳ vui vẻ. Cũng phải, Hình phạt Trưởng lão quanh năm thủ giữ Giới Luật Đường, hiếm lắm mới có cơ hội hạ sơn một chuyến. Ngươi nín cười, chắp tay nghiêm chỉnh thi lễ: 「Tuân theo hiệu lệnh của Trưởng lão.」 Đuôi rồng bất chợt khựng cứng giữa không trung, rồi lập tức rụt tọt vào dưới áo choàng. Nàng khẽ ho một tiếng, ngoảnh mặt đi: 「……Xuất phát.」 Giọng nói vẫn phẳng lặng không chút gợn sóng cảm xúc, chỉ có vành tai lại đỏ rực thêm vài phần.|山门|07:40|洞庭君:害羞|none

Lương khô, xe lương, sổ sách kiểm đếm xong xuôi, hai người dẫm sương sớm hạ sơn. Nàng ôm sổ sách bước bên cạnh xe lương, vóc dáng còn chưa cao bằng càng xe, tấm lưng lại thẳng tắp hiên ngang. Ngươi đánh xe đi phía trước, liếc thấy cái đuôi rồng dưới lớp áo choàng lại lén lút khẽ đung đưa thêm một cái.|山道|08:00|洞庭君:平静|none
</MAIN_TEXT>

<SUMMARY>
Một tuần mới bắt đầu, ngươi hay tin môn phái sắp cử người tới Thôn Địch Khảm Nhi phát lương cứu tế và thanh tra lời đồn bản đồ kho báu giả. Sai sự vốn thuộc về Ngoại vụ Trưởng lão Phá Trận Tử, song ông lại lén uống rượu trong giờ luyện công và giấu rượu dưới lò kiếm, bị Động Đình Quân bắt quả tang phạt diện bích mười ngày nên nàng đành gánh thay; ngươi bị điểm danh tháp tùng ngay tại chỗ, ôm trọn việc gánh lương, hộ vệ lẫn ghi sổ. Trước Sơn Môn nàng kê đá dưới chân tuyên bố ba điều kỷ luật, cái đuôi rồng lại vô tình để lộ tâm trạng phấn khởi khi được ra ngoài; ngươi nghiêm túc lĩnh mệnh khiến chóp tai nàng ửng đỏ.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Ngươi theo Hình phạt Trưởng lão Động Đình Quân hạ sơn tới Thôn Địch Khảm Nhi phát lương tra án; dáng vẻ kê đá răn dạy của nàng vừa uy nghiêm lại vừa đáng yêu.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "08:00",
    "用户": {
        "位置变动": "山道"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "不变",
            "位置变动": "山道"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.65,
        "判定依据": "Lĩnh sai hạ sơn, tiểu Trưởng lão kê đá răn dạy"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Bản Đồ Giả · Động Đình Quân - Hồi 2: Nhập Thôn ====================
    {
        id: "DTJ_Dikaner_2",
        name: "Phong Ba Bản Đồ Giả · Động Đình Quân 2",
        priority: 498,
        conditions: {
            currentSpecialEvent: { equals: 'DTJ_Dikaner_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Hai ngày sau, Thôn Địch Khảm Nhi. Đầu thôn sừng sững một cây hồ dương chết khô — giống hồ dương vốn nổi danh ngàn năm bất đổ, nơi có thể làm nó chết khát thì đất đai sớm đã nứt nẻ như mai rùa. Ngôi làng co cụm trong vùng trũng khuất gió, nhà gạch đất nện xiêu vẹo nghiêng ngả, làn khói bếp bốc lên từ ống khói mỏng manh tựa hơi thở. Xe lương vừa tiến vào cửa núi, đã có đứa trẻ tinh mắt gân cổ gào vang: 「Phái Thiên Sơn mang lương tới rồi——!」|村落|14:00|none|none

Dân làng ùa ra như ong vỡ tổ, người xách táo cát, kẻ bưng vò gốm, vây kín quanh xe lương. Lão trưởng thôn râu tóc hoa râm nắm gọn cả bàn tay nhỏ bé của Động Đình Quân vào trong lòng bàn tay mình: 「Trưởng lão dọc đường vất vả rồi! Phái Thiên Sơn năm nào cũng cứu tế, Thôn Địch Khảm Nhi khắc cốt ghi tâm không dám quên!」 Động Đình Quân bị đôi bàn tay thô ráp chai sạn kia bọc lấy, ngước đầu nhìn ông lão cao hơn mình tới ba cái đầu, khẽ hắng giọng: 「Việc trong bổn phận. Lão trượng, đối chiếu từng hộ theo sổ sách, bắt đầu thôi.」|村落|14:10|洞庭君:严肃|none

Suốt một canh giờ tiếp theo, ngươi được mở mang tầm mắt thế nào là người không thể trông mặt mà bắt hình dong. Nàng ôm sổ sách rà soát từng hộ một: nhà nào mới thêm nhân khẩu, nhà nào có người đau ốm, nhà nào đầu xuân chết mất một con cừu cần bù thêm nửa đấu, từng việc từng khoản rõ ràng rành mạch, lão trưởng thôn cũng chẳng xen vào nổi một câu. Nàng vóc người quá nhỏ, với không tới đấu đong lương liền bắc ghế đứng lên đong, đong đếm cẩn trọng từng ly từng tí, dư một vốc cũng gạt ra. Dân làng vây xem từ chỗ hiếu kỳ ban đầu dần chuyển sang kính phục; có một bà lão lặng lẽ nhét vào lòng nàng hai chiếc bánh nướng rồi quay người bỏ đi ngay, chẳng cho nàng cơ hội từ chối.|村落|15:10|洞庭君:严肃|none

Thứ thực sự khiến nàng phá công lại là lũ trẻ trong làng. Phát lương được nửa chừng, một lũ tiểu quỷ bu lại vây quanh, nhao nhao hỏi tới tấp: 「Tỷ tỷ nhỏ ơi tỷ cũng là người Phái Thiên Sơn ạ?」 「Tỷ tỷ nhỏ ơi đuôi của tỷ là thật hay giả thế?」 「Tỷ ơi tỷ mấy tuổi rồi?」 「Bổn Trưởng lão là Hình phạt Trưởng lão Phái Thiên Sơn——」 「Tỷ tỷ nhỏ còn lùn hơn cả Thiết Đản nửa cái đầu kìa!」 Lũ trẻ cười ồ lên vang dội, chẳng đứa nào biết sợ là gì. Đuôi rồng sau lưng nàng cứng đờ thành một đường thẳng tắp, đôi tai đỏ ửng như muốn nhỏ máu, đành bó tay chịu trói trước đám nhóc ranh này. Ngươi ôm bao lương đứng bên cạnh xem náo nhiệt, bị nàng ngoái đầu lườm cho một cái, vội vàng cúi đầu đếm mấy miếng vá trên bao tải.|村落|15:30|洞庭君:尴尬|none

Mặt trời ngả về tây, ngươi sang đầu đông thôn khuân chuyến lương cuối cùng, tình cờ trông thấy một chuyện kỳ lạ: phía hướng mấy gian hang hầm bỏ hoang, có bóng người lén lút thu dọn những cuộn giấy da cừu, xếp ngay ngắn thành từng chồng từng chồng. Cửa hang treo nửa tấm rèm nỉ cũ nát, dưới mép rèm lộ ra mấy góc da cừu đã cắt sẵn, sắc màu đậm nhạt khác nhau. Ngươi bước lại gần hai bước, thấy đó là một gã thanh niên bản thôn đang gói một xấp bản đồ đã vẽ xong vào giấy dầu. Hắn ngẩng lên thấy ngươi liền run tay, xấp bản đồ rơi xuống đất, hốt hoảng cúi nhặt, miệng lắp bắp: 「Không, không có gì…… chuẩn bị cho khách thương bên ngoài thôi.」 Thấy ngươi đứng im bất động, hắn hạ thấp giọng: 「Đại ca, xin đừng làm ầm lên, trưởng thôn cũng biết chuyện này. Cả nhà cả cửa đều trông vào thứ này để sống qua ngày.」|村落|17:30|none|none

Trong lòng ngươi đã hiểu ra, không truy hỏi thêm nữa. Lúc quay về, đi ngang qua cây hồ dương chết khô đầu thôn, ngươi lại đụng phải một cảnh khác: hai khách thương người phương xa ngồi xổm dưới gốc cây, thấp giọng trò chuyện cùng một gã trung niên lạ mặt, trên tay còn cầm một tờ giấy da cừu. Gã trung niên kia quay đầu thoáng thấy ngươi liền lập tức cuộn tấm bản đồ nhét tọt vào ống tay áo, cả ba người nhanh chóng giải tán. Ngươi nhận ra gã trung niên đó là thương nhân buôn chuyến từ Y Châu tới, hai năm trước từng lên Phái Thiên Sơn cúng dường hương hỏa — hạng người như hắn không nên xuất hiện ở chốn này.|村落|17:45|none|none

Bữa tối ăn tại nhà lão trưởng thôn, chỉ có một đĩa táo cát và một chậu cháo kê trộn lẫn cát sạn. Lão trưởng thôn áy náy khôn nguôi, xoa tay nói trong làng thực sự chẳng kiếm đâu ra đồ ngon. Động Đình Quân bưng bát húp sạch sành sanh không còn một giọt, đặt bát xuống chỉ nói một câu: 「Cháo rất ngon.」 Lão trưởng thôn sững người giây lát, lúc xoay người đi múc bát thứ hai liền lén đưa tay áo quệt ngang mặt. Ngươi cúi đầu và cháo, giả vờ như chẳng thấy nàng lén gạt một nửa số táo cát trong bát mình sang bát cho ngươi.|村落|18:30|洞庭君:平静|none

Lúc trở về trời đã nhá nhem tối. Động Đình Quân ngồi bên ngọn đèn dầu kiểm đối sổ sách, đôi mày khẽ nhíu lại, hiển nhiên cũng đã nghe phong phanh chuyện gì đó. Ngươi đem hai việc vừa mắt thấy tai nghe kể lại, tay lật sổ của nàng không dừng, chỉ 「ừ」 một tiếng. Qua một hồi lâu, tim đèn khẽ nổ tách một tiếng, nàng chợt cất lời: 「Nếu bản đồ giả quả thực xuất phát từ ngôi làng này, ngày mai ắt có kẻ tìm tới tận cửa.」 「Tìm tới tận cửa làm gì?」 「Đòi nợ.」 Nàng thổi tắt đèn, 「Ngủ đi, ngày mai còn khối việc bận.」|村落|19:30|洞庭君:平静|none
</MAIN_TEXT>

<SUMMARY>
Hai người tới Thôn Địch Khảm Nhi, ngôi làng tiêu điều nhưng lòng dân chất phác, dân làng đối với Phái Thiên Sơn vô cùng cảm kích, đón tiếp ân cần. Động Đình Quân ôm sổ sách đối chiếu phát lương từng hộ, phong thái già dặn chững chạc tương phản mãnh liệt với ngoại hình nhỏ bé; bị lũ trẻ trong làng vây quanh gọi 「tỷ tỷ nhỏ」, nàng nghiêm mặt tự xưng 「bổn Trưởng lão」 mà chẳng đứa nào sợ. Ngươi ở đầu đông thôn bắt gặp kẻ lén lút thu dọn giấy da cừu trong hang hầm, lại thấy thương nhân phương xa giao dịch 「Bản đồ kho báu Lâu Lan」 dưới gốc cây đầu làng — vụ bản đồ giả quả nhiên còn ẩn tình khác.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Phát lương thuận lợi, dân làng cảm ân, nhưng bóng người lén lút ở hang hầm đông thôn cùng gã thương nhân rao bán bản đồ giả đều lộ rõ vẻ khả nghi.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "16:00",
    "用户": {
        "位置变动": "村落"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "不变",
            "位置变动": "村落"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.7,
        "判定依据": "Nhập thôn phát lương, nghi vấn bản đồ giả mới hé lộ"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Bản Đồ Giả · Động Đình Quân - Hồi 3: Ngăn Cửa ====================
    {
        id: "DTJ_Dikaner_3",
        name: "Phong Ba Bản Đồ Giả · Động Đình Quân 3",
        priority: 497,
        conditions: {
            currentSpecialEvent: { equals: 'DTJ_Dikaner_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Sáng sớm hôm sau, việc phát lương vừa qua một nửa thì đầu thôn nổ tung náo loạn. Năm sáu gã hán tử mặc kình trang đạp gãy hàng rào đường làng xông thẳng vào trong, tên râu quai nón cầm đầu xách theo cây gậy tuần đêm, thấy ai cũng quát tháo: 「Ai là người chủ sự? Bảo kẻ chủ sự các ngươi cút ra đây!」 Dân làng hoảng hốt bỏ chạy tán loạn, đứa trẻ ôm bao lương bị xô ngã nhào xuống đất. Khi ngươi đặt đấu lương xuống chạy tới nơi, tên râu quai nón đang đập mạnh một tấm bản đồ da cừu nhàu nhĩ lên chiếc cối đá giữa sân phơi thóc.|村落|08:00|none|none

「Bản đồ kho báu Lâu Lan, mua mất ba mươi lượng bạc!」 Hắn phăng tay xé toạc tấm da cừu, 「Đào lên xem thử — toàn là đồ giả khốn kiếp! Bản đồ giả chính là do cái làng này làm ra, đừng tưởng lão tử không biết! Ba mươi lượng! Hoặc là đền tiền, hoặc là——」 Hắn liếc nhìn quanh một vòng, nhếch mép cười gằn, 「bắt mấy đứa nhóc con trai gái mang đi gán nợ.」 Đám hán tử phía sau cười rộ lên tản ra vây quanh, làm bộ sắp sửa bắt người. Lão trưởng thôn run rẩy bước lên chắp tay cầu xin, liền bị hắn đẩy cho một cái loạng choạng suýt ngã.|村落|08:05|none|none

「Dừng tay.」 Một giọng nói non nớt nhưng lạnh lẽo vang lên. Động Đình Quân chẳng biết từ lúc nào đã đứng chắn ngay chính giữa sân phơi — dáng người nhỏ xíu, áo choàng đen tuyền, tay ôm sổ sách, ngước đầu nhìn thẳng vào tên râu quai nón cao hơn nàng quá nửa người. 「Hình phạt Trưởng lão Phái Thiên Sơn Động Đình Quân, đang thanh tra phát lương tại đây. Tranh chấp trong thôn do bổn Trưởng lão phân xử.」 Cả sân lặng đi trong chớp mắt, rồi lập tức rộ lên tiếng cười ha hả. Tên râu quai nón cười đến gập cả lưng: 「Con nhãi ranh còn bú sữa ở đâu chui ra thế? Lông còn chưa mọc đủ mà dám giả danh Trưởng lão à?」|村落|08:10|洞庭君:严肃|none

Giữa tiếng cười nhạo ầm ĩ, nàng chẳng hề nhúc nhích, cũng chẳng nổi giận, ngay cả tư thế ôm sổ sách cũng không đổi, chỉ gằn từng chữ một lặp lại lần nữa: 「Hình phạt Trưởng lão Phái Thiên Sơn có mặt tại đây. Mọi người lui lại.」 Tiếng cười của tên râu quai nón tắt ngấm tức thì. Có lẽ cả đời hắn chưa từng bị ánh mắt như thế nhìn thẳng vào mặt — rõ ràng là kẻ phải cúi đầu nhìn xuống, thế nhưng ánh nhìn của nàng lại tựa hồ giáng xuống từ một nơi rất cao. Hắn thẹn quá hóa giận, bàn tay to như chiếc quạt nan chụp thẳng về phía cổ áo nàng: 「Con ranh con, gia gia dạy cho mày biết thế nào là——」|村落|08:15|洞庭君:平静|none

Chân ngươi động trước cả suy nghĩ, chỉ bước lên một bước, hai ngón tay kẹp chặt lấy cổ tay tên râu quai nón, giữ yên giữa không trung không nặng không nhẹ: 「Vị này đích thực là Hình phạt Trưởng lão Phái Thiên Sơn, thật như vàng ròng.」 Ngươi nhìn thẳng vào mắt hắn, nhấn từng chữ một, 「Đụng tới một đầu ngón tay của nàng, đồng nghĩa với đụng tới Phái Thiên Sơn.」 Sắc mặt tên râu quai nón biến đổi — hắn đã nhận ra lệnh bài Thiên Sơn bên hông ngươi, cũng đủ tinh ý để cân lượng được sức nặng đằng sau hai ngón tay đang khóa chặt cổ tay mình. Hắn hậm hực hất tay ngươi ra, lùi lại một bước.|村落|08:20|洞庭君:严肃|none

Động Đình Quân liếc nhìn ngươi một cái, chẳng kịp nói lời cảm ơn mà chỉ khẽ gật đầu. Nàng bước lên một bước, đứng sừng sững trước mặt tên râu quai nón, giọng không lớn nhưng từng chữ rõ ràng đanh thép: 「Mang hung khí tới làng gây sự trước, lại còn toan bắt người gán nợ. Vụ án này, bổn Trưởng lão quản chắc rồi.」|村落|08:30|洞庭君:严肃|none

Tên râu quai nón ngoài mạnh trong yếu, làm bộ sắp ra tay: 「Mày, mày dám——」 Lời còn chưa dứt, Động Đình Quân đã khép ngón tay như kiếm. Nhanh đến mức chỉ còn lại một đạo tàn ảnh. Kiên Tỉnh, Khúc Trì, Hoàn Khiêu, ba điểm liên tiếp. Thân hình vạm vỡ của tên râu quai nón lảo đảo, 「rầm」 một tiếng quỳ sụp xuống đất, nửa bên người tê dại không nhúc nhích nổi. Đám hán tử đi theo hắn đồng loạt lùi lại một bước, chẳng tên nào dám bước lên. Cả sân im phăng phắc không một tiếng động.|村落|08:45|洞庭君:严肃|none

Động Đình Quân từ trên cao nhìn xuống tên đại hán đang quỳ rạp dưới đất, đuôi rồng dưới áo choàng khẽ thu chặt lại, 「Bây giờ, có thể ngồi xuống nói chuyện tử tế được rồi.」 Nàng xoay người, bàn tay nhỏ nhắn vung nhẹ về phía đông thôn: 「Áp giải người theo. Tới từ đường trong làng, bổn Trưởng lão thăng đường hỏi án.」 Dân làng như vừa bừng tỉnh sau cơn mê, ánh mắt nhìn nàng thay đổi hoàn toàn. Đứa trẻ lúc nãy bị xô ngã lồm cồm bò dậy, hướng theo bóng lưng nàng gọi với một tiếng 「Trưởng lão tỷ tỷ」. Bước chân nàng khựng lại thoáng chốc, nhưng không ngoái đầu.|村落|09:00|洞庭君:严肃|none
</MAIN_TEXT>

<SUMMARY>
Gã khách giang hồ bị lừa dẫn đồng bọn xông vào Thôn Địch Khảm Nhi, lớn tiếng đòi đền tiền hoặc bắt người gán nợ khiến dân làng kinh hãi chạy tán loạn. Động Đình Quân đứng chắn trước tiên xưng danh Hình phạt Trưởng lão, lại bị cười nhạo là 「nhãi ranh còn bú sữa」, đối phương vươn tay toan túm cổ áo nàng. Ngươi không xuất thủ thay nàng, chỉ bước lên giữ chặt cổ tay đối phương, tuyên bố 「đụng nàng là đụng Phái Thiên Sơn」 — trả lại đúng vị thế người chấp pháp cho nàng. Động Đình Quân lập tức điểm huyệt chế phục tên cầm đầu trong chớp mắt, chấn nhiếp cả đám đông, tuyên bố thăng đường hỏi án tại từ đường hoang phế.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Khách giang hồ gây sự bị Động Đình Quân điểm huyệt chế phục; nàng quyết định lập tức thăng đường hỏi án, điều tra cặn kẽ phong ba bản đồ giả.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "09:00",
    "用户": {
        "位置变动": "村落"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "上升",
            "位置变动": "村落"
        }
    },
    "剧情基调": {
        "基调归类": "紧张",
        "置信度": 0.7,
        "判定依据": "Khách giang hồ gây rối, điểm huyệt chấn nhiếp"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Bản Đồ Giả · Động Đình Quân - Hồi 4: Đoạn Án ====================
    {
        id: "DTJ_Dikaner_4",
        name: "Phong Ba Bản Đồ Giả · Động Đình Quân 4",
        priority: 496,
        conditions: {
            currentSpecialEvent: { equals: 'DTJ_Dikaner_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Khoảng sân trống trước từ đường hoang phế được dọn làm công đường tạm thời. Một chiếc bàn cúng cũ, một băng ghế dài; Động Đình Quân đứng trên băng ghế, chiếc áo choàng đen tuyền tôn lên gương mặt nhỏ nhắn đang cố giữ vẻ nghiêm nghị, trông quả thực có vài phần uy nghi của bậc thăng đường xử án. Ngươi ôm sổ sách đứng bên cạnh nàng làm thư lại. Đám khách giang hồ ngồi xổm phía đông, dân làng tụ tập phía tây, ngay cả lũ trẻ trong thôn cũng ngoan ngoãn ngồi vắt vẻo trên đầu tường ngoài sân nghe xử án.|村落|09:15|洞庭君:严肃|none

Kẻ đầu tiên lên công đường là gã thương nhân buôn chuyến người Y Châu. Hắn chắp tay vái dài, miệng kêu oan không ngớt: 「Trưởng lão minh giám, tiểu nhân làm ăn lương thiện, bản đồ là thu mua từ tay người ngoài, chẳng dính dáng gì tới ngôi làng này——」 「{{user}}.」 Động Đình Quân đầu chẳng thèm ngẩng, 「Hôm qua dưới gốc cây hồ dương ngươi nhìn thấy, có phải kẻ này không?」 Ngươi bước ra khỏi hàng chỉ mặt nhận diện: chính xác là hắn, trong ống tay áo vẫn còn giấu một cuộn chưa kịp tẩu tán. Tang vật dâng lên, nàng chỉ liếc mắt qua một lượt: 「Mảnh vụn da cừu cắt thừa trong hang hầm khớp khít với mép cắt của tấm bản đồ này. Còn dám chối không liên quan ư?」 Mồ hôi của gã thương nhân túa ra chảy ròng xuống cổ, tại chỗ mềm nhũn quỵ xuống: 「Tiểu nhân xin khai…… bản đồ là lấy hàng từ hang hầm phía đông làng, ăn hoa hồng ba phần, chuyên bán cho khách lạ tới Y Châu, Qua Châu.」|村落|09:25|洞庭君:特殊CG1|none

Khi gã thanh niên ở hang hầm bị dẫn lên, trong lòng vẫn ôm bọc giấy dầu còn chưa gói xong, hai chân run bần bật. Trên bàn cúng bày ra tang chứng vật chứng: mảnh vụn da cừu cắt thừa, mấy tấm bán thành phẩm vẽ dở, đĩa pha màu còn đọng sắc đất son chưa khô. Dân làng đứng vây xem lặng phắc không tiếng động, chẳng ai kêu oan, cũng chẳng ai chối cãi — cả ngôi làng vừa nãy còn rộn rã lúc nhận lương, giờ phút này ai nấy đều cúi gằm mặt. Ông lão chủ sự hang hầm rẽ đám đông bước ra, vén vạt áo quỳ sụp xuống đất: 「Bản đồ là mấy lão già chúng tôi vẽ, thanh niên cắt da chạy việc, khách thương mang hàng ra khỏi làng. Muốn phạt, xin phạt một mình lão hán này, người trong làng…… chỉ là muốn kiếm miếng cơm sống qua ngày.」|村落|09:40|洞庭君:特殊CG1|none

Hỏi qua dăm ba câu, đầu đuôi ngọn ngành đã phơi bày rõ mồn một: hang hầm phía đông thôn quả thực có một xưởng vẽ bản đồ giả, chủ sự là mấy cụ già khéo tay nhất làng, thanh niên cắt da chạy vặt, thương nhân buôn chuyến mang hàng ra ngoài tiêu thụ, những tấm bản đồ vẽ xong theo chân các thương đội tỏa đi khắp nửa Hành lang Hà Tây. Cả sân im phăng phắc đến mức kim rơi xuống đất cũng nghe rõ. Động Đình Quân không đập bàn, cũng chẳng quát mắng, chỉ đặt nhẹ quyển sổ sách xuống bàn cúng, đưa mắt nhìn khắp lượt dân làng đang quỳ rạp đầy sân: 「Nói đi. Tại sao lại làm vậy.」|村落|10:00|洞庭君:特殊CG1|none

Ông lão chủ sự hang hầm quỳ trên mặt đất, nước mắt già nua giàn giụa. Trận đại hạn năm ngoái khiến cả làng đứt lương suốt ba tháng trời, vỏ cây cũng lột sạch nhẵn; số tiền mua thóc giống chính là do mấy ông lão thức trắng đêm vẽ bản đồ giả đổi lấy. 「Ban đầu đâu dám lừa gạt ai, chỉ cốt giữ lấy mạng sống.」 Ông lão dập đầu xuống đất, 「Về sau…… về sau thấy sang xuân rồi mà cái nghề này vẫn chẳng dứt tay ra được. Lão hán biết là tạo nghiệp, nhưng trong làng mấy chục miệng ăn đều trông chờ từng bữa cơm mà sống.」|村落|10:10|洞庭君:特殊CG1|none

「Bản đồ vẽ theo kiểu gì?」 「Bẩm Trưởng lão: bảy phần giả, ba phần thật.」 Giọng ông lão run rẩy, 「Chỗ thật đều chỉ tới những mảnh đất yên ổn có chủ, chỗ giả mới vẽ dẫn sâu vào lòng biển cát. Bản đồ chỉ bán cho những gã khách lạ mắt sáng quắc tham lam, mở miệng là đòi mua đứt độc chiếm — cốt là không để kẻ tham tâm đào được thứ gì, càng không muốn người lương thiện mất mạng oan.」|村落|10:20|洞庭君:特殊CG1|none

Động Đình Quân quay đầu lại, nhìn sang tên râu quai nón đang ngồi xổm nơi góc tường: 「Lúc ngươi mua bản đồ, ép giá chưa tới ba phần giá chợ, lại còn hất tung sạp hàng của người ta — có, hay không?」 Tên râu quai nón rướn cổ cãi: 「Đó, đó là tại bọn chúng bán đồ giả chột dạ——」 「Bổn Trưởng lão hỏi ngươi, có, hay không?」 Giọng nàng đột nhiên trầm xuống lạnh băng. Khí thế của tên râu quai nón xẹp mất phân nửa, lầm bầm gật đầu nhận tội. Ngươi ghi thêm một dòng vào sổ sách, thầm nhủ vị 「nạn nhân」 này cũng chẳng sạch sẽ gì cho cam.|村落|10:30|洞庭君:特殊CG1|none

「Tất cả nghe cho rõ.」 Nàng lại nhón gót chân cao thêm một chút trên băng ghế, gằn từng chữ tuyên đọc phán quyết: 「Thứ nhất, nghề làm bản đồ giả đình chỉ ngay lập tức, niêm phong hang hầm, từ nay về sau Thôn Địch Khảm Nhi không được phép tạo ra thêm dù chỉ một tấm bản đồ giả nào nữa. Kẻ nào vi phạm, bổn Trưởng lão đích thân tới hỏi tội.」 Đám trẻ trên đầu tường nín thở không dám ho he, khoảng sân trống lặng ngắt đến mức nghe rõ tiếng gió lùa qua cành hồ dương.|村落|10:40|洞庭君:特殊CG1|none

「Thứ hai.」 Nàng nhìn sang ông lão, 「Những người khéo tay trong thôn hãy may ba mươi bộ áo rét, sao chép một trăm quyển văn thư khuyên thiện cho nghĩa học của môn phái, lấy công chuộc tội — môn phái sẽ trả công theo đúng giá chợ.」 Ông lão ngẩn người: 「Trả, trả công ư?」 「Phạt là để người ta có đường sống mà đi.」 Nàng nhạt giọng đáp, 「Dồn người ta vào chỗ chết, ai mà chẳng làm được?」|村落|10:45|洞庭君:特殊CG1|none

「Thứ ba. Ba mươi lượng của ngươi, vốn là ép mua trước, theo lý không đáng phải bồi thường.」 Nàng quay sang tên râu quai nón, 「Nhưng ngươi đã bị bản đồ giả làm lầm lỡ, khoản thiệt hại này do bổn Trưởng lão trích bổng lộc cá nhân ứng trả thay.」 Cả sân ồ lên kinh ngạc — ngươi cũng giật mình thảng thốt, bổng lộc một tháng của nàng được bao nhiêu chứ? 「Thế nhưng,」 bàn tay nhỏ của nàng chỉ thẳng tới, 「ngươi xông vào làng xô đẩy bô lão, hù dọa phụ nữ trẻ em, bắt buộc phải tạ lỗi với lão trưởng thôn, tạ lỗi với toàn thể dân làng. Đền tiền, tạ lỗi, hai bên xóa bỏ ân oán. Phục hay không phục?」 Tên râu quai nón nhìn nàng, rồi nhìn xuống cánh tay vẫn còn tê rần của mình, miễn cưỡng gật đầu: 「Phục! Tâm phục khẩu phục!」|村落|10:50|洞庭君:特殊CG1|none

Tuyên án xong xuôi, nàng đứng trên băng ghế đưa mắt nhìn khắp cả sân: 「Còn việc gì nữa không?」 Không một tiếng đáp lời. Ngươi là người đầu tiên thu gọn vạt áo, đứng nghiêm cất tiếng dõng dạc: 「Trưởng lão minh đoán.」 Dân làng như chợt bừng tỉnh, đồng loạt chắp tay vái theo: 「Trưởng lão minh đoán——」 Lũ trẻ trên đầu tường cũng bắt chước theo, giọng non choẹt hô vang 「Trưởng lão minh đoán」, có một đứa nhóc còn bồi thêm một câu 「Cảm ơn Trưởng lão tỷ tỷ」. Chóp tai nàng đỏ bừng lên với tốc độ mắt thường cũng thấy rõ, đuôi rồng trong áo choàng khẽ đung đưa khe khẽ, ngoài miệng vẫn giữ nghiêm giọng: 「Bãi đường.」|村落|11:00|洞庭君:特殊CG1|none
</MAIN_TEXT>

<SUMMARY>
Động Đình Quân lập công đường tạm thời trước từ đường hoang phế, tra rõ chân tướng: dân làng làm bán bản đồ giả xuất phát từ nạn đại hạn đứt lương năm ngoái, hơn nữa chỉ nhắm vào kẻ tham lam phương xa và giữ giới hạn 「bảy phần giả ba phần thật」; tên râu quai nón cũng có lỗi ép giá cưỡng mua, xô đẩy người già trước. Phán quyết của nàng đâu đâu cũng thể hiện tinh thần 「trừng phạt là để giáo hóa chứ không phải dồn ép」: đình chỉ làm bản đồ giả, dân làng may áo rét và chép văn thư cho nghĩa học để lấy công chuộc tội mà vẫn được trả thù lao đúng giá chợ; ba mươi lượng của khách giang hồ do nàng tự trích bổng lộc ứng trả, đổi lại hắn phải tạ lỗi trước cả làng. Toàn trường tâm phục khẩu phục, ngươi đứng nghiêm thi lễ đầu tiên.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Trên công đường chân tướng sáng tỏ, phán quyết của Động Đình Quân ân uy tịnh thi, lấy công chuộc phạt, khiến cả trường tâm phục khẩu phục.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "11:00",
    "用户": {
        "位置变动": "村落"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "上升",
            "位置变动": "村落"
        }
    },
    "剧情基调": {
        "基调归类": "平淡",
        "置信度": 0.7,
        "判定依据": "Công đường đoạn án, lấy công chuộc phạt khiến cả trường tâm phục"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Phong Ba Bản Đồ Giả · Động Đình Quân - Hồi 5: Tào Phớ Ngọt ====================
    {
        id: "DTJ_Dikaner_5",
        name: "Phong Ba Bản Đồ Giả · Động Đình Quân 5",
        priority: 495,
        conditions: {
            currentSpecialEvent: { equals: 'DTJ_Dikaner_4' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'tianshanpai' },
            "playerTalents.魅力": { add: 1 }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Ngày thứ hai sau khi xong việc, hai người khởi hành hồi sơn. Tại quán trà dọc đường, bà chủ quán bưng lên hai bát trà nóng. Động Đình Quân ôm bát trà ngồi trên băng ghế dài, hai chân buông thõng giữa không trung khẽ đung đưa qua lại. Nắng chiều xiên qua mái hiên rọi vào, chiếu sáng rực nửa bên gương mặt nàng. Chẳng biết có phải vì vừa phân xử xong một vụ đại án hay không mà cả người nàng thả lỏng đi nhiều, ngay cả chiếc áo choàng cũng cởi ra gấp gọn đặt trên đầu gối.|山道|14:00|洞庭君:微笑|none

「{{user}}.」 Nàng bất chợt cất tiếng, mắt dán chặt vào lớp bọt trà nổi trên mặt bát, 「Vụ án bổn Trưởng lão xử hôm qua, ngươi thấy…… xử thế nào?」 Ngươi thoáng sững người. Từ ngày quen biết nàng tới nay, đây là lần đầu tiên nghe nàng chủ động hỏi ý kiến người khác về bản thân mình. Nàng hỏi nghe tưởng như tùy ý, nhưng đôi bàn tay nhỏ ôm bát trà lại vô thức siết chặt — chiếc đuôi rồng dưới gầm ghế lặng lẽ quấn lấy chân ghế.|山道|14:05|洞庭君:紧张|none

Ngươi không nói cho có lệ, cũng chẳng hùa theo dỗ dành, đặt bát trà xuống nghiêm túc suy nghĩ một lát: 「Trưởng lão phân xử rất công minh. Chiếu theo luật lệ, ép giá cưỡng mua vốn chẳng đáng bồi thường — nhưng khoản trích bổng lộc ứng trả kia mới là nét bút nặng ký nhất trong toàn bộ phán quyết. Bạc vừa bỏ ra, đôi bên đều có bậc thang để bước xuống.」 Ngươi ngừng một nhịp, 「Việc lấy công chuộc tội cũng vậy. Nghĩa học đang thiếu người may áo rét và chép văn thư khuyên thiện; một lệnh phạt lại mở ra một con đường sống. Tấm lòng ấy nặng hơn trăm trượng roi đòn gấp bội.」|山道|14:10|洞庭君:平静|none

Quán trà lặng đi mấy hơi thở. Nàng nhìn chằm chằm vào bát trà của mình, hồi lâu sau mới khẽ 「ừ」 một tiếng. Dưới gầm ghế, chiếc đuôi rồng thành thật vẫy khẽ hai cái.|山道|14:15|洞庭君:害羞|none

Ngươi thu hết vào mắt, xoay người gọi bà chủ quán thêm một bát tào phớ ngọt, đẩy tới trước mặt nàng: 「Đi đường lót dạ chút đi.」 Nàng khựng lại, ngước mắt nhìn ngươi, rồi lại nhìn bát tào phớ — câu 「đồ ngọt giúp tĩnh tâm」 nàng từng buột miệng nhắc qua hồi còn trên núi, chính nàng còn quên bẵng đi mất, ngươi lại nhớ kỹ. Nàng không từ chối, cũng chẳng khách sáo, hai tay bưng lấy bát, cúi đầu lặng lẽ ăn.|山道|14:20|洞庭君:平静|none

Nàng ăn rất chậm, từng thìa từng thìa, chăm chú như đang hoàn thành một đại sự hệ trọng, ngay cả thành bát cũng vét sạch bóng. 「Lần sau phát lương, ngươi vẫn đi cùng ta.」|山道|14:30|洞庭君:平静|none

Ngươi phấn chấn hẳn lên, tưởng cuối cùng cũng được Trưởng lão tán thưởng, ưỡn ngực định biểu lộ lòng trung thành — nào ngờ thấy nàng giữ nguyên khuôn mặt nhỏ nghiêm túc, trịnh trọng nói tiếp: 「Dù sao mấy tháng tới, bổng lộc của bổn Trưởng lão đều ứng trả hết sạch rồi. Mời ngươi đồng hành, vừa khéo…… có người trả tiền mua tào phớ ăn.」 Ngươi sững mất hai hơi thở mới kịp phản ứng: vị Hình phạt Trưởng lão đại nhân này cả đời lần đầu tiên nói đùa với ngươi. Khuôn mặt cố gồng suốt nửa ngày của nàng cuối cùng cũng chẳng nhịn nổi nữa, khóe môi khẽ nhếch lên một chút rồi lại vội vàng nén xuống, làm như chưa có chuyện gì xảy ra.|山道|14:35|洞庭君:微笑|none

Đêm đó hồi sơn, đèn dầu trong phòng Động Đình Quân sáng tới tận khuya, trên giấy cửa sổ in bóng một thân hình nhỏ bé cặm cụi cúi đầu viết lách. Rất lâu về sau vào một ngày nọ ngươi mới hay, nơi trang cuối quyển hồ sơ thưởng phạt quý này của Hình phạt Trưởng lão có thêm một dòng chữ nhỏ ngay ngắn: 「Ngày ấy tháng ấy, án Thôn Địch Khảm Nhi, {{user}} tháp tùng hữu công, đáng ghi nhận.」|男弟子房|20:00|none|none
</MAIN_TEXT>

<SUMMARY>
Tại quán trà trên đường về, Động Đình Quân hiếm hoi chủ động điểm lại vụ án, hỏi ngươi 「xử thế nào」, ngươi nghiêm túc hồi đáp. Ngươi gọi đưa tới một bát tào phớ ngọt — câu 「đồ ngọt giúp tĩnh tâm」 nàng từng buột miệng nhắc qua, chính nàng đã quên mà ngươi vẫn nhớ. Nàng lặng lẽ ăn sạch, chỉ bảo 「lần sau phát lương, ngươi vẫn đi cùng ta」, rồi giữ vẻ mặt nghiêm trang nói câu đùa đầu tiên trong đời: bổng lộc đã ứng trả hết sạch rồi, rủ ngươi đi cùng vừa khéo có người trả tiền tào phớ. Đêm ấy trong quyển hồ sơ của Hình phạt Trưởng lão xuất hiện thêm một dòng chữ nhỏ: 「{{user}} tháp tùng hữu công, đáng ghi nhận.」 Sự công nhận của nàng chưa bao giờ nằm ở đầu môi.
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "20:00",
    "用户": {
        "位置变动": "男弟子房"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "上升",
            "位置变动": "议事厅"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.7,
        "判定依据": "Tào phớ ngọt và câu đùa đầu tiên, ghi công vào hồ sơ"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Hôm Nay Không Làm Trưởng Lão · Động Đình Quân - Hồi 1: Văn Tín ====================
    {
        id: "DTJ_Yueyaquan_1",
        name: "Hôm Nay Không Làm Trưởng Lão · Động Đình Quân 1",
        priority: 494,
        conditions: {
            currentWeek: { min: 12 },
            "npcFavorability.B": { min: 40 },
            "npcFavorability.C": { min: 20 }
        },
        effects: {
            GameMode: { set: 1 },
            inputEnable: { set: 0 },
            mapLocation: { set: '月牙泉' },
            companionNPC: { set: ['钱塘君', '洞庭君'] }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Tuần mới bắt đầu, ngươi đang lau chùi binh khí ở Diễn Võ Trường thì một đệ tử hạ sơn mua sắm hớt hải lao qua Sơn Môn, chạy thẳng về phía Nghị Sự Sảnh. Chưa đầy một nén nhang, tin tức lan khắp quá nửa môn phái: Tiền Đường Quân hạ sơn mấy ngày chưa về, ở Nguyệt Nha Tuyền tự xưng 「phụng mệnh Hình phạt Trưởng lão Động Đình Quân hạ sơn làm công vụ」, lại nói tín vật mang theo người là 「Ngọc bội Trưởng lão」 bị mất, khăng khăng đổ cho khách trọ cùng quán ăn trộm giấu đi, chặn cả một đoàn thương nhân Tây Vực cả người lẫn hàng ở trong trà xá không cho đi.|演武场|09:00|none|none

Kỳ quái nhất là vế sau: Tiền Đường Quân xưa nay hễ đụng chuyện là bùng nổ ngay tức khắc, thế mà lần này lại thực sự nhịn được không động thủ, chỉ 「giằng co」 với đối phương. Đám đệ tử đang lau đao rửa mặt xôn xao bàn tán: 「Tiền Đường Quân mà nhịn được không động thủ á?」 「Mặt trời mọc đằng tây rồi.」 「Lần trước nàng giằng co với kẻ khác, vẫn là rình con hồ ly trộm dưa ngoài Hậu Sơn đấy.」 「Hỏng rồi, chuyện này chắc chắn không nhỏ đâu.」 Tay lau đao của ngươi khựng lại — bọn họ nói đúng. Nàng nhịn được không động thủ, quả thực là mặt trời mọc đằng tây rồi.|演武场|09:10|none|none

Ngươi tìm thấy Động Đình Quân bên ngoài Nghị Sự Sảnh. Nàng đang nắm chặt tờ cấp báo do đệ tử mang về, các khớp ngón tay hơi trắng bệch. Thấy ngươi tới, nàng chỉ khẽ nhướng mắt: 「Biết rồi à?」 「Ừ.」 「Ta đã báo trình với Phá Trận Tử — đệ tử mạo danh bổn Trưởng lão giữ người, Hình phạt Trưởng lão tất phải hỏi tới.」 Nàng nói năng công tư phân minh, chẳng hề nhắc nửa chữ 「muội muội」, tựa như kẻ gây chuyện chỉ là một đệ tử bình thường nào đó.|武侠门派|09:30|洞庭君:平静|none

Thế nhưng ngay từ lúc bước vào ngươi đã chú ý thấy, cái đuôi rồng sau lưng nàng căng cứng như dây cung, chóp đuôi bất động không nhúc nhích. Ngươi không vạch trần, lặng lẽ đổi chén trà nguội bên tay nàng thành chén trà nóng. Nàng nói một tiếng 「đa tạ」, giọng nói căng thẳng, ánh mắt vẫn dán chặt vào tờ cấp báo: 「Trưởng lão bản phái chưa từng dùng ngọc bội làm tín vật.」 Nàng khựng lại một nhịp, 「Nàng mượn danh nghĩa của ta giữ người, ắt có uẩn khúc.」|武侠门派|09:35|洞庭君:严肃|none

Ngươi chủ động đề nghị theo nàng tới Nguyệt Nha Tuyền một chuyến; thu dọn qua loa xong xuôi đã thấy Phá Trận Tử đứng chờ sẵn ở Sơn Môn. Ông dặn dò một câu 「dọc đường cẩn thận」, ngập ngừng lát rồi nói thêm: 「Tiểu sư muội, con bé kia cũng do muội nhìn nó lớn lên, đừng quá——」 「Sư huynh.」 Động Đình Quân ngắt lời ông, 「Bổn Trưởng lão chuyến này đi là để tra án.」 Phá Trận Tử giơ tay đầu hàng: 「Được rồi, coi như ta chưa nói gì.」 Ông xoay người trở về núi, đi được hai bước lại ngoái đầu nhìn, thở dài một tiếng, rốt cuộc cũng chẳng nói thêm lời nào.|山门|10:30|洞庭君:严肃|none

Trên đường tới Nguyệt Nha Tuyền, nàng hiếm hoi chủ động bắt chuyện: 「Dạo trước, Tiền Đường Quân phạm quy tự ý ra ngoài ban đêm; chiếu theo luật, bổn Trưởng lão phạt nàng cấm túc mười ngày.」 Nàng nhìn thẳng con đường phía trước, giọng điệu đều đều như đang đọc hồ sơ vụ án, 「Từ đó về sau, hễ thấy ta là nàng đi đường vòng tránh mặt.」 Ngươi không tiếp lời, chỉ đưa bình nước sang. Nàng đón lấy nhấp một ngụm rồi trả lại cho ngươi, tiếp tục lên đường.|山道|13:00|洞庭君:平静|none

Qua một hồi lâu, nàng lại cất tiếng, giọng nói nhỏ nhẹ đi đôi chút: 「……Tính nàng xưa nay bướng bỉnh, trọng danh dự nhất mực; từ nhỏ chịu ấm ức cũng chẳng chịu nói ra, chỉ tự mình nuốt vào trong. Lần này chịu lôi danh hiệu của ta ra giữ người, gọi ta hạ sơn một chuyến, hẳn là đã gặp phải cửa ải khó qua.」 Khựng lại giây lát, 「Mong nàng bình an vô sự.」 Mấy chữ ấy thốt ra vừa khẽ vừa nhanh, như sợ bị ngọn gió nghe lọt mất.|山道|13:30|洞庭君:平静|none

Chặng đường hai ngày, hai người đi mất một ngày rưỡi đã tới nơi. Càng gần Nguyệt Nha Tuyền, bước chân nàng càng gấp gáp, tới cuối cùng gần như buộc ngươi phải chạy bước nhỏ mới theo kịp — rõ ràng chân nàng ngắn hơn ngươi biết bao nhiêu. Khi trông thấy vầng nước biếc hình trăng non từ đằng xa, trời vừa sẩm tối. Nàng dừng bước trước bia ranh giới ngoài suối, hít sâu một hơi, chỉnh lại áo choàng, thu gọn thân phận 「tỷ tỷ」 cùng bao bụi bặm dọc đường cất đi; lúc ngước mắt lên lần nữa lại trở về dáng vẻ vị Hình phạt Trưởng lão công tư phân minh: 「Nhớ kỹ, Nguyệt Nha Tuyền là vùng đất trung lập tuyệt đối, nghiêm cấm động võ. Vào bên trong rồi, mọi sự đều nghe theo bổn Trưởng lão.」|绿洲|19:00|洞庭君:严肃|none
</MAIN_TEXT>

<SUMMARY>
Có đệ tử mang tin về: Tiền Đường Quân ở Nguyệt Nha Tuyền tự xưng phụng mệnh Động Đình Quân làm công vụ, đánh mất 「Ngọc bội Trưởng lão」, giữ chân một đoàn thương nhân giằng co suốt mấy ngày, tính tình nóng nảy như nàng thế mà lại nhịn được không động thủ. Động Đình Quân nghe xong liền biết có ẩn tình — nàng chưa từng sai muội muội đi làm việc, Phái Thiên Sơn cũng không có thứ gọi là ngọc bội Trưởng lão, lời nói dối ấy là tiếng muội muội gọi nàng tới. Nàng lấy thân phận Hình phạt Trưởng lão báo trình hạ sơn, tuyệt khẩu không nhắc hai chữ 「muội muội」, nhưng đuôi rồng lại luôn căng cứng. Dọc đường nàng nhắc lại khúc mắc chị em xa cách từ sau lần phạt cấm túc, khẳng định muội muội 「ắt đã gặp phải cửa ải khó qua」. Hai người đi suốt ngày đêm tới nơi, trước bia ranh giới nàng cất đi thân phận tỷ tỷ, khôi phục nghi thái Trưởng lão.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Tiền Đường Quân mượn danh Động Đình Quân, lấy cớ mất 「Ngọc bội Trưởng lão」 giữ chân thương đoàn giằng co nhiều ngày; Động Đình Quân nhìn thấu đây là tín hiệu cầu cứu của muội muội, liền ngày đêm hạ sơn, nỗi xa cách xưa giữa hai chị em ẩn hiện giữa lời nói.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "19:00",
    "用户": {
        "位置变动": "绿洲"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "不变",
            "位置变动": "绿洲"
        }
    },
    "剧情基调": {
        "基调归类": "紧张",
        "置信度": 0.8,
        "判定依据": "Nghe tin hạ sơn, ngày đêm lên đường"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Hôm Nay Không Làm Trưởng Lão · Động Đình Quân - Hồi 2: Đối Chất ====================
    {
        id: "DTJ_Yueyaquan_2",
        name: "Hôm Nay Không Làm Trưởng Lão · Động Đình Quân 2",
        priority: 493,
        conditions: {
            currentSpecialEvent: { equals: 'DTJ_Yueyaquan_1' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Trà xá Nguyệt Nha Tuyền dựng kề mặt nước, gió đêm lùa qua bụi lau sậy thổi đèn lồng đung đưa qua lại. Ngươi theo Động Đình Quân vén rèm nỉ bước vào, liếc mắt một cái liền thấy ngay Tiền Đường Quân — hai quầng mắt thâm đen nặng trĩu, trên bàn trước mặt vỏ hạt dưa chất thành một ụ nhỏ, cả người cứ ỳ ra ngay chiếc bàn bên cạnh thương đoàn Tây Vực, gồng mình làm bộ nhàn nhã. Nhưng ngươi lần theo tầm mắt nàng quét một vòng mới phát hiện điều bất thường: từng chiếc bàn trong trà xá, từng lối ra vào, từng cỗ xe hàng ngoài cửa, không một chỗ nào lọt khỏi tầm mắt giám sát của nàng.|酒肆|19:05|钱塘君:严肃;洞庭君:严肃|none

Bà chủ quán là một nữ nhân Hồ trung niên lanh lợi, vừa rót trà cho hai người vừa hạ thấp giọng kể đầu đuôi câu chuyện. Mấy hôm trước Tiền Đường Quân tới trọ, tự xưng phụng mệnh Hình phạt Trưởng lão Phái Thiên Sơn đi làm công vụ, nào ngờ ban đêm tín vật mang theo người là 「Ngọc bội Trưởng lão」 bỗng nhiên không cánh mà bay; nàng khăng khăng đổ cho khách cùng quán trộm cắp giấu diếm, nhất quyết giữ người lại xét trộm. 「Thương đoàn kêu oan vang trời hơn ai hết — lộ trình bị nàng chặn lại bốn ngày liền, hàng hóa chẳng giao được, tiền trọ ngày ngày tốn oan. Nhưng bọn họ cũng chẳng dám tự ý bỏ đi: mang tiếng nghi ngờ 『trộm tín vật Trưởng lão Phái Thiên Sơn』 lên đường, sau này trên thương lộ còn mặt mũi nào làm ăn nữa?」 Bà chủ quán thở dài, 「Chiếu theo quy củ vùng đất trung lập, không có thực chứng thì ta không thể cưỡng ép lục soát người và hàng. Hai bên đều chẳng chịu nhượng bộ, cứ thế giằng co mãi.」|酒肆|19:10|none|none

Ngươi bất động thanh sắc quan sát đám thương đoàn kia. Nhìn bề ngoài, ai nấy đều kêu oan oai oái, phẫn uất bất bình; song ánh mắt tên đầu mục thương đoàn cứ cách một lúc lại liếc ra ngoài cửa — liếc về phía quan đạo, còn ánh nhìn của đám tiểu nhị đi theo thì thi thoảng quét qua mấy cỗ xe hàng ngoài sân, quét xong lại vội thu về ngay. Trong trà xá ồn ào náo nhiệt là thế, đám người này lại yên tĩnh đến lạ kỳ; miệng thì kêu oan, nhưng toàn thân lại gồng căng một luồng sức khác, mọi trông ngóng đều dồn cả về phía đầu quan đạo kia. Ngươi âm thầm ghi nhớ một nét trong lòng.|酒肆|19:15|none|none

Tiền Đường Quân vừa trông thấy hai người liền bật dậy ngay tức khắc, chân ghế cọ trên sàn gỗ phát ra tiếng rít chói tai, 「Cuối cùng tỷ cũng tới rồi!」 Nàng sải ba bước thành hai lao tới, túm chặt lấy tay áo Động Đình Quân, chỉ vào cổ áo trống trơn của mình, 「Ngọc bội mất rồi! Chính là miếng tỷ đưa cho ta ấy! Đêm hôm trước ta vẫn đeo, sáng dậy sờ thử đã không thấy đâu nữa!」 Giọng nàng vang đến mức cả trà xá đều nghe thấy, nỗi ấm ức trong mắt không pha nửa phần giả dối; nàng ngoái đầu chỉ thẳng sang bàn thương đoàn, 「Chắc chắn là do bọn chúng trộm! Ở cái quán trọ này ngoài chúng ra thì còn ai vào đây nữa?」 Phía thương đoàn lập tức nổ tung lên: 「Ngậm máu phun người!」 「Ai thèm cái cục đá rách của cô chứ!」|酒肆|19:20|钱塘君:生气;洞庭君:严肃|none

Động Đình Quân mặc kệ muội muội túm tay áo, thần sắc không hề lay chuyển. Ngươi đứng sau lưng nàng nên nhìn thấy rõ mồn một: khi nàng nghe thấy bốn chữ 「Ngọc bội Trưởng lão」, cái đuôi rồng dưới lớp áo choàng khẽ khựng lại một nhịp cực nhẹ — nàng chưa từng sai Tiền Đường Quân đi làm công vụ, Phái Thiên Sơn từ xưa tới nay cũng chẳng có thứ gì gọi là ngọc bội Trưởng lão. Đám người này có vấn đề, muội giữ lại rồi, tỷ tự liệu xử lý — Động Đình Quân đã đọc thấu ẩn ý trong lời Tiền Đường Quân. Khoảnh khắc tiếp theo, nàng liền thuận theo vở diễn hạ tiếp nước cờ, khẽ gạt tay muội muội ra, đưa mắt quét khắp cả gian phòng; giọng không lớn nhưng đè bẹp được cả bầu không khí trong trà xá: 「Đã có việc này, trước khi chân tướng sáng tỏ, mời chư vị tạm thời dừng bước. Bổn Trưởng lão tự khắc sẽ tra xét rõ ràng.」 Sắc mặt tên đầu mục thương đoàn biến đổi mấy lượt, rốt cuộc vẫn chẳng dám cãi lời nàng.|酒肆|19:22|洞庭君:严肃;钱塘君:生气|none

Suốt nửa canh giờ tiếp theo, Tiền Đường Quân đứng trước mặt mọi người miêu tả đi miêu tả lại miếng 「ngọc bội」 kia tới hơn chục lượt: 「Nền xanh biếc, Tỳ Hưu đạp mây — dưới móng Tỳ Hưu đạp một đóa mây lành, đuôi cuộn ba vòng, rộng chừng hai đốt ngón tay, chất ngọc trong mướt lắm.」 「Đêm ấy từ bờ suối quay về ta vẫn còn đeo, lúc đi ngang qua chiếc xe thứ hai từ đông đếm sang của bọn họ, trước ngực bỗng thấy nóng ran — chắc chắn là rơi vào lúc đó rồi!」 Thương đoàn nghe tới mức trợn tròn mắt, chỉ coi như nàng đang càn quấy kiếm cớ. Thế nhưng bàn tay đang mài mực của ngươi lại khựng lại. Tỳ Hưu đạp mây — huy ký của thương hiệu Bạch Ký ở Y Châu. Tháng trước trên đường cát thương đội nhà họ Bạch bị cướp sạch, cả đoàn bỏ mạng, cáo thị truy nã hung thủ dán tận ra ngoài cổng thành, huy ký vẽ trên cáo thị chính là hình dáng này.|酒肆|19:25|钱塘君:生气;洞庭君:平静|none

Bút lông của ngươi không dừng, khoanh tròn bốn chữ nhỏ ở chân trang khẩu cung: Tỳ Hưu đạp mây. Nghĩ ngợi giây lát, ngươi lại viết thêm một dòng chữ nhỏ xíu bên cạnh — chiếc xe thứ hai từ đông sang. Nhân động tác dâng quyển hồ sơ đưa tới trước mắt Động Đình Quân, nàng cụp mắt lướt qua, bàn tay cầm bút vững vàng, từng nét từng nét chép gọn mấy chữ nơi chân trang vào chính văn hồ sơ. Ngươi đứng bên cạnh nhìn rõ mồn một: cái đuôi rồng dưới áo choàng của nàng cuộn siết lại một cái thật mạnh rồi lập tức thả lỏng. Ngay sau đó nàng khép hồ sơ lại, hạ giọng nhỏ đến mức chỉ mình ngươi nghe thấy: 「Bảo nàng yên tâm — Trưởng lão tự khắc sẽ giúp nàng 『tìm』 lại.」 Chữ 「tìm」 nhấn cực nhẹ. Ngươi hiểu ý ngay.|酒肆|19:55|洞庭君:平静|none

Ngươi mượn cớ châm thêm trà vòng sang bên cạnh Tiền Đường Quân, ngay khoảnh khắc cúi người rót nước liền dùng giọng chỉ hai người nghe được nói khẽ: 「Tỷ tỷ nàng nhận lời rồi.」 Bàn tay đang cắn hạt dưa của Tiền Đường Quân khựng lại, vỏ hạt dưa ngậm bên mép quên cả nhả ra; ngay sau đó cả người nàng thả lỏng trông thấy bằng mắt thường, ngả phịch lưng vào thành ghế, kéo dài giọng: 「Thế thì được — bổn long cứ chờ đấy, Trưởng lão đại nhân nhớ phải làm chủ cho ta đấy nhé!」 Nàng giơ tay gọi bà chủ quán: 「Cho thêm một đĩa hạt dưa nữa!」|酒肆|20:00|钱塘君:得意|none
</MAIN_TEXT>

<SUMMARY>
Hai người tới trà xá Nguyệt Nha Tuyền, Tiền Đường Quân với đôi mắt thâm quầng ngồi lỳ bên bàn thương đoàn 「giằng co」, thực chất cả trường đều nằm dưới sự giám sát của nàng. Bà chủ quán kể lại ngọn ngành thế bế tắc: Tiền Đường Quân tự xưng phụng mệnh Động Đình Quân làm công vụ, đánh mất 「Ngọc bội Trưởng lão」, giữ chân thương đoàn suốt bốn ngày; thương đoàn không dám mang tiếng nghi trộm tín vật Phái Thiên Sơn lên đường nên hai bên cứ thế giằng co. Động Đình Quân vừa nghe tới 「Ngọc bội Trưởng lão」 đã biết ngay là giả — nàng chưa từng sai muội muội làm việc, Phái Thiên Sơn cũng không có vật ấy, muội muội đang mượn danh nghĩa của nàng để báo tin. Nàng bất động thanh sắc diễn theo kịch bản trấn áp cục diện. Ngươi nghe ra ẩn ý trong lời Tiền Đường Quân mô tả đi mô tả lại 「miếng ngọc bội」 — Tỳ Hưu đạp mây chính là huy ký của thương hiệu Bạch Ký bị cướp thảm sát tháng trước; nàng từng câu từng chữ đều chỉ thẳng vị trí giấu tang vật. Ngươi khoanh manh mối vào tờ khẩu cung đưa Động Đình Quân, nàng đáp lại một câu 「Trưởng lão tự khắc sẽ giúp nàng 『tìm』 lại」, rồi ngươi mượn cớ rót trà truyền lời lại cho Tiền Đường Quân. Hai chị em từ đầu chí cuối chẳng trao đổi với nhau lấy một lời thẳng mặt.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Bế tắc bốn ngày: Tiền Đường Quân lấy cớ mất 「Ngọc bội Trưởng lão」 giữ chân thương đoàn; Động Đình Quân vừa tới lập tức nhìn thấu lời nói dối cùng ám ngữ của muội muội, nhân vật chính ở giữa chuyển manh mối, vị trí rương tang vật rơi gọn vào hồ sơ.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "20:00",
    "用户": {
        "位置变动": "酒肆"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "不变",
            "位置变动": "酒肆"
        },
        "钱塘君": {
            "好感变化": "不变",
            "位置变动": "酒肆"
        }
    },
    "剧情基调": {
        "基调归类": "紧张",
        "置信度": 0.7,
        "判定依据": "Trà xá đối chất, thế giằng co sóng ngầm cuộn chảy"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Hôm Nay Không Làm Trưởng Lão · Động Đình Quân - Hồi 3: Tương Kế Tựu Kế ====================
    {
        id: "DTJ_Yueyaquan_3",
        name: "Hôm Nay Không Làm Trưởng Lão · Động Đình Quân 3",
        priority: 492,
        conditions: {
            currentSpecialEvent: { equals: 'DTJ_Yueyaquan_2' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Ngươi cùng Động Đình Quân thu thập khẩu cung các phía, lại kiểm chứng chứng cứ trong ngoài trà xá, bận rộn suốt một đêm không chợp mắt; sáng sớm hôm sau, chiếc bàn vuông chính giữa trà xá được dọn dẹp làm công án tạm thời, một cuộn khẩu cung, một phương ấn giám đặt ngay ngắn trên đầu bàn. Động Đình Quân ngồi nghiêm chỉnh ở chủ vị; Tiền Đường Quân bị gọi lên đứng trước mặt, cúi gằm đầu, mũi chân vẽ từng vòng tròn trên mặt đất, ra vẻ người phạm lỗi. Thương đoàn ngồi một bên, khách trọ hiếu kỳ đứng vây kín lối cửa không lọt một kẽ. 「Bổn Trưởng lão đã tra xét suốt một đêm, tra rõ cả rồi.」 Nàng vừa mở miệng, tiếng xì xầm khắp phòng lập tức tắt lịm sạch sẽ.|酒肆|07:00|洞庭君:严肃;钱塘君:紧张|none

「Tiền Đường Quân.」 Giọng nàng không lớn, song lại mang theo uy áp đặc trưng của Hình phạt Trưởng lão, 「Chứng cứ không đủ, giữ người bốn ngày, lại còn mạo dụng danh nghĩa bổn Trưởng lão — thể diện Phái Thiên Sơn đều bị ngươi làm mất sạch rồi.」 Đám người thương đoàn đưa mắt nhìn nhau, sống lưng từng tên dần dần thẳng lên. Tiền Đường Quân ngẩng đầu lên, vành mắt nói đỏ liền đỏ ngay tức thì.|酒肆|07:05|钱塘君:尴尬;洞庭君:严肃|none

Tiền Đường Quân bất chợt bật dậy, chân ghế cọ trên sàn gỗ rít lên một tiếng chói tai: 「Trưởng lão! Ta——」 「Câm miệng.」 Động Đình Quân không thèm nhìn nàng nữa, xoay người hướng về phía tên đầu mục thương đoàn chắp tay vái sâu một lễ, 「Đệ tử Phái Thiên Sơn vô cớ giam giữ quý thương đoàn, là do bổn Trưởng lão quản giáo vô phương, Động Đình Quân xin tạ tội tại đây. Phái Thiên Sơn nguyện xuất năm mươi lượng bạc an ủi, gọi là bù đắp phần nào tổn thất lộ phí mấy ngày qua của quý thương đoàn.」 Cả gian phòng ồ lên kinh ngạc. Tên đầu mục thương đoàn nheo mắt đánh giá nàng, dò hỏi: 「Lời này của Trưởng lão có thật không?」 「Phái Thiên Sơn nhất ngôn cửu đỉnh.」 Tên đầu mục trao đổi mấy ánh mắt với tả hữu, gương mặt căng cứng suốt mấy ngày qua từng chút từng chút giãn ra, cuối cùng bật cười ha hả, đích thân rót trà đưa tới: 「Trưởng lão thấu tình đạt lý! Nào, lấy trà thay rượu!」|酒肆|07:10|洞庭君:平静;钱塘君:生气|none

Ánh mắt cả phòng đều dồn hết vào gương mặt rạng rỡ của tên đầu mục thương đoàn, chẳng ai để ý tới Tiền Đường Quân. Ngươi liếc nhìn nàng — tức đến run lẩy bẩy cả người, hai vai giật giật từng hồi, trông hệt như sắp bật khóc. Thế nhưng ngươi nhận ra bàn tay buông thõng bên hông của nàng đang giấu sau lưng, khẽ khàng và cực nhanh phẩy tay ra hiệu cho ngươi, phẩy xong còn làm thủ thế bảo im lặng. Ý bảo ngươi giữ bình tĩnh. Bên thương đoàn đã ríu rít cảm tạ Trưởng lão rối rít rồi; trong lòng ngươi hiểu rõ mười mươi: vở kịch này mới chỉ diễn tới nửa hồi thôi.|酒肆|07:12|钱塘君:生气|none

「Vẫn còn một việc, gọi là tỏ chút thành ý.」 Động Đình Quân nhấp một ngụm trà, chậm rãi cất lời, 「Để bày tỏ áy náy, cũng là cảm tạ quý thương đoàn đã nể mặt Phái Thiên Sơn, bổn Trưởng lão nguyện đóng huy ký Phái Thiên Sơn lên toàn bộ xe hàng. Đích thân Trưởng lão áp ấn, không sót một kiện nào.」 ———— Phái Thiên Sơn xưa nay giao hảo với Quy Tư, Y Châu cùng nhiều nơi khác; hàng hóa có gắn huy ký bản phái đi qua các cửa ải Tây Vực đều được miễn giảm thuế quan, thương đội nào cũng cầu còn chẳng được. 「Chuyện, chuyện này có thật chăng?!」 「Phái Thiên Sơn nhất ngôn cửu đỉnh.」 Tên đầu mục bật phắt dậy, xoa tay rối rít đến mức nói năng lúng búng: 「Đóng! Đóng hết! Toàn bộ hàng trên xe đều đóng hết!」|酒肆|07:20|洞庭君:平静|none

「Chỉ có điều——」 Động Đình Quân bồi thêm một câu, 「trước khi đóng ấn, bổn Trưởng lão bắt buộc phải mở rương kiểm tra ngẫu nhiên vài rương. Ấn của Phái Thiên Sơn không đóng lên hàng hóa chưa qua kiểm nghiệm.」 Tim tên đầu mục thót lại, tròng mắt đảo quanh một vòng rồi vội vàng tiếp lời: 「Kiểm! Trưởng lão cứ tùy ý kiểm tra!」 Nàng trước mặt mọi người tùy tay chỉ vài rương, toàn là những rương hàng xếp ngay ngắn ở hàng đầu đoàn xe. Đám tiểu nhị khiêng xuống mở nắp: trà lá, tơ lụa, đồ sứ, thứ nào cũng sạch sẽ tinh tươm. Tên đầu mục tươi cười đứng bên cạnh xem, càng xem lưng càng ưỡn thẳng. Từ đầu chí cuối, chiếc rương dưới tấm vải dầu trên cỗ xe thứ hai từ đông sang chẳng hề bị điểm trúng lấy một lần.|街道|08:00|洞庭君:平静|none

Kiểm xong, đóng ấn. Trên dưới thương đoàn mừng như bắt được vàng, đám tiểu nhị hò dô nhau khiêng những rương đã mở chất lại lên xe, trên mặt tên nào cũng viết rõ năm chữ 「vớ được món hời to」. Động Đình Quân cất ấn giám, nhạt giọng bảo ngươi: 「{{user}}, phụ một tay, giúp quý khách xếp hàng lên xe.」 Ngươi lên tiếng đáp lời bước tới, nhấc một rương hàng lên xe — lối đi dưới chân, đêm qua ngươi đã mượn cớ tra án đi tới đi lui hơn chục lượt cho thuộc lòng. Lúc đi ngang qua cỗ xe thứ hai từ đông sang, ngươi 「trượt chân đứng không vững」, vai nghiêng đi, cả người lẫn rương hàng đâm sầm vào đuôi xe.|街道|08:30|洞庭君:平静|none

Rầm rầm—— chiếc rương hàng dưới tấm vải dầu bị tông lật nhào lăn xuống đất, nắp rương đập mạnh vào càng xe khiến ổ khóa bật tung. Lớp bánh trà bên trên lăn lóc khắp mặt đất, tấm ván ngăn hai tầng nứt toác, để lộ bên dưới mấy tấm gấm lụa sắc màu trầm tối. Ngươi rảo bước tiến lên, giũ tung một tấm gấm ra — nơi góc lụa, một dấu triện thương hiệu màu chàm hiện lên rõ mồn một. Anh tiểu nhị quen việc trong trà xá thất thanh kêu toáng lên: 「Là con dấu của 『Bạch Ký』! Hàng của thương đội nhà họ Bạch! Chính là nhà gặp nạn trên đường cát nửa tháng trước đây mà!」 Đám đông ồ lên nổ tung như ong vỡ tổ. Sắc máu trên mặt tên đầu mục thương đoàn rút sạch sẽ với tốc độ mắt thường cũng trông thấy.|街道|08:35|none|none

Tên đầu mục đột ngột huýt một tiếng còi chói lói, bốn tên hộ vệ đồng loạt lao về phía rương hàng — toan cướp rương tiêu hủy tang chứng. Tay chúng còn chưa kịp chạm vào mép rương, một bóng dáng huyền thanh đã lách gọn vào giữa. Khép ngón tay, điểm liên tiếp. Bốn tên hộ vệ giữ nguyên tư thế lao vồ mà cứng đờ ngay tại chỗ, không nhúc nhích nổi một phân. 「Quy củ Nguyệt Nha Tuyền, kẻ động võ trước là kẻ đuối lý.」 Động Đình Quân thu tay lại, phủi nhẹ ống tay áo, 「Nhân tang vật chứng rành rành, chư vị còn lời nào để nói nữa không?」|街道|08:37|洞庭君:严肃|none

Sắc mặt bà chủ quán lạnh băng xuống hoàn toàn, lập tức chiếu theo quy củ vùng đất trung lập phân xử ngay tại chỗ: toàn bộ tang vật tịch thu sạch sẽ, bán lấy tiền tuất dưỡng gia quyến họ Bạch; cả bọn này lập tức trục xuất khỏi Nguyệt Nha Tuyền, danh hiệu truyền báo khắp các thương đội, vĩnh viễn cấm bén mảng vào vùng đất trung lập giao dịch — tiêu thụ đồ ăn cướp làm bại hoại chữ tín thương lộ, đất trung lập căm ghét thứ này nhất. Tên đầu mục thương đoàn mặt xám như tro tàn, bị đám tiểu nhị xốc nách dìu lủi thủi rời khỏi suối. Từ đầu chí cuối, Phái Thiên Sơn chưa từng động tới đao binh, kẻ phá quy củ chỉ có bọn chúng mà thôi.|街道|09:00|none|none

Xong việc thì đã tới giờ lên đèn. Tiền Đường Quân căng thẳng suốt bốn năm ngày trời rốt cuộc cũng buông lỏng dây cung, nằm vật ra ghế lầm bầm một câu 「cuối cùng cũng được ngủ rồi」, vừa tựa lưng vào thành ghế liền ngủ say bất tỉnh nhân sự, trong tay vẫn còn nắm chặt nửa vốc hạt dưa. Động Đình Quân liếc nhìn muội muội một cái, không gọi nàng dậy, cởi chiếc áo bào ngoài nhẹ nhàng đắp lên người nàng, rồi lặng lẽ gom từng nắm vỏ hạt dưa trên bàn bỏ vào sọt — động tác thuần thục tựa hồ đã làm qua cả ngàn trăm lần.|酒肆|19:00|洞庭君:平静;钱塘君:平静|none
</MAIN_TEXT>

<SUMMARY>
Hôm sau Động Đình Quân trước mặt mọi người vạch trần lời nói dối của Tiền Đường Quân, quở trách nàng mạo danh giữ người, chắp tay tạ lỗi thương đoàn và dâng năm mươi lượng bạc an ủi khiến thương đoàn lập tức buông lỏng cảnh giác; sau đó nàng đề nghị đóng huy ký Phái Thiên Sơn lên toàn bộ xe hàng — hàng gắn huy ký qua Quy Tư được giảm thuế, thương đoàn mừng rỡ cầu còn chẳng được. Nàng 「đúng quy trình」 chỉ mở kiểm tra vài rương sạch sẽ, né hết rương tang vật, khiến thương đoàn hoàn toàn mất cảnh giác. Lúc xếp hàng lên xe, ngươi 「trượt chân」 đâm lật chiếc rương thứ ba trên cỗ xe thứ hai từ đông sang, gấm lụa mang dấu triện thương hiệu Bạch Ký lăn ra đầy đất, nhân tang vật chứng rành rành. Hộ vệ toan cướp rương hủy chứng liền bị Động Đình Quân điểm huyệt chế phục; bà chủ quán chiếu theo quy củ vùng trung lập tịch thu tang vật tuất dưỡng cô nhi quả phụ nhà họ Bạch và trục xuất vĩnh viễn đám tặc nhân. Xong việc Tiền Đường Quân ngủ gục bên bàn, Động Đình Quân lặng lẽ đắp áo và thu dọn vỏ hạt dưa cho muội muội — một câu nói dối gọi người tới, một hồi 「nói nhảm」 truyền xong tin, sự ăn ý giữa hai chị em từ đầu chí cuối chẳng cần nói thành lời.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Động Đình Quân lấy việc 「đóng huy ký」 làm mồi nhử, kiểm tra né rương tang vật để thương đội buông lỏng cảnh giác; nhân vật chính 「trượt chân」 hất lật rương hàng bắt trọn nhân tang vật chứng, thương đoàn bị trục xuất khỏi Nguyệt Nha Tuyền.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "10:00",
    "用户": {
        "位置变动": "酒肆"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "上升",
            "位置变动": "酒肆"
        },
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "酒肆"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.65,
        "判定依据": "Tương kế tựu kế bắt trọn tang chứng, tình chị em thấu hiểu không cần lời"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Hôm Nay Không Làm Trưởng Lão · Động Đình Quân - Hồi 4: Nghỉ Ngơi ====================
    {
        id: "DTJ_Yueyaquan_4",
        name: "Hôm Nay Không Làm Trưởng Lão · Động Đình Quân 4",
        priority: 491,
        conditions: {
            currentSpecialEvent: { equals: 'DTJ_Yueyaquan_3' }
        },
        effects: {},
        text: `<SLG_MODE>

<MAIN_TEXT>
Ngày thứ hai sau khi vụ án khép lại, ba người vốn định khởi hành về núi thì bà chủ quán vội kéo tấm rèm nỉ ngăn lại: 「Vội gì chứ? Đã kết duyên thì đều là khách quý. Nhờ các vị lôi ra lũ ác nhân tiêu thụ đồ ăn cướp, chẳng thế thì thanh danh cái quán nhỏ này của ta cũng tiêu tan theo rồi. Chư vị quý khách nhất định phải nán lại thêm một ngày, rượu ngon cơm ngon tính hết vào phần ta.」 Tiền Đường Quân là người đầu tiên giơ cả hai tay tán thành. Động Đình Quân nhìn quầng thâm xanh đen dưới mắt muội muội còn chưa tan hết, phá lệ không phản đối.|酒肆|07:30|none|none

Trên bàn điểm tâm sáng, bà chủ quán bưng tới một đĩa kẹo đường vừa đổ khuôn xong, cười tủm tỉm đặt trước mặt Động Đình Quân: 「Tiểu muội muội, cho muội đấy.」 Động Đình Quân đang định sửa lại 「Bổn Trưởng lão là——」, thì Tiền Đường Quân ngồi bên cạnh đã nhanh miệng cướp lời: 「Đúng đúng đúng, nàng là muội muội của ta đấy!」 Động Đình Quân trừng mắt lườm nàng một cái sắc lẹm, đuôi rồng tức giận vẫy qua vẫy lại — thế nhưng con kẹo đường kia, nàng rốt cuộc vẫn không đẩy trả về, chỉ nắm chặt trong tay, vành tai ửng đỏ ngoảnh mặt sang một bên. Ngươi và Tiền Đường Quân trao nhau một ánh mắt, chẳng ai dám bật cười thành tiếng.|酒肆|08:00|洞庭君:尴尬;钱塘君:大笑|none

Mặt trời lên cao, Tiền Đường Quân nhất quyết kéo hai người ra bờ suối lội nước, lấy cớ 「ăn mừng bổn long rửa sạch oan khuất」. Nàng cởi giày nhảy xuống đầu tiên, xắn ống quần lên tận đầu gối, hất bọt nước bắn ướt đẫm cả đầu ngươi, rồi lại hướng lên bờ trêu chọc tỷ tỷ: 「Xuống đây đi chứ! Hình phạt Trưởng lão chẳng lẽ lại sợ nước à? Kẻ sợ nước là rùa rụt cổ đấy!」|水边|10:00|洞庭君:特殊CG2|none

「Hồ nháo.」 Động Đình Quân ngồi ngay ngắn trên tảng đá ven suối, giữ nguyên cái vẻ uy nghiêm của Trưởng lão, 「Ra thể thống gì——」|水边|10:05|洞庭君:特殊CG2|none

Lời còn chưa dứt, Tiền Đường Quân đảo mắt lém lỉnh, cười gian một tiếng, cúi lưng xuống vung cả hai tay lên — một vốc nước suối to tướng dội thẳng từ đầu xuống cổ lên bờ. Ào một tiếng. Hai chữ 「thể thống」 đang nói dở của Động Đình Quân bị nước tạt ngược trở vào trong; vị Hình phạt Trưởng lão đang ngồi đoan trang chỉ trong chớp mắt đã biến thành con gà ướt lướt thướt, mấy lọn tóc ướt dính bết vào má, giọt nước men theo cằm nhỏ xuống tí tách. Nàng cứng đờ ngồi trên tảng đá, nét mặt trống rỗng. Tiền Đường Quân cười đến mức vỗ đôm đốp lên mặt nước: 「Oa ha ha ha! Trưởng lão đại nhân ướt sũng rồi kìa!」|水边|10:10|洞庭君:特殊CG2|none

Ngươi nín thở, thầm nghĩ phen này Tiền Đường Quân không chết cũng phải lột một lớp da. Động Đình Quân từ từ đưa tay vuốt nước trên mặt, cụp mắt nhìn ống tay áo đang nhỏ giọt, rồi lại nhìn sang cô em gái dưới nước đang cười gập cả bụng, hồi lâu không nói một lời. Rồi nàng đứng dậy, cởi chiếc áo bào ngoài đã ướt sũng ra, xếp ngay ngắn đặt lên tảng đá, xắn tay áo lên, bước tới mép nước, cúi người, hai tay vốc phẳng một vốc nước — hất thẳng trả lại cực kỳ ngay ngắn. Lực không mạnh, nhưng độ chuẩn xác thì tuyệt hảo, dội trúng ngay khuôn mặt đang ngửa lên cười lớn của Tiền Đường Quân.|水边|10:15|洞庭君:特殊CG2|none

Tiếng cười của Tiền Đường Quân tắt ngấm tức thì, vuốt mặt một cái, hai chị em cách mặt nước mắt to trừng mắt nhỏ nhìn nhau. Chẳng rõ là ai động thủ trước, vốc thứ hai, vốc thứ ba, bọt nước hắt qua hắt lại — Động Đình Quân tạt nước tỉ mỉ cẩn trọng chẳng kém lúc làm việc, lần nào cũng tạt trúng phóc vào mặt Tiền Đường Quân; Tiền Đường Quân bị tạt đến mức lăn lê bò toài chạy vội lên bờ, ôm chặt cánh tay tỷ tỷ xin tha rối rít: 「Không tạt nữa không tạt nữa! Tỷ tỷ tốt hạ thủ lưu tình!」 Động Đình Quân bị nàng kéo loạng choạng suýt ngã, cuối cùng cũng chẳng gồng nổi nữa, khẽ bật cười thành tiếng. Tiền Đường Quân nháy mắt với ngươi, đắc ý ra mặt: 「Sao hả, tỷ ta lúc cười lên trông xinh đẹp lắm đúng không?」|水边|10:30|洞庭君:特殊CG2|none

Buổi chiều, ba người nằm dài trên bãi cỏ ven suối phơi nắng. Tiền Đường Quân nghịch ngợm suốt cả buổi sáng rốt cuộc cũng cạn sạch sức lực, lẩm bẩm 「ta chợp mắt một lát thôi」, nghiêng đầu gối lên đùi tỷ tỷ ngủ thiếp đi, phát ra tiếng ngáy khe khẽ.|水边|14:30|钱塘君:平静;洞庭君:平静|none

Động Đình Quân cúi đầu nhìn nàng, đưa tay lên, nhẹ nhàng từng chút một vuốt gọn mái tóc rối bời của muội muội, động tác khẽ khàng như sợ chạm mạnh sẽ làm vỡ tan thứ gì. Ánh nắng rải lên gương mặt nhìn nghiêng của nàng. Nàng nhận ra ngươi đang nhìn nhưng không né tránh, chỉ đặt ngón tay lên môi ra hiệu khe khẽ 「suỵt」 một tiếng. Ngươi nằm xuống trở lại, nhắm mắt lại, giúp nàng canh giữ lấy khoảnh khắc yên bình ngắn ngủi này.|水边|15:00|洞庭君:微笑|none
</MAIN_TEXT>

<SUMMARY>
Sau khi vụ án kết thúc, bà chủ quán nhất quyết giữ ba người ở lại thêm một ngày. Bữa sáng bà tưởng Động Đình Quân là 「tiểu muội muội theo anh chị đi chơi」 bèn tặng kẹo đường; Tiền Đường Quân nhanh nhảu nhận luôn 「nàng là muội muội của ta」, Động Đình Quân lườm một cái nhưng vẫn giữ lấy cây kẹo. Dưới suối Tiền Đường Quân nghịch ngợm tạt nước ướt sũng tỷ tỷ trên bờ, Động Đình Quân nghiêm chỉnh vốc nước tạt trả lại, hai chị em té nước ầm ĩ, cuối cùng nàng chẳng gồng nổi nữa mà bật cười thành tiếng — lần đầu tiên ngươi thấy nàng nở nụ cười hồn nhiên đúng với vẻ ngoài đến thế. Buổi chiều Tiền Đường Quân gối đầu lên đùi tỷ tỷ ngủ say, Động Đình Quân dịu dàng vuốt tóc cho muội muội, thần sắc ôn nhu.
</SUMMARY>

<SIDE_NOTE>
{
    "随机事件": {
        "事件类型": "选项事件",
        "事件描述": "Sau khi xong việc, ba người trải qua cả một ngày nghỉ ngơi thư thái tại vùng đất trung lập Nguyệt Nha Tuyền; Động Đình Quân trút bỏ vẻ nghiêm trang của Trưởng lão, để lộ nụ cười thuần chân lâu rồi mới thấy.",
        "选项一": {
            "描述": "Cốt truyện đặc biệt: Tiếp tục",
            "奖励": "",
            "成功率": "100%"
        }
    },
    "时间": "15:00",
    "用户": {
        "位置变动": "水边"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "上升",
            "位置变动": "水边"
        },
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "水边"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.9,
        "判定依据": "Ba người nghỉ ngơi thư giãn, Động Đình Quân trút bỏ dáng vẻ Trưởng lão"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Hôm Nay Không Làm Trưởng Lão · Động Đình Quân - Hồi 5: Chỉ Là Động Đình ====================
    {
        id: "DTJ_Yueyaquan_5",
        name: "Hôm Nay Không Làm Trưởng Lão · Động Đình Quân 5",
        priority: 490,
        conditions: {
            currentSpecialEvent: { equals: 'DTJ_Yueyaquan_4' }
        },
        effects: {
            GameMode: { set: 0 },
            inputEnable: { set: 1 },
            currentSpecialEvent: { set: "" },
            mapLocation: { set: '天山派' },
            companionNPC: { set: [] },
            userLocation: { set: 'tianshanpai' },
            "playerTalents.魅力": { add: 3 }
        },
        text: `<SLG_MODE>

<MAIN_TEXT>
Hôm sau ba người khởi hành hồi sơn. Đi tới hoàng hôn, trước chẳng có làng sau chẳng có quán, bèn dừng chân nghỉ lại tại một hõm núi khuất gió. Tiền Đường Quân tự nguyện xung phong đi nhặt củi khô nhóm lửa — ai cũng nhìn ra được là con bé ấy biết điều, cố ý chừa lại khoảng trống cho hai người nói chuyện. Mặt trời lặn nhuộm sống núi phía tây thành một dải đỏ vàng rực rỡ. Động Đình Quân ngồi một mình trên tảng đá, không mặc chiếc áo choàng đen tuyền kia nữa mà chỉ vận một bộ thường phục đơn sắc, bóng lưng nhỏ bé gọn lỏn hòa tan vào sắc chiều tà.|山道|17:30|洞庭君:平静|none

Ngươi bước tới ngồi xuống bên cạnh nàng. Nàng không quay đầu, dõi mắt về phía mặt trời đang chìm dần mà mở lời: 「{{user}}, hai ngày nay, đa tạ ngươi.」 Ngươi vừa định hỏi tạ chuyện gì, nàng đã tự nói tiếp: 「Hôm bày cục, ngươi chịu tin vào phép tắc của ta, đứng giữa chuyển lời cho chị em ta, lại ngoan ngoãn phối hợp diễn trọn vở kịch ấy — đó là kính trọng ta như một vị Trưởng lão.」|山道|17:35|洞庭君:平静|none

「Hôm qua đùa nghịch, ngươi không coi ta như Trưởng lão mà cung phụng, cũng chẳng học theo người ngoài dỗ dành ta như trẻ nhỏ — mà là coi ta như 『Động Đình』 để đối đãi.」 Gió chiều thổi lướt qua đường núi, giọng nàng rất khẽ, 「Những ngày bị đặt lên cao nhiều, những ngày được nhìn thẳng ngang hàng lại ít. Thực sự khó được lắm.」|山道|17:40|洞庭君:平静|none

Ngươi chẳng biết tiếp lời thế nào, ánh mắt rơi xuống bên tay nàng — con kẹo đường mà bà chủ quán nhét cho nàng lúc trước được bọc cẩn thận trong chiếc khăn tay, đặt ngay ngắn trên tảng đá, vẫn chưa hề ăn. 「Bị coi như trẻ con, sớm đã quen rồi.」 Nàng thuận theo ánh mắt ngươi nhìn sang, ngữ khí chẳng chút gợn sóng, 「Năm mới tiếp nhận chức Hình phạt Trưởng lão, đệ tử trong môn sau lưng đều gọi ta là 『Trưởng lão búp bê』; hạ sơn làm việc, mười lần có tới tám lần bị chặn lại hỏi 『người lớn nhà cháu đâu rồi』.」|山道|17:45|洞庭君:平静|none

「Cho nên ta học được cách khôn ngoan: kê đá dưới chân, giữ chặt dáng vẻ uy nghiêm, treo ba chữ 『bổn Trưởng lão』 ngay đầu môi, một ngày không nói vài chục lượt thì sợ người ngoài quên mất, cũng sợ chính mình quên mất.」 Nàng nhặt con kẹo đường lên ngắm nghía dưới ánh hoàng hôn, mạch nha ánh lên sắc hổ phách trong nắng chiều, 「Gồng mãi gồng mãi, đến chính mình cũng suýt nữa tin thật rồi.」|山道|17:50|洞庭君:平静|none

「Người ngoài đều bảo ta chậm lớn.」 Nàng nhìn về phía cuối con đường núi, tia nắng tàn cuối cùng của hoàng hôn chìm hẳn xuống sau sống núi. 「Năm lên bảy, mẹ ta bị người Tây Hạ bắt đi, sống chết chẳng rõ. Từ đó về sau, ta ngày đêm khổ luyện võ công, chỉ mong mau chóng tích góp đủ bản lĩnh để giải quyết mối thù này.」 Nàng ngừng lại một thoáng, 「Năm mười bốn tuổi, vì nóng lòng cầu thành nên tẩu hỏa nhập ma. Sư phụ dùng Băng Tâm Quyết phong bế tâm mạch cho ta mới giữ lại được một mạng. Cái giá phải trả là, thân hình dung mạo từ đó dừng mãi ở năm ấy.」 Nàng kể lại nhẹ bẫng như đang nói chuyện của kẻ khác. 「Vốn tưởng mình từ nay thành kẻ phế nhân, giữa thế gian cũng chỉ trơ trọi một thân một bóng, chẳng còn gì đáng lưu luyến — nào ngờ năm đó, con bé Tiền Đường lại được đón về Phái Thiên Sơn. Suốt ngày bám lấy ta, hất thế nào cũng chẳng rơi. Về sau cũng chẳng rảnh mà tự oán tự than nữa: phải trông chừng nó đừng gây họa, phải đi dọn dẹp đống rắc rối thay nó. Mười ba năm, cứ thế mà trôi qua.」|山道|17:55|洞庭君:悲伤|none

Ngươi trầm mặc thật lâu. Gió tối thổi qua đám cỏ khô ven đường phát ra tiếng xào xạc. Cuối cùng ngươi gãi đầu, dốc hết lời thật lòng ra nói: 「Không lớn lên được, vậy thì đừng lớn nữa.」 Nàng nghiêng đầu nhìn ngươi. Ngươi bèn nói hết một lượt: 「Lũ ác đồ ở trà xá kia, tên nào chẳng cao to vạm vỡ? Kẻ xoay chúng như chong chóng lại chính là nàng. Kính trọng hay không, xưa nay đâu có nằm ở vóc dáng — dù sao ở chỗ ta, nàng không cần đợi lớn lên. Động Đình của hiện tại, đã đủ rồi.」|山道|18:05|洞庭君:害羞|none

Trong ánh hoàng hôn nhá nhem, nàng ngẩn người nhìn ngươi; sắc trời dần tối, ngươi không nhìn rõ biểu cảm trên gương mặt nàng; hồi lâu sau nàng mới cất tiếng, giọng hơi khàn: 「……Nói năng hồ đồ.」 Ngừng một nhịp, nàng lại bồi thêm một câu cực khẽ, 「Nhưng mà, bổn Trưởng lão ghi nhớ rồi.」|山道|18:15|洞庭君:害羞|none

Phía sau truyền tới tiếng sột soạt — Tiền Đường Quân ôm đầy một vòng củi khô quay lại, trên đỉnh đống củi còn đặt ngay ngắn mấy quả trứng chim: 「Tỷ! {{user}}! Tối nay thêm món, nướng trứng chim đây!」 Hai người nhìn nhau một cái — đống củi kia quá nửa vẫn còn vỏ xanh tươi, e rằng khói nhiều hơn lửa. Tiền Đường Quân ngồi phịch chen vào giữa hai người, ồn ào đòi tối nay ngủ luôn tại đây, bảo sao trên núi vẫn chưa ngắm đủ; bảo lúc nhặt củi thấy một hang thỏ rừng, mai bắt xong rồi lên đường cũng chưa muộn; lại bảo chuyến hạ sơn này chơi chưa đã nư, hôm nào nhất định phải quay lại chốn cũ du ngoạn nữa.|山道|18:20|钱塘君:大笑;洞庭君:害羞|none

Động Đình Quân chẳng cản nổi nàng, nhìn đống củi vỏ xanh kia, bất chợt khẽ bật cười một tiếng: 「Vậy thì cứ quyết định thế đi. Sau này mỗi năm, tìm một cái cớ, ba người chúng ta lại cùng tới.」 「Nào! Ngoéo tay!」 Tiền Đường Quân chìa ngón út ra. Ngươi và Động Đình Quân giả vờ chê bai nhìn ngón tay dính đầy tro đất kia một cái, rốt cuộc vẫn chìa ngón tay của mình ra. Ba ngón út móc vào nhau, bị gió chiều thổi cho lạnh buốt, nhưng chẳng ai chịu buông ra trước.|山道|18:25|洞庭君:微笑;钱塘君:兴奋|none

Đi thêm hai ngày đường nữa, Sơn Môn Phái Thiên Sơn đã hiện ra trước mắt. Phá Trận Tử chắp tay sau lưng đứng sẵn trước Sơn Môn, tựa hồ đã chờ tự bao giờ. Tiền Đường Quân từ đằng xa đã gân cổ gọi vang: 「Sư thúc—— chúng con về rồi đây!」 Ông bước tới đón, ánh mắt đảo qua người Tiền Đường Quân một vòng rồi dừng lại trên mặt Động Đình Quân, há miệng định nói, cuối cùng chỉ thốt ra một câu: 「Về là tốt rồi, Hỏa Phòng có chừa cơm đấy.」 Bước đi được hai bước, ông vẫn chẳng nhịn nổi mà ngoái đầu lại: 「Tiểu sư muội, con bé kia——」 「Sư huynh.」 Động Đình Quân ngắt lời ông, 「Vụ án này đã khép lại, muội tự khắc sẽ công minh phân xử.」|山门|16:00|洞庭君:平静;钱塘君:兴奋|none

Chiếc bàn nhỏ nơi góc Hỏa Phòng, ba người quây quần quanh một nồi món hầm. Tiền Đường Quân vừa và cơm vừa liếc trộm lên mặt Động Đình Quân — trong lòng nàng thừa biết, ăn xong bữa này là phán quyết sẽ giáng xuống. Quả nhiên không ngoài dự đoán, Động Đình Quân đặt đũa xuống, thong thả mở lời: 「Tiền Đường Quân, chuyến hạ sơn lần này của ngươi——」 Tiền Đường Quân giật mình lập tức ngồi thẳng lưng như kẻ sắp chịu tội. 「Tự ý hạ sơn, mạo dụng danh hiệu Trưởng lão, giam giữ thương đoàn Tây Vực, mỗi một tội trạng đều đủ để ngươi uống một bầu lớn.」 Động Đình Quân cứ kể ra một tội danh, cái đuôi của Tiền Đường Quân lại xìu xuống một tấc. 「Cấm túc hai mươi ngày, tính từ ngày mai.」 「Tỷ——」 「Thế nhưng,」 Động Đình Quân gắp một miếng củ cải hầm bỏ vào bát nàng, 「đã kịp thời phát hiện bọn gian thương tiêu thụ đồ ăn cướp, lúc kéo dài thời gian ở trà xá cũng nhịn được không động thủ, giữ trọn quy củ Nguyệt Nha Tuyền. Mấy ngày qua, làm không tệ.」 Tiền Đường Quân khựng lại, cái đuôi 「vụt」 một cái dựng thẳng lên ngay. 「Công là công, tội là tội. Tội phải phạt, công——」 Nàng ngừng lại, ngoảnh ánh mắt đi chỗ khác, 「trong thời gian cấm túc, bánh đường Hỏa Phòng mới làm, mỗi ngày ta sẽ mang cho ngươi một phần; khóa sáng ba ngày tới ta cũng miễn cho ngươi, ngươi cứ nghỉ ngơi cho khỏe mấy hôm đi.」 Mắt Tiền Đường Quân sáng rực lên, vừa định reo hò thì Động Đình Quân đã lên tiếng trước: 「Còn lắm lời thêm câu nữa, cắt luôn phần bánh đường.」 Tiền Đường Quân lập tức cúi đầu và cơm lia lịa, và được hai miếng lại không nhịn được ghé sát tai ngươi, hạ giọng thật nhỏ: 「Thấy chưa? Tỷ ta vẫn thương ta nhất đấy!」|伙房|18:30|钱塘君:得意;洞庭君:平静|none

</MAIN_TEXT>

<SUMMARY>
Chiều tà trên đường về dừng chân nghỉ nơi hõm núi, Tiền Đường Quân biết ý đi nhặt củi nhóm lửa, để lại ngươi và Động Đình Quân trò chuyện riêng. Nàng nói lời cảm ơn ngươi — cảm ơn hai ngày qua ngươi đã ứng xử 「vừa vặn đúng mực」: lúc bày cục thì đứng giữa truyền lời, kính trọng nàng như một vị Trưởng lão; lúc nghỉ ngơi thì coi nàng như 「Động Đình」 mà nhìn thẳng ngang hàng. Nàng kể lại nhẹ bẫng chuyện cũ năm xưa: bảy tuổi mẹ bị người Tây Hạ bắt đi, từ đó tính tình đổi khác vùi đầu luyện võ; mười bốn tuổi nóng lòng cầu thành tẩu hỏa nhập ma, nhờ Băng Tâm Quyết phong bế tâm mạch mới giữ được mạng, cái giá là mãi mãi không lớn thêm được nữa; cùng năm đó Tiền Đường Quân được đón về Phái Thiên Sơn, từ đấy nàng chẳng còn tâm trí đâu mà tự thương thân nữa. Ngươi nghiêm túc đáp lại: kính trọng xưa nay không nằm ở vóc dáng, Động Đình của hiện tại đã đủ rồi. Tiền Đường Quân ôm củi vỏ xanh và trứng chim quay về, ba người ngoéo tay ước hẹn sau này mỗi năm lại cùng du ngoạn Nguyệt Nha Tuyền. Về tới Sơn Môn, Phá Trận Tử ra đón định hỏi han liền bị Động Đình Quân gạt đi bằng một câu 「vụ án đã khép lại」; trên bàn cơm Hỏa Phòng nàng điểm đủ tội trạng phạt Tiền Đường Quân cấm túc hai mươi ngày, đồng thời ghi nhận công lao phá án tiêu thụ đồ cướp và giữ quy củ Nguyệt Nha Tuyền, thưởng cho nàng bánh đường cùng miễn ba ngày khóa sáng.
</SUMMARY>

<SIDE_NOTE>
{
    "时间": "18:30",
    "用户": {
        "位置变动": "伙房"
    },
    "当前NPC": {
        "洞庭君": {
            "好感变化": "大幅上升",
            "位置变动": "伙房"
        },
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "伙房"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.7,
        "判定依据": "Đường núi hé lộ tâm sự và lời ước hẹn ba người, hồi sơn khép lại ấm áp bên bánh đường"
    }
}
</SIDE_NOTE>

</SLG_MODE>`
    },

    // ==================== Sự kiện mẫu: Kích hoạt theo độ hảo cảm Tiền Đường Quân ====================
    {
        id: "event_qiantangjun_invitation",
        name: "Tiền Đường Quân Mời Hạ Sơn",
        priority: 20,
        conditions: {
            currentWeek: { min: 9999 },           // Ít nhất tuần thứ 5
            "npcFavorability.C": { min: 100 }   // Độ hảo cảm Tiền Đường Quân ≥ 100
        },
        effects: {
            "playerStats.声望": { add: 3 },     // Thanh Danh +3
            currentSpecialEvent: { set: "" }
        },
        text: `<SLG_MODE>
<MAIN_TEXT>
Sáng sớm, ngươi vừa định bước ra khỏi cửa thì đã bị một bóng dáng quen thuộc chặn ngay trước ngưỡng cửa.

「Hây!」 Tiền Đường Quân cười hì hì đứng trước mặt ngươi, tay xách một tay nải nhỏ, 「Ta đã xin phép tỷ tỷ rồi, hôm nay chúng ta hạ sơn đi chơi thôi!」

「Hạ sơn?」 Ngươi hơi bất ngờ, 「Chuyện này…… liệu có ổn không?」

「Có gì mà không ổn chứ!」 Tiền Đường Quân chẳng nói chẳng rằng kéo phắt tay ngươi đi ra ngoài, 「Ta sắp xếp xong cả rồi! Chợ dưới chân núi hôm nay có hội miếu, náo nhiệt lắm đấy! Huống hồ, suốt ngày chôn chân trên núi luyện công, không bí bách sinh bệnh mới là lạ!」

Ngươi bất đắc dĩ bị nàng lôi xềnh xệch đi, thầm nhủ cô bạn chí cốt cùng nhau lớn lên từ thuở nhỏ này vẫn cứ tùy hứng làm theo ý mình như ngày nào……

Thế nhưng nói đi cũng phải nói lại, thỉnh thoảng thư giãn một phen, hình như cũng chẳng tệ chút nào?
</MAIN_TEXT>

<SUMMARY>
Tiền Đường Quân mời {{user}} hạ sơn dạo hội miếu, chẳng nói chẳng rằng kéo thẳng {{user}} lên đường. Đây là lần đầu tiên hai người cùng nhau ra ngoài kể từ khi {{user}} nhập môn.
</SUMMARY>

<SIDE_NOTE>
{
    "用户": {
        "位置变动": "山门"
    },
    "当前NPC": {
        "钱塘君": {
            "好感变化": "上升",
            "位置变动": "山门"
        }
    },
    "剧情基调": {
        "基调归类": "欢快",
        "置信度": 0.75,
        "判定依据": "Tiền Đường Quân chẳng nói chẳng rằng lôi ngươi hạ sơn trốn đi hội miếu"
    }
}
</SIDE_NOTE>
</SLG_MODE>`
    },

    // ==================== 测试事件集 ====================
    // 以下事件用于调试，覆盖各种条件和效果类型

//     // 【测试1】条件: equals字符串 + 效果: set字符串
//     {
//         id: "test_string_equals_set",
//         name: "[测试] 字符串条件与设置",
//         priority: 100,  // 高优先级，方便测试
//         conditions: {
//             mapLocation: { equals: '天山派' },  // 条件: 地点等于"天山派"
//             currentWeek: { min: 2 }              // 条件: 至少第2周
//         },
//         effects: {
//             mapLocation: { set: '天山派后山' },  // 效果: 地点变为"天山派后山"
//             userLocation: '后山'                  // 效果: 直接赋值字符串
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】字符串条件与设置测试

// 这是一个测试事件，用于验证：
// - 条件: mapLocation equals "天山派" ✓
// - 效果: mapLocation 设置为 "天山派后山"
// - 效果: userLocation 直接赋值为 "后山"
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试2】条件: max + 效果: add数值
//     {
//         id: "test_max_condition_add",
//         name: "[测试] 最大值条件与加法效果",
//         priority: 99,
//         conditions: {
//             currentWeek: { min: 2, max: 10 },    // 条件: 周数在2-10之间
//             playerMood: { max: 80 }               // 条件: 体力不超过80
//         },
//         effects: {
//             playerMood: { add: 10 },              // 效果: 体力+10
//             "playerStats.金钱": { add: 100 }      // 效果: 金钱+100
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】最大值条件与加法效果测试

// 这是一个测试事件，用于验证：
// - 条件: currentWeek 在 2-10 之间 ✓
// - 条件: playerMood ≤ 80 ✓
// - 效果: playerMood +10
// - 效果: playerStats.金钱 +100
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试3】条件: in数组 + 效果: multiply乘法
//     {
//         id: "test_in_condition_multiply",
//         name: "[测试] in条件与乘法效果",
//         priority: 98,
//         conditions: {
//             currentWeek: { in: [3, 6, 9, 12] },  // 条件: 周数在指定数组中
//             difficulty: { in: ['easy', 'normal'] } // 条件: 难度在指定数组中
//         },
//         effects: {
//             "playerStats.武学": { multiply: 1.5 }  // 效果: 武学×1.5
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】in条件与乘法效果测试

// 这是一个测试事件，用于验证：
// - 条件: currentWeek 在 [3, 6, 9, 12] 中 ✓
// - 条件: difficulty 在 ["easy", "normal"] 中 ✓
// - 效果: playerStats.武学 ×1.5
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试4】条件: notEquals + 效果: push数组
//     {
//         id: "test_notequals_push",
//         name: "[测试] notEquals条件与数组push",
//         priority: 97,
//         conditions: {
//             currentWeek: { min: 2 },
//             GameMode: { notEquals: 1 }            // 条件: 游戏模式不等于1
//         },
//         effects: {
//             companionNPC: { push: '钱塘君' }      // 效果: 向随行NPC数组添加"钱塘君"
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】notEquals条件与数组push测试

// 这是一个测试事件，用于验证：
// - 条件: GameMode ≠ 1 ✓
// - 效果: companionNPC.push("钱塘君")
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试5】效果: remove数组元素
//     {
//         id: "test_remove_from_array",
//         name: "[测试] 数组remove操作",
//         priority: 96,
//         conditions: {
//             currentWeek: { min: 3 }
//             // 注意：需要确保companionNPC数组中已有"钱塘君"才能测试remove
//         },
//         effects: {
//             companionNPC: { remove: '钱塘君' }    // 效果: 从随行NPC数组移除"钱塘君"
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】数组remove操作测试

// 这是一个测试事件，用于验证：
// - 效果: companionNPC.remove("钱塘君")
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试6】效果: concat合并数组
//     {
//         id: "test_concat_array",
//         name: "[测试] 数组concat操作",
//         priority: 95,
//         conditions: {
//             currentWeek: { equals: 5 }
//         },
//         effects: {
//             companionNPC: { concat: ['洞庭君', '破阵子'] }  // 效果: 合并多个NPC到数组
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】数组concat操作测试

// 这是一个测试事件，用于验证：
// - 效果: companionNPC.concat(["洞庭君", "破阵子"])
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试7】多层嵌套路径 + 多种效果组合
//     {
//         id: "test_nested_path_combo",
//         name: "[测试] 嵌套路径与组合效果",
//         priority: 94,
//         conditions: {
//             "npcFavorability.A": { min: 10 },     // 破阵子好感≥10
//             "npcFavorability.B": { min: 10 },     // 洞庭君好感≥10
//             "playerStats.武学": { min: 30 }       // 武学≥30
//         },
//         effects: {
//             "npcFavorability.A": { add: 5 },      // 破阵子好感+5
//             "npcFavorability.B": { add: 5 },      // 洞庭君好感+5
//             "playerTalents.悟性": { add: 2 },     // 悟性+2
//             "playerStats.声望": { add: 10 },      // 声望+10
//             "combatStats.攻击力": { add: 5 }      // 攻击力+5
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】嵌套路径与组合效果测试

// 这是一个测试事件，用于验证多个嵌套路径的读取和设置：
// - 条件: npcFavorability.A ≥ 10 ✓
// - 条件: npcFavorability.B ≥ 10 ✓
// - 条件: playerStats.武学 ≥ 30 ✓
// - 效果: npcFavorability.A +5
// - 效果: npcFavorability.B +5
// - 效果: playerTalents.悟性 +2
// - 效果: playerStats.声望 +10
// - 效果: combatStats.攻击力 +5
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试8】设置顶层变量
//     {
//         id: "test_set_top_level_vars",
//         name: "[测试] 设置顶层变量",
//         priority: 93,
//         conditions: {
//             currentWeek: { equals: 6 }
//         },
//         effects: {
//             GameMode: { set: 1 },                 // 设置游戏模式为1
//             randomEvent: { set: 0 },              // 重置随机事件标记
//             battleEvent: { set: 0 },              // 重置战斗事件标记
//             actionPoints: { set: 3 },             // 设置行动点为3
//             enamor: { set: 0 }                    // 重置魅惑值
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】设置顶层变量测试

// 这是一个测试事件，用于验证顶层变量的设置：
// - 效果: GameMode = 1
// - 效果: randomEvent = 0
// - 效果: battleEvent = 0
// - 效果: actionPoints = 3
// - 效果: enamor = 0
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试9】无效果事件（仅发送文本）
//     {
//         id: "test_text_only",
//         name: "[测试] 仅文本无效果",
//         priority: 92,
//         conditions: {
//             currentWeek: { equals: 7 }
//         },
//         effects: {},  // 无任何效果
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】仅文本无效果测试

// 这是一个测试事件，用于验证：
// - 事件可以没有任何效果
// - 仅发送预设文本
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功，无属性变化。</SUMMARY>
// </SLG_MODE>`
//     },

//     // 【测试10】背包道具操作
//     {
//         id: "test_inventory_operation",
//         name: "[测试] 背包道具操作",
//         priority: 91,
//         conditions: {
//             currentWeek: { equals: 8 }
//         },
//         effects: {
//             "inventory.大力丸": { add: 3 },       // 大力丸+3
//             "inventory.金疮药": { add: 5 },       // 金疮药+5
//             "inventory.丹参": { set: 10 }         // 丹参设为10
//         },
//         text: `<SLG_MODE>
// <MAIN_TEXT>
// 【测试事件】背包道具操作测试

// 这是一个测试事件，用于验证背包操作：
// - 效果: inventory.大力丸 +3
// - 效果: inventory.金疮药 +5
// - 效果: inventory.丹参 = 10
// </MAIN_TEXT>
// <SUMMARY>测试事件触发成功。</SUMMARY>
// </SLG_MODE>`
//     }

    // ==================== 在此添加更多事件 ====================
    // 复制上面的模板，修改 id、conditions、effects 和 text
];

// ==================== 工具函数 ====================

/**
 * 根据路径获取变量值
 * 支持嵌套路径，如 "npcFavorability.C" 或 "playerStats.声望"
 * @param {string} path - 变量路径
 * @returns {any} 变量值
 */
function getValueByPath(path) {
    const parts = path.split('.');
    
    // 定义可访问的全局变量映射
    // 注意：这些变量需要在运行时可访问
    const globalVars = {
        currentWeek: typeof currentWeek !== 'undefined' ? currentWeek : undefined,
        playerMood: typeof playerMood !== 'undefined' ? playerMood : undefined,
        actionPoints: typeof actionPoints !== 'undefined' ? actionPoints : undefined,
        GameMode: typeof GameMode !== 'undefined' ? GameMode : undefined,
        difficulty: typeof difficulty !== 'undefined' ? difficulty : undefined,
        enamor: typeof enamor !== 'undefined' ? enamor : undefined,
        newWeek: typeof newWeek !== 'undefined' ? newWeek : undefined,
        randomEvent: typeof randomEvent !== 'undefined' ? randomEvent : undefined,
        battleEvent: typeof battleEvent !== 'undefined' ? battleEvent : undefined,
        mapLocation: typeof mapLocation !== 'undefined' ? mapLocation : undefined,
        userLocation: typeof userLocation !== 'undefined' ? userLocation : undefined,
        seasonStatus: typeof seasonStatus !== 'undefined' ? seasonStatus : undefined,
        dayNightStatus: typeof dayNightStatus !== 'undefined' ? dayNightStatus : undefined,
        companionNPC: typeof companionNPC !== 'undefined' ? companionNPC : undefined,
        npcFavorability: typeof npcFavorability !== 'undefined' ? npcFavorability : undefined,
        playerTalents: typeof playerTalents !== 'undefined' ? playerTalents : undefined,
        playerStats: typeof playerStats !== 'undefined' ? playerStats : undefined,
        combatStats: typeof combatStats !== 'undefined' ? combatStats : undefined,
        martialArts: typeof martialArts !== 'undefined' ? martialArts : undefined,
        inventory: typeof inventory !== 'undefined' ? inventory : undefined,
        equipment: typeof equipment !== 'undefined' ? equipment : undefined,
        npcVisibility: typeof npcVisibility !== 'undefined' ? npcVisibility : undefined,
        npcGiftGiven: typeof npcGiftGiven !== 'undefined' ? npcGiftGiven : undefined,
        npcSparred: typeof npcSparred !== 'undefined' ? npcSparred : undefined,
        triggeredEvents: typeof triggeredEvents !== 'undefined' ? triggeredEvents : undefined,
        currentSpecialEvent: typeof currentSpecialEvent !== 'undefined' ? currentSpecialEvent : undefined,
        inputEnable: typeof inputEnable !== 'undefined' ? inputEnable : undefined
    };
    
    let value = globalVars[parts[0]];
    
    // 逐层访问嵌套属性
    for (let i = 1; i < parts.length && value !== undefined; i++) {
        value = value[parts[i]];
    }
    
    return value;
}

/**
 * 根据路径设置变量值
 * @param {string} path - 变量路径
 * @param {any} newValue - 新值
 */
function setValueByPath(path, newValue) {
    const parts = path.split('.');
    const oldValue = getValueByPath(path);
    
    console.log(`[SpecialEvent] 设置变量: ${path}`);
    console.log(`[SpecialEvent]   旧值: ${JSON.stringify(oldValue)}`);
    console.log(`[SpecialEvent]   新值: ${JSON.stringify(newValue)}`);
    
    if (parts.length === 1) {
        // 顶层变量，需要特殊处理（使用 eval 或 window 对象在某些环境可能不可靠，这里用 switch）
        switch (parts[0]) {
            case 'currentWeek': currentWeek = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 currentWeek`); break;
            case 'playerMood': playerMood = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 playerMood`); break;
            case 'actionPoints': actionPoints = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 actionPoints`); break;
            case 'GameMode': GameMode = newValue; if (window.GameSceneBridge) GameSceneBridge.invalidate('special-event-mode'); console.log(`[SpecialEvent]   ✓ 已设置顶层变量 GameMode`); break;
            case 'difficulty': difficulty = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 difficulty`); break;
            case 'enamor': enamor = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 enamor`); break;
            case 'newWeek': newWeek = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 newWeek`); break;
            case 'randomEvent': randomEvent = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 randomEvent`); break;
            case 'battleEvent': battleEvent = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 battleEvent`); break;
            case 'mapLocation': mapLocation = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 mapLocation`); break;
            case 'userLocation': userLocation = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 userLocation`); break;
            case 'seasonStatus': seasonStatus = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 seasonStatus`); break;
            case 'dayNightStatus': dayNightStatus = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 dayNightStatus`); break;
            case 'companionNPC': companionNPC = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 companionNPC`); break;
            case 'inputEnable': inputEnable = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 inputEnable`); if (typeof updateFreeActionInputState === 'function') { updateFreeActionInputState(); } break;
            case 'currentSpecialEvent': currentSpecialEvent = newValue; console.log(`[SpecialEvent]   ✓ 已设置顶层变量 currentSpecialEvent`); break;
            default:
                console.warn(`[SpecialEvent]   ✗ 无法设置顶层变量: ${parts[0]}（未在支持列表中）`);
        }
    } else {
        // 嵌套变量
        const globalVars = {
            npcFavorability: typeof npcFavorability !== 'undefined' ? npcFavorability : null,
            npcVisibility: typeof npcVisibility !== 'undefined' ? npcVisibility : null,
            playerTalents: typeof playerTalents !== 'undefined' ? playerTalents : null,
            playerStats: typeof playerStats !== 'undefined' ? playerStats : null,
            combatStats: typeof combatStats !== 'undefined' ? combatStats : null,
            martialArts: typeof martialArts !== 'undefined' ? martialArts : null,
            inventory: typeof inventory !== 'undefined' ? inventory : null,
            equipment: typeof equipment !== 'undefined' ? equipment : null
        };
        
        let obj = globalVars[parts[0]];
        if (!obj) {
            console.warn(`[SpecialEvent]   ✗ 未找到对象: ${parts[0]}`);
            return;
        }
        
        // 遍历到倒数第二层
        for (let i = 1; i < parts.length - 1; i++) {
            obj = obj[parts[i]];
            if (obj === undefined) {
                console.warn(`[SpecialEvent]   ✗ 路径不存在: ${path}`);
                return;
            }
        }
        
        // 设置最后一层的值
        obj[parts[parts.length - 1]] = newValue;
        console.log(`[SpecialEvent]   ✓ 已设置嵌套变量 ${path}`);
    }
    if (window.GameSceneBridge) GameSceneBridge.notify('special-event-value');
}

/**
 * 检查单个条件是否满足
 * @param {any} value - 当前值
 * @param {object} condition - 条件对象
 * @param {string} path - 变量路径（用于日志）
 * @returns {boolean} 是否满足条件
 */
function checkCondition(value, condition, path = '') {
    const logPrefix = `[SpecialEvent] 条件检查 [${path}]:`;
    
    if (value === undefined) {
        console.log(`${logPrefix} 值为undefined，条件不满足`);
        return false;
    }
    
    // 检查 min 条件
    if (condition.min !== undefined) {
        const result = value >= condition.min;
        console.log(`${logPrefix} ${value} >= ${condition.min} (min) → ${result ? '✓' : '✗'}`);
        if (!result) return false;
    }
    
    // 检查 max 条件
    if (condition.max !== undefined) {
        const result = value <= condition.max;
        console.log(`${logPrefix} ${value} <= ${condition.max} (max) → ${result ? '✓' : '✗'}`);
        if (!result) return false;
    }
    
    // 检查 equals 条件
    if (condition.equals !== undefined) {
        const result = value === condition.equals;
        console.log(`${logPrefix} ${JSON.stringify(value)} === ${JSON.stringify(condition.equals)} (equals) → ${result ? '✓' : '✗'}`);
        if (!result) return false;
    }
    
    // 检查 in 条件
    if (condition.in !== undefined) {
        const result = condition.in.includes(value);
        console.log(`${logPrefix} ${JSON.stringify(value)} in ${JSON.stringify(condition.in)} → ${result ? '✓' : '✗'}`);
        if (!result) return false;
    }
    
    // 检查 notEquals 条件
    if (condition.notEquals !== undefined) {
        const result = value !== condition.notEquals;
        console.log(`${logPrefix} ${JSON.stringify(value)} !== ${JSON.stringify(condition.notEquals)} (notEquals) → ${result ? '✓' : '✗'}`);
        if (!result) return false;
    }
    
    // 检查 contains 条件（数组是否包含指定元素）
    if (condition.contains !== undefined) {
        const result = Array.isArray(value) && value.includes(condition.contains);
        console.log(`${logPrefix} ${JSON.stringify(value)} contains ${JSON.stringify(condition.contains)} → ${result ? '✓' : '✗'}`);
        if (!result) return false;
    }

    // 检查 notContains 条件（数组是否不包含指定元素）
    if (condition.notContains !== undefined) {
        const result = !Array.isArray(value) || !value.includes(condition.notContains);
        console.log(`${logPrefix} ${JSON.stringify(value)} notContains ${JSON.stringify(condition.notContains)} → ${result ? '✓' : '✗'}`);
        if (!result) return false;
    }
    
    return true;
}

/**
 * 检查事件的所有条件是否满足
 * @param {object} event - 事件对象
 * @returns {boolean} 是否满足所有条件
 */
function checkEventConditions(event) {
    console.log(`\n[SpecialEvent] ========== 检查事件: ${event.name} (${event.id}) ==========`);
    
    // 检查是否已触发过
    if (triggeredEvents && triggeredEvents.includes(event.id)) {
        console.log(`[SpecialEvent] → 事件已触发过，跳过`);
        return false;
    }
    
    console.log(`[SpecialEvent] 事件条件数量: ${Object.keys(event.conditions).length}`);
    
    // 检查所有条件
    let allConditionsMet = true;
    for (const [path, condition] of Object.entries(event.conditions)) {
        const value = getValueByPath(path);
        console.log(`[SpecialEvent] 读取变量 ${path} = ${JSON.stringify(value)}`);
        if (!checkCondition(value, condition, path)) {
            console.log(`[SpecialEvent] → 条件不满足，事件不触发`);
            allConditionsMet = false;
            break;
        }
    }
    
    if (allConditionsMet) {
        console.log(`[SpecialEvent] → 所有条件满足！事件将被触发`);
    }
    
    return allConditionsMet;
}

/**
 * 应用事件效果（修改游戏变量）
 * 支持的操作类型：
 * - { add: number } - 加法操作（数值类型）
 * - { set: any } - 直接设置为指定值（任意类型：数值、字符串、数组等）
 * - { multiply: number } - 乘法操作（数值类型）
 * - { push: any } - 向数组末尾添加元素
 * - { remove: any } - 从数组中移除元素
 * - { concat: array } - 将数组与另一个数组合并
 * - 直接赋值 - 非对象值直接赋值
 *
 * @param {object} event - 事件对象
 */
function applyEventEffects(event) {
    console.log(`\n[SpecialEvent] ========== 应用事件效果: ${event.name} ==========`);
    
    if (!event.effects || Object.keys(event.effects).length === 0) {
        console.log(`[SpecialEvent] 该事件无效果需要应用`);
        return;
    }
    
    console.log(`[SpecialEvent] 效果数量: ${Object.keys(event.effects).length}`);
    
    for (const [path, effect] of Object.entries(event.effects)) {
        const currentValue = getValueByPath(path);
        let newValue;
        let skipSet = false;  // 标记是否跳过设置（用于 push/remove 等就地修改操作）
        let operationType = '';
        
        console.log(`\n[SpecialEvent] 处理效果: ${path}`);
        console.log(`[SpecialEvent]   当前值: ${JSON.stringify(currentValue)} (类型: ${Array.isArray(currentValue) ? 'array' : typeof currentValue})`);
        console.log(`[SpecialEvent]   效果定义: ${JSON.stringify(effect)}`);
        
        if (typeof effect === 'object' && effect !== null) {
            if (effect.add !== undefined) {
                // 加法操作（数值）
                operationType = 'add';
                newValue = (currentValue || 0) + effect.add;
                console.log(`[SpecialEvent]   操作类型: add（加法）`);
                console.log(`[SpecialEvent]   计算: ${currentValue || 0} + ${effect.add} = ${newValue}`);
            } else if (effect.set !== undefined) {
                // 直接设置（支持任意类型：字符串、数值、数组、对象等）
                operationType = 'set';
                newValue = effect.set;
                console.log(`[SpecialEvent]   操作类型: set（直接设置）`);
                console.log(`[SpecialEvent]   将设置为: ${JSON.stringify(newValue)}`);
            } else if (effect.multiply !== undefined) {
                // 乘法操作（数值）
                operationType = 'multiply';
                newValue = (currentValue || 0) * effect.multiply;
                console.log(`[SpecialEvent]   操作类型: multiply（乘法）`);
                console.log(`[SpecialEvent]   计算: ${currentValue || 0} × ${effect.multiply} = ${newValue}`);
            } else if (effect.push !== undefined) {
                // 向数组末尾添加元素
                operationType = 'push';
                console.log(`[SpecialEvent]   操作类型: push（数组添加）`);
                if (Array.isArray(currentValue)) {
                    console.log(`[SpecialEvent]   添加元素: ${JSON.stringify(effect.push)}`);
                    console.log(`[SpecialEvent]   数组操作前: ${JSON.stringify(currentValue)}`);
                    currentValue.push(effect.push);
                    console.log(`[SpecialEvent]   数组操作后: ${JSON.stringify(currentValue)}`);
                    console.log(`[SpecialEvent]   ✓ push 操作成功`);
                    skipSet = true;
                } else {
                    console.warn(`[SpecialEvent]   ✗ push 操作失败: ${path} 不是数组类型`);
                }
            } else if (effect.remove !== undefined) {
                // 从数组中移除元素
                operationType = 'remove';
                console.log(`[SpecialEvent]   操作类型: remove（数组移除）`);
                if (Array.isArray(currentValue)) {
                    console.log(`[SpecialEvent]   要移除的元素: ${JSON.stringify(effect.remove)}`);
                    console.log(`[SpecialEvent]   数组操作前: ${JSON.stringify(currentValue)}`);
                    const index = currentValue.indexOf(effect.remove);
                    if (index > -1) {
                        currentValue.splice(index, 1);
                        console.log(`[SpecialEvent]   数组操作后: ${JSON.stringify(currentValue)}`);
                        console.log(`[SpecialEvent]   ✓ remove 操作成功`);
                    } else {
                        console.log(`[SpecialEvent]   ⚠ 未找到要移除的元素`);
                    }
                    skipSet = true;
                } else {
                    console.warn(`[SpecialEvent]   ✗ remove 操作失败: ${path} 不是数组类型`);
                }
            } else if (effect.concat !== undefined) {
                // 将数组与另一个数组合并
                operationType = 'concat';
                console.log(`[SpecialEvent]   操作类型: concat（数组合并）`);
                if (Array.isArray(currentValue) && Array.isArray(effect.concat)) {
                    console.log(`[SpecialEvent]   要合并的数组: ${JSON.stringify(effect.concat)}`);
                    newValue = currentValue.concat(effect.concat);
                    console.log(`[SpecialEvent]   合并后: ${JSON.stringify(newValue)}`);
                } else {
                    console.warn(`[SpecialEvent]   ✗ concat 操作失败: 需要两个数组`);
                }
            } else {
                console.log(`[SpecialEvent]   ⚠ 未知的对象效果类型: ${JSON.stringify(effect)}`);
            }
        } else {
            // 直接赋值（非对象值）
            operationType = 'direct';
            newValue = effect;
            console.log(`[SpecialEvent]   操作类型: 直接赋值`);
            console.log(`[SpecialEvent]   将设置为: ${JSON.stringify(newValue)}`);
        }
        
        if (!skipSet && newValue !== undefined) {
            setValueByPath(path, newValue);
            console.log(`[SpecialEvent]   ✓ 效果已应用`);
        }
    }
    
    console.log(`\n[SpecialEvent] ========== 效果应用完成 ==========\n`);
    
    // 场景对齐（链尾 GM1→0 回门派专用）：effects 只改数据变量、不切 DOM 场景，而 3D 桥接的 visible
    // 判定要求 .scene.active 与 userLocation 匹配——不切则回门派后 3D 不激活、演出层按 G16 口径回落 2D。
    // 与 parseLLMResponse 的 SIDE_NOTE 用户位置变动分支同效且幂等；SIDE_NOTE 路径已自行 switchScene，
    // GM1 链中回合被 GameMode 门跳过，正常 GM0 行动因 active 恒匹配而无操作。
    if (typeof GameMode !== 'undefined' && GameMode === 0 && typeof switchScene === 'function'
        && typeof userLocation !== 'undefined' && userLocation && typeof document !== 'undefined') {
        const targetSceneId = userLocation === 'tianshanpai' ? 'map' : userLocation;
        const activeScene = document.querySelector('#main-viewport > .scene.active');
        if (document.getElementById(targetSceneId + '-scene')
            && activeScene && activeScene.id !== targetSceneId + '-scene'
            && activeScene.id !== 'player-stats-scene' && activeScene.id !== 'relationships-scene') {
            console.log(`[SpecialEvent] 场景对齐：${activeScene.id} → ${targetSceneId}-scene（userLocation=${userLocation}）`);
            switchScene(targetSceneId);
        }
    }
    
    // 检查数值范围
    if (typeof checkAllValueRanges === 'function') {
        checkAllValueRanges();
    }
}

/**
 * 标记事件为已触发
 * @param {string} eventId - 事件ID
 */
function markEventTriggered(eventId) {
    if (!triggeredEvents) {
        triggeredEvents = [];
    }
    if (!triggeredEvents.includes(eventId)) {
        triggeredEvents.push(eventId);
        console.log(`[SpecialEvent] 事件已标记为触发: ${eventId}`);
    }
}

// ==================== 主要对外函数 ====================

/**
 * 检查是否有符合条件的特殊事件
 * 规则：currentSpecialEvent 非空（处于事件链中）时，优先返回以当前节点为前驱条件的续接事件；
 *       否则（或无满足条件的续接节点时）按优先级降序返回第一个符合条件的事件
 * @returns {object|null} 符合条件的事件对象，或null
 */
function checkSpecialEvents() {
    // 按优先级降序排序
    const sortedEvents = [...specialEvents].sort((a, b) => (b.priority || 0) - (a.priority || 0));

    // 事件链续接优先：若处于事件链中（currentSpecialEvent 非空），先只检查以当前节点为前驱条件的续接事件，
    // 避免被更高 priority 的新链入口事件抢占断链；无满足条件的续接节点时才回退到常规扫描（防止链卡死）
    const currentChainNode = getValueByPath('currentSpecialEvent');
    if (currentChainNode) {
        for (const event of sortedEvents) {
            const chainCondition = event.conditions && event.conditions.currentSpecialEvent;
            if (chainCondition && chainCondition.equals === currentChainNode && checkEventConditions(event)) {
                console.log(`[SpecialEvent] 找到符合条件的事件（事件链续接优先）: ${event.name} (${event.id})`);
                return event;
            }
        }
        console.log(`[SpecialEvent] 事件链 ${currentChainNode} 无满足条件的后续节点，回退到常规优先级扫描`);
    }

    for (const event of sortedEvents) {
        if (checkEventConditions(event)) {
            console.log(`[SpecialEvent] 找到符合条件的事件: ${event.name} (${event.id})`);
            return event;
        }
    }

    return null;
}

/**
 * 触发特殊事件
 * 应用效果、标记已触发、发送预设文本
 * 与 handleMessageOutput 保持一致：更新 lastUserMessage、调用 /setvar、但不改变 newWeek
 * @param {object} event - 事件对象
 * @param {object} options - 可选参数
 * @param {boolean} options.fromSkipWeek - 是否由跳过一周按钮触发
 * @returns {Promise<boolean>} 是否成功触发
 */
async function triggerSpecialEvent(event, options = {}) {
    if (!event) {
        console.warn('[SpecialEvent] 事件对象为空');
        return false;
    }
    
    console.log(`[SpecialEvent] 开始触发事件: ${event.name} (${event.id})`);
    
    try {
        // 1. Khởi tạo tin nhắn người dùng: năm tháng tuần, địa điểm, tên cốt truyện đặc biệt
        const weekNum = typeof currentWeek !== 'undefined' ? currentWeek : 1;
        const year = Math.floor((weekNum - 1) / 48) + 1;
        const remainingWeeks = (weekNum - 1) % 48;
        const month = Math.floor(remainingWeeks / 4) + 1;
        const week = remainingWeeks % 4 + 1;
        const rawLocation = typeof mapLocation !== 'undefined' ? mapLocation : '';
        const location = rawLocation
            ? (typeof getWorldLocationLabelVI === 'function' ? getWorldLocationLabelVI(rawLocation) : rawLocation)
            : 'địa điểm chưa rõ';
        
        // Tùy theo có phải do nút Qua Tuần kích hoạt hay không mà dựng tiền tố thông điệp khác nhau
        let userMessage;
        if (options.fromSkipWeek) {
            userMessage = `Thời gian trôi qua một tuần, vào Năm ${year} Tháng ${month} Tuần ${week}, {{user}} tại ${location} đã kích hoạt cốt truyện đặc biệt —— ${event.name}`;
        } else {
            userMessage = `Năm ${year} Tháng ${month} Tuần ${week}, {{user}} tại ${location} đã kích hoạt cốt truyện đặc biệt —— ${event.name}`;
        }
        
        // 2. 更新 lastUserMessage（与 handleMessageOutput 保持一致）
        if (typeof lastUserMessage !== 'undefined') {
            lastUserMessage = userMessage;
            console.log(`[SpecialEvent] 已更新 lastUserMessage = "${userMessage}"`);
        }
        
        // 3. 调用 /setvar 保存到酒馆变量（与 handleMessageOutput 保持一致）
        if (typeof isInRenderEnvironment === 'function' && isInRenderEnvironment()) {
            const renderFunc = typeof getRenderFunction === 'function' ? getRenderFunction() : null;
            if (renderFunc) {
                console.log('[SpecialEvent] user消息存入变量lastMessage_jxz');
                await renderFunc(`/setvar key=lastMessage_jxz ${userMessage}`);
            }
        }
        
        // 注意：特殊剧情不改变 newWeek，保持现状（与 handleMessageOutput 的区别）
        console.log('[SpecialEvent] newWeek 保持现状，不做修改');
        
        // 4. 设置当前特殊事件ID（需在 applyEventEffects 之前，使链尾事件可通过 effects 将其清空）
        if (typeof currentSpecialEvent !== 'undefined') {
            currentSpecialEvent = event.id;
            console.log(`[SpecialEvent] 已设置 currentSpecialEvent = "${event.id}"`);
        }
        
        // 5. 应用事件效果（若 effects 中包含 currentSpecialEvent: { set: "" }，可覆盖上方赋值，表示事件链结束）
        applyEventEffects(event);
        
        // 6. 标记事件为已触发
        markEventTriggered(event.id);
        
        // 7. 保存游戏数据
        if (typeof saveGameData === 'function') {
            await saveGameData();
            console.log('[SpecialEvent] 游戏数据已保存（SR环境）');
        } else if (typeof syncGameDataFromVariables === 'function' && typeof storageService !== 'undefined') {
            // 独立前端环境：手动同步并保存
            syncGameDataFromVariables();
            storageService.saveAppState({ gameData: gameData });
            console.log('[SpecialEvent] 游戏数据已保存（独立前端）');
        }
        
        // 8. 发送预设文本（先注入用户输入，再发送AI回复）
        if (event.text && typeof isInRenderEnvironment === 'function' && isInRenderEnvironment()) {
            const renderFunc = typeof getRenderFunction === 'function' ? getRenderFunction() : null;
            if (renderFunc) {
                // 使用Promise方式延迟，保持在同一个async上下文中
                await new Promise(resolve => setTimeout(resolve, 500));
                
                // 确保变量完全同步到SillyTavern
                if (typeof saveGameData === 'function') {
                    await saveGameData();
                }
                await new Promise(resolve => setTimeout(resolve, 100));
                
                // 先注入用户输入（与 handleMessageOutput 保持一致）
                await renderFunc(`/inject id=10 position=chat depth=0 scan=true role=user ${userMessage}`);
                console.log(`[SpecialEvent] 用户输入已注入: ${userMessage}`);
                
                // 再发送AI的预设回复
                const safeText = event.text
                    .replace(/\|/g, '\\|')   // 先转义管道符
                    .replace(/`/g, '\\`');   // 再转义反引号
                await renderFunc(`/sendas name={{char}} at={{lastMessageId}}+1 ${safeText}`);
                console.log(`[SpecialEvent] 事件文本已发送: ${event.name}`);
                return true;
            }
        }
        
        // 非渲染环境（独立前端），返回事件对象供 pipeline 处理
        if (typeof showModal === 'function' && !(typeof isInRenderEnvironment === 'function' && isInRenderEnvironment())) {
            console.log('[SpecialEvent] 独立前端环境，返回事件对象供 pipeline 处理');
            // 返回特殊标识，供调用方处理文本渲染
            return { standalone: true, event: event };
        }
        
        return true;
    } catch (error) {
        console.error('[SpecialEvent] 触发事件失败:', error);
        return false;
    }
}

/**
 * 获取所有已触发的事件ID列表
 * @returns {array} 已触发事件ID数组
 */
function getTriggeredEvents() {
    return triggeredEvents || [];
}

/**
 * 重置特定事件的触发状态（用于调试）
 * @param {string} eventId - 事件ID
 */
function resetEventTrigger(eventId) {
    if (triggeredEvents) {
        const index = triggeredEvents.indexOf(eventId);
        if (index > -1) {
            triggeredEvents.splice(index, 1);
            console.log(`[SpecialEvent] 事件触发状态已重置: ${eventId}`);
        }
    }
}

// 暴露到全局（供其他模块调用）
window.checkSpecialEvents = checkSpecialEvents;
window.triggerSpecialEvent = triggerSpecialEvent;
window.getTriggeredEvents = getTriggeredEvents;
window.resetEventTrigger = resetEventTrigger;