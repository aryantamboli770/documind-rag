import json
from types import SimpleNamespace
from unittest.mock import MagicMock

import httpx
import pytest
from fastapi import HTTPException
from google.genai import errors as genai_errors

from app.core.config import Settings
from app.services.rag_engine import GEMINI_BUSY_DETAIL, NO_ANSWER_TEXT, RAGEngine


def _make_hit(filename: str, page: int, text: str, score: float = 0.82):
    return SimpleNamespace(
        score=score,
        payload={
            "filename": filename,
            "page": page,
            "text": text,
        },
    )


def _make_engine(hits, llm_text: str | None = None, generate_side_effect=None):
    engine = RAGEngine.__new__(RAGEngine)

    mock_ai = MagicMock()
    mock_ai.models.embed_content.return_value = SimpleNamespace(
        embeddings=[SimpleNamespace(values=[0.1] * 768)]
    )
    if generate_side_effect is not None:
        mock_ai.models.generate_content.side_effect = generate_side_effect
    else:
        mock_ai.models.generate_content.return_value = SimpleNamespace(text=llm_text)

    mock_qdrant = MagicMock()
    mock_qdrant.query_points.return_value = SimpleNamespace(points=hits)

    engine.ai = mock_ai
    engine.qdrant = mock_qdrant
    return engine


def test_unrelated_question_returns_grounded_false_and_no_citations():
    hits = [
        _make_hit("k8s_guide.pdf", 2, "Kubernetes pods run one or more containers.", score=0.61),
    ]
    llm_payload = json.dumps(
        {
            "answer": "The documents do not mention the capital of France.",
            "can_answer": False,
            "used_sources": [],
        }
    )
    engine = _make_engine(hits, llm_text=llm_payload)

    result = engine.query("What is the capital of France?", doc_ids=None, history=[])

    assert result == {
        "answer": NO_ANSWER_TEXT,
        "citations": [],
        "grounded": False,
    }


def test_relevant_question_returns_only_used_sources():
    hits = [
        _make_hit("architecture.pdf", 1, "Control plane manages worker nodes.", score=0.88),
        _make_hit("notes.pdf", 4, "Unrelated backup paragraph.", score=0.63),
        _make_hit("architecture.pdf", 3, "etcd stores all cluster state.", score=0.84),
    ]
    llm_payload = json.dumps(
        {
            "answer": "The control plane manages nodes [architecture.pdf, Page 1] and etcd stores cluster state [architecture.pdf, Page 3].",
            "can_answer": True,
            "used_sources": [1, 3],
        }
    )
    engine = _make_engine(hits, llm_text=llm_payload)

    result = engine.query("How does Kubernetes manage state?", doc_ids=None, history=[])

    assert result["grounded"] is True
    assert [c["source_index"] for c in result["citations"]] == [1, 3]
    assert [c["filename"] for c in result["citations"]] == ["architecture.pdf", "architecture.pdf"]
    assert [c["page"] for c in result["citations"]] == [1, 3]
    assert "[architecture.pdf, Page 1]" in result["answer"]
    assert "[architecture.pdf, Page 3]" in result["answer"]


def test_non_existent_source_number_is_dropped():
    hits = [
        _make_hit("policy.pdf", 2, "Annual leave accrues monthly.", score=0.81),
    ]
    llm_payload = json.dumps(
        {
            "answer": "Leave accrues monthly [policy.pdf, Page 2] and expires yearly [hallucinated.pdf, Page 99].",
            "can_answer": True,
            "used_sources": [1, 99],
        }
    )
    engine = _make_engine(hits, llm_text=llm_payload)

    result = engine.query("How does annual leave work?", doc_ids=None, history=[])

    assert result["grounded"] is True
    assert len(result["citations"]) == 1
    assert result["citations"][0]["source_index"] == 1
    assert result["citations"][0]["filename"] == "policy.pdf"
    assert result["citations"][0]["page"] == 2
    assert "[hallucinated.pdf, Page 99]" not in result["answer"]
    assert "[policy.pdf, Page 2]" in result["answer"]


def test_only_non_existent_sources_falls_back_to_grounded_false():
    hits = [
        _make_hit("policy.pdf", 2, "Annual leave accrues monthly.", score=0.75),
    ]
    llm_payload = json.dumps(
        {
            "answer": "Leave expires in December [policy.pdf, Page 9].",
            "can_answer": True,
            "used_sources": [99],
        }
    )
    engine = _make_engine(hits, llm_text=llm_payload)

    result = engine.query("When does leave expire?", doc_ids=None, history=[])

    assert result == {
        "answer": NO_ANSWER_TEXT,
        "citations": [],
        "grounded": False,
    }


def test_malformed_json_falls_back_to_grounded_false():
    hits = [
        _make_hit("guide.pdf", 1, "Sample text about deployments.", score=0.78),
    ]
    engine = _make_engine(hits, llm_text="{not valid json")

    result = engine.query("What does the guide say?", doc_ids=None, history=[])

    assert result == {
        "answer": NO_ANSWER_TEXT,
        "citations": [],
        "grounded": False,
    }


def test_gemini_503_raises_friendly_http_503():
    hits = [
        _make_hit("guide.pdf", 1, "Sample text about deployments.", score=0.78),
    ]
    resp = httpx.Response(503, json={"error": {"message": "Service Unavailable", "status": "UNAVAILABLE"}})
    err_503 = genai_errors.ServerError(503, resp)
    engine = _make_engine(hits, generate_side_effect=err_503)

    with pytest.raises(HTTPException) as exc:
        engine.query("What does the guide say?", doc_ids=None, history=[])

    assert exc.value.status_code == 503
    assert exc.value.detail == GEMINI_BUSY_DETAIL


def test_gemini_429_and_timeout_raise_friendly_http_503():
    hits = [
        _make_hit("guide.pdf", 1, "Sample text about deployments.", score=0.78),
    ]
    resp_429 = httpx.Response(429, json={"error": {"message": "Rate limit", "status": "RESOURCE_EXHAUSTED"}})
    err_429 = genai_errors.ClientError(429, resp_429)
    engine_429 = _make_engine(hits, generate_side_effect=err_429)

    with pytest.raises(HTTPException) as exc_429:
        engine_429.query("What does the guide say?", doc_ids=None, history=[])
    assert exc_429.value.status_code == 503
    assert exc_429.value.detail == GEMINI_BUSY_DETAIL

    engine_timeout = _make_engine(hits, generate_side_effect=httpx.ReadTimeout("timed out"))
    with pytest.raises(HTTPException) as exc_to:
        engine_timeout.query("What does the guide say?", doc_ids=None, history=[])
    assert exc_to.value.status_code == 503
    assert exc_to.value.detail == GEMINI_BUSY_DETAIL


def test_default_similarity_threshold_is_0_55():
    assert Settings(_env_file=None).similarity_threshold == 0.55
