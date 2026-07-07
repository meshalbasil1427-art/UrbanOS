"""Graph registry orchestrating atomic rebuild."""

from __future__ import annotations

import asyncio
import logging

from starlette.concurrency import run_in_threadpool

from app.graph.exceptions import GraphConstructionError
from app.graph.store import GraphStore
from app.schemas.graph import GraphValidationReport
from app.services.graph_construction import GraphConstructionService
from app.services.graph_validation import GraphValidationService

logger = logging.getLogger(__name__)


class GraphRegistryService:
    """Coordinates graph construction, validation, and atomic activation."""

    def __init__(
        self,
        construction_service: GraphConstructionService,
        validation_service: GraphValidationService,
        graph_store: GraphStore,
    ) -> None:
        self._construction_service = construction_service
        self._validation_service = validation_service
        self._graph_store = graph_store

    async def rebuild(self) -> GraphValidationReport:
        """Build a new graph locally, validate it, and atomically swap it into place."""
        return await run_in_threadpool(self._rebuild_sync)

    def _rebuild_sync(self) -> GraphValidationReport:
        """Run rebuild work in a worker thread."""
        return asyncio.run(self._rebuild_async())

    async def _rebuild_async(self) -> GraphValidationReport:
        local_graph = await self._construction_service.build_graph()
        report = self._validation_service.validate(local_graph)

        if not report.is_valid:
            critical_messages = [
                issue.message for issue in report.issues if issue.severity == "CRITICAL"
            ]
            raise GraphConstructionError(
                "Graph validation failed during rebuild: " + "; ".join(critical_messages)
            )

        self._graph_store.swap_graph(local_graph)
        logger.info(
            "Graph rebuild completed with %d nodes and %d edges",
            local_graph.number_of_nodes(),
            local_graph.number_of_edges(),
        )
        return report

    def validate_active_graph(self) -> GraphValidationReport:
        """Validate the currently active graph."""
        graph = self._graph_store.get_active_graph()
        return self._validation_service.validate(graph)
