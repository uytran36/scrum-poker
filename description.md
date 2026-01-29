# Tài liệu Mô tả Nghiệp vụ: Ứng dụng Scrum Poker

## 1. Luồng truy cập người dùng (User Onboarding)
Hệ thống yêu cầu định danh người dùng đơn giản để bắt đầu phiên làm việc.
* Bước 1: Người dùng truy cập ứng dụng và nhập `Tên hiển thị`.
* Bước 2: Hệ thống cung cấp hai tùy chọn điều hướng:
    * `Tạo phòng`: Dành cho người chủ trì muốn khởi tạo phiên ước lượng mới.
    * `Tham gia phòng`: Dành cho thành viên team tham gia vào một phòng đã tồn tại thông qua mã hoặc liên kết.

## 2. Không gian làm việc (Workspace Interface)
Giao diện chính được thiết kế mô phỏng một bàn tròn ảo.

* Khu vực trung tâm (Context Area):
    Đây là nơi hiển thị đối tượng cần ước lượng. Các thông tin bắt buộc bao gồm:
    * Mã hoặc Tên Ticket
    * Mô tả chi tiết nội dung công việc
    * Đường dẫn (Link) liên kết đến hệ thống quản lý dự án bên ngoài.

* Khu vực hiển thị kết quả:
    Nằm ngay phía dưới thông tin Ticket, đây là khu vực tập trung các lá bài đại diện cho ý kiến của các thành viên trong phòng.

## 3. Cơ chế ước lượng (Estimation Mechanics)

### Bộ bài (Card Deck)
Mỗi thành viên trong phòng được cấp phát một bộ bài kỹ thuật số giống nhau, bao gồm các giá trị:
* Dãy số Fibonacci (hoặc tương tự): `0.5`, `1`, `2`, `3`, `5`, `8`, `13`.
* Thẻ chức năng:
    * `Cà phê`: Biểu thị mong muốn nghỉ giải lao.
    * `Dấu hỏi chấm (?)`: Biểu thị sự chưa rõ ràng về yêu cầu hoặc cần thảo luận thêm.

### Tương tác người dùng (User Interaction)
Hệ thống tập trung vào trải nghiệm trực quan sinh động:

> Hiệu ứng chọn bài: Khi người dùng di chuột (hover) qua bộ bài trên tay, lá bài sẽ có hiệu ứng *nổi lên (floating)* để làm nổi bật sự lựa chọn.

> Hành động đánh bài: Khi click chọn, lá bài sẽ thực hiện hiệu ứng chuyển động *bay* từ tay người dùng lên khu vực bảng chung.

> Trạng thái bài trên bảng: Lá bài sau khi đánh ra sẽ mặc định ở trạng thái *úp (face-down)*. Điều này đảm bảo tính khách quan, ngăn chặn hiệu ứng mỏ neo (anchoring effect) giữa các thành viên.

> Thay đổi lựa chọn: Nếu người dùng quyết định đổi ý và chọn một lá bài khác, hệ thống sẽ tự động *thu hồi* lá bài cũ trên bảng và thay thế bằng lá bài mới.

## 4. Công cụ điều phối (Facilitation Controls)
Nằm ở khu vực cạnh bảng, hệ thống cung cấp các nút chức năng để quản lý dòng chảy của buổi họp:

* Nút `Lật bài (Reveal)`: Kích hoạt hành động lật toàn bộ các lá bài đang úp trên bảng, hiển thị giá trị điểm số của tất cả thành viên cùng lúc.
* Nút `Làm mới (Reset)`: Xóa toàn bộ trạng thái bài trên bảng, thu hồi bài về tay người dùng để sẵn sàng cho lượt ước lượng Ticket tiếp theo.