# SPX NetFlow

GitHub Pages hiển thị biểu đồ GEX SPX ≤5DTE bên trái và GEX hoặc Δ Flow SPX 0DTE bên phải.

Chọn **Nạp thủ công hai phổ từ máy** để nhập JSON. Phổ mới nhất được giữ trên trình duyệt. Bản công khai không chứa khóa hoặc dữ liệu Tradytics cá nhân.

Website chưa kết nối trực tiếp với Tradytics nên chưa xác định được số lượt API. Kết nối GPT với Tradytics không tự chuyển dữ liệu sang GitHub Pages.

Mỗi tệp JSON gồm `symbol`, `dte`, `greek`, `snapshotAt`, `spot` và `rows` với `strike` và `net`. SPX được quy đổi xấp xỉ 10:1 trên trục SPYUSDT.