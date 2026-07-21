"""Graph layer exceptions."""


class GraphError(Exception):
    """Base exception for graph layer failures."""


class GraphConstructionError(GraphError):
    """Raised when graph construction encounters a fatal structural problem."""


class GraphNotAvailableError(GraphError):
    """Raised when the active graph has not been built yet."""


class GraphReadMutationError(GraphError):
    """Raised when a read-only graph operation mutates the active graph."""


class URIRoadNotFoundError(GraphError):
    """Raised when a requested road is not present in the knowledge graph."""


class UIIProjectNotFoundError(GraphError):
    """Raised when a requested project is not present in the knowledge graph."""


class UIIProjectNoAffectedRoadsError(GraphError):
    """Raised when a project has no LOCATED_ON road connections in the knowledge graph."""


class UOIProjectNotFoundError(GraphError):
    """Raised when a requested project is not present in the knowledge graph."""


class UOISelfPairError(GraphError):
    """Raised when a project is evaluated for coordination with itself."""


class UOIPairGatedOutError(GraphError):
    """Raised when a project pair fails candidate gating and is not scored."""
