
# 🛍️ ShoppingApp — React Native

Ứng dụng mua sắm trên thiết bị di động được xây dựng bằng React Native và Expo, thuộc bài thực hành Bài 02 – Bt10.

ShoppingApp mô phỏng quy trình mua sắm trực tuyến từ xem sản phẩm, lựa chọn mặt hàng, quản lý giỏ hàng đến thanh toán giả lập. Giao diện được thiết kế theo phong cách tối giản, hiện đại, sử dụng tông đen chủ đạo kết hợp màu vàng champagne để tạo cảm giác cao cấp.

##  1. Thông tin bài tập

- **Tên ứng dụng:** ShoppingApp
- **Môn học:** React Native
- **Bài thực hành:** Bài 02 – Bt10
- **Nền tảng phát triển:** Expo Snack
- **Ngôn ngữ:** JavaScript
- **Framework:** React Native

## 2. Mục tiêu

- Xây dựng ứng dụng mua sắm có nhiều màn hình.
- Thiết kế danh sách sản phẩm và giao diện xem chi tiết.
- Quản lý dữ liệu giỏ hàng bằng Redux.
- Xử lý việc thêm, xóa và thay đổi số lượng sản phẩm.
- Tự động tính tổng số lượng và tổng tiền.
- Hiển thị số lượng sản phẩm trên biểu tượng giỏ hàng.
- Xây dựng quy trình thanh toán giả lập và thông báo đặt hàng thành công.
- Tái sử dụng các component để giao diện nhất quán, dễ bảo trì.

##  3. Chức năng chính

### 3.1. Danh sách sản phẩm
- Hiển thị danh sách sản phẩm theo dạng lưới.
- Hiển thị hình ảnh, tên, danh mục và giá bán.
- Cho phép chọn sản phẩm để xem chi tiết.
- Hỗ trợ thêm sản phẩm vào giỏ hàng.

### 3.2. Chi tiết sản phẩm
- Hiển thị thông tin chi tiết của sản phẩm.
- Trình bày hình ảnh, tên, giá và mô tả.
- Cho phép thêm sản phẩm vào giỏ hàng.

### 3.3. Quản lý giỏ hàng
- Hiển thị các sản phẩm đã chọn.
- Tăng hoặc giảm số lượng từng sản phẩm.
- Xóa sản phẩm khỏi giỏ hàng.
- Cập nhật tổng số lượng và tổng tiền tự động.
- Hiển thị số lượng sản phẩm trên biểu tượng giỏ hàng.

### 3.4. Thanh toán
- Hiển thị thông tin đơn hàng trước khi xác nhận.
- Tính tổng tiền cần thanh toán.
- Mô phỏng thao tác đặt hàng.
- Hiển thị màn hình thông báo đặt hàng thành công.

##  4. Các component bắt buộc

| Component | Nhiệm vụ |
|---|---|
| `ProductCard.js` | Hiển thị thông tin sản phẩm trong danh sách |
| `ProductDetailScreen.js` | Hiển thị chi tiết sản phẩm |
| `CartItem.js` | Hiển thị từng sản phẩm trong giỏ hàng |
| `CartBadge.js` | Hiển thị số lượng sản phẩm trên biểu tượng giỏ |
| `CartSummary.js` | Tổng hợp số lượng và tổng tiền giỏ hàng |

##  5. Cấu trúc thư mục

```text
Bt10/
├── App.js
├── products.js
├── store.js
├── ShopScreen.js
├── ProductDetailScreen.js
├── CartScreen.js
├── CheckoutScreen.js
├── OrderSuccessScreen.js
├── components/
│   ├── ProductCard.js
│   ├── CartBadge.js
│   ├── CartItem.js
│   └── CartSummary.js
├── assets/
├── package.json
└── README.md
```

##  6. Công nghệ sử dụng

- **React Native:** Xây dựng giao diện ứng dụng di động.
- **Expo:** Chạy thử và phát triển ứng dụng.
- **Redux Toolkit:** Quản lý trạng thái giỏ hàng.
- **React Redux:** Kết nối trạng thái Redux với các component.
- **React Navigation:** Điều hướng giữa các màn hình.
- **JavaScript:** Xử lý dữ liệu và logic ứng dụng.

##  7. Hướng dẫn chạy ứng dụng

1. Mở dự án trên Expo Snack.
2. Kiểm tra các thư viện được khai báo trong `package.json`.
3. Chờ Snack tải các thư viện cần thiết.
4. Chọn thiết bị hoặc nền tảng Web để chạy thử.
5. Thử lần lượt các chức năng xem sản phẩm, thêm vào giỏ, điều chỉnh số lượng và thanh toán.

##  8. Kiểm thử chức năng

- Kiểm tra danh sách sản phẩm hiển thị đầy đủ.
- Kiểm tra thao tác mở trang chi tiết sản phẩm.
- Kiểm tra thêm cùng một sản phẩm nhiều lần.
- Kiểm tra tăng, giảm và xóa sản phẩm trong giỏ.
- Kiểm tra tổng tiền thay đổi theo số lượng.
- Kiểm tra thông tin đơn hàng trước khi xác nhận.
- Kiểm tra màn hình thành công sau khi thanh toán giả lập.

##  9. Định hướng giao diện

Giao diện sử dụng phong cách tối giản, hiện đại, ưu tiên khả năng đọc và thao tác nhanh. Tông đen kết hợp vàng champagne tạo điểm nhấn thị giác; hình ảnh sản phẩm được đặt ở vị trí nổi bật, các nút hành động có màu tương phản để dễ nhận biết.

##  10. Liên kết dự án

- **Ứng dụng Expo Snack: https://snack.expo.dev/@vanit3010/shoppingapp
