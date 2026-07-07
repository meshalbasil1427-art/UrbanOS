"""Complaint data access."""

from app.models.complaint import Complaint
from app.repositories.csv_base import KeyedRoadLinkedCsvReadOnlyRepository


class ComplaintRepository(KeyedRoadLinkedCsvReadOnlyRepository[Complaint]):
    """Repository for citizen complaint datasets."""

    def __init__(self) -> None:
        super().__init__(filename="complaints.csv", model=Complaint, id_field="complaint_id")
