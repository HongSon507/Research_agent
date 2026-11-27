# Rexcel – Research Project Management Platform

**Rexcel** là nền tảng quản lý toàn bộ vòng đời đề tài nghiên cứu khoa học trong trường đại học, tích hợp **Research Portfolio Intelligence Agent** (AI Agent) hỗ trợ Research Office theo dõi danh mục dự án, phát hiện rủi ro và tổng hợp báo cáo.

---

## 1. Mục tiêu dự án (Phase 1 – MVP)

Xây dựng prototype giao diện tương tác (Interactive UI Mockup) kèm dữ liệu mẫu cho Phase 1 nhằm minh họa 3 giá trị cốt lõi:
1. **Centralized Research Management:** Quản lý tập trung đề tài, thành viên, milestone, ngân sách, giải ngân và kết quả đầu ra (deliverables / công bố khoa học).
2. **Portfolio Visibility:** Dashboard tổng quan danh mục nghiên cứu toàn trường kèm cảnh báo tự động (milestone quá hạn, thiếu báo cáo, ngân sách bất thường).
3. **AI-powered Research Intelligence:** Trợ lý AI hỗ trợ truy vấn ngôn ngữ tự nhiên, phân biệt rõ **Sự kiện** (đã xảy ra) và **Dự đoán / Đánh giá rủi ro**, trích dẫn nguồn dữ liệu minh bạch và tạo bản nháp báo cáo định kỳ.

---

## 2. Cấu trúc thư mục

```text
Research_mana/
├── CLAUDE.md                        # Hướng dẫn kiến trúc, phong cách UI & nguyên tắc cho AI coding
├── PROMPT_START.md                  # Prompt khởi tạo nhanh cho AI Agent
├── README.md                        # Tài liệu tổng quan và hướng dẫn cài đặt
├── requirements.txt                 # Các thư viện Python phục vụ xử lý dữ liệu / backend script
├── .gitignore                       # Cấu hình bỏ qua file tạm, .venv, node_modules...
└── docs/
    ├── PRD.md                       # Product Requirements Document (v1.0 - Nguồn sự thật)
    ├── SCREENS.md                   # Danh sách 12 màn hình mockup và ánh xạ Functional Requirements
    └── flows/                       # Sơ đồ luồng người dùng & kiến trúc
        ├── rexcel-pipeline-prd.png
        ├── rexcel-userflow-ai.png
        └── rexcel-userflow-vongdoi.png
```

---

## 3. Vai trò người dùng & Vòng đời đề tài

### Các vai trò trong hệ thống (`FR-02`)
- **Faculty / Researcher (PI):** Tạo đề tài, quản lý thành viên, milestone, ngân sách, deliverables và gửi báo cáo tổng kết.
- **Thành viên dự án:** Xem nhiệm vụ được phân công, cập nhật tiến độ và tải lên tài liệu minh chứng.
- **Research Office (RO):** Xét duyệt đề tài, theo dõi danh mục toàn trường, kiểm tra nghiệm thu và sử dụng AI Assistant.
- **University Leadership:** Xem dashboard chỉ số chiến lược và hiệu quả sử dụng ngân sách nghiên cứu.
- **Admin:** Quản lý tài khoản, phân quyền và theo dõi lịch sử thao tác (audit log).

### Trạng thái vòng đời đề tài (`PRD 4.2`)
`Draft` → `Submitted` → `Under Review` → `Approved` / `Rejected` → `In Progress` → `Completed` / `Closed`

---

## 4. Hướng dẫn cài đặt môi trường

### 4.1. Môi trường Python (`.venv`)

Môi trường ảo `.venv` đã được khởi tạo sẵn trong thư mục gốc. Để kích hoạt và cài đặt thư viện từ `requirements.txt`:

**Trên Windows (PowerShell):**
```powershell
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**Trên Windows (CMD):**
```cmd
.\.venv\Scripts\activate.bat
pip install -r requirements.txt
```

**Trên macOS / Linux:**
```bash
source .venv/bin/activate
pip install -r requirements.txt
```

### 4.2. Môi trường Frontend Mockup (Next.js + Tailwind CSS + shadcn/ui)

Khi khởi tạo ứng dụng web mockup (theo gợi ý trong `CLAUDE.md`):
- **Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS, `shadcn/ui`, `lucide-react`, `recharts`.
- **Chạy server phát triển:**
  ```bash
  npm install
  npm run dev
  ```

---

## 5. Tài liệu tham khảo nội bộ

- Chi tiết yêu cầu nghiệp vụ & phi chức năng: xem [docs/PRD.md](docs/PRD.md)
- Đặc tả từng màn hình và luồng AI Assistant: xem [docs/SCREENS.md](docs/SCREENS.md)
- Quy chuẩn màu sắc, typography và nguyên tắc thiết kế: xem [CLAUDE.md](CLAUDE.md)
