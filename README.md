# AI-Powered Student Assistant

**B.Tech 5th Semester Mini Project (2026-27)**
College: **ACET, Kamakshipura** &middot; Team: **Code Raiders** &middot; Team lead: **Abhishek Trivedi (1DI24CA001)**

An integrated web application that gives engineering students an **agentic AI study assistant**, **notes summarization**, **automatic quiz generation**, a **study planner** and a **dashboard with analytics** - in one professional interface.

---

## 1. Problem statement

Students deal with unorganized notes, scattered revision material and no clear picture of their preparation. This project combines AI-powered help, automatic summarization, practice quizzes and progress tracking into a single application so students can study, practice and measure progress in one place.

## 2. Objectives

- Build one integrated full-stack web app (React + Flask + REST API).
- Provide an agentic AI assistant for academic Q&A, study plans and practice questions.
- Summarize study notes (TXT/PDF) automatically.
- Generate multiple-choice quizzes from a topic or pasted material with instant scoring.
- Track tasks in a study planner and visualize all activity in dashboards/analytics.
- Keep all user data persisted (MongoDB, with a documented local fallback).
- Work **out of the box with no API keys** (built-in offline engines), and upgrade to full AI when keys are configured.

## 3. Features

| Module | What it does |
|---|---|
| **Dashboard** | Usage stats, weekly activity chart, recent activity, quick-access buttons. Shows clearly-labelled sample data until real usage data exists. |
| **AI Student Assistant** | Chat interface for academic questions, concept explanations (Python, Java, SQL, AI, ML, DSA, OS, Networks), study plans, resources, practice questions. |
| **Notes Summarizer** | TXT/PDF upload or paste text; short/medium/detailed summaries with key points; history, copy, download. |
| **Quiz Generator** | MCQs from a topic or your own text (2-10 questions, easy/medium/hard), in-app taking, instant scoring with explanations, past-quiz history. |
| **Study Planner** | Full task CRUD with subject, priority, due date and status; filters and a progress ring. |
| **Analytics** | Weekly activity line chart, quiz performance, study focus areas (pie), planner status. |
| **About Project** | Project problem statement, objectives, team details, tech stack. |
| **Settings** | Live backend health (AI provider, DB mode), test-connection button, configuration guide. |

### Offline-first design (important)

Every AI feature runs **without any API key**:

- **Assistant** -> rule-based intent/topic engine (structured curriculum answers).
- **Summarizer** -> extractive word-frequency summarizer.
- **Quiz** -> built-in CS question bank + MCQ generator from your pasted definitions.

Results are clearly labelled "Offline engine" in the UI. Add an API key and the same endpoints switch to full AI generation automatically.

## 4. Technologies used

- **Frontend:** React.js, Vite, Tailwind CSS, JavaScript, Lucide React (icons), Recharts (charts), Framer Motion (animations)
- **Backend:** Python 3, Flask, REST API, Flask-CORS, python-dotenv, pypdf
- **Database:** MongoDB (pymongo) - **automatic fallback:** local JSON file store when MongoDB is not configured
- **AI providers:** Google Gemini API, or any OpenAI-compatible endpoint (OpenAI / Groq / OpenRouter / local Ollama), or the built-in offline engine

## 5. System architecture

```text
+---------------------------------------------------------------------+
|                          BROWSER (User)                             |
|              React SPA - Tailwind + Recharts + Framer Motion        |
+---------------------------------|-----------------------------------+
                                  |  REST (JSON) via /api (Vite proxy)
+---------------------------------v-----------------------------------+
|                       FLASK BACKEND (Python)                        |
|  routes/         chat.py | notes.py | quiz.py | planner.py          |
|                  insights.py (dashboard + analytics + health)       |
|  services/       ai_service.py (Gemini / OpenAI-compatible)         |
|                  chat_engine.py  (offline assistant)                |
|                  notes_engine.py (extract + offline summarize)      |
|                  quiz_engine.py  (offline quiz generation)          |
|                  database.py     (storage facade)                   |
|  models/         schemas.py (request validation)                    |
+-----------+-----------------------------+---------------------------+
            |                             |
            v                             v
+---------------------+      +-----------------------------------+
| AI PROVIDER         |      | DATA STORE                        |
| Gemini / OpenAI-com |      | MongoDB (if MONGODB_URI works)    |
| (optional)          |      | OR local JSON file (automatic)    |
+---------------------+      +-----------------------------------+
```

