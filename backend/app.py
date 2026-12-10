"""
AI-Powered Student Assistant - Flask REST API.

Run (from the backend folder):
    python app.py                # development server
    python -m waitress app:app   # production (Windows-friendly)
"""

import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify

# Load backend/.env regardless of the working directory. In production the app
# is often started by a process manager from another folder, where a plain
# load_dotenv() would silently miss the file.
load_dotenv(Path(__file__).resolve().parent / ".env")

from flask_cors import CORS  # noqa: E402

from routes.chat import chat_bp  # noqa: E402
from routes.insights import insights_bp  # noqa: E402
from routes.notes import notes_bp  # noqa: E402
from routes.planner import planner_bp  # noqa: E402
from routes.quiz import quiz_bp  # noqa: E402


def create_app():
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024  # 12 MB uploads
    # CORS_ORIGINS accepts a comma-separated list of allowed frontend origins.
    # Defaults to "*" so development keeps working; set it in production.
    cors_origins = os.getenv("CORS_ORIGINS", "*").strip() or "*"
    origins = (
        "*"
        if cors_origins == "*"
        else [origin.strip() for origin in cors_origins.split(",") if origin.strip()]
    )
    CORS(app, resources={r"/api/*": {"origins": origins}})

    app.register_blueprint(chat_bp)
    app.register_blueprint(notes_bp)
    app.register_blueprint(quiz_bp)
    app.register_blueprint(planner_bp)
    app.register_blueprint(insights_bp)

    @app.get("/")
    def index():
        return jsonify(
            {
                "service": "AI-Powered Student Assistant API",
                "docs": "/api/health",
                "endpoints": [
                    "GET  /api/health",
                    "POST /api/chat",
                    "GET  /api/chat/suggestions",
                    "POST /api/notes/summarize",
                    "GET  /api/notes/history",
                    "POST /api/quiz/generate",
                    "GET  /api/quiz/list",
                    "POST /api/quiz/<id>/submit",
                    "GET  /api/planner/tasks",
                    "POST /api/planner/tasks",
                    "GET  /api/dashboard",
                    "GET  /api/analytics",
                ],
            }
        )

    @app.errorhandler(404)
    def not_found(_):
        return jsonify({"error": "Endpoint not found"}), 404

    @app.errorhandler(500)
    def server_error(_):
        return jsonify({"error": "Internal server error"}), 500

    @app.errorhandler(413)
    def too_large(_):
        return jsonify({"error": "Upload too large (max 12 MB)"}), 413

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "true").lower() == "true"
    print(f"\nAI-Powered Student Assistant API -> http://localhost:{port}\n")
    app.run(host="0.0.0.0", port=port, debug=debug)
