import { formatVnd, getDisbursedTotal, ROLE_META } from "@/mock/data";
import { ResearchProject, Role } from "@/types/rexcel";

export interface AgentFinding {
  kind: "fact" | "prediction";
  text: string;
  projectCode?: string;
}

export interface AgentSourceRecord {
  projectCode: string;
  projectTitle: string;
  recordRef: string;
}

export interface AgentResponsePayload {
  intent: "risk_summary" | "budget_analysis" | "insufficient_data" | "faculty_summary" | "general_overview";
  headline: string;
  /** Câu trả lời bằng lời (tóm tắt chung), hiển thị trước phần chi tiết. Chỉ agent thật trả về. */
  message?: string;
  insufficientData?: {
    missingItems: string[];
    explanation: string;
  };
  findings: AgentFinding[];
  referencedProjects: {
    id: string;
    code: string;
    title: string;
    reason: string;
    severity: "high" | "medium" | "info";
  }[];
  sources: AgentSourceRecord[];
  calculationNotes: string[];
  draftReportTitle: string;
  draftReportMarkdown: string;
  canGenerateReport: boolean;
}

export const SUGGESTED_PROMPTS = [
  "Tổng hợp những đề tài có nguy cơ không hoàn thành đúng hạn trong quý này.",
  "Phân tích tình hình ngân sách và giải ngân toàn trường hiện tại.",
  "Đánh giá chỉ số trích dẫn quốc tế (h-index) và dự báo ngân sách năm 2028.",
  "Tóm tắt tiến độ các đề tài thuộc Viện Kỹ thuật & KHMT.",
];

