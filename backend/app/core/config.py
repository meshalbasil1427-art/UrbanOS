from datetime import date
from pathlib import Path

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEFAULT_DEV_ORIGINS = (
    "http://localhost:5173",
    "http://localhost:3000",
)


def _normalize_origin(origin: str) -> str:
    return origin.strip().rstrip("/")


def _dedupe_origins(origins: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for origin in origins:
        normalized = _normalize_origin(origin)
        if not normalized or normalized in seen:
            continue
        seen.add(normalized)
        result.append(normalized)
    return result


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    PROJECT_NAME: str = "UrbanOS"
    VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api/v1"
    # Comma-separated production frontend origins, e.g. https://YOUR-FRONTEND.vercel.app
    RASED_ALLOWED_ORIGINS: str = ""
    RASED_DATA_PROFILE: str = "baseline"
    # Package-local data directory (backend/app/data) — not CWD-relative.
    DATA_DIR: Path = Field(
        default_factory=lambda: Path(__file__).resolve().parents[1] / "data"
    )

    # Prototype scoring clock — not live wall-clock time.
    model_reference_date: date = date(2025, 6, 15)

    @model_validator(mode="before")
    @classmethod
    def _select_data_profile(cls, values: object) -> object:
        if not isinstance(values, dict) or values.get("DATA_DIR") not in (None, ""):
            return values
        profile = str(values.get("RASED_DATA_PROFILE", "baseline"))
        if profile not in {"baseline", "extended_demo"}:
            raise ValueError("RASED_DATA_PROFILE must be 'baseline' or 'extended_demo'")
        if profile == "extended_demo":
            return {
                **values,
                "DATA_DIR": Path(__file__).resolve().parents[1]
                / "data"
                / "profiles"
                / "extended_demo",
            }
        return values

    @field_validator("DATA_DIR", mode="before")
    @classmethod
    def _resolve_data_dir(cls, value: object) -> Path:
        if value is None or value == "":
            return Path(__file__).resolve().parents[1] / "data"
        path = Path(str(value))
        return path if path.is_absolute() else Path(__file__).resolve().parents[1] / path

    @property
    def CORS_ORIGINS(self) -> list[str]:
        """Localhost for development plus optional production origins."""
        extras = [
            part
            for part in self.RASED_ALLOWED_ORIGINS.split(",")
            if part.strip()
        ]
        return _dedupe_origins([*_DEFAULT_DEV_ORIGINS, *extras])


settings = Settings()


def resolve_reference_date(reference_date: date | None = None) -> date:
    """Return an explicit reference date, or the centralized model date."""
    return reference_date if reference_date is not None else settings.model_reference_date
