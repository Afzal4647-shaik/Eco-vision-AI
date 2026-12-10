# Project Overview

**Project:** AI-Powered Student Assistant
**Team:** Code Raiders &middot; Lead: Abhishek Trivedi (1DI24CA001)
**College:** ACET, Kamakshipura &middot; **B.Tech 5th Semester, 2026-27**

## 1. Purpose

Engineering students need one place where they can ask academic questions, condense their notes, practice with auto-generated quizzes, plan their study time and see how they are progressing. This project delivers exactly that as a single integrated web application.

## 2. Modules

1. **Agentic AI Student Assistant** - chat interface; answers academic questions, explains programming concepts (Python, Java, SQL, AI, ML, DSA, OS, Networks), builds study plans, suggests resources, and generates practice questions.
2. **Notes Summarizer** - TXT/PDF upload or pasted text; produces summaries (short/medium/detailed) plus key points; keeps history.
3. **Quiz Generator** - MCQs from a topic or your own material; in-app answering; instant scoring with per-question explanations; history and retakes.
4. **Study Planner** - tasks with subject, priority, due date, status (pending / in progress / completed); progress ring; filters.
5. **Dashboard & Analytics** - stats, weekly activity chart, recent activity, quick actions; deeper charts in Analytics (quiz scores, focus areas, planner status).

## 3. Design principles

- **Never-break operation:** AI and storage are both pluggable. Without configuration, purpose-built offline engines run locally and the data goes to a JSON file store; with configuration (API key / MongoDB URI) the same code paths use Gemini/OpenAI and MongoDB. The UI always labels which mode produced a result (`ai_mode` field, Settings page).
- **Honest data:** the dashboard shows clearly-labelled sample data only when the database is empty; the moment real usage data exists it switches to real numbers automatically.
- **Validation everywhere:** every endpoint validates input shape/size and returns helpful 400 messages.

## 4. User flow

```text
Student opens Dashboard
  -> asks the Assistant questions / requests a study plan
  -> uploads or pastes notes -> gets summary + key points
  -> generates a quiz -> takes it -> sees score + explanations
  -> adds planner tasks -> marks them complete
  -> Dashboard/Analytics reflect all of the above automatically
```

## 5. Deliverables

- Working frontend (8 pages, responsive, animated, forest-green theme).
- Working REST backend (16 endpoints, validated, modular).
- Documentation: README, architecture, testing log, this overview.
