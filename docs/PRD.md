| Thông tin       | Nội dung                      |
|-----------------|-------------------------------|
| Version         | 1.0                           |
| Product         | Rexcel                        |
| Document Status | Draft                         |
| Primary Release | Phase 1 – Research Management |

## 1. Product Overview

### 1.1 Product Description

Rexcel là nền tảng quản lý và phát triển hoạt động nghiên cứu khoa học
trong trường đại học. Hệ thống tập trung kết nối các bên tham gia nghiên
cứu, quản lý toàn bộ vòng đời của các đề tài và cung cấp dữ liệu phục vụ
công tác theo dõi, đánh giá và hoạch định chiến lược nghiên cứu.

Thay vì quản lý thông tin phân tán qua email và các tài liệu riêng lẻ,
Rexcel cung cấp một hệ thống tập trung để quản lý đề tài, ngân sách,
tiến độ, thành viên và kết quả nghiên cứu.

Bên cạnh đó, Rexcel tích hợp Research Portfolio Intelligence Agent – AI
Agent có khả năng truy vấn và phân tích dữ liệu từ nhiều dự án, hỗ trợ
Research Office theo dõi tiến độ, phát hiện rủi ro và tổng hợp báo cáo.

### 1.2 Product Vision

Xây dựng một hệ sinh thái nghiên cứu tập trung, giúp nhà trường quản lý
hoạt động nghiên cứu hiệu quả hơn, tạo thêm cơ hội tham gia nghiên cứu
cho sinh viên và hỗ trợ nâng cao chất lượng, năng lực nghiên cứu của
trường.

### 1.3 Product Goals

- Tập trung hóa dữ liệu và quy trình quản lý các đề tài nghiên cứu.

- Giúp giảng viên và nhà nghiên cứu quản lý dự án, thành viên, ngân sách
  và tiến độ.

- Hỗ trợ Research Office theo dõi đồng thời nhiều dự án và giảm công
  việc báo cáo thủ công.

- Cung cấp dữ liệu tổng quan để ban lãnh đạo đánh giá hiệu quả hoạt động
  nghiên cứu.

- Tạo nền tảng để mở rộng cơ hội nghiên cứu và kết nối cộng tác giữa
  sinh viên, giảng viên.

## 2. Target Users & Stakeholders

### 2.1 Students

**Nhu cầu:**

- Tìm kiếm các đề tài nghiên cứu đang tuyển thành viên.

- Tìm hiểu lĩnh vực nghiên cứu và giảng viên hướng dẫn.

- Đăng ký tham gia các dự án phù hợp.

- Theo dõi quá trình tham gia và kết quả nghiên cứu của bản thân.

**Giá trị nhận được:** Tiếp cận cơ hội nghiên cứu dễ dàng hơn và xây
dựng hồ sơ nghiên cứu cá nhân.

### 2.2 Faculty & Researchers

**Nhu cầu:**

- Tạo và quản lý các đề tài nghiên cứu.

- Quản lý thành viên, phân công công việc và theo dõi tiến độ.

- Quản lý ngân sách, các mốc giải ngân và tài liệu liên quan.

- Theo dõi kết quả nghiên cứu và quản lý công bố khoa học.

- Giảm thời gian dành cho các công việc hành chính.

**Giá trị nhận được:** Quản lý dự án tập trung và dành nhiều thời gian
hơn cho hoạt động nghiên cứu.

### 2.3 Research Office

**Nhu cầu:**

- Quản lý danh mục nhiều đề tài nghiên cứu trên toàn trường.

- Theo dõi tiến độ, ngân sách và tình trạng hoàn thành của từng dự án.

- Kiểm tra hồ sơ và tài liệu cần thiết.

- Phát hiện các dự án chậm tiến độ hoặc có nguy cơ không hoàn thành.

- Tổng hợp báo cáo định kỳ.

**Giá trị nhận được:** Có cái nhìn tổng quan về toàn bộ hoạt động nghiên
cứu và giảm khối lượng công việc quản lý thủ công.

### 2.4 University Leadership

**Nhu cầu:**

- Theo dõi tình hình hoạt động nghiên cứu của toàn trường.

- Đánh giá hiệu quả sử dụng ngân sách nghiên cứu.

- Xác định các lĩnh vực nghiên cứu có tiềm năng.

- Theo dõi kết quả nghiên cứu và mức độ hợp tác trong và ngoài nước.

**Giá trị nhận được:** Có cơ sở dữ liệu để đánh giá hiệu quả và xây dựng
chiến lược phát triển nghiên cứu.

## 3. Product Scope & Development Phases

