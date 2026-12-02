# Cơ Hiệp Truyện — Hãn Hải Quy Nghĩa Lục (Bản Việt Hóa Web Độc Lập)

Bản Việt hóa hoàn chỉnh giao diện, hệ thống nhắc lệnh (prompt / worldbook), sự kiện, mini-game và cảnh 3D của tựa game nhập vai võ hiệp LLM **《姬侠传 / 瀚海归义录》** cho phiên bản **Web Độc Lập (Standalone)**.

---

## Chơi Trực Tuyến (GitHub Pages)

- **Màn hình Khởi Tạo / Chọn Bản Lưu (Khuyên dùng):**  
  https://accnhanf1102-code.github.io/co-hiep-truyen-vi/start-screen-noST.html
- **Vào thẳng Màn Hình Chơi Game:**  
  https://accnhanf1102-code.github.io/co-hiep-truyen-vi/index.html

> **Thiết lập API trước khi chơi:** Tại màn hình chính hoặc trong menu **Hệ Thống → Thiết Lập API**, nhập Endpoint, API Key và tên Model tương thích OpenAI / Gemini. Mọi dữ liệu lưu trữ (save, cấu hình, bộ nhớ vector) được lưu cục bộ trên trình duyệt qua IndexedDB / localStorage.

---

## Chạy Cục Bộ (Offline / Local Server)

1. Nhấn đúp tệp **`Chay_Game_Local.bat`** (Windows) hoặc chạy lệnh:
   ```bash
   python serve.py
   ```
2. Mở trình duyệt truy cập:  
   `http://127.0.0.1:8086/start-screen-noST.html`

Xem thêm hướng dẫn chi tiết tại [`HUONG_DAN_VI.md`](HUONG_DAN_VI.md) và bảng quy ước thuật ngữ tại [`GLOSSARY_VI.md`](GLOSSARY_VI.md).

---

## Nguồn Gốc & Ghi Công

- Dự án gốc: [`Ji-Haitang/char_card_1`](https://github.com/Ji-Haitang/char_card_1) (dựa trên commit `b0b744c`).
- Việt hóa bản Web Độc Lập bởi [`accnhanf1102-code`](https://github.com/accnhanf1102-code).
