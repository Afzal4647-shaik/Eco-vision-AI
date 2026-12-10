"""Dashboard + analytics routes - aggregate real stored data.

If the store is empty (fresh install), the responses include a
`demo: true` flag and clearly-labelled sample values so the dashboard
still looks complete without pretending those are real user numbers.
"""

from collections import Counter
from datetime import datetime, timedelta, timezone

from flask import Blueprint, jsonify

from services import ai_service
from services.database import store

insights_bp = Blueprint("insights", __name__, url_prefix="/api")

def _demo_time(days_ago):
    return (datetime.now(timezone.utc) - timedelta(days=days_ago)).isoformat()


# Clearly-labelled sample data used only when the database is empty.
DEMO = {
    "weekly": [2, 4, 3, 6, 5, 8, 4],
    "subject_breakdown": [
        {"name": "Python", "value": 6},
        {"name": "SQL", "value": 4},
        {"name": "Machine Learning", "value": 3},
        {"name": "DSA", "value": 2},
    ],
    "recent": [
        {"type": "chat", "title": "Asked about SQL joins", "timestamp": _demo_time(0)},
        {"type": "note", "title": "Summarized: OS Unit 3 notes", "timestamp": _demo_time(1)},
        {"type": "quiz", "title": "Generated a quiz on Python", "timestamp": _demo_time(2)},
        {"type": "quiz_attempt", "title": "Scored 4/5 on Python quiz", "timestamp": _demo_time(3)},
        {"type": "planner", "title": "Added task: Revise DBMS Unit 2", "timestamp": _demo_time(4)},
    ],
    "quiz_scores": [
        {"name": "Quiz 1", "percentage": 60},
        {"name": "Quiz 2", "percentage": 80},
        {"name": "Quiz 3", "percentage": 100},
    ],
}


def _last7_labels():
    today = datetime.now(timezone.utc).date()
    labels, keys = [], []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        labels.append(day.strftime("%a"))
        keys.append(day.isoformat())
    return labels, keys


def _empty_weekly():
    labels, keys = _last7_labels()
    return [{"name": label, "value": 0, "key": key} for label, key in zip(labels, keys)]


def _has_any_data():
    collections = ("chats", "notes", "quizzes", "tasks")
    return any(store.collection(c).count_documents({}) > 0 for c in collections)


@insights_bp.get("/dashboard")
def dashboard():
    chats = store.collection("chats").count_documents({})
    notes = store.collection("notes").count_documents({})
    quizzes = store.collection("quizzes").count_documents({})
    attempts = store.collection("quiz_attempts").find()
    tasks = store.collection("tasks").find()

    completed = sum(1 for t in tasks if t.get("status") == "completed")
    in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    pending = len(tasks) - completed - in_progress
    avg_score = (
        round(sum(a["percentage"] for a in attempts) / len(attempts))
        if attempts
        else None
    )

    demo = not _has_any_data()
    if demo:
        stats = {
            "chats": 12, "notes": 5, "quizzes": 6, "quiz_attempts": 4,
            "tasks_total": 9, "tasks_completed": 5, "avg_quiz_score": 76,
        }
        weekly = [{"name": label, "value": value} for label, value in zip(_last7_labels()[0], DEMO["weekly"])]
        recent = DEMO["recent"]
    else:
        stats = {
            "chats": chats, "notes": notes, "quizzes": quizzes,
            "quiz_attempts": len(attempts), "tasks_total": len(tasks),
            "tasks_completed": completed, "avg_quiz_score": avg_score,
        }
        weekly = _real_weekly()
        recent = store.collection("activities").find(sort=[("timestamp", -1)], limit=8)

    return jsonify(
        {
            "demo": demo,
            "stats": stats,
            "weekly": weekly,
            "recent": recent,
            "planner": {"completed": completed, "in_progress": in_progress, "pending": pending, "total": len(tasks)},
            "ai": ai_service.provider_status(),
            "db": store.describe(),
        }
    )


def _real_weekly():
    buckets = _empty_weekly()
    key_index = {b["key"]: i for i, b in enumerate(buckets)}
    for activity in store.collection("activities").find():
        timestamp = activity.get("timestamp", "")
        day = timestamp[:10]
        if day in key_index:
            buckets[key_index[day]]["value"] += 1
    for b in buckets:
        b.pop("key", None)
    return buckets


@insights_bp.get("/analytics")
def analytics():
    demo = not _has_any_data()
    attempts = store.collection("quiz_attempts").find(sort=[("created_at", 1)])
    tasks = store.collection("tasks").find()
    subjects = Counter()

    if demo:
        quiz_scores = DEMO["quiz_scores"]
        subject_breakdown = DEMO["subject_breakdown"]
        weekly = [{"name": label, "value": value} for label, value in zip(_last7_labels()[0], DEMO["weekly"])]
        planner_stats = {"pending": 3, "in_progress": 1, "completed": 5}
    else:
        quiz_scores = [
            {"name": f"Quiz {i + 1}", "percentage": a["percentage"], "topic": a["topic"]}
            for i, a in enumerate(attempts)
        ]
        for note in store.collection("notes").find():
            subjects[note["title"][:30]] += 1
        for quiz in store.collection("quizzes").find():
            subjects[quiz["topic"][:30]] += 1
        for task in tasks:
            subjects[task["subject"]] += 1
        subject_breakdown = [{"name": name, "value": value} for name, value in subjects.most_common(6)]
        weekly = _real_weekly()
        planner_stats = {
            "pending": sum(1 for t in tasks if t["status"] == "pending"),
            "in_progress": sum(1 for t in tasks if t["status"] == "in_progress"),
            "completed": sum(1 for t in tasks if t["status"] == "completed"),
        }

    return jsonify(
        {
            "demo": demo,
            "weekly": weekly,
            "quiz_scores": quiz_scores,
            "subject_breakdown": subject_breakdown,
            "planner": planner_stats,
        }
    )


@insights_bp.get("/health")
def health():
    return jsonify(
        {
            "status": "ok",
            "service": "AI-Powered Student Assistant API",
            "version": "1.0.0",
            "ai": ai_service.provider_status(),
            "db": store.describe(),
        }
    )