Rexcel được phát triển theo ba giai đoạn nhằm đảm bảo sản phẩm giải
quyết được các vấn đề quản lý cốt lõi trước khi mở rộng thành hệ sinh
thái nghiên cứu.

| Phase                           | Scope                                                                                 | Main Users                           |
|---------------------------------|---------------------------------------------------------------------------------------|--------------------------------------|
| Phase 1 – Research Management   | Quản lý vòng đời đề tài, danh mục dự án, dashboard và AI Agent                        | Faculty, Research Office, Leadership |
| Phase 2 – Research Ecosystem    | Cơ hội nghiên cứu, đăng ký tham gia dự án, hồ sơ nghiên cứu cá nhân, kết nối cộng tác | Students, Faculty                    |
| Phase 3 – Research Intelligence | Theo dõi công bố, trích dẫn, hợp tác quốc tế và phân tích hiệu quả nghiên cứu         | Research Office, Leadership          |

**Phạm vi PRD hiện tại:** Tập trung đặc tả Phase 1. Các chức năng của
Phase 2 và Phase 3 được ghi nhận như định hướng mở rộng, chưa thuộc MVP.

## 4. Functional Requirements – Phase 1

### 4.1 Authentication & Role-based Access Control

**Mục tiêu:** Đảm bảo người dùng truy cập đúng chức năng và dữ liệu theo
vai trò.

**Requirements:**

**FR-01:** Người dùng có thể đăng nhập và đăng xuất khỏi hệ thống.

**FR-02:** Hệ thống hỗ trợ các vai trò Admin, Faculty/Researcher,
Research Office và University Leadership.

**FR-03:** Mỗi vai trò chỉ được truy cập các chức năng và dữ liệu được
cấp quyền.

**FR-04:** Admin có thể quản lý tài khoản và phân quyền người dùng.

**FR-05:** Hệ thống ghi nhận lịch sử các thao tác quan trọng như phê
duyệt, thay đổi ngân sách và cập nhật trạng thái dự án.

### 4.2 Research Project Management

**Mục tiêu:** Quản lý tập trung thông tin và vòng đời của từng đề tài
nghiên cứu.

**Requirements:**

**FR-06:** Faculty/Researcher có thể tạo đề tài nghiên cứu mới.

**FR-07:** Người dùng có thể nhập thông tin đề tài gồm tên, mô tả, lĩnh
vực, chủ nhiệm đề tài (PI), thành viên, thời gian thực hiện và ngân sách
dự kiến.

**FR-08:** Người dùng có thể lưu bản nháp và gửi đề tài để xét duyệt.

**FR-09:** Research Office có thể xem hồ sơ, yêu cầu bổ sung, từ chối
hoặc chuyển đề tài sang bước phê duyệt.

**FR-10:** Hệ thống lưu trạng thái và lịch sử phê duyệt của đề tài.

**FR-11:** Người có quyền có thể xem và cập nhật thông tin dự án theo
quy định.

**FR-12:** Hệ thống hỗ trợ quản lý nhiều đề tài nghiên cứu đồng thời.

**Các trạng thái đề tài đề xuất:**

Draft → Submitted → Under Review → Approved / Rejected → In Progress →
Completed / Closed.

### 4.3 Budget & Funding Management

**Mục tiêu:** Theo dõi ngân sách được cấp và tình hình giải ngân của
từng dự án.

**Requirements:**

**FR-13:** Hệ thống lưu ngân sách được phê duyệt cho từng đề tài.

**FR-14:** Người có quyền có thể tạo và quản lý các đợt giải ngân.

**FR-15:** Hệ thống ghi nhận số tiền, thời gian, trạng thái và tài liệu
liên quan đến từng đợt giải ngân.

**FR-16:** Faculty/Researcher có thể theo dõi tình hình ngân sách dự án.

**FR-17:** Research Office có thể xem tổng ngân sách được cấp, đã giải
ngân và còn lại của từng dự án.

**FR-18:** Hệ thống hiển thị cảnh báo khi có dữ liệu ngân sách bất
thường hoặc thông tin giải ngân chưa đầy đủ.

### 4.4 Milestone & Progress Tracking

**Mục tiêu:** Theo dõi tiến độ thực hiện và các mốc công việc quan
trọng.

**Requirements:**

**FR-19:** PI có thể tạo các milestones cho dự án.

**FR-20:** Mỗi milestone bao gồm tên, mô tả, thời hạn, người phụ trách
và trạng thái.

**FR-21:** PI có thể cập nhật tiến độ và trạng thái milestone.

**FR-22:** Thành viên dự án có thể xem các nhiệm vụ được giao theo quyền
hạn.

