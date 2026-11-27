# Danh sách màn hình mockup – Phase 1

Ưu tiên theo PRD mục 7 (Must Have trước).

## Must Have

| # | Màn hình | Vai trò chính | FR liên quan | Ghi chú |
|---|---|---|---|---|
| 1 | Đăng nhập + chọn vai trò demo | Tất cả | FR-01, FR-02 | Có role switcher để demo |
| 2 | Portfolio Dashboard | Research Office, Lãnh đạo | FR-37 → FR-42 | Số dự án theo trạng thái, ngân sách tổng, danh sách milestone quá hạn / thiếu báo cáo, bộ lọc theo thời gian, khoa, lĩnh vực, trạng thái |
| 3 | Danh sách đề tài | Tất cả (theo quyền) | FR-11, FR-12 | Badge trạng thái, lọc, tìm kiếm |
| 4 | Tạo / sửa đề tài | PI | FR-06 → FR-08 | Form: tên, mô tả, lĩnh vực, PI, thành viên, thời gian, ngân sách dự kiến; Lưu nháp / Gửi xét duyệt |
| 5 | Hàng chờ xét duyệt | Research Office | FR-09, FR-10 | Xem hồ sơ, 3 hành động: Yêu cầu bổ sung / Từ chối / Phê duyệt, kèm lịch sử duyệt |
| 6 | Chi tiết đề tài (tabs) | PI, Thành viên, RO | FR-11 | Tabs: Tổng quan · Milestones · Ngân sách · Kết quả đầu ra · Tài liệu · Lịch sử (audit log, FR-05) |
| 7 | Milestones & tiến độ | PI, Thành viên | FR-19 → FR-25 | Tên, mô tả, hạn, người phụ trách, trạng thái; đánh dấu quá hạn; upload minh chứng |
| 8 | Ngân sách & giải ngân | PI, RO | FR-13 → FR-18 | Được cấp, đã giải ngân, còn lại; các đợt giải ngân; cảnh báo dữ liệu bất thường hoặc thiếu |
| 9 | AI Assistant | Research Office | FR-43 → FR-52 | Xem chi tiết bên dưới |

## Should Have

| # | Màn hình | FR | Ghi chú |
|---|---|---|---|
| 10 | Kết quả đầu ra & công bố | FR-26 → FR-31 | Deliverables dự kiến và trạng thái; công bố gồm tên bài, tác giả, tạp chí/hội nghị, năm, DOI |
| 11 | Tổng kết & đóng dự án | FR-32 → FR-36 | PI gửi tổng kết; RO đối chiếu deliverables đã cam kết; Yêu cầu bổ sung / Chấp nhận / Từ chối |
| 12 | Quản lý người dùng | FR-04 | Admin: tài khoản, gán vai trò |

## Chi tiết màn hình AI Assistant (quan trọng nhất khi demo)

Theo flow `docs/flows/rexcel-userflow-ai.png`:

1. Ô chat, kèm vài **câu hỏi gợi ý** như "Tổng hợp những đề tài có nguy cơ không hoàn thành đúng hạn trong quý này".
2. Trong lúc trả lời, hiển thị các bước agent đang làm: xác định dữ liệu, kiểm tra quyền, truy vấn.
3. Câu trả lời gồm:
   - Danh sách dự án liên quan, mỗi dòng click được để mở chi tiết đề tài.
   - Nhãn **Sự kiện** (ví dụ: milestone chậm ≥ 30 ngày) và **Dự đoán** (kèm lý do).
   - Phần "Nguồn dữ liệu" có thể mở ra xem.
4. Nút **"Tạo bản nháp báo cáo"**: mở báo cáo nháp, có banner "Bản nháp do AI tạo, cần kiểm tra trước khi dùng chính thức".
5. Trạng thái **"Dữ liệu chưa đủ để kết luận"**, nêu rõ thiếu dữ liệu gì.

Câu trả lời mẫu lấy từ PRD 4.8: 4 đề tài cần chú ý, gồm 2 có milestone chậm từ 30 ngày trở lên, 1 chưa nộp báo cáo tiến độ, 1 chưa hoàn thành deliverable quan trọng.
