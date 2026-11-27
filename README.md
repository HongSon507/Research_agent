# Rexcel – Research Project Management Platform

**Rexcel** là nền tảng quản lý toàn bộ vòng đời đề tài nghiên cứu khoa học trong trường đại học, tích hợp **Research Portfolio Intelligence Agent** (AI Agent) giúp Research Office theo dõi danh mục dự án, phát hiện rủi ro và soạn bản nháp báo cáo.

Repo này chứa **mockup UI tương tác cho Phase 1 (MVP)** dùng để trình bày đề tài. Toàn bộ dữ liệu là dữ liệu mẫu, chưa có backend thật.

---

## Chạy nhanh

Yêu cầu: **Node.js 18.18+** (khuyến nghị Node 20 LTS) và npm.

```bash
npm install     # lần đầu: tự cài dependency cho thư mục mockup/
npm run dev     # mở http://localhost:3000
```

Cả hai lệnh chạy ngay tại **thư mục gốc**. `package.json` ở gốc chỉ là lớp bọc, chuyển lệnh vào `mockup/`.

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy dev server tại cổng 3000 |
| `npm run build` | Build bản production |
| `npm run start` | Chạy bản đã build |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |

Muốn làm việc trực tiếp trong app thì `cd mockup` rồi dùng các lệnh `npm` như một dự án Next.js bình thường.

---

## Dùng thử mockup

1. Mở `http://localhost:3000`, màn hình đăng nhập hiện ra.
2. Chọn một **vai trò demo** để vào thẳng không gian làm việc của vai trò đó.
3. Trong app, dùng **bộ chuyển vai trò** trên thanh bên để xem cùng một dữ liệu dưới góc nhìn vai trò khác.

| Màn hình | Đường dẫn | Ai thấy |
|---|---|---|
| Portfolio Dashboard | `/` | Research Office, Lãnh đạo |
| AI Assistant | `/ai-assistant` | Research Office, Lãnh đạo |
| Không gian cá nhân | `/workspace` | PI, Thành viên |
| Danh sách đề tài | `/projects` | Theo phân quyền |
| Chi tiết đề tài | `/projects/[id]` | Theo phân quyền |
| Hàng chờ xét duyệt | `/approvals` | Research Office, Admin |
| Matching & Quốc tế | `/collaboration` | Mọi vai trò trừ Admin |
| Quản lý người dùng | `/users` | Admin |

Dữ liệu mẫu nằm ở `mockup/src/mock/data.ts`. Mọi thay đổi khi demo chỉ lưu trong bộ nhớ trình duyệt và mất khi tải lại trang.

---

## Cấu trúc thư mục

```text
Research_mana/
├── package.json              # Lớp bọc: npm run dev ở gốc → chạy mockup/
├── README.md
├── PROMPT_START.md           # Prompt khởi tạo cho Claude Code
├── requirements.txt          # Thư viện Python (script xử lý dữ liệu, chưa dùng cho mockup)
├── .claude/
│   └── CLAUDE.md             # Hướng dẫn cho AI coding: vai trò, màu sắc, nguyên tắc AI Agent
├── docs/
│   ├── PRD.md                # PRD v1.0, nguồn sự thật của dự án
│   ├── PRD_REXCEL_RESEARCH_PLATFORM.docx
│   ├── SCREENS.md            # Danh sách màn hình, ánh xạ tới FR trong PRD
│   └── flows/                # Sơ đồ user flow và pipeline Phase 1
└── mockup/                   # Ứng dụng Next.js
    ├── package.json
    ├── next.config.ts
    ├── tsconfig.json
    ├── postcss.config.mjs
    └── src/
        ├── app/              # Các trang (App Router)
        ├── components/       # AppShell, StatusBadge, NativeDialog
        ├── context/          # RexcelContext: trạng thái dùng chung, vai trò hiện tại
        ├── lib/              # aiAgentEngine: AI Agent giả lập, trả lời kèm nguồn
        ├── mock/             # Dữ liệu mẫu: người dùng, đề tài, đối tác quốc tế
        └── types/            # Kiểu dữ liệu TypeScript
```

**Tech stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, lucide-react, recharts.

---

## Vai trò và vòng đời đề tài

| Vai trò | Làm gì |
|---|---|
| Faculty / Researcher (PI) | Tạo đề tài, quản lý thành viên, milestone, ngân sách, deliverables, gửi tổng kết |
| Thành viên dự án | Xem nhiệm vụ được giao, cập nhật tiến độ, tải minh chứng |
| Research Office | Xét duyệt, theo dõi danh mục, kiểm tra tổng kết, dùng AI Agent |
| University Leadership | Xem chỉ số tổng quan |
| Admin | Quản lý tài khoản, phân quyền |

Trạng thái đề tài (PRD 4.2):

`Draft` → `Submitted` → `Under Review` → `Approved` / `Rejected` → `In Progress` → `Completed` / `Closed`

---

## Nguyên tắc AI Agent thể hiện trên UI

- Mỗi câu trả lời hiển thị **nguồn** là dự án và bản ghi liên quan, bấm vào được (FR-49).
- Tách rõ **Sự kiện** đã xảy ra với **Dự đoán / Đánh giá rủi ro** kèm lý do (PRD 6.5).
- Có trạng thái **"Dữ liệu chưa đủ để kết luận"** (FR-50).
- Báo cáo do AI tạo là **bản nháp**, cần người duyệt trước khi dùng (FR-48).
- AI **không** phê duyệt, đổi ngân sách hay đóng dự án (FR-52).
- Kết quả tôn trọng phân quyền của người hỏi (FR-51).

---

## Môi trường Python (tùy chọn)

Mockup UI không cần Python. `requirements.txt` dành cho các script xử lý dữ liệu sau này.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1      # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

---

## Tài liệu

- Yêu cầu nghiệp vụ và phi chức năng: [docs/PRD.md](docs/PRD.md)
- Đặc tả màn hình và luồng AI Assistant: [docs/SCREENS.md](docs/SCREENS.md)
- Màu sắc, font và quy ước cho AI coding: [.claude/CLAUDE.md](.claude/CLAUDE.md)

**Ngoài phạm vi Phase 1** (PRD mục 10): Student Research Hub, matching sinh viên với giảng viên, citation analytics, tự động phê duyệt bằng AI.