The backend tries the configured AI provider first; on any failure (or when no key is set) it transparently falls back to the offline engines. The same pattern applies to storage: MongoDB when configured, otherwise the local JSON store. **Features never break due to missing configuration** - they just run in labelled offline mode.

## 6. Folder structure

```text
AI-Student-Assistant/
├── frontend/                  # React + Vite app
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js         # /api proxy -> Flask :5000
│   ├── tailwind.config.js     # forest-green theme
│   ├── postcss.config.js
│   ├── scripts/
│   │   └── rollup-wasm-hook.mjs   # Smart App Control workaround (see README 8)
│   └── src/
│       ├── App.jsx            # router
│       ├── main.jsx
│       ├── style.css
│       ├── components/        # Layout, Toast, Markdown, ui
│       ├── pages/             # Dashboard, Assistant, Summarizer, QuizGenerator,
│       │                      # Planner, Analytics, About, Settings
│       └── services/api.js    # REST client
├── backend/
│   ├── app.py                 # Flask entry point (all blueprints registered)
│   ├── requirements.txt
│   ├── .env.example           # copy to .env and fill what you have
│   ├── routes/                # chat, notes, quiz, planner, insights
│   ├── services/              # ai_service, chat_engine, notes_engine,
│   │                          # quiz_engine, database
│   ├── models/                # schemas.py (input validation)
│   └── data/                  # local_store.json (auto-created fallback DB)
├── docs/
│   ├── project-overview.md
│   ├── architecture.md        # detailed architecture + diagram
│   └── testing.md             # test log and results
├── README.md
└── .gitignore
```

## 7. Installation & running

### Prerequisites

- Python 3.10+ (`python --version`)
- Node.js 18+ (`node --version`)
- MongoDB **optional** (see step 4)

### Step 1 - Backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

The API starts on **http://localhost:5000** (check http://localhost:5000/api/health).

### Step 2 - Frontend

```bash
cd ../frontend
npm install
npm run dev
```

Open **http://localhost:5173** - the Vite dev server proxies `/api` to Flask automatically.

### Step 3 - Production build

```bash
cd frontend
npm run build
npm run preview     # serves dist/ on port 4173 with /api proxy
```

Deploying the frontend to Render/Vercel/Netlify: `frontend/.npmrc` sets
`include=dev` because hosting providers export `NODE_ENV=production`, which
otherwise makes npm skip devDependencies - and Vite itself is a devDependency,
so the build would fail with `Cannot find module .../node_modules/vite/bin/vite.js`.
If a provider ignores `.npmrc`, set the install command explicitly to
`npm install --include=dev` (or the env var `NPM_CONFIG_PRODUCTION=false`).
Production API URL comes from `frontend/.env.production` (`VITE_API_BASE_URL`).

### Step 4 - Environment variables (optional)

```bash
cd backend
copy .env.example .env   # Windows  (use `cp` on Linux/macOS)
```

Then edit `backend/.env`:

| Variable | Purpose | Needed? |
|---|---|---|
| `MONGODB_URI` | e.g. `mongodb://localhost:27017` or an Atlas SRV string. Without it the app uses `backend/data/local_store.json`. | No |
| `MONGODB_DB` | Database name (default `student_assistant`) | No |
| `GEMINI_API_KEY` | Free from https://aistudio.google.com/app/apikey | No |
| `GEMINI_MODEL` | Default `gemini-2.0-flash` | No |
| `OPENAI_API_KEY` + `OPENAI_BASE_URL` + `OPENAI_MODEL` | Any OpenAI-compatible API (OpenAI, Groq, OpenRouter, local Ollama at `http://localhost:11434/v1`) | No |
| `FLASK_PORT` / `FLASK_DEBUG` | Server port / debug flag | No |

