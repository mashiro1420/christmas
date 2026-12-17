# Christmas 2026 — Cây Thông 3D Quà Giáng Sinh

Trang web tĩnh 3D dành cho GitHub Pages (nhẹ, chạy mượt trên điện thoại, xoay chạm 360° bằng tay):
- Cây thông 3D 8 tầng phủ sương phát sáng (`Three.js r160` + `UnrealBloomPass`).
- Dải ruy-băng ánh sáng xoắn đôi vàng/bạc + ngôi sao đỉnh phát sáng.
- Ông già Noel cưỡi tuần lộc Rudolph chạy vòng quanh gốc cây.
- Tối đa 3 quả châu kỷ niệm (khung ảnh Polaroid + lời nhắn), 1 lá thư chính và 1 bài nhạc nền `.mp3`.

## 1. Chạy thử trên máy

Mở PowerShell tại thư mục dự án và chạy 1 trong 2 lệnh:

```powershell
python -m http.server 8080
# hoặc
npx serve .
```

Sau đó mở `http://localhost:8080` trên trình duyệt.

> Lưu ý: Vì dùng ES Modules (`type="module"`) và `fetch('./config.json')`, cần mở qua local server hoặc GitHub Pages (không mở trực tiếp bằng `file://`).

## 2. Thay 3 ảnh kỷ niệm & 1 bài nhạc

1. Chép tối đa **3 tấm ảnh** vào `assets/images/` (ví dụ `memory-1.jpg`, `memory-2.jpg`, `memory-3.jpg`).
2. Chép **1 file nhạc** `.mp3` vào `assets/audio/` (ví dụ `christmas.mp3`).
3. Mở [`config.json`](./config.json) điền đường dẫn và sửa tên/lời chúc:
   - `audioSrc`: `"assets/audio/christmas.mp3"`
   - `memories[0..2].imageSrc`: `"assets/images/memory-1.jpg"`, ...
   - `letter`: chỉnh tiêu đề, đoạn thư và chữ ký.

## 3. Đưa lên GitHub Pages

1. Tạo repo mới trên GitHub (ví dụ `christmas`) và push nhánh `main` lên.
2. Vào **Settings → Pages → Deploy from a branch**, chọn nhánh `main` và thư mục `/ (root)`.
3. Chờ ~1 phút lấy link gửi tặng người thương.

## 4. Kiểm tra unit test

```powershell
node --test
```
