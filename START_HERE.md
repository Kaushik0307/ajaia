# START HERE — DocFlow

> **If you are an AI assistant or a developer opening this project for the first
> time, read this file first.** It gives you the complete context in a few minutes
> and tells you exactly where everything is.

---

## What this project is

**DocFlow** is a full-stack **collaborative document editor** (a small, focused
Google-Docs-style app), built as a take-home assignment for an "AI-Native Full
Stack Developer" role. Two seeded users can create, edit (rich text), upload,
share, and search documents, with autosave.

- **Tagline:** "A lightweight collaborative document workspace."
- **Status:** ✅ Complete, tested, and audited. 20/20 backend tests pass; the
  frontend builds cleanly; every feature verified working end-to-end.

---

## The stack (at a glance)

| Layer | Tech |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, TailwindCSS, React Router, TanStack Query, Axios, React Hook Form, Zod, TipTap, Lucide, Sonner |
| Backend | FastAPI, SQLAlchemy 2, SQLite, Pydantic v2, Alembic, Passlib/bcrypt, JWT (python-jose), Pytest |
| Deploy | Frontend → Vercel · Backend → Render (configs included) |

---

## How it's organized

```
honey/
├── backend/    FastAPI API + SQLite. Clean architecture:
│               Routes → Services → Repositories → Models → DB
│               (app/api → app/services → app/repositories → app/models)
├── frontend/   React SPA. api/ · components/ · features/ · pages/ · routes/
└── *.md        All documentation (see the map below)
```

**The golden rules of the codebase:**
1. Business logic and authorization live **only in `backend/app/services/`**.
2. Database queries live **only in `backend/app/repositories/`**.
3. Routes are thin; the frontend talks to the backend only through `frontend/src/api/`.

---

## Run it locally in 2 minutes

```bash
# Backend  → http://localhost:8000  (docs at /docs)
cd backend
python -m venv .venv && source .venv/Scripts/activate   # Windows Git Bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend → http://localhost:5173   (new terminal)
cd frontend
npm install
npm run dev
```

**Login:** `omkar@example.com` / `password123` (or `demo@example.com` /
`password123`). Tables + demo users are auto-created on backend startup — no
manual DB steps.

**Run the tests:** `cd backend && pytest` → `20 passed`.

---

## Documentation map (read in this order for full context)

| File | What it gives you |
| --- | --- |
| **START_HERE.md** | ← you are here — the orientation |
| **PROJECT_GUIDE.md** | The deep explainer: every layer, every file, request lifecycle, feature-by-feature data flows, glossary. **Read this to understand the whole codebase.** |
| **README.md** | Setup, install, run, credentials, folder structure |
| **ARCHITECTURE.md** | Design decisions, tradeoffs, data model, why each choice |
| **AI_WORKFLOW.md** | How AI was used, what was rejected, how correctness was verified |
| **DEPLOYMENT.md** | Click-by-click guide to make it live (GitHub → Render → Vercel) |
| **TESTING.md** | How to run tests + a full manual QA checklist |
| **SUBMISSION.md** | Exactly what's complete / partial / future |
| **KNOWN_LIMITATIONS.md** | What was intentionally deprioritized and why |
| **PROJECT_AUDIT.md** | Full pre-submission QA audit: inventory, feature audit, bug hunt, self-test, assignment mapping, deployment check, walkthrough script, 30 interview Q&A, scorecard (93/100) |
| **VIDEO_SCRIPT.md** | 5-minute walkthrough script for the demo video |

---

## Feature checklist (all implemented)

Auth (JWT, 2 seeded users) · Dashboard (My Documents / Shared With Me) · Rich-text
editor (bold, italic, underline, headings, bullet & numbered lists) · Autosave (2s
debounce) + saved indicator + Ctrl+S · Create / rename / delete / open / persist ·
Upload `.txt`/`.md` → editable doc (rejects other types) · Share by email
(owner-only, no self-share, no duplicates) · SQLite persistence (formatting
preserved) · Validation (title required, ≤100 chars) + proper HTTP errors
(401/403/404/409/422) · Modern responsive UI · dark mode · loading skeletons ·
toasts · empty states · **Bonus: document search.**

Intentionally **not** built (documented in KNOWN_LIMITATIONS.md): real-time
collaboration, version history, comments.

---

## API surface (13 endpoints, all under `/api`)

`POST /auth/login` · `GET /auth/me` · `GET /documents` · `GET /documents/shared` ·
`GET /documents/search?q=` · `POST /documents` · `GET /documents/{id}` ·
`PATCH /documents/{id}` · `DELETE /documents/{id}` ·
`GET|POST /documents/{id}/shares` · `DELETE /documents/{id}/shares/{user_id}` ·
`POST /uploads`.

---

## Data model

```
User (id, email✦unique, full_name, hashed_password)
  └─owns─→ Document (id, title≤100, content=HTML, content_text=search, owner_id)
              └─shared via─→ DocumentShare (document_id, user_id)  UNIQUE(document_id,user_id)
```

---

## If you (an AI or dev) are asked to change something

- **Add/modify a feature:** logic → `services/`, queries → `repositories/`, a thin
  route → `api/routes/` (register in `api/router.py`), then a frontend wrapper in
  `api/` + a TanStack Query hook in `features/documents/`.
- **Add a DB field:** model (`models/`) → Alembic migration → schema (`schemas/`)
  → service/repo if logic needed → frontend type (`types/index.ts`) + UI.
- **Full mechanics** (autosave internals, StrictMode editor mount, error mapping,
  search projection) are explained in **PROJECT_GUIDE.md** §5–§13.

Everything needed to understand, run, extend, test, and deploy this project is in
this folder. Start with PROJECT_GUIDE.md for depth.
