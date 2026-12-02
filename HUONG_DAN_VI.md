# Hướng Dẫn Chơi — Hãn Hải Quy Nghĩa Lục (Cơ Hiệp Truyện) [Bản Việt Hóa]

Đây là phiên bản Web Độc Lập (Standalone) đã được Việt hóa hoàn chỉnh từ mã nguồn gốc `Ji-Haitang/char_card_1`.

## 1. Cách Chạy Game Trên Máy (Khuyên Dùng)
> **Lưu ý quan trọng**: Không mở trực tiếp file `index.html` hoặc `start-screen-noST.html` bằng giao thức `file://`, vì trình duyệt sẽ chặn tải cảnh 3D, font chữ và các mini-game iframe.

- **Cách nhanh nhất (Windows)**: Nhấp đúp vào tệp **`Chay_Game_Local.bat`** ở thư mục gốc. Trình duyệt sẽ tự mở `http://127.0.0.1:8086/start-screen-noST.html`.
- **Cách thủ công bằng dòng lệnh**:
  ```powershell
  python serve.py 8086
  ```
  Sau đó mở trình duyệt truy cập: `http://127.0.0.1:8086/start-screen-noST.html`.

## 2. Thiết Lập API AI (Bắt Buộc Để Chơi Cốt Truyện Tương Tác)
Game sử dụng mô hình ngôn ngữ lớn (LLM) để dẫn dắt cốt truyện theo lựa chọn và văn phong kiếm hiệp tiếng Việt:
1. Tại màn hình mở đầu, nhấn **Thiết Lập Mô Hình** (hoặc vào game nhấn **Hệ Thống → Thiết Lập API**).
2. Chọn giao thức **OpenAI-compatible** (như OpenRouter, DeepSeek, proxy tương thích OpenAI...) hoặc **Gemini**.
3. Nhập **URL API**, **API Key** và tên **Model**, sau đó nhấn **Kiểm Tra Kết Nối** và **Lưu Thiết Lập**.
4. *(Tùy chọn)* Nếu trình duyệt gặp lỗi CORS khi gọi API trực tiếp, bật **Proxy CORS** trong cài đặt. Mã nguồn Worker mẫu có sẵn tại `worker/cors-proxy.js` để bạn tự triển khai lên Cloudflare Workers miễn phí.

## 3. Đưa Lên GitHub Pages Để Chơi Online / Trên Điện Thoại
Bạn có thể push toàn bộ thư mục dự án lên một repository GitHub của riêng mình, bật **GitHub Pages** (Source: branch `main`, root `/`) rồi mở đường dẫn `https://<tên-github-của-bạn>.github.io/<tên-repo>/start-screen-noST.html`.

## 4. Ghi Chú Kỹ Thuật
- Toàn bộ thuật ngữ nhân vật, địa danh phái Thiên Sơn – Tây Vực, võ công và chỉ số được chuẩn hóa theo `GLOSSARY_VI.md`.
- Dữ liệu lưu game (Save) được lưu cục bộ trong `IndexedDB` và `localStorage` của trình duyệt; bạn có thể xuất/nhập file JSON để sao lưu thủ công.
