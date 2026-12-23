"""Tương quan cảnh báo: gom cảnh báo thành incident theo topology.

Thiết kế ở T35 (tuần 6), prototype ở T56 (tuần 8).
"""
from .engine import correlate
from .topology import Topology, TopologyError, load_topology

__all__ = ["Topology", "TopologyError", "correlate", "load_topology"]
