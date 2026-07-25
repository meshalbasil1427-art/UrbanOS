"""P1-RX municipal truth contracts.

Pure, dependency-free validators for the geographic, temporal, and
provenance guarantees defined by the P1-RX Riyadh Reality Lock audit.
These are deliberately kept independent of the graph/engine services so
they can validate raw dataset rows before or after correction.
"""

from __future__ import annotations

from datetime import date
from enum import Enum


class GeographicTruth(str, Enum):
    """Provenance classification for a road or district entity."""

    VERIFIED_REAL = "verified_real"
    PROTOTYPE_ANALYTICAL = "prototype_analytical"
    UNRESOLVED = "unresolved"


class ProjectStatus(str, Enum):
    PLANNED = "planned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


def derive_project_status(
    planned_start: date,
    planned_end: date,
    reference_date: date,
) -> ProjectStatus:
    """Return the temporally-consistent status per the HD-05 contract.

    start > reference: planned. start <= reference <= end: in_progress.
    end < reference: completed.
    """
    if planned_start > reference_date:
        return ProjectStatus.PLANNED
    if planned_start <= reference_date <= planned_end:
        return ProjectStatus.IN_PROGRESS
    return ProjectStatus.COMPLETED


def project_status_matches_reference_date(
    status: str,
    planned_start: date,
    planned_end: date,
    reference_date: date,
) -> bool:
    """True when the stored status agrees with the HD-05 temporal contract."""
    try:
        expected = derive_project_status(planned_start, planned_end, reference_date)
    except TypeError:
        return False
    return status == expected.value


def derive_road_age_years(last_maintenance: date, reference_date: date) -> float:
    """Years elapsed since last maintenance, as of the model reference date."""
    days = (reference_date - last_maintenance).days
    return max(0.0, days / 365.25)


def road_age_matches_last_maintenance(
    stored_age_years: float,
    last_maintenance: date,
    reference_date: date,
    tolerance_years: float = 1.0,
) -> bool:
    """True when a stored surface-age value agrees with the derived age."""
    derived = derive_road_age_years(last_maintenance, reference_date)
    return abs(stored_age_years - derived) <= tolerance_years


def format_road_age_ar(age_years: float) -> str:
    """Natural-Arabic road age wording with correct number agreement.

    Uses whole-year buckets since the underlying data has year-level
    granularity; never renders an incorrect "N سنة" pattern.
    """
    rounded = round(age_years)
    if age_years < 1:
        return "أقل من عام"
    if rounded == 1:
        return "عام واحد تقريبًا"
    if rounded == 2:
        return "عامان تقريبًا"
    if 3 <= rounded <= 10:
        return f"{_arabic_digits(rounded)} أعوام تقريبًا"
    return f"{_arabic_digits(rounded)} عامًا تقريبًا"


def _arabic_digits(value: int) -> str:
    """Render an integer using Arabic-Indic digits for natural RTL reading."""
    return str(value).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))


UNRESOLVED_DISTRICT_PREFIX = "Unresolved Analytical Segment"
"""Sentinel prefix for a road whose real-world district cannot be verified
from its geometry (HD-01/HD-02). Declares "no verified district" rather
than fabricating a placeholder boundary; exempted from the
district_geometries.csv coverage requirement in data_integrity.py."""


def is_unresolved_district(district: str) -> bool:
    return district.startswith(UNRESOLVED_DISTRICT_PREFIX)


VERIFIED_REAL_ROAD_NAMES: tuple[str, ...] = (
    "King Salman Road",
    "King Fahd Road",
    "King Khalid Road",
    "King Abdulaziz Road",
)
"""Roads whose geometry was confirmed inside their claimed real district
(HD-01) at the mandatory recalculation checkpoint. This is the same
finite ground-truth list as ROAD_NAME_AR in
frontend/src/lib/displayLabels.ts — kept in sync manually since no other
column in roads.csv distinguishes a verified real road from a prototype
corridor placeholder."""


PROTOTYPE_ROAD_NAME_PATTERN = r"^Prototype Analytical Corridor \d+$"
"""Placeholder road-name pattern for roads without a verified real name."""


def is_verified_real_road_name(road_name: str) -> bool:
    return road_name in VERIFIED_REAL_ROAD_NAMES


def is_official_district(district_truth: GeographicTruth) -> bool:
    """True only for districts that may be presented as official boundaries."""
    return district_truth is GeographicTruth.VERIFIED_REAL


def road_may_carry_real_name(
    road_truth: GeographicTruth,
    district_truth: GeographicTruth,
) -> bool:
    """A real road name requires both the road and its district to be verified."""
    return road_truth is GeographicTruth.VERIFIED_REAL and district_truth is GeographicTruth.VERIFIED_REAL


def facility_may_carry_proper_name(has_provenance: bool, geometry_defensible: bool) -> bool:
    """A facility keeps its proper name only with recorded provenance and defensible geometry."""
    return has_provenance and geometry_defensible


ENGLISH_SENTENCE_PATTERN = r"[A-Za-z]{4,}\s+[A-Za-z]{4,}"
"""Two consecutive 4+ letter English words — signals a leaked English sentence."""


FORBIDDEN_LIVE_DATA_PHRASES: tuple[str, ...] = (
    "ليست محاكاة",
    "بيانات مرور مسجّلة",
)
"""Phrases that assert model traffic rows are live/recorded rather than prototype."""


FORBIDDEN_SCHEDULING_PHRASES: tuple[str, ...] = (
    "نافذة تنفيذ",
)
"""Phrases implying RASED can schedule or approve execution timing."""


FORBIDDEN_ROUTING_PHRASES: tuple[str, ...] = (
    "مسارات بديلة",
    "مسار بديل",
)
"""Phrases implying RASED computed alternative/diversion routes."""


FORBIDDEN_CONFLICT_PHRASES: tuple[str, ...] = (
    "تعارض المشاريع",
    "كشف تعارض",
)
"""Phrases that convert a coordination candidate into a confirmed conflict."""


FORBIDDEN_AUTHORITY_PHRASES: tuple[str, ...] = (
    "يُقترح مراجعة الدمج أو إعادة الجدولة",
    "اعتماد التنفيذ",
)
"""Phrases implying RASED has merge/reschedule/approval authority."""
