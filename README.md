# Rexcel – Research Project Management Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-6B4FD8.svg)](LICENSE)
[![Phase](https://img.shields.io/badge/Release-Phase%201%20%C2%B7%20MVP-1D6B43.svg)](docs/PRD.md)

**Rexcel** là nền tảng quản lý tập trung toàn bộ vòng đời đề tài nghiên cứu khoa học trong trường đại học — từ khâu khởi tạo đề xuất, xét duyệt, giải ngân ngân sách, theo dõi milestone, ghi nhận công bố khoa học đến nghiệm thu đóng đề tài.

Bên cạnh quản trị vòng đời dự án, Rexcel tích hợp:
- **Research Portfolio Intelligence Agent (AI Agent):** Hỗ trợ **Research Office** và **Ban Giám hiệu / Lãnh đạo trường** truy vấn danh mục nhiều đề tài bằng ngôn ngữ tự nhiên, phát hiện sớm rủi ro trễ hạn và tạo bản nháp báo cáo định kỳ.
- **Hồ sơ Giảng viên công khai & Matching nhóm nghiên cứu:** Công khai thông tin học thuật, hướng nghiên cứu, đề tài/grant và liên hệ của Giảng viên/Nghiên cứu viên để Giáo sư & đối tác quốc tế dễ dàng tìm hiểu kết nối; đồng thời cho phép **Giảng viên (PI)** và **Thành viên** bật trạng thái **"Đang tìm nhóm"** / **"Đang tuyển thành viên"** và ứng tuyển vào đề tài phù hợp.

![Rexcel Pipeline Phase 1](docs/flows/rexcel-pipeline-prd.png)

---

## Lộ trình phát triển sản phẩm

| Giai đoạn | Trọng tâm | Đối tượng chính |
|---|---|---|
| **Phase 1 · MVP (Research Management)** | Quản lý vòng đời đề tài, danh mục dự án, Portfolio Dashboard, Matching cơ bản và AI Agent | Giảng viên (PI), Thành viên, Research Office, Lãnh đạo trường |
| **Phase 2 (Research Ecosystem)** | Mở rộng hệ sinh thái cơ hội nghiên cứu, hồ sơ học thuật cá nhân và mạng lưới cộng tác sâu | Sinh viên, Giảng viên, Nghiên cứu viên |
| **Phase 3 (Research Intelligence)** | Phân tích chuyên sâu trích dẫn quốc tế (Citation Analytics), hợp tác toàn cầu và đánh giá tác động | Research Office, Ban Giám hiệu |

---

## 1. Vòng đời đề tài & Dữ liệu tập trung

Thay vì quản lý phân tán qua email và các tệp Excel/Word rời rạc, mọi đề tài trong Rexcel đi qua quy trình chuẩn hóa gồm **6 giai đoạn** và được ghi nhận đầy đủ vào **Audit Log**:

```text
Draft (Tạo đề tài) ──► Submitted / Under Review (Gửi & xét duyệt) ──► Approved / Rejected (Phê duyệt)
      ──► In Progress (Thực hiện: Milestone & Giải ngân) ──► Outputs (Deliverables & Công bố) ──► Completed / Closed (Tổng kết & Đóng)
```

1. **Tạo đề tài (`DRAFT`):** Chủ nhiệm đề tài (PI) nhập thông tin mục tiêu, lĩnh vực, thành viên, dự toán ngân sách, bật nhu cầu tuyển thành viên và lưu bản nháp.
2. **Gửi & Xét duyệt (`SUBMITTED · UNDER REVIEW`):** Research Office tiếp nhận hồ sơ, kiểm tra đề cương và dự toán, có thể yêu cầu PI bổ sung.
3. **Phê duyệt (`APPROVED / REJECTED`):** Quyết định phê duyệt triển khai hoặc từ chối kèm lý do lưu vào lịch sử duyệt.
4. **Thực hiện (`IN PROGRESS`):** Chia nhỏ công việc thành các **Milestones** có người phụ trách và hạn hoàn thành; theo dõi từng đợt **giải ngân ngân sách** và cảnh báo khi thiếu chứng từ/hóa đơn.
5. **Kết quả đầu ra (`OUTPUTS`):** Quản lý các **Deliverables** cam kết và danh mục **Công bố khoa học** (tên bài báo, tác giả, tạp chí/hội nghị, năm, DOI).
6. **Tổng kết & Đóng dự án (`COMPLETED / CLOSED`):** PI gửi báo cáo tổng kết; Research Office đối chiếu deliverables đã cam kết để nghiệm thu hoặc yêu cầu bổ sung trước khi đóng dự án.

![User Flow Vòng đời đề tài](docs/flows/rexcel-userflow-vongdoi.png)

### Phân quyền theo vai trò (Role-Based Access Control)

| Vai trò | Không gian & Quyền hạn chính |
|---|---|
| **Research Office** | Truy cập **Portfolio Dashboard** toàn trường, **AI Assistant**, **Hàng chờ xét duyệt & nghiệm thu**, giám sát ngân sách và tiến độ tất cả đề tài. |
| **Lãnh đạo trường** | Truy cập **Portfolio Dashboard** để xem chỉ số chiến lược, hiệu quả giải ngân theo Khoa/Viện và sử dụng **AI Assistant** để hỏi đáp tổng quan. |
| **Giảng viên / Chủ nhiệm (PI)** | Làm việc tại **Không gian cá nhân (`/workspace`)**: tạo và quản lý đề tài/grant, bật trạng thái **"Đang tuyển thành viên"** / **"Mở kết nối quốc tế"**, mời ứng viên vào nhóm và công khai hồ sơ nghiên cứu & grant để đối tác quốc tế xem và liên hệ. *(Không truy cập Dashboard/AI cấp trường)*. |
| **Thành viên / Nghiên cứu viên** | Làm việc tại **Không gian cá nhân (`/workspace`)**: bật trạng thái **"Đang tìm nhóm"**, ứng tuyển các đề tài đang mở tuyển trên trang **Matching**, cập nhật tiến độ milestone và tải tài liệu minh chứng. |
| **Admin** | Quản lý tài khoản người dùng, gán vai trò RBAC và giám sát nhật ký thao tác hệ thống (Audit Log). |

---

## 2. Research Portfolio Intelligence Agent (AI Agent)

AI Agent được thiết kế dành riêng cho **Research Office** và **Lãnh đạo trường** để hỗ trợ ra quyết định dựa trên dữ liệu thật trong hệ thống, tuyệt đối không thay thế con người trong các quyết định phê duyệt.

![User Flow AI Agent](docs/flows/rexcel-userflow-ai.png)

### Quy trình xử lý truy vấn
`Hỏi bằng ngôn ngữ tự nhiên` ➔ `Xác định loại dữ liệu cần truy vấn` ➔ `Kiểm tra quyền người hỏi (FR-51) & Backend tính chỉ số` ➔ `Trả lời kèm dự án liên quan & nguồn tham chiếu`

### 6 năng lực cốt lõi
- **Hỏi đáp tự nhiên:** Truy vấn tình hình danh mục dự án theo quý, Khoa/Viện hoặc trạng thái.
- **Phát hiện quá hạn:** Xác định ngay các đề tài có milestone trễ hạn hoặc chưa nộp báo cáo tiến độ.
- **Dự án có nguy cơ:** Tổng hợp các đề tài có nguy cơ không hoàn thành đúng hạn và giải thích nguyên nhân từ dữ liệu.
- **Phân tích ngân sách:** Tính toán tỷ lệ giải ngân trên nhiều dự án và phát hiện các đợt giải ngân thiếu chứng từ.
- **Tạo bản nháp báo cáo (`FR-48`):** Sinh báo cáo nháp định kỳ có gắn nhãn cảnh báo cần người kiểm duyệt trước khi dùng chính thức.
- **Báo rõ khi thiếu dữ liệu (`FR-50`):** Khi người dùng hỏi ngoài phạm vi dữ liệu hiện có (ví dụ: dự báo ngân sách 2028 hoặc chỉ số trích dẫn Scopus chưa tích hợp ở Phase 1), Agent trả về trạng thái **"Dữ liệu chưa đủ để kết luận"** thay vì suy đoán.

### 4 nguyên tắc tin cậy AI (`PRD 6.5`)
1. **Không tự tạo số liệu:** Mọi con số, tỷ lệ phần trăm và số ngày quá hạn đều do logic hệ thống tính toán.
2. **Luôn có nguồn tham chiếu (`FR-49`):** Mọi câu trả lời đều đính kèm thẻ đề tài liên quan (click để mở chi tiết) và danh sách bản ghi gốc.
3. **Tách biệt Sự kiện và Dự đoán:** Gắn nhãn trực quan giữa **Sự kiện** (đã xảy ra trong hệ thống) và **Dự đoán / Đánh giá rủi ro** (kèm lý do).
4. **Người có thẩm quyền quyết định (`FR-52`):** AI không có quyền phê duyệt đề tài, thay đổi ngân sách hay đóng dự án.

---

## 3. Kết quả nhận được & Hồ sơ công khai kết nối nghiên cứu

- **Portfolio Dashboard & Cảnh báo sớm:** Giúp Research Office và Ban Giám hiệu nắm bắt tức thì số lượng đề tài/grant theo trạng thái, tỷ lệ giải ngân và danh sách cảnh báo ưu tiên cao.
- **Matching Thành viên & Đề tài (`/collaboration`):** Hiển thị trực quan các đề tài/grant đang tuyển, trạng thái **`Đang tìm nhóm`** / **`Đang tuyển thành viên`** (kèm chấm tín hiệu hoạt động) và kỹ năng chuyên môn để ghép nhóm nghiên cứu nội bộ.
- **Hồ sơ Giảng viên & Grant công khai (`/collaboration?tab=talent`):** Hiển thị công khai hồ sơ học thuật, hướng nghiên cứu, số grant đang chủ trì/tham gia, công bố khoa học và email liên hệ trực tiếp để các Giáo sư & đối tác quốc tế chủ động xem thông tin và kết nối.

---

## 4. Tech Stack & Cấu trúc thư mục

### Tech Stack
- **Frontend Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, Google Fonts (`Plus Jakarta Sans` & `Inter`), Native HTML `<dialog>` & Container Queries theo chuẩn Modern Web Guidance
- **Data Visualization:** Recharts (Biểu đồ phân bố đề tài theo Khoa/Viện & Ngân sách giải ngân)
- **Python Environment (`.venv`):** FastAPI, Pydantic, Pandas, OpenPyXL, python-docx (phục vụ xử lý dữ liệu và kịch bản mở rộng backend)

### Cấu trúc thư mục chính
```text
Research_mana/
├── mockup/src/
│   ├── app/
│   │   ├── page.tsx                 # Portfolio Dashboard (Research Office & Lãnh đạo)
│   │   ├── workspace/page.tsx       # Không gian cá nhân, Trạng thái tìm nhóm & Xem trước hồ sơ công khai
│   │   ├── collaboration/page.tsx   # Đề tài đang tuyển & Hồ sơ Giảng viên/Thành viên công khai
│   │   ├── projects/page.tsx        # Danh sách đề tài & Modal tạo đề tài mới
│   │   ├── projects/[id]/page.tsx   # Chi tiết đề tài (6 Tabs: Tổng quan, Milestones, Ngân sách...)
│   │   ├── approvals/page.tsx       # Hàng chờ xét duyệt đề tài & Nghiệm thu tổng kết
│   │   ├── ai-assistant/page.tsx    # Giao diện Research Portfolio Intelligence Agent
│   │   └── users/page.tsx           # Quản lý người dùng & Phân quyền RBAC (Admin)
│   ├── components/
│   │   ├── layout/AppShell.tsx      # Khung điều hướng theo vai trò & Topbar Role Switcher
│   │   └── ui/                      # NativeDialog, StatusBadge, AvailabilityBadge, UserAvatar
│   ├── context/RexcelContext.tsx    # State tương tác toàn cục, RBAC & Audit Log tự động
│   ├── lib/aiAgentEngine.ts         # Động cơ truy vấn & tính toán số liệu thật cho AI Agent
│   ├── mock/data.ts                 # Dữ liệu mẫu: 8 đề tài/grant và 11 hồ sơ người dùng
│   └── types/rexcel.ts              # Định nghĩa TypeScript interfaces
├── docs/
│   ├── PRD.md                       # Tài liệu đặc tả yêu cầu sản phẩm (PRD v1.0)
│   ├── SCREENS.md                   # Danh sách màn hình & ánh xạ Functional Requirements
│   └── flows/                       # Sơ đồ Pipeline & User Flows
├── requirements.txt                 # Thư viện Python cho môi trường .venv
└── LICENSE                          # Giấy phép MIT
```

---

## 5. Hướng dẫn cài đặt & Chạy dự án

### 5.1. Chạy ứng dụng Web Mockup (Next.js)

Yêu cầu: **Node.js >= 18** và `npm`.

```bash
# 1. Cài đặt các gói thư viện
npm install

# 2. Khởi chạy server phát triển
npm run dev
```

Mở trình duyệt tại địa chỉ **`http://localhost:3000`**. Sử dụng thanh **Chuyển vai trò demo** ở góc trên bên phải để trải nghiệm từng góc nhìn:
- **Research Office / Lãnh đạo trường:** Xem *Portfolio Dashboard*, *Hàng chờ xét duyệt* và *AI Assistant*.
- **Giảng viên (PI) / Thành viên:** Xem *Không gian cá nhân*, đổi trạng thái *Đang tìm nhóm / Đang tuyển thành viên / Mở kết nối quốc tế* và xem hồ sơ công khai trên trang *Hồ sơ & Matching*.
- **Admin:** Quản lý tài khoản và phân quyền tại *Quản lý người dùng*.

Kiểm tra kiểu dữ liệu và bản build production:
```bash
npm run typecheck
npm run build
```

### 5.2. Kích hoạt môi trường Python (`.venv`)

```powershell
# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

```bash
# macOS / Linux
source .venv/bin/activate
pip install -r requirements.txt
```

### 5.3. Bật AI Agent thật (gpt-4o-mini)

1. Copy `.env.example` thành `.env` ở thư mục gốc và điền `OPENAI_API_KEY`. File `.env` chỉ chứa key và model.
2. Cài thư viện Python vào `.venv` như mục 5.2.
3. Chạy `npm run dev` ở thư mục gốc: lệnh này bật cả UI (cổng 3000) lẫn agent (cổng 8000).

Trang **AI Assistant** hiện nhãn **Agent thật · gpt-4o-mini** khi kết nối được agent. Nếu agent chưa chạy (chưa có `.venv`, hoặc chạy `npm run dev:ui`), trang tự chuyển sang **Chế độ mô phỏng** dùng engine giả lập trong trình duyệt.

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | UI + agent |
| `npm run dev:ui` | Chỉ UI (agent chạy chế độ mô phỏng) |
| `npm run agent` | Chỉ agent, xem API tại `http://localhost:8000/docs` |

Cấu hình agent (tool được bật, output format, kiểm tra câu trả lời, che PII, feedback) nằm ở `agent/agent_config.toml`. Chạy test agent: `cd agent` rồi `..\.venv\Scripts\python -m pytest`.

Dữ liệu mẫu của agent (`agent/data/portfolio.json`) được xuất từ `mockup/src/mock/data.ts`. Sau khi sửa dữ liệu mẫu, chạy lại `node agent/scripts/export_mock_data.mjs`.

---

## 6. Giấy phép (License)

Dự án được phân phối dưới giấy phép **MIT License**. Xem chi tiết tại tệp [LICENSE](LICENSE).
