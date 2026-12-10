# Testing Log & Results

All results below are from actual executed commands on this machine (Windows 11 ARM, Python 3.12.10, Node v26.12.1) during development on **14 Nov 2026**. Nothing here is assumed - failures that were found and fixed are documented too.

## 1. Backend tests (Flask running on :5000)

| # | Test | Method | Result |
|---|---|---|---|
| 1 | App imports; all 21 routes registered | python -c import | PASS |
| 2 | `GET /api/health` returns status ok, provider "offline", db "local" | Invoke-RestMethod | PASS |
| 3 | `POST /api/chat` SQL question -> structured SQL explanation, `ai_mode=offline` | curl | PASS |
| 4 | `POST /api/chat` "study plan for Machine Learning" -> 7-day plan table, `ai_mode=offline` | curl | PASS |
| 5 | `POST /api/notes/summarize` (JSON text, OS notes) -> extractive summary + key points, `ai_mode=offline` | curl | PASS |
| 6 | TXT upload (`-F file=@test_notes.txt`) -> summary, title from filename | curl | PASS |
| 7 | PDF upload (`-F file=@test_notes.pdf`) -> pypdf extracted 310 words, summarized | curl | PASS |
| 8 | Unsupported file (.xyz) -> HTTP 400 "Unsupported file type" | curl | PASS |
| 9 | `POST /api/quiz/generate` topic=python count=4 -> 4 questions, answers valid | curl | PASS |
| 10 | `POST /api/quiz/:id/submit` answers [0,1,2,3] -> score 3/4, 75%, attempt stored | curl | PASS |
| 11 | `POST /api/quiz/generate` text=definitions -> 3 definition-based MCQs ("What does Thrashing refer to?") | curl | PASS |
| 12 | `POST /api/quiz/generate` invalid (count out of range / no topic) -> HTTP 400 with message | curl | PASS |
| 13 | `POST /api/planner/tasks` x2 -> created (201) | curl | PASS |
| 14 | `PATCH /api/planner/tasks/:id` status=completed -> updated, activity logged | curl | PASS |
| 15 | `GET /api/planner/tasks` -> both tasks with correct statuses | curl | PASS |
| 16 | `DELETE /api/planner/tasks/:id` -> `{"deleted":true}` | curl | PASS |
| 17 | `POST /api/planner/tasks` empty title -> HTTP 400 "title must be a non-empty string" | curl | PASS |
| 18 | `GET /api/dashboard` with real data -> demo=false, real stats (chats=2, notes=3, quizzes=3, attempts=1, tasks=1/1), weekly histogram counts today=12, recent activities listed | curl | PASS |
| 19 | `GET /api/analytics` with real data -> quiz score 75% chart data, planner status aggregation | curl | PASS |
| 20 | Concurrent requests (chat + notes in parallel) -> no file-lock race | curl (parallel) | PASS after fix |

### Bugs found and fixed during testing (honest record)

1. **Windows file-replace race (WinError 32):** concurrent writes to the JSON store crashed with `PermissionError`. Root cause: per-collection locks guarding one shared file. Fix: single process-wide `RLock` in `LocalCollection`. Re-tested concurrently - PASS.
2. **Offline fallback mis-routing:** a notes prompt containing the word "resources" was routed to the offline *chat* engine, returning a resources reply instead of a summary. Fix: split `ai_complete` (chat) from `ai_generate_text` (notes/quiz) so non-chat tasks use their own purpose-built offline engines. Re-tested - PASS.
3. **Submit endpoint crash on non-object JSON body:** a bare JSON array caused `AttributeError`. Fix: explicit object-shape check returning a helpful 400. Re-tested - PASS.
4. **Definition-order bug** in insights demo data (`_demo_time` used before definition) - caught at import, fixed.

## 2. Frontend tests

| # | Test | Result |
|---|---|---|
| 1 | `npm install` (173 packages) | PASS |
| 2 | Production build (`npm run build`) | PASS (2548 modules, dist/ generated) |
| 3 | All 8 pages + shared components transform through Vite (HTTP 200 for every module) | PASS |
| 4 | Dev server on :5173 serves index.html | PASS |
| 5 | Dev server `/api` proxy reaches Flask (`/api/health` -> ok, `/api/dashboard` -> real data) | PASS |
| 6 | Duplicate `PieChart` import bug in Analytics.jsx caught by build, fixed, rebuild PASS | PASS |

## 3. Configuration-dependent tests (NOT runnable on this machine - honest status)

These are implemented but require credentials this laptop does not have, so they were **not** executed here:

- Gemini/OpenAI AI generation paths (set `GEMINI_API_KEY` or `OPENAI_API_KEY` in `backend/.env`, restart, then `ai_mode` in responses changes from `offline` to the provider name).
- MongoDB persistence (set `MONGODB_URI`; `/api/health` will report `db.mode = "mongodb"`).
- Live browser interaction (clicking through pages in a real browser) - code compiles and modules serve correctly, but a human should click through all 8 pages before the faculty demo.

## 4. Suggested quick demo script for faculty

1. Start backend (`python app.py`) and frontend (`npm run dev`), open http://localhost:5173.
2. Dashboard: note the stats, then ask the Assistant "How do SQL joins work?" - return to Dashboard and watch the chat count and weekly chart update.
3. Upload the sample `backend/tests/test_notes.pdf` in the Summarizer - show summary + key points + history.
4. Generate a quiz on "Python", answer it, show the score screen with explanations.
5. Add 2-3 planner tasks, complete one, show the progress ring.
6. Show Analytics charts and the About page with team details.
