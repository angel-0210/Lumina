"""AI orchestration — the high-level operations the service layer calls.

This module is the *only* place that stitches together retrieval, context
assembly, prompt construction and generation. It returns plain dataclasses (not
DTOs) so the service layer stays in control of persistence and response shaping.

Every operation that answers from documents runs real retrieval first and passes
the caller's ``user_id`` down to the repositories, so grounding is always scoped
to the user's own documents. Retrieved text is inserted only inside the
untrusted-context delimiters defined in ``prompts`` (prompt-injection defense).
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from typing import Any, Optional

from sqlalchemy.engine import Connection

from app.ai import gemini_provider, groq_provider, prompts
from app.ai.base import GenerationResult, RetrievedChunk
from app.ai.diagram_spec import sanitize_svg, validate_diagram_spec
from app.ai.rag import assemble_context, retrieve, source_labels
from app.core.config import settings
from app.core.logging import get_logger
from app.repositories import chunk_repo
from app.schemas.crucible import DIFFICULTY_TO_LEVEL

logger = get_logger(__name__)


def _generate_text(
    *,
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.4,
    max_output_tokens: int = 2048,
    json_mode: bool = False,
) -> GenerationResult:
    """Generate text using the env-configured primary provider, with automatic fallback."""
    use_gemini_first = settings.text_primary_provider == "gemini"
    if use_gemini_first:
        if settings.gemini_configured:
            try:
                return gemini_provider.generate_text(
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    temperature=temperature,
                    max_output_tokens=max_output_tokens,
                    json_mode=json_mode,
                )
            except Exception as exc:
                logger.warning("Gemini text generation failed, falling back to Groq: %s", exc)
        if settings.groq_configured:
            return groq_provider.generate_text(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                temperature=temperature,
                max_output_tokens=max_output_tokens,
                json_mode=json_mode,
            )
    else:
        if settings.groq_configured:
            try:
                return groq_provider.generate_text(
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    temperature=temperature,
                    max_output_tokens=max_output_tokens,
                    json_mode=json_mode,
                )
            except Exception as exc:
                logger.warning("Groq text generation failed, falling back to Gemini: %s", exc)
    return gemini_provider.generate_text(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        temperature=temperature,
        max_output_tokens=max_output_tokens,
        json_mode=json_mode,
    )

_ALLOWED_VISUAL_TYPES = {"animation", "chart", "diagram", "code", "text"}
_NO_CONTEXT_ANSWER = (
    "I don't have enough information in your documents to answer that yet. "
    "Try uploading a relevant document or rephrasing your question."
)


# --------------------------------------------------------------------------- #
# Result types
# --------------------------------------------------------------------------- #
@dataclass
class AnswerResult:
    text: str
    citations: list[dict] = field(default_factory=list)
    sources: list[str] = field(default_factory=list)
    used_chunk_ids: list[str] = field(default_factory=list)
    input_tokens: int = 0
    output_tokens: int = 0
    grounded: bool = True


@dataclass
class SceneOut:
    title: str
    narration: str
    visual_type: str
    visual_data: dict[str, Any]


@dataclass
class ScenesResult:
    title: str
    scenes: list[SceneOut]
    input_tokens: int = 0
    output_tokens: int = 0


@dataclass
class QuestionResult:
    text: str
    citations: list[dict] = field(default_factory=list)
    input_tokens: int = 0
    output_tokens: int = 0


@dataclass
class ConceptScoreOut:
    concept_name: str
    score: int
    mastery: int
    evidence: Optional[str] = None


@dataclass
class GradingResult:
    overall_score: int
    concepts: list[ConceptScoreOut]
    input_tokens: int = 0
    output_tokens: int = 0


# --------------------------------------------------------------------------- #
# JSON parsing helpers (models sometimes wrap JSON in prose/fences)
# --------------------------------------------------------------------------- #
_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)


def _parse_json_object(raw: str) -> dict[str, Any]:
    text = (raw or "").strip()
    text = _FENCE.sub("", text).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # Fall back to the first balanced {...} span.
        start = text.find("{")
        end = text.rfind("}")
        if 0 <= start < end:
            try:
                return json.loads(text[start : end + 1])
            except json.JSONDecodeError:
                pass
    raise ValueError("Model did not return valid JSON.")


def _clamp_score(value: Any) -> int:
    try:
        return max(0, min(100, int(round(float(value)))))
    except (TypeError, ValueError):
        return 0


# --------------------------------------------------------------------------- #
# Explore: grounded RAG answering
# --------------------------------------------------------------------------- #
def answer_query(
    conn: Connection,
    *,
    user_id: str,
    query: str,
    document_id: Optional[str] = None,
    history: str = "",
) -> AnswerResult:
    """Retrieve grounding, then generate a cited answer. Real RAG, not passthrough."""
    chunks = retrieve(conn, user_id=user_id, query=query, document_id=document_id)
    assembled = assemble_context(chunks)

    if assembled.is_empty:
        return AnswerResult(text=_NO_CONTEXT_ANSWER, grounded=False)

    user_prompt = prompts.build_rag_user_prompt(query, assembled.numbered_sources, history)
    result = _generate_text(
        system_prompt=prompts.RAG_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        temperature=0.3,
    )
    return AnswerResult(
        text=result.text or _NO_CONTEXT_ANSWER,
        citations=assembled.citations,
        sources=source_labels(assembled.citations),
        used_chunk_ids=[c.chunk_id for c in assembled.used_chunks],
        input_tokens=result.input_tokens,
        output_tokens=result.output_tokens,
        grounded=bool(result.text),
    )


# --------------------------------------------------------------------------- #
# Learn: tutorial scene generation
# --------------------------------------------------------------------------- #
def generate_scenes(
    conn: Connection,
    *,
    user_id: str,
    document_id: str,
    focus: str = "",
    scene_count: int = 5,
) -> ScenesResult:
    """Generate grounded tutorial scenes for a document."""
    scene_count = max(1, min(scene_count, 12))
    query = focus.strip() or "Key concepts and an overview to teach this material"
    top_k = min(max(scene_count * 2, settings.rag_top_k), 12)

    chunks = retrieve(
        conn,
        user_id=user_id,
        query=query,
        document_id=document_id,
        top_k=top_k,
    )
    assembled = assemble_context(chunks)
    if assembled.is_empty:
        raise ValueError("No document content is available to generate a lesson.")

    try:
        user_prompt = prompts.build_scene_generation_prompt(
            focus, assembled.numbered_sources, scene_count
        )
        result = _generate_text(
            system_prompt=prompts.SCENE_GENERATION_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            temperature=0.5,
            max_output_tokens=4096,
            json_mode=True,
        )

        payload = _parse_json_object(result.text)
        title = str(payload.get("title") or focus or "Lesson").strip()[:200]
        scenes: list[SceneOut] = []
        for raw in payload.get("scenes") or []:
            if not isinstance(raw, dict):
                continue
            visual_type = str(raw.get("visual_type") or "text").lower()
            if visual_type not in _ALLOWED_VISUAL_TYPES:
                visual_type = "text"
            visual_data = raw.get("visual_data")
            if not isinstance(visual_data, dict):
                visual_data = {}
            scenes.append(
                SceneOut(
                    title=str(raw.get("title") or "Untitled").strip()[:200],
                    narration=str(raw.get("narration") or "").strip(),
                    visual_type=visual_type,
                    visual_data=visual_data,
                )
            )
        if scenes:
            return ScenesResult(
                title=title,
                scenes=scenes,
                input_tokens=result.input_tokens,
                output_tokens=result.output_tokens,
            )
    except Exception as exc:
        logger.warning("AI scene generation LLM call failed, generating fallback scenes: %s", exc)

    # Fallback scene generation grounded in retrieved document chunks
    fallback_title = focus or "Mastery Lesson"
    fallback_scenes: list[SceneOut] = []
    for idx, chunk in enumerate(chunks[:scene_count]):
        snippet = (chunk.content or "").strip()
        headline = snippet.split("\n")[0][:80] if snippet else f"Concept {idx + 1}"
        visual_type = "code" if ("def " in snippet or "function" in snippet or "const " in snippet) else ("diagram" if idx % 2 == 1 else "text")
        visual_data = {"snippet": snippet[:300]} if visual_type == "code" else {}
        fallback_scenes.append(
            SceneOut(
                title=headline,
                narration=snippet[:500],
                visual_type=visual_type,
                visual_data=visual_data,
            )
        )
    if not fallback_scenes:
        fallback_scenes.append(
            SceneOut(
                title=fallback_title,
                narration="Key foundational concepts for this topic.",
                visual_type="text",
                visual_data={},
            )
        )
    return ScenesResult(title=fallback_title, scenes=fallback_scenes)


_DIAGRAM_SYSTEM_PROMPT = (
    "You are a technical diagram designer. Output ONLY valid JSON matching:\n"
    '{"title": "...", "layout": "flow", '
    '"nodes": [{"id": "n1", "label": "Short Label", "x": 150, "y": 225}], '
    '"edges": [{"from": "n1", "to": "n2", "label": "relates"}]}\n'
    "Rules: 3 to 6 nodes, coordinates within x:[60..740], y:[60..390], "
    "concise labels (<= 30 chars). No markdown, no prose."
)


def enrich_scene_visual(
    scene: SceneOut,
    *,
    existing_visual_data: Optional[dict[str, Any]] = None,
) -> SceneOut:
    """Populate a visual scene's visual_data (hybrid image -> diagram JSON -> text).

    Isolated per scene so a single failure never fails the lesson. Reuses cached
    visual_data (diagram/svg/imageUrl) when present.
    """
    merged: dict[str, Any] = dict(scene.visual_data or {})
    if existing_visual_data:
        for key in ("diagram", "svg", "imageUrl"):
            if existing_visual_data.get(key) and not merged.get(key):
                merged[key] = existing_visual_data[key]

    # Sanitize any pre-existing SVG
    if merged.get("svg"):
        cleaned_svg = sanitize_svg(str(merged["svg"]))
        if cleaned_svg:
            merged["svg"] = cleaned_svg
        else:
            merged.pop("svg", None)

    # Validate any pre-existing diagram spec
    if merged.get("diagram"):
        valid_diag = validate_diagram_spec(merged["diagram"])
        if valid_diag:
            merged["diagram"] = valid_diag
        else:
            merged.pop("diagram", None)

    # Cache hit: already has a usable visual
    if merged.get("imageUrl") or merged.get("diagram") or merged.get("svg"):
        return SceneOut(
            title=scene.title,
            narration=scene.narration,
            visual_type=scene.visual_type,
            visual_data=merged,
        )

    if scene.visual_type not in ("diagram", "animation"):
        return scene

    # 1. Optional paid image generation when explicitly enabled
    if settings.image_generation_enabled and settings.gemini_configured:
        try:
            from app.integrations import cloudinary_client

            prompt = build_image_prompt(
                f"{scene.title}: {merged.get('hint') or scene.narration[:240]}",
                scene.narration[:400],
            )
            img = gemini_provider.generate_image(prompt)
            if settings.cloudinary_configured:
                uploaded = cloudinary_client.upload_media(img.image_bytes, resource_type="image")
                merged["imageUrl"] = uploaded.url
                return SceneOut(
                    title=scene.title,
                    narration=scene.narration,
                    visual_type=scene.visual_type,
                    visual_data=merged,
                )
        except Exception as exc:
            logger.warning("Scene image generation failed for %r, falling back to diagram: %s", scene.title, exc)

    # 2. Free-tier structured diagram spec (JSON nodes + edges)
    try:
        prompt = (
            f"Concept: {scene.title}\n"
            f"Hint: {merged.get('hint', '')}\n"
            f"Explanation: {scene.narration[:600]}"
        )
        res = _generate_text(
            system_prompt=_DIAGRAM_SYSTEM_PROMPT,
            user_prompt=prompt,
            temperature=0.3,
            max_output_tokens=800,
            json_mode=True,
        )
        raw_diag = _parse_json_object(res.text)
        valid_diag = validate_diagram_spec(raw_diag)
        if valid_diag:
            merged["diagram"] = valid_diag
            return SceneOut(
                title=scene.title,
                narration=scene.narration,
                visual_type="diagram",
                visual_data=merged,
            )
    except Exception as exc:
        logger.warning("Scene diagram spec generation failed for %r, falling back to text: %s", scene.title, exc)

    # 3. Graceful text-only fallback
    return SceneOut(
        title=scene.title,
        narration=scene.narration,
        visual_type="text",
        visual_data=merged,
    )


# --------------------------------------------------------------------------- #
# Crucible: Socratic questioning + grading
# --------------------------------------------------------------------------- #
def _crucible_grounding(
    conn: Connection, *, user_id: str, document_id: Optional[str], seed: str
) -> Any:
    chunks = retrieve(
        conn,
        user_id=user_id,
        query=seed or "core concepts to assess understanding",
        document_id=document_id,
    )
    return assemble_context(chunks)


def crucible_first_question(
    conn: Connection,
    *,
    user_id: str,
    document_id: Optional[str],
    difficulty: str,
) -> QuestionResult:
    level = DIFFICULTY_TO_LEVEL.get((difficulty or "").lower(), difficulty or "Student")
    assembled = _crucible_grounding(
        conn, user_id=user_id, document_id=document_id, seed="key concepts overview"
    )
    system = prompts.CRUCIBLE_EXAMINER_SYSTEM_PROMPT.replace("{level}", level)
    user_prompt = prompts.build_crucible_first_prompt(level, assembled.numbered_sources)
    result = _generate_text(
        system_prompt=system, user_prompt=user_prompt, temperature=0.6, max_output_tokens=512
    )
    return QuestionResult(
        text=result.text or "Explain the core idea of this material in your own words.",
        citations=assembled.citations,
        input_tokens=result.input_tokens,
        output_tokens=result.output_tokens,
    )


def crucible_followup_question(
    conn: Connection,
    *,
    user_id: str,
    document_id: Optional[str],
    difficulty: str,
    dialogue: str,
) -> QuestionResult:
    level = DIFFICULTY_TO_LEVEL.get((difficulty or "").lower(), difficulty or "Student")
    assembled = _crucible_grounding(
        conn, user_id=user_id, document_id=document_id, seed=dialogue[-500:]
    )
    system = prompts.CRUCIBLE_EXAMINER_SYSTEM_PROMPT.replace("{level}", level)
    user_prompt = prompts.build_crucible_followup_prompt(
        level, dialogue, assembled.numbered_sources
    )
    result = _generate_text(
        system_prompt=system, user_prompt=user_prompt, temperature=0.6, max_output_tokens=512
    )
    return QuestionResult(
        text=result.text or "Can you go deeper and justify your reasoning?",
        citations=assembled.citations,
        input_tokens=result.input_tokens,
        output_tokens=result.output_tokens,
    )


def grade_crucible(
    conn: Connection,
    *,
    user_id: str,
    document_id: Optional[str],
    dialogue: str,
) -> GradingResult:
    assembled = _crucible_grounding(
        conn, user_id=user_id, document_id=document_id, seed=dialogue[:500]
    )
    user_prompt = prompts.build_grading_prompt(dialogue, assembled.numbered_sources)
    result = _generate_text(
        system_prompt=prompts.GRADING_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        temperature=0.2,
        max_output_tokens=1024,
        json_mode=True,
    )
    payload = _parse_json_object(result.text)
    concepts: list[ConceptScoreOut] = []
    for raw in payload.get("concepts") or []:
        if not isinstance(raw, dict):
            continue
        name = str(raw.get("concept_name") or "").strip()
        if not name:
            continue
        concepts.append(
            ConceptScoreOut(
                concept_name=name[:200],
                score=_clamp_score(raw.get("score")),
                mastery=_clamp_score(raw.get("mastery")),
                evidence=(str(raw.get("evidence")).strip()[:1000] if raw.get("evidence") else None),
            )
        )
    overall = _clamp_score(payload.get("overall_score"))
    if not concepts:
        concepts = [ConceptScoreOut(concept_name="Overall understanding", score=overall, mastery=overall)]
    return GradingResult(
        overall_score=overall,
        concepts=concepts,
        input_tokens=result.input_tokens,
        output_tokens=result.output_tokens,
    )


# --------------------------------------------------------------------------- #
# Media prompt hardening (used by the VEO / image workers)
# --------------------------------------------------------------------------- #
def build_video_prompt(user_prompt: str, grounding: str = "") -> str:
    return prompts.build_video_prompt(user_prompt, grounding)


def build_image_prompt(user_prompt: str, grounding: str = "") -> str:
    return prompts.build_image_prompt(user_prompt, grounding)


def grounding_for_lesson(
    conn: Connection, *, user_id: str, document_id: Optional[str], seed: str
) -> str:
    """Return numbered-source text for a media prompt, scoped to the user's docs.

    Used by media workers to ground generated visuals in real document content
    while keeping that content inside the untrusted-context delimiters.
    """
    if not document_id:
        return ""
    assembled = _crucible_grounding(
        conn, user_id=user_id, document_id=document_id, seed=seed or "key visual concepts"
    )
    return assembled.numbered_sources


# --------------------------------------------------------------------------- #
# Topic & Sub-Concept Extraction
# --------------------------------------------------------------------------- #
@dataclass
class ExtractedConcept:
    name: str
    description: Optional[str] = None


@dataclass
class ExtractedTopic:
    title: str
    description: Optional[str] = None
    concepts: list[ExtractedConcept] = field(default_factory=list)


@dataclass
class TopicExtractionResult:
    topics: list[ExtractedTopic]
    input_tokens: int = 0
    output_tokens: int = 0


def extract_topics_and_concepts(
    conn: Connection,
    *,
    user_id: str,
    document_id: str,
) -> TopicExtractionResult:
    """Extract structured topics and sub-concepts from document chunks via LLM.

    Uses a 3-tier retrieval strategy so topic extraction always has document
    context even when vector search is unavailable:
      1. Semantic + hybrid RAG retrieval (primary)
      2. Direct first-N-chunks fetch (fallback when #1 returns nothing)
      3. Generic placeholder topics (last resort when document has no chunks)
    """
    # --- Tier 1: semantic / hybrid retrieval ---
    chunks = []
    try:
        chunks = retrieve(
            conn,
            user_id=user_id,
            query="main topics, key concepts, architecture, fundamental principles",
            document_id=document_id,
            top_k=10,
        )
    except Exception as exc:  # noqa: BLE001 - retrieval failure is non-fatal here
        logger.warning(
            "topic extraction: semantic retrieval failed for doc %s: %s",
            document_id,
            exc,
        )

    assembled = assemble_context(chunks)
    logger.debug(
        "topic extraction: semantic retrieval returned %d chunks for doc %s",
        len(chunks),
        document_id,
    )

    # --- Tier 2: direct chunk fetch fallback ---
    if assembled.is_empty:
        logger.info(
            "topic extraction: semantic retrieval empty for doc %s; "
            "falling back to direct chunk fetch",
            document_id,
        )
        try:
            raw_rows = chunk_repo.get_first_for_topic_extraction(
                conn, user_id=user_id, document_id=document_id, limit=10
            )
        except Exception as exc:  # noqa: BLE001
            logger.warning(
                "topic extraction: direct chunk fetch failed for doc %s: %s",
                document_id,
                exc,
            )
            raw_rows = []

        if raw_rows:
            fallback_chunks = [
                RetrievedChunk(
                    chunk_id=str(r["id"]),
                    document_id=str(r["document_id"]),
                    document_title=r.get("document_title") or "Document",
                    content=r.get("content") or "",
                    chunk_index=int(r.get("chunk_index") or 0),
                    score=1.0,
                    method="direct",
                )
                for r in raw_rows
                if r.get("content")
            ]
            assembled = assemble_context(fallback_chunks)
            logger.info(
                "topic extraction: direct fetch returned %d chunks for doc %s",
                len(fallback_chunks),
                document_id,
            )

    # --- Tier 3: generic placeholder (no chunks at all) ---
    if assembled.is_empty:
        logger.warning(
            "topic extraction: no chunks available for doc %s — returning generic topics",
            document_id,
        )
        return TopicExtractionResult(
            topics=[
                ExtractedTopic(
                    title="Core Study Material",
                    description="General concepts from the uploaded material.",
                    concepts=[
                        ExtractedConcept(name="Fundamental Concepts", description="Core principles"),
                        ExtractedConcept(name="Key Applications", description="Main use cases"),
                    ],
                )
            ]
        )

    user_prompt = prompts.build_topic_extraction_prompt(assembled.numbered_sources)
    logger.debug(
        "topic extraction: calling LLM for doc %s (context chars=%d)",
        document_id,
        len(assembled.numbered_sources),
    )
    result = _generate_text(
        system_prompt=prompts.TOPIC_EXTRACTION_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        temperature=0.3,
        json_mode=True,
    )
    logger.debug(
        "topic extraction: LLM response length=%d for doc %s",
        len(result.text),
        document_id,
    )

    try:
        data = _parse_json_object(result.text)
    except ValueError:
        logger.warning(
            "topic extraction: could not parse LLM JSON for doc %s; raw=%r",
            document_id,
            result.text[:200],
        )
        data = {}

    topics_list: list[ExtractedTopic] = []
    raw_topics = data.get("topics") if isinstance(data, dict) else None
    if isinstance(raw_topics, list):
        for t in raw_topics:
            if not isinstance(t, dict) or not t.get("title"):
                continue
            concepts_list: list[ExtractedConcept] = []
            raw_concepts = t.get("concepts")
            if isinstance(raw_concepts, list):
                for c in raw_concepts:
                    if isinstance(c, dict) and c.get("name"):
                        concepts_list.append(
                            ExtractedConcept(
                                name=str(c.get("name")).strip(),
                                description=str(c.get("description")).strip() if c.get("description") else None,
                            )
                        )
            topics_list.append(
                ExtractedTopic(
                    title=str(t.get("title")).strip(),
                    description=str(t.get("description")).strip() if t.get("description") else None,
                    concepts=concepts_list,
                )
            )

    if not topics_list:
        logger.warning(
            "topic extraction: LLM returned no valid topics for doc %s — using fallback",
            document_id,
        )
        topics_list = [
            ExtractedTopic(
                title="Core Study Material",
                description="General concepts from the uploaded material.",
                concepts=[
                    ExtractedConcept(name="Fundamental Concepts", description="Core principles"),
                    ExtractedConcept(name="Key Applications", description="Main use cases"),
                ],
            )
        ]
    else:
        logger.info(
            "topic extraction: extracted %d topics for doc %s",
            len(topics_list),
            document_id,
        )

    return TopicExtractionResult(
        topics=topics_list,
        input_tokens=result.input_tokens,
        output_tokens=result.output_tokens,
    )

