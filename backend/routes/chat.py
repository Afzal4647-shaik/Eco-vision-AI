"""Chat routes - Agentic AI Student Assistant."""

import time

from flask import Blueprint, jsonify, request

from models.schemas import validate_chat
from services import ai_service
from services.database import log_activity, store

chat_bp = Blueprint("chat", __name__, url_prefix="/api/chat")

SUGGESTIONS = [
    "Explain Python lists vs tuples",
    "How do SQL joins work?",
    "Make me a study plan for Machine Learning",
    "Give me practice questions on Data Structures",
    "Suggest resources for Operating Systems",
]


@chat_bp.get("/suggestions")
def suggestions():
    return jsonify({"suggestions": SUGGESTIONS})


@chat_bp.post("")
def send_message():
    payload = request.get_json(silent=True) or {}
    message, error = validate_chat(payload)
    if error:
        return jsonify({"error": error}), 400

    history = payload.get("history", [])
    if not isinstance(history, list):
        history = []
    # Keep only the last 8 turns as short context strings for logging sanity.
    history = [
        {"role": str(h.get("role", "user"))[:10], "content": str(h.get("content", ""))[:500]}
        for h in history[-8:]
        if isinstance(h, dict)
    ]

    started = time.time()
    reply, mode = ai_service.ai_complete(message)
    elapsed_ms = int((time.time() - started) * 1000)

    doc_id = store.collection("chats").insert_one(
        {
            "message": message,
            "reply": reply,
            "mode": mode,
            "elapsed_ms": elapsed_ms,
        }
    )
    log_activity(store, "chat", f"Asked the assistant: {message[:60]}")

    return jsonify(
        {
            "id": doc_id,
            "reply": reply,
            "ai_mode": mode,
            "elapsed_ms": elapsed_ms,
        }
    )