**Priority:** Gemini > OpenAI-compatible > offline engine. Secrets live only in backend environment variables - nothing is exposed in frontend code.

## 8. Note about this laptop (Smart App Control)

This machine runs Windows **Smart App Control in enforcement mode**, which blocks Rollup's unsigned native binary (`rollup.win32-arm64-msvc.node`). That is why `frontend/scripts/rollup-wasm-hook.mjs` redirects Rollup to the official pure-WASM build (`@rollup/wasm-node`) for every npm script (`dev`, `build`, `preview`). This is a supported Rollup build and works identically on normal machines. On a machine without such a policy you could use plain `vite`/`vite build` commands; with these scripts both cases work.

## 9. API documentation

Base URL: `http://localhost:5000/api` - all requests/responses are JSON.

| Method | Endpoint | Body / Params | Response (abbreviated) |
|---|---|---|---|
| GET | `/health` | - | `{status, version, ai:{provider,configured}, db:{mode}}` |
| GET | `/chat/suggestions` | - | `{suggestions:[...]}` |
| POST | `/chat` | `{message, history?[]}` | `{id, reply, ai_mode, elapsed_ms}` |
| POST | `/notes/summarize` | JSON `{text, length, title}` **or** multipart `file` (+`length`) | `{id, title, summary, key_points[], word_count, ai_mode}` |
| GET | `/notes/history` | - | `{notes:[...]}` |
| GET | `/notes/:id` | - | `{note:{...}}` |
| DELETE | `/notes/:id` | - | `{deleted:true}` |
| POST | `/quiz/generate` | `{topic?/text?, count 2-10, difficulty}` | `{id, topic, questions[{question,options[4],answer,explanation}], ai_mode}` |
| GET | `/quiz/list` | - | `{quizzes:[...]}` |
| POST | `/quiz/:id/submit` | `{answers:[int,...]}` | `{score, total, percentage, results[]}` |
| DELETE | `/quiz/:id` | - | `{deleted:true}` |
| GET | `/planner/tasks` | - | `{tasks:[...]}` |
| POST | `/planner/tasks` | `{title, subject?, priority?, dueDate?}` | `{id, ...task}` (201) |
| PATCH | `/planner/tasks/:id` | `{status}` / `{title}` | `{task:{...}}` |
| DELETE | `/planner/tasks/:id` | - | `{deleted:true}` |
| GET | `/dashboard` | - | `{demo, stats, weekly[], recent[], planner, ai, db}` |
| GET | `/analytics` | - | `{demo, weekly[], quiz_scores[], subject_breakdown[], planner}` |

Errors: `400` invalid input (with `{error}` message), `404` not found, `413` upload too large, `500` server error. `ai_mode` in responses is `gemini`, `openai` or `offline` so the UI can label output honestly.

## 10. Screenshots

Run the app and capture:

1. `Dashboard` - stats cards, weekly chart, quick actions
2. `AI Student Assistant` - a chat conversation
3. `Notes Summarizer` - an uploaded PDF summarized
4. `Quiz Generator` - a generated quiz with the score screen
5. `Study Planner` - tasks and the progress ring
6. `Analytics` - charts
7. `About` / `Settings` pages

*(Add PNG files here in a `docs/screenshots/` folder, e.g. `![Dashboard](docs/screenshots/dashboard.png)`)*

## 11. Testing

See **docs/testing.md** for the full log of what was executed on this machine and what passed. Summary:

- All 16 API endpoints exercised with real requests (valid + invalid payloads).
- TXT upload, PDF upload (real generated PDF parsed by pypdf), unsupported file rejection.
- Quiz generation (topic bank + text-based definition MCQs), scoring, validation errors.
- Planner full CRUD.
- Frontend production build passes; all 8 pages compile; dev-server API proxy verified.

## 12. Future enhancements

- User accounts with JWT login (multi-student support).
- Spaced-repetition flashcards generated from notes.
- Pomodoro timer + streaks in the planner.
- Voice input for the assistant (Web Speech API).
- Export planner/analytics as PDF report.
- Streaming AI responses (SSE) for a live typing effect.
- Cloud deployment (Render/Railway + Vercel) with Atlas MongoDB.
