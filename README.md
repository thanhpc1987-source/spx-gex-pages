# SPX GEX Pages

Giao diện tĩnh đọc snapshot JSON trên thiết bị. Chưa kết nối Tradytics live.

Mỗi tệp gồm symbol (SPX), dte (0 hoặc 5), greek (gamma hoặc delta_flow), unit (usd_per_1pct_move cho GEX), spot, snapshotAt (ISO 8601) và rows (mỗi dòng có strike, net). Dữ liệu Delta Flow cần được tính từ giao dịch trong phiên.
