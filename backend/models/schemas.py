"""
Simple request validators (models layer).

Each returns (clean_data, error_message). Routes call these before
touching the database so invalid payloads get a 400 with a helpful
message instead of corrupting stored data.
"""

MAX_TEXT_CHARS = 60000
MAX_MESSAGE_CHARS = 4000


def _as_text(value, label, max_chars):
    if not isinstance(value, str) or not value.strip():
        return None, f"{label} must be a non-empty string"
    if len(value) > max_chars:
        return None, f"{label} exceeds the {max_chars} character limit"
    return value.strip(), None


def validate_chat(payload):
    return _as_text((payload or {}).get("message"), "message", MAX_MESSAGE_CHARS)


def validate_note(payload):
    text, err = _as_text((payload or {}).get("text"), "text", MAX_TEXT_CHARS)
    if err:
        return None, err
    length = (payload or {}).get("length", "medium")
    if length not in ("short", "medium", "detailed"):
        return None, "length must be one of: short, medium, detailed"
    title = (payload or {}).get("title", "").strip() or "Untitled note"
    return {"text": text, "length": length, "title": title[:120]}, None


def validate_quiz(payload):
    payload = payload or {}
    topic = str(payload.get("topic", "")).strip()[:120]
    text = payload.get("text", "")
    if not topic and not (isinstance(text, str) and text.strip()):
        return None, "Provide a topic or paste study material to generate a quiz"
    if isinstance(text, str) and len(text) > MAX_TEXT_CHARS:
        return None, f"text exceeds the {MAX_TEXT_CHARS} character limit"
    try:
        count = int(payload.get("count", 5))
    except (TypeError, ValueError):
        return None, "count must be a number between 2 and 10"
    if not 2 <= count <= 10:
        return None, "count must be between 2 and 10"
    difficulty = payload.get("difficulty", "medium")
    if difficulty not in ("easy", "medium", "hard"):
        return None, "difficulty must be one of: easy, medium, hard"
    return {"topic": topic, "text": text.strip(), "count": count, "difficulty": difficulty}, None


def validate_task(payload):
    payload = payload or {}
    title, err = _as_text(payload.get("title"), "title", 200)
    if err:
        return None, err
    subject = str(payload.get("subject", "")).strip()[:80] or "General"
    priority = payload.get("priority", "medium")
    if priority not in ("low", "medium", "high"):
        return None, "priority must be one of: low, medium, high"
    due_date = str(payload.get("dueDate", "")).strip() or None
    return {"title": title, "subject": subject, "priority": priority, "dueDate": due_date}, None


def validate_status(payload, allowed):
    status = (payload or {}).get("status", "").strip()
    if status not in allowed:
        return None, f"status must be one of: {', '.join(allowed)}"
    return status, None