**FR-23:** Hệ thống hiển thị các milestone chưa hoàn thành hoặc đã quá
hạn.

**FR-24:** Research Office có thể theo dõi tiến độ của tất cả dự án trên
cùng một giao diện.

**FR-25:** Hệ thống hỗ trợ tải lên báo cáo tiến độ và tài liệu minh
chứng.

### 4.5 Research Outputs & Publication Management

**Mục tiêu:** Ghi nhận và quản lý các kết quả đầu ra của đề tài.

**Requirements:**

**FR-26:** PI có thể khai báo các deliverables dự kiến của dự án.

**FR-27:** Hệ thống cho phép cập nhật trạng thái hoàn thành của từng
deliverable.

**FR-28:** Người dùng có thể tải lên tài liệu minh chứng cho kết quả
nghiên cứu.

**FR-29:** Người dùng có thể ghi nhận các công bố khoa học liên quan đến
dự án.

**FR-30:** Thông tin công bố có thể bao gồm tên bài báo, tác giả, tạp
chí/hội nghị, năm công bố và DOI.

**FR-31:** Research Office có thể xem danh sách kết quả đầu ra của các
dự án.

### 4.6 Final Evaluation & Project Closure

**Mục tiêu:** Hỗ trợ đánh giá và hoàn tất một đề tài nghiên cứu.

**Requirements:**

**FR-32:** PI có thể gửi báo cáo tổng kết khi dự án hoàn thành.

**FR-33:** Research Office có thể kiểm tra báo cáo và các deliverables
đã cam kết.

**FR-34:** Người có thẩm quyền có thể yêu cầu bổ sung, chấp nhận hoặc từ
chối hồ sơ tổng kết.

**FR-35:** Hệ thống lưu kết quả đánh giá và trạng thái đóng dự án.

**FR-36:** Dữ liệu dự án sau khi đóng vẫn được lưu trữ và có thể tra cứu
theo quyền hạn.

### 4.7 Research Portfolio Dashboard

**Mục tiêu:** Cung cấp cái nhìn tổng quan về danh mục dự án nghiên cứu
trên toàn trường.

**Requirements:**

**FR-37:** Research Office có thể xem tổng số dự án theo trạng thái.

**FR-38:** Dashboard hiển thị số lượng dự án đang thực hiện, đã hoàn
thành, bị từ chối và đang chờ xét duyệt.

**FR-39:** Dashboard hiển thị tình hình ngân sách tổng thể.

**FR-40:** Dashboard hiển thị các dự án có milestone quá hạn hoặc thiếu
báo cáo.

**FR-41:** Người dùng có thể lọc dữ liệu theo thời gian, khoa, lĩnh vực
nghiên cứu và trạng thái.

**FR-42:** University Leadership có thể xem các chỉ số tổng quan về hoạt
động nghiên cứu theo quyền được cấp.

### 4.8 Research Portfolio Intelligence Agent

**Mục tiêu:** Sử dụng một AI Agent để hỗ trợ truy vấn, phân tích và tổng
hợp dữ liệu từ nhiều đề tài nghiên cứu.

AI Agent không thay thế người quản lý dự án hoặc người phê duyệt. Agent
đóng vai trò hỗ trợ ra quyết định dựa trên dữ liệu hiện có trong hệ
thống.

**Requirements:**

**FR-43:** Người dùng có quyền có thể đặt câu hỏi bằng ngôn ngữ tự nhiên
về danh mục dự án.

**FR-44:** Agent có thể truy vấn dữ liệu dự án, milestone, ngân sách,
deliverables và báo cáo.

**FR-45:** Agent có thể xác định các dự án có milestone quá hạn hoặc
thiếu dữ liệu báo cáo.

**FR-46:** Agent có thể tổng hợp các dự án có nguy cơ chậm tiến độ và
giải thích nguyên nhân dựa trên dữ liệu.

**FR-47:** Agent có thể phân tích tình hình ngân sách và giải ngân trên
nhiều dự án.

**FR-48:** Agent có thể tạo bản nháp báo cáo định kỳ dựa trên dữ liệu
được truy xuất.

**FR-49:** Agent phải hiển thị nguồn dữ liệu hoặc dự án liên quan để
người dùng kiểm tra kết quả.

**FR-50:** Agent phải thông báo khi dữ liệu không đầy đủ hoặc không đủ
cơ sở để đưa ra kết luận.

**FR-51:** Agent phải tuân thủ quyền truy cập dữ liệu của người dùng.

**FR-52:** Các thao tác quan trọng như phê duyệt đề tài, thay đổi ngân
sách và đóng dự án phải được thực hiện bởi người có thẩm quyền, không tự
động thực hiện bởi AI.

