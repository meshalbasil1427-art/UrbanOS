"""P1-RX Commit A — municipal truth regression contracts.

These tests exercise the validators in
app.services.municipal_truth_validators against dedicated fixtures, so
they are green from the moment they land (Commit A). Commit G adds a
second layer that runs the same validators against the live dataset and
turns them blocking once Commit C's data corrections are in place.
"""

from __future__ import annotations

import re
from datetime import date

from app.services.municipal_truth_validators import (
    ENGLISH_SENTENCE_PATTERN,
    FORBIDDEN_AUTHORITY_PHRASES,
    FORBIDDEN_CONFLICT_PHRASES,
    FORBIDDEN_LIVE_DATA_PHRASES,
    FORBIDDEN_ROUTING_PHRASES,
    FORBIDDEN_SCHEDULING_PHRASES,
    GeographicTruth,
    derive_project_status,
    derive_road_age_years,
    facility_may_carry_proper_name,
    format_road_age_ar,
    is_official_district,
    project_status_matches_reference_date,
    road_age_matches_last_maintenance,
    road_may_carry_real_name,
)

REF = date(2025, 6, 15)


# 1. Project status versus reference date.
def test_planned_status_for_future_start():
    assert derive_project_status(date(2025, 8, 6), date(2025, 12, 1), REF).value == "planned"


def test_in_progress_status_within_window():
    assert derive_project_status(date(2025, 3, 1), date(2025, 6, 30), REF).value == "in_progress"


def test_completed_status_after_end_date():
    assert derive_project_status(date(2025, 4, 15), date(2025, 5, 10), REF).value == "completed"


def test_status_boundary_start_equals_reference():
    assert derive_project_status(REF, date(2025, 12, 1), REF).value == "in_progress"


def test_status_boundary_end_equals_reference():
    assert derive_project_status(date(2025, 1, 1), REF, REF).value == "in_progress"


def test_stored_status_mismatch_detected():
    # Stored "in_progress" for a project that starts two months after the model date.
    assert not project_status_matches_reference_date(
        "in_progress", date(2025, 8, 6), date(2025, 10, 1), REF
    )


def test_stored_status_match_accepted():
    assert project_status_matches_reference_date(
        "planned", date(2025, 8, 6), date(2025, 10, 1), REF
    )


# 2. Road age versus last-maintenance date.
def test_road_age_derivation_matches_whole_years():
    assert round(derive_road_age_years(date(2024, 6, 15), REF)) == 1


def test_road_age_mismatch_detected():
    # 1 year since maintenance but a stored value of 12 years (R013-style contradiction).
    assert not road_age_matches_last_maintenance(12, date(2024, 6, 1), REF)


def test_road_age_match_accepted_within_tolerance():
    assert road_age_matches_last_maintenance(1, date(2024, 6, 1), REF)


def test_road_age_arabic_wording_uses_correct_agreement():
    assert format_road_age_ar(0.4) == "أقل من عام"
    assert format_road_age_ar(1) == "عام واحد تقريبًا"
    assert format_road_age_ar(2) == "عامان تقريبًا"
    assert format_road_age_ar(3) == "٣ أعوام تقريبًا"
    for years in (1, 2, 3, 4, 5, 6, 7):
        label = format_road_age_ar(years)
        assert label != f"{years} سنة"
        assert "سنة" not in label


# 3 & 4. Real road name / claimed district requires verified geometry.
def test_real_name_requires_verified_road_and_district():
    assert road_may_carry_real_name(GeographicTruth.VERIFIED_REAL, GeographicTruth.VERIFIED_REAL)
    assert not road_may_carry_real_name(
        GeographicTruth.VERIFIED_REAL, GeographicTruth.PROTOTYPE_ANALYTICAL
    )
    assert not road_may_carry_real_name(
        GeographicTruth.PROTOTYPE_ANALYTICAL, GeographicTruth.VERIFIED_REAL
    )
    assert not road_may_carry_real_name(GeographicTruth.UNRESOLVED, GeographicTruth.VERIFIED_REAL)


# 5. Prototype analytical zone versus official district semantics.
def test_only_verified_real_districts_are_official():
    assert is_official_district(GeographicTruth.VERIFIED_REAL)
    assert not is_official_district(GeographicTruth.PROTOTYPE_ANALYTICAL)
    assert not is_official_district(GeographicTruth.UNRESOLVED)


# 8. Proper facility name requires provenance.
def test_facility_proper_name_requires_provenance_and_geometry():
    assert facility_may_carry_proper_name(has_provenance=True, geometry_defensible=True)
    assert not facility_may_carry_proper_name(has_provenance=True, geometry_defensible=False)
    assert not facility_may_carry_proper_name(has_provenance=False, geometry_defensible=True)
    assert not facility_may_carry_proper_name(has_provenance=False, geometry_defensible=False)


# 10. Arabic journey has no raw English sentence.
def test_english_sentence_pattern_flags_leaked_explanation():
    leaked = "This project affects road R013 with reliability score 44."
    assert re.search(ENGLISH_SENTENCE_PATTERN, leaked)


def test_english_sentence_pattern_allows_ids_and_acronyms():
    safe = "المشروع P031 على الطريق R013 بدرجة UII 70 من 100."
    assert re.search(ENGLISH_SENTENCE_PATTERN, safe) is None


# 13. UOI polarity and labels are semantically consistent (label-level contract).
def test_forbidden_conflict_phrases_registered():
    heading = "كشف تعارض المشاريع بين الجهات"
    assert any(phrase in heading for phrase in FORBIDDEN_CONFLICT_PHRASES)


def test_rewritten_coordination_heading_is_clean():
    heading = "فرص التنسيق بين المشاريع قبل التنفيذ"
    assert not any(phrase in heading for phrase in FORBIDDEN_CONFLICT_PHRASES)


# 15. No alternative-route claim without routing capability.
def test_forbidden_routing_phrase_registered():
    heading = "مسارات بديلة مبدئية للمراجعة"
    assert any(phrase in heading for phrase in FORBIDDEN_ROUTING_PHRASES)


def test_rewritten_routing_heading_is_clean():
    heading = "طرق متصلة قريبة في نموذج الشبكة"
    assert not any(phrase in heading for phrase in FORBIDDEN_ROUTING_PHRASES)


# 16. No execution-window claim without scheduling capability.
def test_forbidden_scheduling_phrase_registered():
    heading = "نافذة تنفيذ مبدئية للمراجعة"
    assert any(phrase in heading for phrase in FORBIDDEN_SCHEDULING_PHRASES)


def test_rewritten_scheduling_heading_is_clean():
    heading = "لا تتوفر بيانات كافية لاقتراح موعد تنفيذ موثوق"
    assert not any(phrase in heading for phrase in FORBIDDEN_SCHEDULING_PHRASES)


# 17. No live-data claim for model traffic records.
def test_forbidden_live_data_phrase_registered():
    claim = "بيانات مرور مسجّلة (ليست محاكاة)"
    assert any(phrase in claim for phrase in FORBIDDEN_LIVE_DATA_PHRASES)


def test_rewritten_traffic_claim_is_clean():
    claim = "قراءات مرورية نموذجية ضمن بيانات العرض"
    assert not any(phrase in claim for phrase in FORBIDDEN_LIVE_DATA_PHRASES)


def test_forbidden_authority_phrase_registered():
    claim = "يُقترح مراجعة الدمج أو إعادة الجدولة"
    assert any(phrase in claim for phrase in FORBIDDEN_AUTHORITY_PHRASES)
