# SPX NetFlow

Giao diện biểu đồ NetFlow với GEX 5DTE SPX bên trái và lựa chọn GEX hoặc Delta Flow 0DTE SPX bên phải.

Mở trang GitHub Pages, chọn “Nạp JSON từ máy” và chọn các tệp phổ JSON đã xuất. Dùng “Lưu phổ đang chọn” để lưu trên trình duyệt và “Khôi phục phổ đã lưu” để mở lại. Dữ liệu nhập chỉ được xử lý trên thiết bị. Bản công khai không chứa dữ liệu Tradytics hoặc khóa API và chưa kết nối dữ liệu Tradytics trực tiếp.

Mỗi tệp JSON có các trường `symbol` (SPX), `dte` (0 hoặc 5), `greek` (gamma hoặc delta_flow), `snapshotAt`, `spot` và `rows` gồm các trường `strike` và `net`. Delta Flow dùng DTE 0.

SPX được quy đổi xấp xỉ theo tỷ lệ 10:1 để hiển thị trên trục SPYUSDT.