**Ví dụ tương tác:**

Research Office:

“Tổng hợp những đề tài có nguy cơ không hoàn thành đúng hạn trong quý
này.”

AI Agent:

“Tôi tìm thấy 4 đề tài cần được chú ý:

- 2 đề tài có milestone chậm từ 30 ngày trở lên.

- 1 đề tài chưa nộp báo cáo tiến độ.

- 1 đề tài chưa hoàn thành deliverable quan trọng.

Tôi đã tổng hợp tình trạng và dữ liệu liên quan để tạo bản nháp báo cáo
rủi ro.”

## 5. Core User Flows

### 5.1 Research Project Submission & Approval

1.  Faculty/Researcher đăng nhập.

2.  Truy cập Research Projects.

3.  Tạo đề tài mới và nhập thông tin.

4.  Lưu bản nháp hoặc gửi xét duyệt.

5.  Research Office nhận thông báo có đề tài mới.

6.  Research Office kiểm tra hồ sơ.

7.  Hồ sơ được phê duyệt, từ chối hoặc yêu cầu bổ sung.

8.  Nếu được phê duyệt, dự án chuyển sang trạng thái In Progress sau khi
    hoàn tất các bước cần thiết.

### 5.2 Project Progress Management

1.  PI truy cập dự án đang thực hiện.

2.  Tạo milestones và phân công người phụ trách.

3.  Thành viên cập nhật tiến độ và tải lên tài liệu minh chứng.

4.  PI kiểm tra và xác nhận tiến độ.

5.  Research Office theo dõi tình hình thực hiện trên dashboard.

6.  Hệ thống đánh dấu các milestone quá hạn hoặc thiếu báo cáo.

### 5.3 Portfolio Monitoring with AI Agent

1.  Research Office truy cập AI Assistant.

2.  Nhập câu hỏi về tình hình danh mục dự án.

3.  Agent xác định loại dữ liệu cần truy vấn.

4.  Agent gọi các công cụ truy xuất và phân tích dữ liệu.

5.  Hệ thống trả về kết quả kèm các dự án và dữ liệu liên quan.

6.  Research Office kiểm tra kết quả và có thể yêu cầu tạo báo cáo.

### 5.4 Project Closure

1.  PI gửi báo cáo tổng kết.

2.  Research Office kiểm tra deliverables và tài liệu minh chứng.

3.  Nếu hồ sơ chưa đầy đủ, yêu cầu bổ sung.

4.  Nếu đáp ứng yêu cầu, chuyển hồ sơ đến người có thẩm quyền đánh giá.

5.  Người có thẩm quyền xác nhận kết quả.

6.  Dự án được chuyển sang trạng thái Completed/Closed.

## 6. Non-Functional Requirements

### 6.1 Security & Privacy

- Hệ thống phải có cơ chế xác thực và phân quyền theo vai trò.

- Dữ liệu ngân sách, hồ sơ và thông tin dự án chỉ được truy cập bởi
  người có quyền.

- Các thao tác quan trọng phải được ghi nhận trong audit log.

- Dữ liệu được truyền qua kết nối bảo mật.

### 6.2 Performance

- Các trang quản lý và dashboard cần tải trong thời gian hợp lý với khối
  lượng dữ liệu dự kiến.

- Các truy vấn dữ liệu lớn cần hỗ trợ phân trang và lọc.

- Các tác vụ AI có thể xử lý bất đồng bộ khi cần thiết.

### 6.3 Reliability

- Hệ thống cần đảm bảo dữ liệu dự án được lưu trữ nhất quán.

- Có cơ chế sao lưu và khôi phục dữ liệu.

- Các thao tác cập nhật dữ liệu quan trọng cần tránh ghi nhận trùng lặp.

### 6.4 Usability

- Giao diện dễ sử dụng với người dùng không có nền tảng kỹ thuật.

- Thông tin dự án cần được tổ chức theo từng nhóm rõ ràng.

- Các trạng thái và cảnh báo cần được thể hiện trực quan.

### 6.5 AI Reliability

- AI không được tự tạo số liệu hoặc suy đoán dữ liệu không tồn tại.

- Các chỉ số phải được tính toán bằng logic backend.

- Kết quả phân tích phải có dữ liệu tham chiếu.

- Phải phân biệt sự kiện đã xảy ra và dự đoán rủi ro.

- Người dùng có quyền kiểm tra lại kết quả trước khi sử dụng trong báo
  cáo chính thức.

## 7. MVP Scope & Prioritization

