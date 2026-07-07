"""Node ID helpers for the Urban Knowledge Graph."""


def road_node_id(road_id: str) -> str:
    return f"road:{road_id}"


def project_node_id(project_id: str) -> str:
    return f"project:{project_id}"


def complaint_node_id(complaint_id: str) -> str:
    return f"complaint:{complaint_id}"


def facility_node_id(facility_id: str) -> str:
    return f"facility:{facility_id}"


def traffic_node_id(road_id: str, hour: int) -> str:
    return f"traffic:{road_id}:{hour}"


def district_node_id(district_name: str) -> str:
    return f"district:{district_name}"
