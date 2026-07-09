"""Application-specific exceptions."""


class DataLayerError(Exception):
    """Base exception for data layer failures."""


class DataSourceNotFoundError(DataLayerError):
    """Raised when a required dataset file is missing."""


class DataLayerReadOnlyError(DataLayerError):
    """Raised when a write operation is attempted on the read-only data layer."""


class DataIntegrityError(DataLayerError):
    """Raised when dataset referential integrity validation fails."""

    def __init__(
        self,
        dataset_name: str,
        record_id: str,
        invalid_road_id: str,
        message: str | None = None,
    ) -> None:
        self.dataset_name = dataset_name
        self.record_id = record_id
        self.invalid_road_id = invalid_road_id
        detail = message or (
            f"Invalid foreign key in {dataset_name}: "
            f"record '{record_id}' references unknown road_id '{invalid_road_id}'"
        )
        super().__init__(detail)


class GeoRoadNotFoundError(DataLayerError):
    """Raised when a requested road geometry record is not present."""


class GeoProjectNotFoundError(DataLayerError):
    """Raised when a requested project location record is not present."""


class GeoFacilityNotFoundError(DataLayerError):
    """Raised when a requested facility location record is not present."""


class GeoDistrictNotFoundError(DataLayerError):
    """Raised when a requested district geometry record is not present."""
