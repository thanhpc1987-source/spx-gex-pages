# SPX NetFlow

Biểu đồ hiển thị SPX GEX 5DTE bên trái và SPX GEX hoặc Δ Flow 0DTE bên phải.
SPX được quy đổi xấp xỉ 10:1 trên trục SPYUSDT.

## Dữ liệu GEX

API Tradytics đang tạm tắt. Trang đọc tệp JSON trong thư mục
`netflow-stumpy/data` khi mở và mỗi phút khi trang đang hiển thị.
Để sử dụng tệp đã xuất bản, đặt tên tệp trong `gex-local-manifest.json`
theo các mục `left`, `gex`, `flow`. Giá trị `null` nghĩa là chưa có tệp.

Vẫn có thể nhập JSON từ máy và lưu hoặc khôi phục trên trình duyệt.
Tệp gồm `symbol`, `dte`, `greek`, `snapshotAt`, `spot` và `rows`
với `strike` và `net`. Dùng `gamma` cho GEX và `delta_flow` cho Δ Flow.

Lịch tham khảo gồm 21 mốc từ 09:31 đến 12:26 giờ New York.
Lịch chỉ hiển thị thông tin dự kiến, chưa gọi nhà cung cấp.
