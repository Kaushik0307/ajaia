# DocFlow

> A lightweight collaborative document workspace.

DocFlow is a full-stack collaborative document editor inspired by Google Docs. It
lets two users create, upload, edit, and share rich-text documents with autosave
and a clean, responsive UI (light + dark mode).

Built as a focused product slice: **depth in editing, upload, and sharing** rather
than shallow coverage of every possible feature.

| Layer     | Stack                                                                 |
| --------- | --------------------------------------------------------------------- |
| Frontend  | React 19, TypeScript, Vite, TailwindCSS, React Router, TanStack Query, Axios, React Hook Form, Zod, TipTap, Lucide, Sonner |
| Backend   | FastAPI, SQLAlchemy 2, SQLite, Pydantic v2, Alembic, Passlib (bcrypt), JWT |
| Testing   | Pytest (20 backend tests)                                             |
| Deploy    | Frontend → Vercel · Backend → Render                                  |

---

## Table of Contents

1. [Features](#features)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Setup & Installation](#setup--installation)
5. [Running the Backend](#running-the-backend)
6. [Running the Frontend](#running-the-frontend)
7. [Seed Credentials](#seed-credentials)
8. [Running Tests](#running-tests)
9. [Deployment](#deployment)
10. [Additional Docs](#additional-docs)

---

## Features

- **Authentication** — JWT login with two seeded users (no registration).
- **Dashboard** — separate "My Documents" and "Shared With Me" sections, New Document, Upload, Logout.
- **Rich-text editor** (TipTap) — bold, italic, underline, headings, bullet & numbered lists.
- **Autosave** — 2-second debounce with a live "Saving… / Saved / Unsaved" indicator, plus **Ctrl+S** to save instantly.
- **Documents** — create, rename, delete, open, persist (SQLite).
- **Upload** — import `.txt` / `.md` files as editable documents; unsupported types are rejected with a clear message.
- **Sharing** — share by email; owner-only; prevents self-share and duplicates; recipient sees the doc under "Shared With Me".
- **Validation & errors** — title required + max 100 chars; proper HTTP status codes (401/403/404/409/422); toast notifications.
- **UI** — modern, minimal, responsive; loading skeletons, empty states, rounded cards, dark mode.
- **Bonus** — **document search** across titles and content.

---

## Project Structure

```
honey/
├── backend/                    # FastAPI application (clean architecture)
│   ├── app/
│   │   ├── api/                # Routes + dependency wiring (thin controllers)
│   │   │   ├── routes/         #   auth, documents, shares, uploads
│   │   │   ├── deps.py         #   DI: builds repos → services → current user
│   │   │   └── router.py       #   aggregate router
│   │   ├── core/               # config, security (JWT/bcrypt), exceptions
│   │   ├── db/                 # engine/session, declarative base, seed
│   │   ├── models/             # SQLAlchemy ORM models
│   │   ├── schemas/            # Pydantic request/response models
│   │   ├── repositories/       # Data-access layer (only place touching the ORM)
│   │   ├── services/           # Business logic + authorization
│   │   ├── utils/              # HTML/Markdown helpers
│   │   └── main.py             # App factory, middleware, exception handlers
│   ├── migrations/             # Alembic migrations
│   ├── tests/                  # Pytest suite (documents, sharing, upload)
│   ├── requirements.txt
│   ├── Dockerfile
│   └── render.yaml
│
├── frontend/                   # React + Vite application
│   ├── src/
│   │   ├── api/                # Axios client + typed endpoint wrappers
│   │   ├── components/         # Reusable UI + editor + feature components
│   │   ├── features/           # auth context + documents/shares query hooks
│   │   ├── hooks/              # useDebounce, useTheme
│   │   ├── layouts/            # AppHeader
│   │   ├── pages/              # Login, Dashboard, Editor, NotFound
│   │   ├── routes/             # Route table + ProtectedRoute
│   │   ├── types/              # Shared domain types
│   │   └── utils/              # cn, validators (Zod), formatting
│   ├── package.json
│   └── vercel.json
│
├── README.md                   # ← you are here
├── ARCHITECTURE.md             # design decisions & tradeoffs
├── AI_WORKFLOW.md              # how AI was used
├── SUBMISSION.md               # what's complete / partial / next
├── TESTING.md                  # test instructions + manual checklist
├── KNOWN_LIMITATIONS.md        # deprioritized scope + rationale
└── VIDEO_SCRIPT.md             # 5-minute walkthrough script
```

---

## Prerequisites

- **Python 3.11+**
- **Node.js 18+** (Node 20+ recommended) and **npm**

---

## Setup & Installation

Clone the repository, then set up each side.

### Backend

```bash
cd backend
python -m venv .venv

# Activate the virtual environment
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# Windows (Git Bash):
source .venv/Scripts/activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt

# Optional: create a .env from the template (sensible defaults work out of the box)
cp .env.example .env
```

### Frontend

```bash
cd frontend
npm install

# Optional: create a .env (defaults to http://localhost:8000/api)
cp .env.example .env
```

---

## Running the Backend

```bash
cd backend
# with the virtualenv activated:
uvicorn app.main:app --reload --port 8000
```

- API runs at **http://localhost:8000**
- Interactive API docs at **http://localhost:8000/docs**
- On first startup the app **creates the SQLite tables and seeds the two demo users**
  automatically (plus one welcome document). No manual migration step is required.

> To seed manually (e.g. for a fresh DB) you can also run:
> `python -m app.db.seed`

---

## Running the Frontend

```bash
cd frontend
npm run dev
```

- App runs at **http://localhost:5173**
- Open it in your browser and log in with a seeded account below.

Make sure the backend is running first so login and data loading work.

---

## Seed Credentials

Two users are seeded automatically. On the login screen you can **click a demo
account to auto-fill** the form.

| User    | Email               | Password      |
| ------- | ------------------- | ------------- |
| User 1  | `omkar@example.com` | `password123` |
| User 2  | `demo@example.com`  | `password123` |

To demonstrate sharing: log in as **omkar**, open a document, click **Share**,
and share with `demo@example.com`. Then log in as **demo** to see it under
**Shared With Me**.

---

## Running Tests

```bash
cd backend
# with the virtualenv activated:
pytest
```

20 tests cover document CRUD & authorization, the full sharing flow with its
validation rules, and upload validation/conversion. See [TESTING.md](./TESTING.md)
for details and a manual QA checklist.

---

## Deployment

Full step-by-step instructions live in [ARCHITECTURE.md](./ARCHITECTURE.md) and
below.

### Backend → Render

- A [`render.yaml`](./backend/render.yaml) blueprint is included.
- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Set env vars: `SECRET_KEY` (auto-generated), `ACCESS_TOKEN_EXPIRE_MINUTES=1440`,
  `DATABASE_URL=sqlite:///./docflow.db`, and `BACKEND_CORS_ORIGINS` = your Vercel URL.
- A `Dockerfile` is also provided if you prefer container deploys.

### Frontend → Vercel

- Root directory: `frontend`
- Framework preset: **Vite** (a [`vercel.json`](./frontend/vercel.json) is included with SPA rewrites).
- Build command: `npm run build` · Output: `dist`
- Set env var `VITE_API_BASE_URL` to your deployed Render URL, e.g.
  `https://docflow-api.onrender.com/api`.

---

## Additional Docs

- [START_HERE.md](./START_HERE.md) — **read first**; orientation for any human or AI tool.
- [PROJECT_GUIDE.md](./PROJECT_GUIDE.md) — the deep explainer: every layer/file, request lifecycle, feature data flows, glossary.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — design decisions, tradeoffs, folder organization, database.
- [AI_WORKFLOW.md](./AI_WORKFLOW.md) — AI tools used, where they helped, what was rejected, how correctness was verified.
- [DEPLOYMENT.md](./DEPLOYMENT.md) — click-by-click guide to make the app live (GitHub → Render → Vercel).
- [SUBMISSION.md](./SUBMISSION.md) — completed / partial / future improvements.
- [TESTING.md](./TESTING.md) — how to run tests + manual testing checklist.
- [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md) — intentionally deprioritized scope.
- [PROJECT_AUDIT.md](./PROJECT_AUDIT.md) — full pre-submission QA audit + scorecard + 30 interview Q&A.
- [VIDEO_SCRIPT.md](./VIDEO_SCRIPT.md) — 5-minute walkthrough script.
