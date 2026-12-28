"""Structured diagram specifications and SVG sanitization for lesson scenes.

Prefers constrained JSON diagram specs (nodes + edges) rendered natively on
the client with react-native-svg, and provides a strict XML-based SVG
sanitizer as a safe fallback.
"""

from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from typing import Any, Optional

from pydantic import BaseModel, Field

_MAX_SVG_BYTES = 16 * 1024
_FIXED_VIEWBOX = "0 0 800 450"
_BLOCKED_TAGS = {"script", "foreignobject", "image", "iframe", "object", "embed"}
_EXTERNAL_URL_RE = re.compile(r"(https?:|javascript:|data:|url\s*\()", re.IGNORECASE)


class DiagramNode(BaseModel):
    """Single node in a structured concept diagram."""

    id: str = Field(..., min_length=1, max_length=40)
    label: str = Field(..., min_length=1, max_length=80)
    x: float = Field(default=100.0, ge=20.0, le=780.0)
    y: float = Field(default=100.0, ge=20.0, le=430.0)


class DiagramEdge(BaseModel):
    """Directed edge connecting two diagram nodes."""

    from_id: str = Field(..., alias="from", min_length=1, max_length=40)
    to_id: str = Field(..., alias="to", min_length=1, max_length=40)
    label: str = Field(default="", max_length=40)

    model_config = {"populate_by_name": True}


class DiagramSpec(BaseModel):
    """Constrained JSON diagram spec rendered by the client."""

    title: str = Field(default="", max_length=120)
    layout: str = Field(default="flow", max_length=32)
    nodes: list[DiagramNode] = Field(default_factory=list, max_length=12)
    edges: list[DiagramEdge] = Field(default_factory=list, max_length=20)


def validate_diagram_spec(raw: Any) -> Optional[dict[str, Any]]:
    """Validate and normalize a diagram spec dict; returns None if empty/invalid."""
    if not isinstance(raw, dict):
        return None
    try:
        spec = DiagramSpec.model_validate(raw)
    except Exception:
        return None
    if not spec.nodes:
        return None
    return spec.model_dump(by_alias=True)


def _local_tag(tag: str) -> str:
    return tag.split("}", 1)[-1].lower() if "}" in tag else tag.lower()


def _clean_element(elem: ET.Element) -> None:
    """Recursively strip dangerous tags and attributes in-place."""
    for child in list(elem):
        if _local_tag(child.tag) in _BLOCKED_TAGS:
            elem.remove(child)
        else:
            _clean_element(child)

    for attr in list(elem.attrib.keys()):
        attr_local = _local_tag(attr)
        val = elem.attrib[attr]
        if attr_local.startswith("on"):
            del elem.attrib[attr]
        elif attr_local in {"href", "src"} or _EXTERNAL_URL_RE.search(val):
            del elem.attrib[attr]


def sanitize_svg(raw_svg: str, *, max_bytes: int = _MAX_SVG_BYTES) -> Optional[str]:
    """Sanitize an LLM-generated SVG string.

    Strips <script>, <foreignObject>, <image>, event handlers (on*), and
    external URLs/hrefs. Enforces a byte-size cap and fixed viewBox.
    Returns None if parsing fails or the SVG is empty/oversized.
    """
    if not isinstance(raw_svg, str) or not raw_svg.strip():
        return None
    cleaned = raw_svg.strip()
    if len(cleaned.encode("utf-8")) > max_bytes:
        return None

    try:
        root = ET.fromstring(cleaned)
    except ET.ParseError:
        return None

    if _local_tag(root.tag) != "svg":
        return None

    _clean_element(root)
    root.attrib["viewBox"] = _FIXED_VIEWBOX
    root.attrib.setdefault("xmlns", "http://www.w3.org/2000/svg")
    # Strip namespace prefixes from tags for clean, uniform output
    for el in root.iter():
        if "}" in el.tag:
            el.tag = el.tag.split("}", 1)[1]

    serialized = ET.tostring(root, encoding="unicode")
    if len(serialized.encode("utf-8")) > max_bytes:
        return None
    return serialized
