"""Quiz routes - generation, listing, taking and scoring."""

from flask import Blueprint, jsonify, request

from models.schemas import validate_quiz, validate_status
from services import quiz_engine
from services.database import log_activity, store

quiz_bp = Blueprint("quiz", __name__, url_prefix="/api/quiz")


@quiz_bp.post("/generate")
def generate():
    payload = request.get_json(silent=True) or {}
    clean, error = validate_quiz(payload)
    if error:
        return jsonify({"error": error}), 400

    note = None
    try:
        questions = quiz_engine.generate_with_ai(
            clean["topic"], clean["text"], clean["count"], clean["difficulty"]
        )
        mode = ai_mode_label()
    except Exception as exc:  # noqa: BLE001 - fall back to offline engine
        print(f"[quiz] AI generation failed ({exc}); using offline engine")
        questions, note = quiz_engine.offline_generate(
            clean["topic"], clean["text"], clean["count"], clean["difficulty"]
        )
        mode = "offline"

    quiz_id = store.collection("quizzes").insert_one(
        {
            "topic": clean["topic"] or "Custom material",
            "difficulty": clean["difficulty"],
            "questions": questions,
        }
    )
    log_activity(store, "quiz", f"Generated a {len(questions)}-question quiz on {clean['topic'] or 'custom material'}")

    return jsonify(
        {
            "id": quiz_id,
            "topic": clean["topic"] or "Custom material",
            "questions": questions,
            "ai_mode": mode,
            "note": note,
        }
    )


def ai_mode_label():
    from services import ai_service

    return ai_service.get_provider()


@quiz_bp.get("/list")
def list_quizzes():
    docs = store.collection("quizzes").find(sort=[("created_at", -1)], limit=20)
    for d in docs:
        d["question_count"] = len(d.pop("questions", []))
    return jsonify({"quizzes": docs})


@quiz_bp.get("/<quiz_id>")
def get_quiz(quiz_id):
    doc = store.collection("quizzes").find_one({"_id": quiz_id})
    if not doc:
        return jsonify({"error": "Quiz not found"}), 404
    return jsonify({"quiz": doc})


@quiz_bp.post("/<quiz_id>/submit")
def submit(quiz_id):
    doc = store.collection("quizzes").find_one({"_id": quiz_id})
    if not doc:
        return jsonify({"error": "Quiz not found"}), 404

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": 'Body must be a JSON object like {"answers": [0, 1, 2]}'}), 400
    answers = payload.get("answers")
    if not isinstance(answers, list) or not all(isinstance(a, int) for a in answers):
        return jsonify({"error": "answers must be a list of integers"}), 400

    questions = doc["questions"]
    results, score = [], 0
    for i, q in enumerate(questions):
        chosen = answers[i] if i < len(answers) else -1
        correct = chosen == q["answer"]
        score += correct
        results.append(
            {
                "index": i,
                "question": q["question"],
                "chosen": chosen,
                "answer": q["answer"],
                "correct": correct,
                "explanation": q.get("explanation", ""),
                "options": q["options"],
            }
        )

    total = len(questions)
    store.collection("quiz_attempts").insert_one(
        {
            "quiz_id": quiz_id,
            "topic": doc["topic"],
            "score": score,
            "total": total,
            "percentage": round(score / total * 100) if total else 0,
        }
    )
    log_activity(store, "quiz_attempt", f"Completed quiz on {doc['topic']}: scored {score}/{total}")

    return jsonify(
        {
            "score": score,
            "total": total,
            "percentage": round(score / total * 100) if total else 0,
            "results": results,
        }
    )


@quiz_bp.delete("/<quiz_id>")
def delete_quiz(quiz_id):
    if store.collection("quizzes").delete_one({"_id": quiz_id}):
        store.collection("quiz_attempts").delete_many({"quiz_id": quiz_id})
        return jsonify({"deleted": True})
    return jsonify({"error": "Quiz not found"}), 404


@quiz_bp.patch("/attempt/<attempt_id>")
def rename_attempt(attempt_id):  # reserved for future use; validates shape
    status, error = validate_status(request.get_json(silent=True) or {}, ())
    if error:
        return jsonify({"error": error}), 400
    return jsonify({"ok": True})
