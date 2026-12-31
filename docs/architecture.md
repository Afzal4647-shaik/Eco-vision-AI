# System Architecture

## 1. High-level diagram

```text
                        +-------------------------------+
                        |           BROWSER             |
                        |  React 18 SPA (Vite build)    |
                        |  - Tailwind forest theme      |
                        |  - Recharts, Framer Motion    |
                        |  - Lucide icons               |
                        +---------------+---------------+
                                        | HTTP /api/*  (Vite dev proxy
                                        |  or preview server)
                        +---------------v---------------+
                        |      FLASK APP (app.py)       |
                        |  CORS enabled, 12 MB limit    |
                        +---------------+---------------+
          +-------------------+---------+----------+-------------------+
          |                   |         |          |                   |
  +-------v------+    +-------v------+  +v---------+ +v-----------+
  | chat.py      |    | notes.py     |  | quiz.py  | | planner.py | ... insights.py
  | /api/chat    |    | /api/notes   |  | /api/quiz| | /api/planner| /api/dashboard
  +-------+------+    +-------+------+  +----+-----+ +-----+------+ /api/analytics
          |                   |              |             |        /api/health
          +----------+--------+------+-------+-------------+
                     |               |
          +----------v----------+  +v---------------------------+
          |  ai_service.py      |  | database.py (DataStore)    |
          |  provider select:   |  | MongoDB (pymongo)          |
          |  Gemini API  ---->  |  |   OR                       |
          |  OpenAI-compat ---> |  | Local JSON store           |
          |  offline fallback   |  | backend/data/local_store.json|
          +----------+----------+  +----------------------------+
                     |
     +---------------+----------------+
     |               |                |
+----v----+    +-----v------+   +-----v--------+
|chat_eng.|    |notes_eng.  |   |quiz_eng.     |
|intent + |    |pypdf/TXT + |   |CS question   |
|topic     |    |extractive  |   |bank + text   |
|answers   |    |summarizer  |   |definition MCQ|
+----------+    +------------+   +--------------+
```

## 2. Key components

### 2.1 Frontend (`frontend/`)

- `App.jsx` - React Router with 8 routes nested in a shared `Layout` (persistent forest-green sidebar, top bar with live AI/DB status chips, toast overlay).
- `services/api.js` - single REST client; all pages go through it. `VITE_API_BASE_URL` env var can point the SPA at a remote backend.
- `components/` - `Layout` (sidebar + header), `Toast` (global success/error notifications), `Markdown` (dependency-free renderer for AI replies: bold, inline code, code blocks, bullets), `ui` (PageHeader, Card, Spinner, badges, empty states, fade-ins).
- `pages/` - Dashboard, Assistant, Summarizer, QuizGenerator, Planner, Analytics, About, Settings.

### 2.2 Backend (`backend/`)

| Layer | File | Responsibility |
|---|---|---|
| Entry | `app.py` | App factory, blueprint registration, CORS, error handlers (404/413/500) |
| Routes | `routes/chat.py` | POST /api/chat (+suggestions); logs each Q&A |
| | `routes/notes.py` | TXT/PDF extraction, summarize (JSON or multipart), history/get/delete |
| | `routes/quiz.py` | generate/list/get/submit/delete; scoring stored as attempts |
| | `routes/planner.py` | Task CRUD with status validation |
| | `routes/insights.py` | /dashboard + /analytics aggregation, /health |
| Services | `ai_service.py` | Provider selection: Gemini -> OpenAI-compatible -> offline; `ai_complete` (chat) vs `ai_generate_text` (notes/quiz, raises `AIOfflineError` so tasks never mis-route to the chat engine) |
| | `chat_engine.py` | Offline assistant: intent detection (study plan / questions / resources / summarize) + topic library with curriculum answers |
| | `notes_engine.py` | pypdf TXT/PDF extraction; extractive summarizer (word-frequency sentence scoring, key terms) |
| | `quiz_engine.py` | AI path with strict JSON parsing/validation; offline path: built-in CS bank + definition-sentence MCQ builder with distractors |
| | `database.py` | `DataStore` facade: MongoDB if `MONGODB_URI` connects, else `LocalCollection` (thread-safe JSON file store implementing the same tiny API) |
| Models | `models/schemas.py` | Per-request validators (chat/notes/quiz/task) returning `(clean, error)` |

### 2.3 Data model (collections/documents)

| Collection | Document fields |
|---|---|
| `chats` | message, reply, mode, elapsed_ms, created_at |
| `notes` | title, length, summary, key_points[], word_count, mode, created_at |
| `quizzes` | topic, difficulty, questions[{question, options[], answer, explanation}], created_at |
| `quiz_attempts` | quiz_id, topic, score, total, percentage, created_at |
| `tasks` | title, subject, priority, dueDate, status, created_at |
| `activities` | type (chat/note/quiz/quiz_attempt/planner), title, meta, timestamp |

## 3. Fallback flow (why nothing breaks)

```text
AI request -> provider configured?
   |-- yes --> call provider --> success? --> return (label: provider)
   |                \--> failure --> offline engine --> (label: offline)
   \-- no  --> offline engine --> (label: offline)

Storage request -> MONGODB_URI set and ping OK? --> MongoDB
                  \--> LocalCollection JSON file (thread-safe)
```

The `demo` flag on `/dashboard` and `/analytics` is `true` only when every collection is empty; then clearly-labelled sample values are returned instead of pretending empty states are real usage.

## 4. Security notes

- API keys and DB credentials only in `backend/.env` (git-ignored); `.env.example` documents them.
- No secrets in the frontend bundle; the SPA talks only to `/api`.
- Uploads capped (10 MB per file, 12 MB request) and type-checked (txt/md/pdf only).
- All DB access goes through the validated routes - no user-supplied field names are interpolated into queries (no injection surface for this read/insert/update-by-id pattern).
