# PRE-TEST E1 — REACT NATIVE (E1-A)

- Mã sinh viên: CD-CNTT18A25
- Mã lớp: CD-CNTT18A
- Ngày thực hiện: 2026-12-02
- Môi trường: Expo Snack
- Hình thức: Open-book / No-AI; 45 phút; 100 điểm
- Giáo trình tham khảo: https://hoctructuyencntt.github.io/ltdd.html#bai-0
- Cam kết không dùng AI: Đã xác nhận

## PHẦN 1 — PHÂN TÍCH YÊU CẦU (20 ĐIỂM)

### 1.1. Đầu vào và kết quả hiển thị

Dữ liệu đầu vào là nội dung người dùng nhập vào ô TextInput. Giao diện cần hiển thị tiêu đề “Ghi nhớ nhanh”, ô nhập nội dung, nút Lưu, nút Xóa và vùng Text hiển thị kết quả. Ban đầu vùng kết quả hiển thị “Chưa lưu nội dung”.

### 1.2. Các state và vai trò

- inputText: Lưu nội dung người dùng đang nhập trong TextInput.
- savedText: Lưu nội dung đã được xác nhận khi nhấn nút Lưu, dùng để hiển thị kết quả trên giao diện.

### 1.3. Luồng nhập / Lưu / Xóa

Khi nhập, TextInput cập nhật inputText thông qua onChangeText. Khi nhấn Lưu, ứng dụng dùng trim() để loại bỏ khoảng trắng ở đầu và cuối. Nếu nội dung hợp lệ thì cập nhật savedText để hiển thị kết quả. Nếu nội dung rỗng thì giữ nguyên kết quả cũ. Khi nhấn Xóa, đặt inputText về chuỗi rỗng và savedText về trạng thái ban đầu “Chưa lưu nội dung”.

### 1.4. Đầu vào không hợp lệ và cách xử lý

Người dùng chỉ nhập khoảng trắng hoặc để trống nội dung rồi nhấn Lưu. Ứng dụng sử dụng trim() để kiểm tra. Nếu kết quả là chuỗi rỗng thì không lưu và không ghi đè nội dung đã lưu trước đó.

## PHẦN 2 — LẬP TRÌNH (35 ĐIỂM)

- Mã nguồn React Native: xem `App.js` cùng repository
- Link Expo Snack (nếu có): https://snack.expo.dev/@vanit3010/quicknotesapp

### Ghi chú triển khai

Ứng dụng “Ghi nhớ nhanh” được xây dựng bằng React Native trên Expo Snack. Chương trình sử dụng App.js để thiết kế giao diện, TextInput để nhập nội dung và useState để quản lý trạng thái. Chức năng Lưu loại bỏ khoảng trắng đầu/cuối và từ chối nội dung rỗng; chức năng Xóa làm trống ô nhập và đưa kết quả về “Chưa lưu nội dung”. Ứng dụng không sử dụng API, đăng nhập hoặc cơ sở dữ liệu.

## PHẦN 3 — PHÁT HIỆN VÀ SỬA LỖI (25 ĐIỂM)

### 3.1. Dòng / biểu thức lỗi

Dòng 6: onPress={increase()}.

### 3.2. Nguyên nhân và hiện tượng có thể xảy ra

Lỗi xảy ra vì increase() được gọi ngay khi component hiển thị thay vì chờ người dùng nhấn nút. Điều này có thể làm state thay đổi liên tục và gây lỗi render. Nguyên nhân là gọi hàm trực tiếp trong onPress.

### 3.3. Cách sửa

Sửa thành:

<Button title="Tăng" onPress={increase} />

## PHẦN 4 — KIỂM THỬ (20 ĐIỂM)

### T1 — Dữ liệu hợp lệ

**Dữ liệu/trạng thái ban đầu:**

Ô nhập trống, kết quả là "Chưa lưu nội dung".

**Hành động:**

Nhập "Xin chào", nhấn Lưu.

**Kết quả mong đợi:**

Nội dung đã lưu: Xin chào

**Kết quả quan sát:**

Chưa kiểm chứng

**Kết luận:** Chưa kiểm chứng

### T2 — Chuỗi rỗng

**Dữ liệu/trạng thái ban đầu:**

Ô nhập đang trống, kết quả là "Nội dung đã lưu: Xin chào".

**Hành động:**

Để trống ô nhập, nhấn Lưu.

**Kết quả mong đợi:**

Không ghi đè kết quả cũ.

**Kết quả quan sát:**

Chưa kiểm chứng

**Kết luận:** Chưa kiểm chứng

### T3 — Chỉ có khoảng trắng

**Dữ liệu/trạng thái ban đầu:**

Ô nhập chứa "   ", kết quả là "Nội dung đã lưu: Xin chào".

**Hành động:**

Nhấn Lưu khi ô nhập chỉ có khoảng trắng.

**Kết quả mong đợi:**

Không ghi đè kết quả cũ.

**Kết quả quan sát:**

Chưa kiểm chứng

**Kết luận:** Chưa kiểm chứng

### T4 — Xóa

**Dữ liệu/trạng thái ban đầu:**

Ô nhập có "Xin chào", kết quả là "Nội dung đã lưu: Xin chào".

**Hành động:**

Nhấn nút Xóa.

**Kết quả mong đợi:**

Ô nhập được làm trống, kết quả trở về "Chưa lưu nội dung".

**Kết quả quan sát:**

Chưa kiểm chứng

**Kết luận:** Chưa kiểm chứng

## THÔNG TIN NỘP BÀI

- GitHub repository: [Chưa trả lời]
- Commit khi hết giờ: [Chưa trả lời]
- Đã đưa App.js: Chưa xác nhận
- Đã đưa TRA_LOI.md: Chưa xác nhận
- Đã bổ sung README.md: Chưa xác nhận

> Lưu ý: ghi rõ "Chưa kiểm chứng" nếu chưa thực hiện ca kiểm thử thực tế.