export function runPortfolioAgent(
  query: string,
  visibleProjects: ResearchProject[],
  role: Role
): AgentResponsePayload {
  const q = query.toLowerCase();

  // Check FR-50: Out-of-scope or missing data triggers "Dữ liệu chưa đủ để kết luận"
  if (
    q.includes("h-index") ||
    q.includes("trích dẫn") ||
    q.includes("citation") ||
    q.includes("2028") ||
    q.includes("2029") ||
    q.includes("xếp hạng") ||
    q.includes("scopus")
  ) {
    return {
      intent: "insufficient_data",
      headline: "Dữ liệu chưa đủ để kết luận (FR-50)",
      insufficientData: {
        missingItems: [
          "Dữ liệu chỉ số trích dẫn quốc tế (Citation Analytics / h-index từ Scopus, Web of Science) chưa thuộc phạm vi Phase 1 (PRD mục 10).",
          "Chưa có dữ liệu lịch sử ngân sách đa năm (2022–2025) và định mức phân bổ năm 2028 được phê duyệt.",
        ],
        explanation:
          "Theo nguyên tắc AI Reliability (PRD 6.5), Agent không được tự tạo số liệu hoặc ngoại suy khi thiếu nguồn dữ liệu gốc. Vui lòng bổ sung dữ liệu hoặc điều chỉnh câu hỏi về các đề tài Phase 1 hiện có.",
      },
      findings: [
        {
          kind: "fact",
          text: `Trong phạm vi dữ liệu hiện có của vai trò ${ROLE_META[role].shortLabel}, hệ thống đang ghi nhận ${visibleProjects.reduce(
            (sum, p) => sum + p.publications.length,
            0
          )} công bố khoa học kèm DOI trên ${visibleProjects.length} đề tài.`,
        },
      ],
      referencedProjects: visibleProjects
        .filter((p) => p.publications.length > 0)
        .map((p) => ({
          id: p.id,
          code: p.code,
          title: p.title,
          reason: `Đã ghi nhận ${p.publications.length} công bố khoa học có DOI`,
          severity: "info" as const,
        })),
      sources: visibleProjects
        .filter((p) => p.publications.length > 0)
        .map((p) => ({
          projectCode: p.code,
          projectTitle: p.title,
          recordRef: `Danh mục công bố (${p.publications.length} bài báo)`,
        })),
      calculationNotes: [
        "Kiểm tra schema dữ liệu Phase 1: không tồn tại bảng citation_metrics hoặc budget_forecast_2028.",
        `Quyền truy cập (${ROLE_META[role].shortLabel}): ${visibleProjects.length} đề tài khả dụng.`,
      ],
      draftReportTitle: "",
      draftReportMarkdown: "",
      canGenerateReport: false,
    };
  }

  // Budget & disbursement analysis (FR-47)
  if (
    q.includes("ngân sách") ||
    q.includes("giải ngân") ||
    q.includes("tiền") ||
    q.includes("kinh phí") ||
    q.includes("hóa đơn")
  ) {
    const totalApproved = visibleProjects.reduce(
      (sum, p) => sum + p.budgetApproved,
      0
    );
    const totalDisbursed = visibleProjects.reduce(
      (sum, p) => sum + getDisbursedTotal(p),
      0
    );
    const remaining = totalApproved - totalDisbursed;
    const rate =
      totalApproved > 0 ? Math.round((totalDisbursed / totalApproved) * 100) : 0;

    const anomalyProjects = visibleProjects.filter(
      (p) =>
        Boolean(p.budgetAnomalyNote) ||
        p.disbursements.some((d) => d.status === "flagged")
    );

    const findings: AgentFinding[] = [
      {
        kind: "fact",
        text: `Trên ${visibleProjects.length} đề tài trong phạm vi quyền xem, tổng ngân sách được phê duyệt là ${formatVnd(
          totalApproved
        )}, đã giải ngân ${formatVnd(totalDisbursed)} (${rate}%), còn lại ${formatVnd(
          remaining
        )}.`,
      },
      ...anomalyProjects.map((p) => ({
        kind: "fact" as const,
        projectCode: p.code,
        text: `${p.code}: Ghi nhận cảnh báo chứng từ giải ngân — ${
          p.budgetAnomalyNote ??
          p.disbursements.find((d) => d.status === "flagged")?.warningNote ??
          "Thiếu chứng từ hợp lệ."
        }`,
      })),
      {
        kind: "prediction",
        text:
          anomalyProjects.length > 0
            ? `Đánh giá rủi ro: ${anomalyProjects.length} đề tài có chứng từ giải ngân bị gắn cờ có nguy cơ bị chậm quyết toán đợt tiếp theo nếu không bổ sung hóa đơn trong 14 ngày tới.`
            : "Tình hình giải ngân hiện tại ổn định, chưa phát hiện bất thường chứng từ.",
      },
    ];

    const reportLines = [
      `# BẢN NHÁP BÁO CÁO NGÂN SÁCH & GIẢI NGÂN NGHIÊN CỨU`,
      `> **Lưu ý:** Bản nháp do AI tạo từ dữ liệu hệ thống — Cần người có thẩm quyền kiểm tra trước khi sử dụng chính thức.`,
      ``,
      `- **Phạm vi dữ liệu:** ${visibleProjects.length} đề tài (${ROLE_META[role].shortLabel})`,
      `- **Tổng ngân sách phê duyệt:** ${formatVnd(totalApproved)}`,
      `- **Tổng đã giải ngân:** ${formatVnd(totalDisbursed)} (${rate}%)`,
      `- **Ngân sách còn lại:** ${formatVnd(remaining)}`,
      ``,
      `## Cảnh báo chứng từ & giải ngân`,
      ...(anomalyProjects.length > 0
        ? anomalyProjects.map(
            (p) =>
              `- **${p.code} – ${p.title}**: ${
                p.budgetAnomalyNote ?? "Đợt giải ngân cần bổ sung chứng từ."
              }`
          )
        : ["- Không ghi nhận bất thường giải ngân."]),
    ].join("\n");

    return {
      intent: "budget_analysis",
      headline: `Phân tích ngân sách trên ${visibleProjects.length} đề tài: Đã giải ngân ${rate}% (${formatVnd(
        totalDisbursed
      )})`,
      findings,
      referencedProjects: visibleProjects.map((p) => {
        const disbursed = getDisbursedTotal(p);
        const pct =
          p.budgetApproved > 0
            ? Math.round((disbursed / p.budgetApproved) * 100)
            : 0;
        const hasFlag =
          Boolean(p.budgetAnomalyNote) ||
          p.disbursements.some((d) => d.status === "flagged");
        return {
          id: p.id,
          code: p.code,
          title: p.title,
          reason: hasFlag
            ? `Cảnh báo chứng từ · Đã giải ngân ${formatVnd(disbursed)} (${pct}%)`
            : `Đã giải ngân ${formatVnd(disbursed)} / ${formatVnd(p.budgetApproved)} (${pct}%)`,
          severity: hasFlag ? "high" : "info",
        };
      }),
      sources: visibleProjects.map((p) => ({
        projectCode: p.code,
        projectTitle: p.title,
        recordRef: `Hồ sơ ngân sách (${p.disbursements.length} đợt giải ngân)`,
      })),
      calculationNotes: [
        `Tổng ngân sách phê duyệt = SUM(budgetApproved) = ${totalApproved.toLocaleString("vi-VN")} VNĐ`,
        `Tổng đã giải ngân = SUM(disbursements[status in {disbursed, flagged}]) = ${totalDisbursed.toLocaleString("vi-VN")} VNĐ`,
      ],
      draftReportTitle: "Bản nháp Báo cáo Ngân sách & Giải ngân định kỳ",
      draftReportMarkdown: reportLines,
      canGenerateReport: true,
    };
  }

  // Faculty filter summary
  if (q.includes("viện") || q.includes("khoa") || q.includes("kỹ thuật")) {
    const matchedFaculty = q.includes("sức khỏe")
      ? "Viện Khoa học Sức khỏe"
      : q.includes("kinh doanh")
      ? "Viện Kinh doanh Quản trị"
      : q.includes("giáo dục")
      ? "Viện Khoa học Giáo dục"
      : "Viện Kỹ thuật & KHMT";

    const scoped = visibleProjects.filter((p) => p.faculty === matchedFaculty);
    const activeCount = scoped.filter((p) => p.status === "In Progress").length;
    const overdueCount = scoped.filter((p) =>
      p.milestones.some((m) => m.status === "overdue")
    ).length;

    const reportLines = [
      `# BẢN NHÁP BÁO CÁO TIẾN ĐỘ – ${matchedFaculty.toUpperCase()}`,
      `> **Lưu ý:** Bản nháp do AI tạo — Cần Research Office kiểm tra trước khi dùng chính thức.`,
      ``,
      `- **Tổng số đề tài:** ${scoped.length}`,
      `- **Đang thực hiện:** ${activeCount}`,
      `- **Có milestone quá hạn:** ${overdueCount}`,
      ``,
      ...scoped.map(
        (p) => `- **${p.code} (${p.status})**: ${p.title} — PI: ${p.piName}`
      ),
    ].join("\n");

    return {
      intent: "faculty_summary",
      headline: `Tóm tắt danh mục ${matchedFaculty}: ${scoped.length} đề tài (${activeCount} đang thực hiện)`,
      findings: [
        {
          kind: "fact",
          text: `${matchedFaculty} hiện có ${scoped.length} đề tài trong quyền truy cập của bạn (${activeCount} đang thực hiện, ${overdueCount} có milestone quá hạn).`,
        },
        ...scoped
          .filter((p) => p.milestones.some((m) => m.status === "overdue") || p.deliverables.some((d) => d.isKey && d.status === "at_risk"))
          .map((p) => ({
            kind: "prediction" as const,
            projectCode: p.code,
            text: `${p.code} có dấu hiệu cần hỗ trợ điều phối tiến độ do tồn tại mốc quá hạn hoặc deliverable rủi ro.`,
          })),
      ],
      referencedProjects: scoped.map((p) => ({
        id: p.id,
        code: p.code,
        title: p.title,
        reason: `${p.status} · PI: ${p.piName} · Ngân sách ${formatVnd(p.budgetApproved)}`,
        severity: p.milestones.some((m) => m.status === "overdue") ? "high" : "info",
      })),
      sources: scoped.map((p) => ({
        projectCode: p.code,
        projectTitle: p.title,
        recordRef: `Hồ sơ dự án & ${p.milestones.length} milestones`,
      })),
      calculationNotes: [
        `Bộ lọc tự động: faculty == "${matchedFaculty}" trong ${visibleProjects.length} dự án được phép truy cập.`,
      ],
      draftReportTitle: `Bản nháp Báo cáo ${matchedFaculty}`,
      draftReportMarkdown: reportLines,
      canGenerateReport: true,
    };
  }

  // Default & PRD 4.8 core query: At-risk projects (overdue milestones >= 30 days, missing reports, incomplete key deliverables)
  const inProgress = visibleProjects.filter((p) => p.status === "In Progress");
  const overdue30Projects = inProgress.filter((p) =>
    p.milestones.some((m) => m.status === "overdue" && (m.daysOverdue ?? 0) >= 30)
  );
  const missingReportProjects = inProgress.filter(
    (p) =>
      p.missingProgressReport &&
      !overdue30Projects.some((o) => o.id === p.id)
  );
  const keyDeliverableAtRiskProjects = inProgress.filter(
    (p) =>
      p.deliverables.some((d) => d.isKey && d.status === "at_risk") &&
      !overdue30Projects.some((o) => o.id === p.id) &&
      !missingReportProjects.some((m) => m.id === p.id)
  );

  const attentionList = [
    ...overdue30Projects,
    ...missingReportProjects,
    ...keyDeliverableAtRiskProjects,
  ];

  const findings: AgentFinding[] = [];
  if (overdue30Projects.length > 0) {
    findings.push({
      kind: "fact",
      text: `${overdue30Projects.length} đề tài có milestone chậm từ 30 ngày trở lên: ${overdue30Projects
        .map((p) => {
          const maxDays = Math.max(
            ...p.milestones.map((m) => m.daysOverdue ?? 0)
          );
          return `${p.code} (chậm ${maxDays} ngày)`;
        })
        .join(", ")}.`,
    });
  }
  if (missingReportProjects.length > 0) {
    findings.push({
      kind: "fact",
      text: `${missingReportProjects.length} đề tài chưa nộp báo cáo tiến độ định kỳ: ${missingReportProjects
        .map((p) => `${p.code} (${p.missingReportPeriod ?? "Thiếu báo cáo"})`)
        .join(", ")}.`,
    });
  }
  if (keyDeliverableAtRiskProjects.length > 0) {
    findings.push({
      kind: "fact",
      text: `${keyDeliverableAtRiskProjects.length} đề tài chưa hoàn thành deliverable quan trọng đúng mốc: ${keyDeliverableAtRiskProjects
        .map((p) => p.code)
        .join(", ")}.`,
    });
  }
  if (attentionList.length === 0) {
    findings.push({
      kind: "fact",
      text: "Không ghi nhận đề tài nào quá hạn ≥ 30 ngày hoặc thiếu báo cáo trong phạm vi bạn được phân quyền.",
    });
  } else {
    findings.push({
      kind: "prediction",
      text: `Đánh giá rủi ro: ${attentionList.length} đề tài nêu trên có nguy cơ không hoàn thành đúng hạn trong quý này nếu không xử lý nút thắt về kiểm định, hoàn thiện deliverable hoặc đôn đốc nộp báo cáo trong 2 tuần tới.`,
    });
  }

  const referencedProjects = attentionList.map((p) => {
    const overdueMs = p.milestones.find(
      (m) => m.status === "overdue" && (m.daysOverdue ?? 0) >= 30
    );
    if (overdueMs) {
      return {
        id: p.id,
        code: p.code,
        title: p.title,
        reason: `Sự kiện: ${overdueMs.title} chậm ${overdueMs.daysOverdue} ngày (Hạn: ${overdueMs.dueDate})`,
        severity: "high" as const,
      };
    }
    if (p.missingProgressReport) {
      return {
        id: p.id,
        code: p.code,
        title: p.title,
        reason: `Sự kiện: ${p.missingReportPeriod ?? "Chưa nộp báo cáo tiến độ"}`,
        severity: "medium" as const,
      };
    }
    const keyDel = p.deliverables.find((d) => d.isKey && d.status === "at_risk");
    return {
      id: p.id,
      code: p.code,
      title: p.title,
      reason: `Sự kiện: Deliverable quan trọng "${keyDel?.title}" đang chậm tiến độ`,
      severity: "medium" as const,
    };
  });

  const draftReportMarkdown = [
    `# BẢN NHÁP BÁO CÁO RỦI RO TIẾN ĐỘ ĐỀ TÀI – QUÝ 4/2026`,
    `> **Cảnh báo kiểm duyệt:** Bản nháp do Research Portfolio Intelligence Agent tạo tự động. Người có thẩm quyền cần đối chiếu nguồn dữ liệu trước khi sử dụng chính thức.`,
    ``,
    `## 1. Tóm tắt điều hành`,
    `- **Tổng số đề tài được rà soát:** ${inProgress.length} đề tài đang thực hiện (trong ${visibleProjects.length} đề tài thuộc quyền truy cập)`,
    `- **Số đề tài cần chú ý:** **${attentionList.length} đề tài**`,
    `  - ${overdue30Projects.length} đề tài có milestone chậm từ 30 ngày trở lên`,
    `  - ${missingReportProjects.length} đề tài chưa nộp báo cáo tiến độ`,
    `  - ${keyDeliverableAtRiskProjects.length} đề tài chưa hoàn thành deliverable quan trọng`,
    ``,
    `## 2. Chi tiết đề tài có nguy cơ`,
    ...referencedProjects.map(
      (r, idx) => `${idx + 1}. **${r.code} – ${r.title}**\n   - *Lý do:* ${r.reason}`
    ),
    ``,
    `## 3. Đề xuất hành động cho Research Office`,
    `- Gửi nhắc nhở bổ sung báo cáo tiến độ và làm việc với PI về kế hoạch bù tiến độ.`,
    `- Lưu ý: AI không tự động thay đổi trạng thái hay ngân sách đề tài (FR-52).`,
  ].join("\n");

  return {
    intent: "risk_summary",
    headline:
      attentionList.length > 0
        ? `Tôi tìm thấy ${attentionList.length} đề tài cần được chú ý:`
        : "Danh mục đề tài hiện tại đang đúng tiến độ.",
    findings,
    referencedProjects,
    sources: attentionList.map((p) => ({
      projectCode: p.code,
      projectTitle: p.title,
      recordRef: `Milestones (${p.milestones.length}), Deliverables (${p.deliverables.length}), Báo cáo tiến độ`,
    })),
    calculationNotes: [
      `Quy tắc tính: lọc các đề tài In Progress trong phạm vi quyền (${ROLE_META[role].shortLabel})`,
      `Tiêu chí 1: milestone.status === 'overdue' && daysOverdue >= 30 (${overdue30Projects.length} đề tài)`,
      `Tiêu chí 2: missingProgressReport === true (${missingReportProjects.length} đề tài)`,
      `Tiêu chí 3: deliverable.isKey && status === 'at_risk' (${keyDeliverableAtRiskProjects.length} đề tài)`,
    ],
    draftReportTitle: "Bản nháp Báo cáo Rủi ro Tiến độ Quý 4/2026",
    draftReportMarkdown,
    canGenerateReport: attentionList.length > 0,
  };
}
