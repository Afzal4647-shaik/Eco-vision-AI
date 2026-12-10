"""Notes routes - AI-powered study notes summarization (text or file upload)."""

from flask import Blueprint, jsonify, request
from werkzeug.utils import secure_filename

from models.schemas import validate_note
from services import notes_engine
from services.database import log_activity, store

notes_bp = Blueprint("notes", __name__, url_prefix="/api/notes")

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


@notes_bp.post("/summarize")
def summarize():
    text, title, length = None, "Untitled note", "medium"

    if request.files.get("file"):
        upload = request.files["file"]
        if len(upload.read()) > MAX_UPLOAD_BYTES:
            return jsonify({"error": "File is larger than 10 MB"}), 400
        upload.seek(0)
        upload.filename = secure_filename(upload.filename or "upload.txt")
        try:
            text, filename = notes_engine.extract_text(upload)
            title = filename.rsplit(".", 1)[0]
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400
        except RuntimeError as exc:
            return jsonify({"error": str(exc)}), 500
        length = request.form.get("length", "medium")
    else:
        payload = request.get_json(silent=True) or {}
        clean, error = validate_note(payload)
        if error:
            return jsonify({"error": error}), 400
        text, length, title = clean["text"], clean["length"], clean["title"]

    if length not in ("short", "medium", "detailed"):
        length = "medium"

    word_count = len(text.split())
    summary, key_points, mode, note = notes_engine.offline_summarize(text, length)
    try:
        summary, mode = notes_engine.summarize_with_ai(text, length)
        key_points = _parse_key_points(summary)
        note = None
    except Exception as exc:  # noqa: BLE001 - keep offline result on failure
        print(f"[notes] AI summarization failed ({exc}); used offline engine")

    doc_id = store.collection("notes").insert_one(
        {
            "title": title,
            "length": length,
            "summary": summary,
            "key_points": key_points,
            "word_count": word_count,
            "mode": mode.split("\n")[0],
        }
    )
    log_activity(store, "note", f"Summarized notes: {title}")

    return jsonify({"id": doc_id, "title": title, "summary": summary, "key_points": key_points, "word_count": word_count, "ai_mode": mode, "note": note})


@notes_bp.get("/history")
def history():
    docs = store.collection("notes").find(sort=[("created_at", -1)], limit=20)
    for d in docs:
        d.pop("key_points", None)
    return jsonify({"notes": docs})


@notes_bp.get("/<note_id>")
def get_note(note_id):
    doc = store.collection("notes").find_one({"_id": note_id})
    if not doc:
        return jsonify({"error": "Note not found"}), 404
    return jsonify({"note": doc})


@notes_bp.delete("/<note_id>")
def delete_note(note_id):
    if store.collection("notes").delete_one({"_id": note_id}):
        return jsonify({"deleted": True})
    return jsonify({"error": "Note not found"}), 404


def _parse_key_points(summary):
    """Pull the KEY POINTS section out of an AI summary, if present."""
    for marker in ("KEY POINTS:", "Key Points:", "KEY POINTS"):
        if marker in summary:
            body = summary.split(marker, 1)[1]
            points = [
                line.lstrip(" -*0123456789.").strip()
                for line in body.strip().splitlines()
                if line.strip()
            ]
            main = summary.split(marker, 1)[0].strip()
            return main, [p for p in points if p][:8] or [main[:120]]
    return [line.lstrip(" -*").strip() for line in summary.splitlines() if line.strip()][:6]
