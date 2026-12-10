"""Planner routes - study task CRUD with progress tracking."""

from flask import Blueprint, jsonify, request

from models.schemas import validate_status, validate_task
from services.database import log_activity, store

planner_bp = Blueprint("planner", __name__, url_prefix="/api/planner")

STATUSES = ("pending", "in_progress", "completed")


@planner_bp.get("/tasks")
def list_tasks():
    tasks = store.collection("tasks").find(sort=[("created_at", -1)], limit=100)
    return jsonify({"tasks": tasks})


@planner_bp.post("/tasks")
def create_task():
    payload = request.get_json(silent=True) or {}
    clean, error = validate_task(payload)
    if error:
        return jsonify({"error": error}), 400
    clean["status"] = "pending"
    task_id = store.collection("tasks").insert_one(clean)
    log_activity(store, "planner", f"Added task: {clean['title']}")
    return jsonify({"id": task_id, **clean}), 201


@planner_bp.patch("/tasks/<task_id>")
def update_task(task_id):
    doc = store.collection("tasks").find_one({"_id": task_id})
    if not doc:
        return jsonify({"error": "Task not found"}), 404
    payload = request.get_json(silent=True) or {}
    if "status" in payload:
        status, error = validate_status(payload, STATUSES)
        if error:
            return jsonify({"error": error}), 400
        store.collection("tasks").update_one({"_id": task_id}, {"$set": {"status": status}})
        if status == "completed":
            log_activity(store, "planner", f"Completed task: {doc['title']}")
    if "title" in payload:
        clean, error = validate_task({"title": payload["title"]})
        if error:
            return jsonify({"error": error}), 400
        store.collection("tasks").update_one({"_id": task_id}, {"$set": {"title": clean["title"]}})
    updated = store.collection("tasks").find_one({"_id": task_id})
    return jsonify({"task": updated})


@planner_bp.delete("/tasks/<task_id>")
def delete_task(task_id):
    if store.collection("tasks").delete_one({"_id": task_id}):
        return jsonify({"deleted": True})
    return jsonify({"error": "Task not found"}), 404
