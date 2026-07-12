from datetime import date
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
    )

    PROJECT_NAME: str = "UrbanOS"
    VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]
    DATA_DIR: Path = Path(__file__).resolve().parents[1] / "data"

    # Prototype scoring clock — not live wall-clock time.
    model_reference_date: date = date(2025, 6, 15)


settings = Settings()


def resolve_reference_date(reference_date: date | None = None) -> date:
    """Return an explicit reference date, or the centralized model date."""
    return reference_date if reference_date is not None else settings.model_reference_date
