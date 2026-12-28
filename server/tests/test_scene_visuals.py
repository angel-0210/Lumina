"""Tests for hybrid scene visual generation, SVG sanitization, and caching."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import httpx

from app.ai import ai_service
from app.ai.base import GenerationResult
from app.ai.diagram_spec import sanitize_svg, validate_diagram_spec


def _make_scene(visual_type: str = "diagram", visual_data: dict | None = None) -> ai_service.SceneOut:
    return ai_service.SceneOut(
        title="Gradient Descent",
        narration="Iteratively moves opposite the gradient to minimize loss.",
        visual_type=visual_type,
        visual_data=visual_data or {"hint": "Loss landscape curve"},
    )


def test_flag_off_skips_image_call_and_generates_diagram():
    scene = _make_scene()
    diag_json = (
        '{"title":"Gradient Descent","layout":"flow",'
        '"nodes":[{"id":"n1","label":"Loss","x":150,"y":200},'
        '{"id":"n2","label":"Update","x":450,"y":200}],'
        '"edges":[{"from":"n1","to":"n2","label":"step"}]}'
    )
    with (
        patch.object(ai_service.settings, "image_generation_enabled", False),
        patch.object(ai_service.gemini_provider, "generate_image") as mock_img,
        patch.object(
            ai_service,
            "_generate_text",
            return_value=GenerationResult(text=diag_json, input_tokens=10, output_tokens=20, model="mock"),
        ) as mock_text,
    ):
        out = ai_service.enrich_scene_visual(scene)

    mock_img.assert_not_called()
    mock_text.assert_called_once()
    assert out.visual_type == "diagram"
    assert out.visual_data["diagram"]["nodes"][0]["label"] == "Loss"


def test_429_from_image_api_falls_back_to_diagram():
    scene = _make_scene()
    diag_json = (
        '{"title":"Flow","nodes":[{"id":"a","label":"Input","x":120,"y":200},'
        '{"id":"b","label":"Output","x":480,"y":200}],'
        '"edges":[{"from":"a","to":"b","label":"next"}]}'
    )
    with (
        patch.object(ai_service.settings, "image_generation_enabled", True),
        patch.object(ai_service.settings, "gemini_api_key", "fake-key"),
        patch.object(
            ai_service.gemini_provider,
            "generate_image",
            side_effect=ai_service.gemini_provider.ProviderError("Image generation failed with HTTP status 429"),
        ),
        patch.object(
            ai_service,
            "_generate_text",
            return_value=GenerationResult(text=diag_json, input_tokens=10, output_tokens=20, model="mock"),
        ),
    ):
        out = ai_service.enrich_scene_visual(scene)

    assert out.visual_type == "diagram"
    assert "diagram" in out.visual_data


def test_timeout_from_image_api_falls_back_to_diagram():
    scene = _make_scene()
    diag_json = (
        '{"title":"Timeout Fallback","nodes":[{"id":"a","label":"Step 1","x":120,"y":200}],'
        '"edges":[]}'
    )
    with (
        patch.object(ai_service.settings, "image_generation_enabled", True),
        patch.object(ai_service.settings, "gemini_api_key", "fake-key"),
        patch.object(
            ai_service.gemini_provider,
            "generate_image",
            side_effect=httpx.ReadTimeout("timed out"),
        ),
        patch.object(
            ai_service,
            "_generate_text",
            return_value=GenerationResult(text=diag_json, input_tokens=10, output_tokens=20, model="mock"),
        ),
    ):
        out = ai_service.enrich_scene_visual(scene)

    assert out.visual_type == "diagram"
    assert out.visual_data["diagram"]["nodes"][0]["id"] == "a"


def test_malicious_svg_is_sanitized_and_invalid_rejected():
    dirty = (
        '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)" viewBox="0 0 100 100">'
        '<script>alert(1)</script>'
        '<foreignObject><div>xss</div></foreignObject>'
        '<image href="https://evil.example/a.png" />'
        '<a href="https://evil.example"><rect x="10" y="10" width="50" height="50" onclick="steal()" /></a>'
        '</svg>'
    )
    clean = sanitize_svg(dirty)
    assert clean is not None
    assert "<script" not in clean.lower()
    assert "foreignobject" not in clean.lower()
    assert "<image" not in clean.lower()
    assert "onload" not in clean.lower()
    assert "onclick" not in clean.lower()
    assert "https://evil.example" not in clean.lower()
    assert 'viewBox="0 0 800 450"' in clean

    # Oversized or non-SVG is rejected
    assert sanitize_svg("<div>not svg</div>") is None
    assert sanitize_svg("<svg>" + ("a" * 20000) + "</svg>") is None


def test_cached_visual_data_skips_llm_and_image_calls():
    cached = {
        "diagram": {
            "title": "Cached",
            "layout": "flow",
            "nodes": [{"id": "n1", "label": "Cached Node", "x": 150, "y": 200}],
            "edges": [],
        }
    }
    scene = _make_scene()
    with (
        patch.object(ai_service.gemini_provider, "generate_image") as mock_img,
        patch.object(ai_service, "_generate_text") as mock_text,
    ):
        out = ai_service.enrich_scene_visual(scene, existing_visual_data=cached)

    mock_img.assert_not_called()
    mock_text.assert_not_called()
    assert out.visual_data["diagram"]["title"] == "Cached"
