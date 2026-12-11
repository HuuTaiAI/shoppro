# ShopPro – Phần mềm quản lý bán hàng (tên tạm)

Web app quản lý bán hàng cho cửa hàng/hộ kinh doanh: bán tại quầy (POS), đơn giao hàng, kho, thu chi, công nợ, báo cáo, hóa đơn, kê khai thuế, chăm sóc khách hàng, thiết lập.

## Chạy thử
```bash
npm install
npm run dev      # mở http://localhost:5173
npm run build    # đóng gói vào thư mục dist/
```
Đổi tên app tại `src/config/app.ts`. Dữ liệu hiện lưu trong trình duyệt (localStorage); bản tiếp theo sẽ chuyển sang cơ sở dữ liệu dùng chung.
