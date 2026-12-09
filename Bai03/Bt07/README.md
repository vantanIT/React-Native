
# Bài thực hành 3 - GPSApp

## 1. Giới thiệu

Đây là bài thực hành sử dụng các API trong React Native. Em xây dựng ứng dụng GPSApp để lấy vị trí hiện tại và theo dõi quãng đường di chuyển của người dùng.

## 2. Các chức năng

- Xin quyền truy cập vị trí thiết bị.
- Hiển thị vĩ độ, kinh độ, độ chính xác và thời gian ghi nhận.
- Bắt đầu và kết thúc theo dõi hành trình.
- Cập nhật vị trí khi ứng dụng đang hoạt động.
- Tính tổng quãng đường dựa trên các tọa độ thu được.
- Lưu lịch sử hành trình trên thiết bị.
- Sao chép thông tin tọa độ và hành trình để chia sẻ.
- Xử lý trường hợp người dùng không cấp quyền vị trí.

## 3. API sử dụng

- Geolocation từ Expo Location: lấy và theo dõi vị trí.
- AsyncStorage: lưu lịch sử hành trình.
- AppState: theo dõi trạng thái ứng dụng.
- Clipboard: sao chép thông tin.
- Alert: hiển thị thông báo và xác nhận xóa.

## 4. Cách chạy

Em sử dụng Expo Snack để viết và chạy thử ứng dụng.

1. Mở project GPSApp trên Expo Snack.
2. Kiểm tra các thư viện đã được thêm.
3. Chạy ứng dụng trên thiết bị có hỗ trợ vị trí.
4. Cấp quyền vị trí khi được yêu cầu.
5. Bấm lấy vị trí hiện tại, sau đó thử bắt đầu và kết thúc hành trình.
6. Kiểm tra lịch sử sau khi kết thúc hành trình.

**Link Expo:**
https://snack.expo.dev/@vanit3010/gpsapp



## 7. Kết luận

Qua bài thực hành, em làm quen với việc sử dụng GPS và các API trong React Native để lấy vị trí, xử lý dữ liệu và lưu lịch sử hành trình.
