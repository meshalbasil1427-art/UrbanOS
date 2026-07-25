"""P1-RX Commit G — municipal truth contracts, locked against live data.

test_p1_rx_truth_contracts.py (Commit A) exercises the validators in
app.services.municipal_truth_validators against dedicated fixtures so
they are green from the moment they land. This module is the second,
blocking layer promised by that file's docstring: it runs the same
validators against the actual roads.csv/projects.csv/district_geometries.csv
rows for both the baseline and extended_demo profiles, so any future
edit that reintroduces a temporal, road-age, or geographic-truth
contradiction fails CI instead of silently shipping.

Raw CSV rows are read directly from each profile's data directory
(rather than through app.core.config.settings, which is fixed to
whichever profile the test process started under) so both profiles are
checked from a single test run.
"""

from __future__ import annotations

import csv
import re
from datetime import date
from pathlib import Path

from app.core.config import settings
from app.services.municipal_truth_validators import (
    PROTOTYPE_ROAD_NAME_PATTERN,
    is_unresolved_district,
    is_verified_real_road_name,
    project_status_matches_reference_date,
    road_age_matches_last_maintenance,
)

DATA_ROOT = Path(__file__).resolve().parents[2] / "backend" / "app" / "data"
PROFILES = {
    "baseline": DATA_ROOT,
    "extended_demo": DATA_ROOT / "profiles" / "extended_demo",
}
REFERENCE_DATE = settings.model_reference_date


def _rows(directory: Path, filename: str) -> list[dict[str, str]]:
    with (directory / filename).open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def test_reference_date_used_by_this_lock_matches_the_fixed_model_clock():
    # Guards against this file silently drifting from the prototype clock
    # every other P1-RX date/status contract is anchored to.
    assert REFERENCE_DATE == date(2025, 6, 15)


def test_every_project_status_matches_its_planned_window_in_both_profiles():
    for profile_name, directory in PROFILES.items():
        for row in _rows(directory, "projects.csv"):
            planned_start = date.fromisoformat(row["planned_start"])
            planned_end = date.fromisoformat(row["planned_end"])
            assert project_status_matches_reference_date(
                row["status"], planned_start, planned_end, REFERENCE_DATE
            ), (
                f"[{profile_name}] {row['project_id']}: stored status "
                f"'{row['status']}' does not match the HD-05 temporal contract "
                f"for window {planned_start}..{planned_end} against reference "
                f"date {REFERENCE_DATE}."
            )


def test_every_road_surface_age_matches_its_last_maintenance_in_both_profiles():
    for profile_name, directory in PROFILES.items():
        for row in _rows(directory, "roads.csv"):
            last_maintenance = date.fromisoformat(row["last_maintenance"])
            stored_age = float(row["surface_age_years"])
            assert road_age_matches_last_maintenance(
                stored_age, last_maintenance, REFERENCE_DATE
            ), (
                f"[{profile_name}] {row['road_id']}: stored surface_age_years="
                f"{stored_age} contradicts last_maintenance={last_maintenance} "
                f"as of reference date {REFERENCE_DATE} (HD-06)."
            )


def _real_and_prototype_districts(directory: Path) -> tuple[set[str], set[str]]:
    real: set[str] = set()
    prototype: set[str] = set()
    for row in _rows(directory, "district_geometries.csv"):
        if row["source_type"] == "openstreetmap":
            real.add(row["district_name"])
        elif row["source_type"] == "derived_prototype":
            prototype.add(row["district_name"])
    return real, prototype


def test_road_name_and_district_geographic_truth_are_never_mismatched_in_either_profile():
    """HD-01/HD-02: a road may claim a real name only alongside a verified
    real district, and a road with no verified district (the unresolved
    sentinel) or a declared prototype analysis zone may never carry a real
    name — the frontend and backend halves of that claim must agree.
    """
    for profile_name, directory in PROFILES.items():
        real_districts, prototype_districts = _real_and_prototype_districts(directory)
        for row in _rows(directory, "roads.csv"):
            road_id = row["road_id"]
            road_name = row["road_name"]
            district = row["district"]

            if is_verified_real_road_name(road_name):
                assert not is_unresolved_district(district), (
                    f"[{profile_name}] {road_id}: real road name '{road_name}' "
                    "paired with an unresolved-district sentinel."
                )
                assert district in real_districts, (
                    f"[{profile_name}] {road_id}: real road name '{road_name}' "
                    f"paired with district '{district}', which is not a "
                    "verified real district in district_geometries.csv."
                )
                continue

            if is_unresolved_district(district):
                assert re.match(PROTOTYPE_ROAD_NAME_PATTERN, road_name), (
                    f"[{profile_name}] {road_id}: road with an unresolved "
                    f"district carries non-placeholder name '{road_name}'."
                )
                continue

            if district in prototype_districts:
                assert re.match(PROTOTYPE_ROAD_NAME_PATTERN, road_name), (
                    f"[{profile_name}] {road_id}: road on declared prototype "
                    f"zone '{district}' carries non-placeholder name "
                    f"'{road_name}'."
                )
                continue

            raise AssertionError(
                f"[{profile_name}] {road_id}: district '{district}' is neither "
                "a verified real district, a declared prototype analysis "
                "zone, nor an unresolved-district sentinel — unclassified "
                "geographic truth state."
            )
