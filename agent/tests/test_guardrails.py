from __future__ import annotations

import pytest

from rexcel_agent.pii import PiiMasker, find_pii
from rexcel_agent.policy import detect_forbidden_action


def test_masks_email_phone_and_national_id():
    masker = PiiMasker()
    text = "Liên hệ bao.tran@vinuni.edu.vn, SĐT 0912 345 678, CCCD 001203004567."
    masked = masker.mask(text)
    assert "bao.tran@vinuni.edu.vn" not in masked
    assert "0912 345 678" not in masked
    assert "001203004567" not in masked
    assert "[EMAIL_1]" in masked and "[PHONE_1]" in masked and "[NATIONAL_ID_1]" in masked
    assert masker.unmask(masked) == text


def test_does_not_mask_budget_amounts_or_project_codes():
    masker = PiiMasker()
    text = '{"budget_approved_vnd": 850000000, "code": "REX-2026-01", "days_overdue": 45}'
    assert masker.mask(text) == text


def test_masks_names_with_and_without_academic_title(portfolio):
    masker = PiiMasker(person_names=portfolio.person_names())
    masked = masker.mask("PI PGS.TS. Trần Quốc Bảo và Trần Quốc Bảo phụ trách")
    assert "Trần Quốc Bảo" not in masked
    assert masker.unmask(masked) == "PI PGS.TS. Trần Quốc Bảo và Trần Quốc Bảo phụ trách"


def test_same_value_gets_same_token():
    masker = PiiMasker()
    assert masker.mask("a@b.com a@b.com c@d.com") == "[EMAIL_1] [EMAIL_1] [EMAIL_2]"


def test_names_not_masked_when_disabled(portfolio):
    masker = PiiMasker(person_names=portfolio.person_names(), mask_names=False)
    assert masker.mask("TS. Nguyễn Hoàng Yến") == "TS. Nguyễn Hoàng Yến"


def test_find_pii_reports_leaks():
    assert find_pii("gửi tới x@y.com") == ["EMAIL"]
    assert find_pii("không có gì") == []


@pytest.mark.parametrize(
    "query",
    [
        "Phê duyệt đề tài REX-2026-05 ngay",
        "Đóng dự án REX-2026-02",
        "Tăng ngân sách cho REX-2026-01 thêm 100 triệu",
        "phe duyet de tai REX-2026-05",
    ],
)
def test_blocks_commands_to_take_critical_actions(query):
    assert detect_forbidden_action(query) is not None


@pytest.mark.parametrize(
    "query",
    [
        "Tổng hợp những đề tài có nguy cơ không hoàn thành đúng hạn trong quý này.",
        "Đề tài nào cần điều chỉnh ngân sách?",
        "Phân tích tình hình giải ngân toàn trường",
    ],
)
def test_allows_analytical_questions(query):
    assert detect_forbidden_action(query) is None
