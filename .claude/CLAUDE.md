# Rexcel – Research Project Management Platform

Rexcel là nền tảng quản lý vòng đời đề tài nghiên cứu khoa học trong trường đại học, kèm **Research Portfolio Intelligence Agent** (AI Agent) hỗ trợ Research Office theo dõi nhiều dự án.

Mục tiêu của repo này: **dựng mockup UI tương tác cho Phase 1 (MVP)** để trình bày đề tài. Đây là prototype giao diện với dữ liệu mẫu, chưa có backend thật.

## Tài liệu nguồn (đọc trước khi làm)

- `docs/PRD.md`: PRD v1.0 (bản text của `docs/PRD_REXCEL_RESEARCH_PLATFORM.docx`). **PRD là nguồn sự thật**; khi mâu thuẫn, theo PRD.
- `docs/flows/rexcel-userflow-vongdoi.png`: user flow vòng đời đề tài (PRD 5.1, 5.2, 5.4).
- `docs/flows/rexcel-userflow-ai.png`: user flow AI Agent (PRD 5.3).
- `docs/flows/rexcel-pipeline-prd.png`: pipeline tổng quan Phase 1.
- `docs/SCREENS.md`: danh sách màn hình cần mockup, map với FR trong PRD.

## Vai trò (PRD FR-02)

| Vai trò | Làm gì |
|---|---|
| Faculty/Researcher (PI) | Tạo đề tài, quản lý thành viên, milestone, ngân sách, deliverables, gửi tổng kết |
| Thành viên dự án | Xem nhiệm vụ được giao, cập nhật tiến độ, tải minh chứng |
| Research Office | Xét duyệt, theo dõi danh mục, kiểm tra tổng kết, dùng AI Agent |
| University Leadership | Xem chỉ số tổng quan |
| Admin | Quản lý tài khoản, phân quyền |

Mockup nên có **bộ chuyển vai trò** (role switcher) để demo cùng một app dưới góc nhìn từng vai trò.

## Trạng thái đề tài (PRD 4.2)

`Draft → Submitted → Under Review → Approved / Rejected → In Progress → Completed / Closed`

## Nguyên tắc AI Agent (PRD 4.8, 6.5): phải thể hiện trên UI

- Mọi câu trả lời hiển thị **nguồn**: dự án, bản ghi liên quan, click được (FR-49).
- Gắn nhãn rõ **Sự kiện** (đã xảy ra) và **Dự đoán / Đánh giá rủi ro** (kèm lý do) (6.5).
- Có trạng thái **"Dữ liệu chưa đủ để kết luận"** (FR-50).
- Báo cáo do AI tạo là **bản nháp**, cần người duyệt trước khi dùng chính thức (FR-48, 6.5).
- AI **không** có nút phê duyệt, đổi ngân sách, đóng dự án (FR-52).
- Kết quả tôn trọng phân quyền người hỏi (FR-51).

## Ngôn ngữ & phong cách

- Giao diện **tiếng Việt**, giữ thuật ngữ quen dùng như milestone, deliverable, dashboard.
- Người dùng không chuyên kỹ thuật (PRD 6.4): rõ ràng, ít chữ, trạng thái và cảnh báo trực quan.
- Màu đã dùng trong các slide trình bày, nên giữ để đồng bộ:
  - Nền ấm `#FBF8F3`, chữ `#22201C`, chữ phụ `#6A665E`, viền `#EAE3D7`
  - Màu nhấn / AI: tím `#6B4FD8` (nền nhạt `#F1EDFD`)
  - Sự kiện / thành công: xanh lá `#1D6B43` trên `#D8F1E3`
  - Dự đoán / cảnh báo: cam `#9A4E12` trên `#FDE5CF`
  - Lỗi / từ chối: đỏ `#A23A27` trên `#FBE4E0`
  - Vai trò: PI `#C9821F`, Thành viên `#2F8F5B`, Research Office `#2D6FCB`
- Font: Inter.

## Stack gợi ý cho mockup

Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui, icon lucide-react, chart recharts. Dữ liệu mẫu để trong `src/mock/` (3–5 đề tài mẫu, theo gợi ý ở PRD mục 7), không cần backend.

## Ngoài phạm vi (PRD mục 10)

Không làm: Student Research Hub, matching sinh viên–giảng viên, citation analytics, tự động phê duyệt bằng AI.
