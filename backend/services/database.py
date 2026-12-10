"""
Database layer.

- If MONGODB_URI is set and reachable -> MongoDB mode.
- Otherwise -> automatic LOCAL fallback: a JSON file store
  (backend/data/local_store.json) that mimics the small subset of
  pymongo's API used by this project, so the whole app works with
  zero external services.

Both backends expose the same interface, so routes never care which
one is active.
"""

import json
import os
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path


def utcnow_iso():
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Local JSON fallback (pymongo-like subset)
# ---------------------------------------------------------------------------

class LocalCollection:
    """A single collection persisted in a JSON file.

    Supports the operations the routes actually use:
      insert_one, find, find_one, update_one ($set), delete_one,
      count_documents, delete_many.
    Filters are simple top-level equality matches (plus _id), which is
    all this project needs.
    """

    # One process-wide lock for ALL collections: every collection shares
    # the same JSON file, so per-collection locks would not be safe
    # (discovered via WinError 32 file-replace races on Windows).
    _global_lock = threading.RLock()

    def __init__(self, name: str, store_path: Path):
        self.name = name
        self._path = store_path

    # -- persistence --------------------------------------------------------
    def _load_all(self):
        if not self._path.exists():
            return {}
        try:
            with open(self._path, "r", encoding="utf-8") as fh:
                return json.load(fh)
        except (json.JSONDecodeError, OSError):
            # Corrupt/locked file: keep a backup rather than crash.
            backup = self._path.with_suffix(".corrupt.json")
            try:
                self._path.replace(backup)
            except OSError:
                pass
            return {}

    def _save_all(self, data):
        self._path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self._path.with_suffix(".tmp")
        with open(tmp, "w", encoding="utf-8") as fh:
            json.dump(data, fh, indent=2, ensure_ascii=False)
        tmp.replace(self._path)

    # -- helpers ------------------------------------------------------------
    @staticmethod
    def _matches(doc, flt):
        for key, value in (flt or {}).items():
            if doc.get(key) != value:
                return False
        return True

    @staticmethod
    def _sort_key(sort):
        """sort is a list of (field, direction) tuples."""
        def keyfn(doc):
            return tuple(
                (1 if str(doc.get(f, "")) else -1) * 0 + (
                    doc.get(f) if direction >= 0 else _neg(doc.get(f))
                )
                for f, direction in (sort or [])
            )
        return keyfn

    # -- pymongo-like API ----------------------------------------------------
    def insert_one(self, doc):
        with LocalCollection._global_lock:
            data = self._load_all()
            docs = data.setdefault(self.name, [])
            doc = dict(doc)
            doc.setdefault("_id", uuid.uuid4().hex)
            doc.setdefault("created_at", utcnow_iso())
            docs.append(doc)
            self._save_all(data)
        return doc["_id"]

    def find(self, flt=None, sort=None, limit=0):
        with LocalCollection._global_lock:
            data = self._load_all()
            docs = [d for d in data.get(self.name, []) if self._matches(d, flt)]
        if sort:
            for field, direction in reversed(sort):
                docs.sort(
                    key=lambda d: d.get(field, ""),
                    reverse=(direction < 0),
                )
        if limit:
            docs = docs[:limit]
        return docs

    def find_one(self, flt=None):
        docs = self.find(flt, limit=1)
        return docs[0] if docs else None

    def update_one(self, flt, update):
        with LocalCollection._global_lock:
            data = self._load_all()
            docs = data.get(self.name, [])
            for doc in docs:
                if self._matches(doc, flt):
                    doc.update(update.get("$set", {}))
                    doc["updated_at"] = utcnow_iso()
                    self._save_all(data)
                    return True
        return False

    def delete_one(self, flt):
        with LocalCollection._global_lock:
            data = self._load_all()
            docs = data.get(self.name, [])
            for i, doc in enumerate(docs):
                if self._matches(doc, flt):
                    del docs[i]
                    self._save_all(data)
                    return True
        return False

    def delete_many(self, flt=None):
        with LocalCollection._global_lock:
            data = self._load_all()
            docs = data.get(self.name, [])
            keep = [d for d in docs if not self._matches(d, flt)]
            removed = len(docs) - len(keep)
            if removed:
                data[self.name] = keep
                self._save_all(data)
        return removed

    def count_documents(self, flt=None):
        return len(self.find(flt))


def _neg(value):
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return -value
    return value


# ---------------------------------------------------------------------------
# MongoDB adapter (same interface, delegates to pymongo)
# ---------------------------------------------------------------------------

class MongoCollection:
    def __init__(self, collection):
        self._col = collection

    def insert_one(self, doc):
        doc = dict(doc)
        doc.setdefault("created_at", utcnow_iso())
        result = self._col.insert_one(doc)
        doc["_id"] = str(result.inserted_id)
        return doc["_id"]

    def find(self, flt=None, sort=None, limit=0):
        cursor = self._col.find(flt or {})
        if sort:
            cursor = cursor.sort(sort)
        if limit:
            cursor = cursor.limit(limit)
        docs = []
        for d in cursor:
            d["_id"] = str(d["_id"])
            docs.append(d)
        return docs

    def find_one(self, flt=None):
        d = self._col.find_one(flt or {})
        if d:
            d["_id"] = str(d["_id"])
        return d

    def update_one(self, flt, update):
        self._col.update_one(flt, update)
        return True

    def delete_one(self, flt):
        self._col.delete_one(flt)
        return True

    def delete_many(self, flt=None):
        self._col.delete_many(flt or {})
        return True

    def count_documents(self, flt=None):
        return self._col.count_documents(flt or {})


# ---------------------------------------------------------------------------
# Store facade
# ---------------------------------------------------------------------------

COLLECTIONS = ("chats", "notes", "quizzes", "quiz_attempts", "tasks", "activities")


class DataStore:
    def __init__(self):
        self.mode = "local"
        self._mongo = None
        uri = os.getenv("MONGODB_URI", "").strip()
        db_name = os.getenv("MONGODB_DB", "student_assistant").strip() or "student_assistant"
        if uri:
            try:
                from pymongo import MongoClient

                client = MongoClient(uri, serverSelectionTimeoutMS=4000)
                client.admin.command("ping")
                self._mongo = client[db_name]
                self.mode = "mongodb"
                print(f"[db] Connected to MongoDB ({db_name})")
            except Exception as exc:  # noqa: BLE001 - must never crash the app
                print(
                    f"[db] WARNING: could not connect to MongoDB ({exc}). "
                    "Falling back to local JSON store at backend/data/local_store.json"
                )
        if self._mongo is None:
            self._file = Path(__file__).resolve().parent.parent / "data" / "local_store.json"
            print(f"[db] Using local JSON store: {self._file}")

    def collection(self, name: str):
        if name not in COLLECTIONS:
            raise ValueError(f"Unknown collection: {name}")
        if self._mongo is not None:
            return MongoCollection(self._mongo[name])
        return LocalCollection(name, self._file)

    def describe(self):
        if self.mode == "mongodb":
            return {"mode": "mongodb", "detail": "Connected to MongoDB"}
        return {
            "mode": "local",
            "detail": "Local JSON store (backend/data/local_store.json) — set MONGODB_URI in backend/.env to use MongoDB",
        }


# Singleton used by every route.
store = DataStore()


def log_activity(store_ref, activity_type: str, title: str, meta: dict = None):
    """Record a user action so the dashboard/analytics pages have real data."""
    store_ref.collection("activities").insert_one(
        {
            "type": activity_type,
            "title": title,
            "meta": meta or {},
            "timestamp": utcnow_iso(),
        }
    )