Để đảm bảo có thể xây dựng và kiểm thử được trong giai đoạn đầu, MVP cần
ưu tiên các chức năng phục vụ trực tiếp việc quản lý dự án và theo dõi
danh mục nghiên cứu.

| Priority    | Module                | MVP Scope                                            |
|-------------|-----------------------|------------------------------------------------------|
| Must Have   | Authentication & RBAC | Đăng nhập, phân quyền                                |
| Must Have   | Project Management    | Tạo, xem, cập nhật và xét duyệt đề tài               |
| Must Have   | Milestone Tracking    | Tạo và theo dõi milestones                           |
| Must Have   | Budget Management     | Theo dõi ngân sách và giải ngân cơ bản               |
| Must Have   | Portfolio Dashboard   | Tổng quan nhiều dự án và cảnh báo                    |
| Must Have   | AI Agent              | Truy vấn dữ liệu, phát hiện rủi ro, tạo báo cáo nháp |
| Should Have | Document Management   | Tải lên và quản lý tài liệu minh chứng               |
| Should Have | Research Outputs      | Ghi nhận deliverables và công bố                     |
| Could Have  | Advanced Analytics    | Phân tích chuyên sâu theo khoa và lĩnh vực           |
| Future      | Student Research Hub  | Tìm kiếm và đăng ký tham gia dự án                   |

**Đề xuất giới hạn MVP:** Có thể sử dụng 3–5 dự án nghiên cứu mẫu để
kiểm thử, nhưng mô hình dữ liệu và kiến trúc phải hỗ trợ nhiều dự án
ngay từ đầu.

## 8. Success Metrics

Các chỉ số sau được đề xuất để đánh giá hiệu quả của MVP, chưa phải số
liệu thực tế.

| Area                 | Proposed Metric                                    |
|----------------------|----------------------------------------------------|
| Project Management   | Tỷ lệ dự án được quản lý trên hệ thống             |
| Progress Tracking    | Tỷ lệ milestone có cập nhật trạng thái             |
| Reporting            | Thời gian cần thiết để tổng hợp báo cáo            |
| Portfolio Monitoring | Số dự án quá hạn hoặc thiếu báo cáo được phát hiện |
| AI Agent             | Tỷ lệ câu trả lời có dữ liệu tham chiếu chính xác  |
| User Adoption        | Số người dùng hoạt động theo từng vai trò          |

Các mục tiêu định lượng cụ thể cần được xác định sau khi khảo sát quy
trình hiện tại và thiết lập baseline.

## 9. Assumptions & Dependencies

- Nhà trường có quy trình quản lý đề tài nghiên cứu và các bước phê
  duyệt tương ứng.

- Research Office có thể cung cấp dữ liệu mẫu về dự án, ngân sách, tiến
  độ và báo cáo.

- Các vai trò và quyền hạn cần được xác nhận với đơn vị quản lý nghiên
  cứu.

- Hệ thống cần hỗ trợ tải lên và lưu trữ tài liệu.

- Các quy định về ngân sách, giải ngân và nghiệm thu cần được xác nhận
  trước khi triển khai chính thức.

## 10. Out of Scope – Phase 1

Các chức năng sau chưa thuộc phạm vi MVP:

- Hệ thống tìm kiếm và tuyển thành viên nghiên cứu dành cho sinh viên.

- Matching tự động giữa sinh viên và giảng viên.

- Hồ sơ nghiên cứu cá nhân cho sinh viên.

- Mạng lưới cộng tác nghiên cứu quốc tế.

- Phân tích chuyên sâu về citation và academic reputation.

- Tự động phê duyệt đề tài hoặc giải ngân bằng AI.

- Tích hợp trực tiếp với tất cả các hệ thống quản lý hiện có của trường.

## 11. Expected MVP Outcome

Sau khi hoàn thành Phase 1, Rexcel cần chứng minh được ba giá trị cốt
lõi:

1.  **Centralized Research Management:** Các đề tài nghiên cứu được quản
    lý tập trung trên một nền tảng, thay vì phân tán qua nhiều công cụ.

2.  **Portfolio Visibility:** Research Office có thể theo dõi tình hình
    của nhiều dự án cùng lúc thông qua dashboard và hệ thống cảnh báo.

3.  **AI-powered Research Intelligence:** Research Office có thể sử dụng
    ngôn ngữ tự nhiên để truy vấn, phân tích và tổng hợp dữ liệu nghiên
    cứu mà không phải tự thu thập thông tin từ từng dự án.

Đây là nền tảng để Rexcel tiếp tục mở rộng thành hệ sinh thái nghiên cứu
toàn diện, kết nối sinh viên, giảng viên, Research Office và ban lãnh
đạo nhà trường.
