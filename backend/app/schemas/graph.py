"""Graph API response schemas."""

from pydantic import BaseModel


class GraphValidationIssue(BaseModel):
    severity: str
    code: str
    message: str
    node_id: str | None = None
    edge_id: str | None = None


class GraphValidationReport(BaseModel):
    is_valid: bool
    issue_count: int
    issues: list[GraphValidationIssue]


class GraphStatsResponse(BaseModel):
    node_count: int
    edge_count: int
    node_types: dict[str, int]
    edge_types: dict[str, int]


class GraphNodeResponse(BaseModel):
    node_id: str
    attributes: dict


class GraphEdgeResponse(BaseModel):
    source_node_id: str
    target_node_id: str
    edge_type: str
    attributes: dict


class GraphNeighborResponse(BaseModel):
    node_id: str
    neighbors: list[GraphNodeResponse]
    edges: list[GraphEdgeResponse]


class GraphSubgraphResponse(BaseModel):
    node_id: str
    hops: int
    nodes: list[GraphNodeResponse]
    edges: list[GraphEdgeResponse]


class GraphPathResponse(BaseModel):
    source_node_id: str
    target_node_id: str
    directed: bool
    path: list[str]
    exists: bool


class GraphRebuildResponse(BaseModel):
    message: str
    validation: GraphValidationReport


__all__ = [
    "GraphEdgeResponse",
    "GraphNeighborResponse",
    "GraphNodeResponse",
    "GraphPathResponse",
    "GraphRebuildResponse",
    "GraphStatsResponse",
    "GraphSubgraphResponse",
    "GraphValidationIssue",
    "GraphValidationReport",
]
