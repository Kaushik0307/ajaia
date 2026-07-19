# DocFlow — Complete Project Guide

> **Purpose of this document.** This is a full, self-contained explanation of how
> DocFlow is built — the architecture, every layer, every important file, how data
> flows through each feature, and how to run and extend it. It assumes no prior
> context. If you are another AI assistant or an engineer picking this up cold,
> reading this top-to-bottom will give you a complete mental model of the codebase.

---

## Table of Contents

1. [What DocFlow Is](#1-what-docflow-is)
2. [The Big Picture (How the pieces fit)](#2-the-big-picture)
3. [Technology Stack & Why](#3-technology-stack--why)
4. [Repository Layout](#4-repository-layout)
5. [Backend Deep Dive](#5-backend-deep-dive)
6. [The Request Lifecycle (backend, step by step)](#6-the-request-lifecycle)
7. [Frontend Deep Dive](#7-frontend-deep-dive)
8. [End-to-End Feature Walkthroughs](#8-end-to-end-feature-walkthroughs)
9. [The Data Model](#9-the-data-model)
10. [How Autosave Actually Works](#10-how-autosave-actually-works)
11. [Running, Testing, Deploying](#11-running-testing-deploying)
12. [Key Design Decisions & Tradeoffs](#12-key-design-decisions--tradeoffs)
13. [Bugs Found & Fixed While Building](#13-bugs-found--fixed-while-building)
14. [How to Extend It](#14-how-to-extend-it)
15. [Glossary](#15-glossary)

---

## 1. What DocFlow Is

DocFlow is a **lightweight collaborative document editor** — think of a tiny,
focused Google Docs. Two users can:

- Log in (no sign-up; two accounts are pre-created).
- Create, rename, edit, and delete rich-text documents (bold, italic, underline,
  headings, lists).
- Have their edits **autosave** two seconds after they stop typing.
- Upload a `.txt` or `.md` file and have it become an editable document.
- **Share** a document with the other user by email; the recipient sees it in a
  separate "Shared With Me" area.
- Search their documents by title or content.

It is a **full-stack** app: a **backend** (an API + database) and a **frontend**
(the website you interact with). They are two separate programs that talk to each
other over HTTP.

---

## 2. The Big Picture

Here is the whole system in one diagram:

```
┌─────────────────────────────────────────────────────────────────────┐
│                          YOUR BROWSER                                 │
│                                                                       │
│   FRONTEND  (React app, runs at http://localhost:5173)                │
│   • Renders the UI (login page, dashboard, editor)                    │
│   • Holds a JWT token in localStorage after you log in                │
│   • Calls the backend using Axios (HTTP requests)                     │
└───────────────────────────────┬───────────────────────────────────────┘
                                 │  HTTP + JSON  (e.g. GET /api/documents)
                                 │  Authorization: Bearer <token>
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│   BACKEND  (FastAPI app, runs at http://localhost:8000)               │
│                                                                       │
│   Routes  →  Services  →  Repositories  →  Models  →  Database        │
│   (thin)     (logic)      (DB queries)     (tables)   (SQLite file)   │
│                                                                       │
│   • Validates input, checks the token, enforces permissions           │
│   • Reads/writes the SQLite database (docflow.db)                     │
│   • Returns JSON                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

**Key idea:** the frontend never touches the database. It only asks the backend
("give me my documents", "save this content"). The backend is the gatekeeper that
enforces all the rules and owns the data.

**Why two programs?** Separation of concerns. The frontend is about *presentation
and interaction*; the backend is about *data, rules, and security*. They can be
developed, tested, and deployed independently (frontend → Vercel, backend →
Render).

---

## 3. Technology Stack & Why

### Backend

| Tool | What it does | Why it's here |
| --- | --- | --- |
| **FastAPI** | Web framework that defines API endpoints | Fast, modern, automatic validation + docs |
| **Python** | The language | Required by the assignment |
| **SQLAlchemy 2** | ORM — lets us use Python objects instead of raw SQL | Type-safe DB access, swappable database |
| **SQLite** | The database (a single file, `docflow.db`) | Zero setup for reviewers; persists to disk |
| **Pydantic v2** | Defines and validates the shape of request/response data | Guarantees the API contract |
| **Alembic** | Database migration tool | Production-grade schema versioning |
| **Passlib + bcrypt** | Hashes passwords securely | Never store plain passwords |
| **python-jose (JWT)** | Creates/verifies login tokens | Stateless authentication |
| **Pytest** | Test framework | The 20 automated tests |

### Frontend

| Tool | What it does | Why it's here |
| --- | --- | --- |
| **React 19** | UI library — builds the interface from components | Industry standard |
| **TypeScript** | JavaScript + types | Catches bugs before runtime |
| **Vite** | Dev server + build tool | Very fast startup and builds |
| **TailwindCSS** | Utility CSS classes for styling | Rapid, consistent styling + dark mode |
| **React Router** | Client-side page navigation | `/login`, `/`, `/documents/:id` |
| **TanStack Query** | Manages server data (fetching, caching, refetching) | No manual loading/refetch juggling |
| **Axios** | HTTP client | Talks to the backend |
| **React Hook Form + Zod** | Forms + validation | Clean, validated forms |
| **TipTap** | The rich-text editor engine | Bold/italic/headings/lists |
| **Lucide React** | Icon set | Consistent icons |
| **Sonner** | Toast notifications | User feedback ("Saved", errors) |

---

## 4. Repository Layout

```
honey/
├── backend/                    # The API + database (Python)
│   ├── app/
│   │   ├── api/                # Endpoints (the "controllers")
│   │   │   ├── routes/         #   auth.py, documents.py, shares.py, uploads.py
│   │   │   ├── deps.py         #   "dependency injection" wiring
│   │   │   └── router.py       #   combines all routes
│   │   ├── core/               # config.py, security.py, exceptions.py
│   │   ├── db/                 # session.py, base.py, seed.py
│   │   ├── models/             # SQLAlchemy tables: user, document, share
│   │   ├── schemas/            # Pydantic data shapes for the API
│   │   ├── repositories/       # All database queries live here
│   │   ├── services/           # All business logic + permission checks
│   │   ├── utils/              # html.py, markdown.py helpers
│   │   └── main.py             # Builds the app, wires everything together
│   ├── migrations/             # Alembic DB migrations
│   ├── tests/                  # Pytest suite
│   ├── requirements.txt        # Python dependencies
│   ├── Dockerfile              # For container deployment
│   └── render.yaml             # Render deployment config
│
├── frontend/                   # The website (React + TypeScript)
│   ├── src/
│   │   ├── api/                # Axios client + one file per resource
│   │   ├── components/         # Reusable UI pieces
│   │   │   ├── ui/             #   Button, Input, Modal, Skeleton, etc.
│   │   │   └── editor/         #   The TipTap editor + toolbar
│   │   ├── features/           # Domain logic
│   │   │   ├── auth/           #   AuthContext (who's logged in)
│   │   │   └── documents/      #   TanStack Query hooks
│   │   ├── hooks/              # useDebounce, useTheme
│   │   ├── layouts/            # AppHeader (top nav bar)
│   │   ├── pages/              # LoginPage, DashboardPage, EditorPage, NotFound
│   │   ├── routes/             # Route table + ProtectedRoute gate
│   │   ├── types/              # Shared TypeScript types
│   │   ├── utils/              # cn (classnames), validators (Zod), format
│   │   ├── App.tsx             # Root component: providers + routes
│   │   └── main.tsx            # Entry point that renders App
│   ├── package.json            # Node dependencies + scripts
│   └── vercel.json             # Vercel deployment config
│
└── *.md                        # README, ARCHITECTURE, this guide, etc.
```

---

## 5. Backend Deep Dive

The backend follows **Clean Architecture**. The golden rule:

> **Business logic never lives in the routes. Database access never leaves the
> repositories.**

Data flows through four layers, each with one job:

```
Routes        →  Services       →  Repositories   →  Models / Database
"what URL?"      "what rules?"     "what query?"     "what table?"
```

Let's go layer by layer.

### 5.1 Models (`app/models/`) — the database tables

These are Python classes that map to database tables (via SQLAlchemy).

- **`user.py`** — `User`: `id`, `email` (unique), `full_name`, `hashed_password`,
  `created_at`. Has relationships to their documents and shares.
- **`document.py`** — `Document`: `id`, `title` (max 100), `content` (the HTML),
  `content_text` (a plain-text copy used for search), `owner_id`, timestamps.
- **`share.py`** — `DocumentShare`: a join row that says "user X has access to
  document Y". Has a **unique constraint on `(document_id, user_id)`** so the same
  document can't be shared with the same person twice — enforced by the database
  itself.

### 5.2 Schemas (`app/schemas/`) — the API's data shapes

These are **Pydantic** models. They define exactly what the API accepts and
returns, and they validate automatically. Models (section 5.1) are for the
*database*; schemas are for the *API boundary*. Keeping them separate means the
internal DB shape and the public API shape can evolve independently.

- **`auth.py`** — `LoginRequest` (email + password), `Token` (the JWT response).
- **`document.py`** — `DocumentCreate`, `DocumentUpdate`, `DocumentSummary` (list
  view, no content), `DocumentRead` (full, with content). **This is where the
  "title required, max 100 chars" validation lives** (a Pydantic field validator).
- **`share.py`** — `ShareCreate` (email), `ShareRead`.
- **`user.py`** — `UserRead` (public user info, never includes the password).

### 5.3 Repositories (`app/repositories/`) — the only place that queries the DB

Each repository owns all queries for one entity. Nothing else in the app writes
SQLAlchemy queries. This means: if we ever switch from SQLite to Postgres, or
change how a query works, we touch exactly one file.

- **`user_repository.py`** — `get_by_id`, `get_by_email`, `create`.
- **`document_repository.py`** — `get_by_id`, `list_owned`, `list_shared_with`,
  `search_accessible` (the search feature), `create`, `update`, `delete`.
- **`share_repository.py`** — `get`, `list_for_document`, `create`, `delete`.

### 5.4 Services (`app/services/`) — the business logic + permissions

This is the brain. Services decide *who can do what* and *what the rules are*.
They depend on repositories, never on the web framework.

- **`auth_service.py`** — `authenticate(email, password)`: looks up the user,
  verifies the password hash, and returns a JWT. `get_current_user(id)`.
- **`document_service.py`** — CRUD plus authorization:
  - `get_for_reader` / `get_for_editor`: only the owner or someone it's shared with
    can open/edit. Otherwise it raises `ForbiddenError` (→ HTTP 403).
  - `delete`: **only the owner** can delete.
  - `update`: rebuilds the searchable `content_text` from the HTML on every save.
  - `search`: delegates to the repository's `search_accessible`.
- **`share_service.py`** — the sharing rules, all enforced here:
  - Only the **owner** may share (else 403).
  - Target email must belong to a real user (else 404).
  - Cannot share **with yourself** (else 422).
  - Cannot share the same doc with the same person **twice** (else 409).
- **`upload_service.py`** — validates the uploaded file (extension `.txt`/`.md`,
  size ≤ 1 MB, valid UTF-8), converts it to HTML, and creates a document. Rejects
  anything else with a clear message (422).

### 5.5 Utils (`app/utils/`)

- **`html.py`** — `html_to_text` (strips tags to build the search text),
  `text_to_html` (wraps plain `.txt` content in safe paragraph HTML).
- **`markdown.py`** — a small, **dependency-free** Markdown→HTML converter
  (headings, bold, italic, lists). We wrote our own instead of pulling in a big
  library for a small feature.

### 5.6 Core (`app/core/`)

- **`config.py`** — all settings (secret key, token lifetime, database URL, CORS
  origins), read from environment variables with sensible defaults.
- **`security.py`** — the *only* place that touches crypto: `hash_password`,
  `verify_password`, `create_access_token`, `decode_access_token`.
- **`exceptions.py`** — framework-agnostic domain errors: `NotFoundError` (404),
  `ForbiddenError` (403), `ConflictError` (409), `ValidationError` (422),
  `AuthenticationError` (401). Services raise these; the app translates them to
  HTTP responses.

### 5.7 DB (`app/db/`)

- **`base.py`** — the shared SQLAlchemy `Base` class all models inherit.
- **`session.py`** — creates the database engine and the `get_db()` dependency
  that hands a fresh DB session to each request and closes it afterward.
- **`seed.py`** — creates the two demo users (and one welcome document) if they
  don't exist. Idempotent (safe to run repeatedly).

### 5.8 API (`app/api/`)

- **`routes/*.py`** — the endpoints. These are **thin**: they read the input, call
  a service method, and return a schema. No logic. Example — the entire "delete
  document" endpoint is basically `service.delete(document_id, current_user.id)`.
- **`deps.py`** — the **composition root**. It builds the object graph for each
  request: DB session → repositories → services → current user (decoded from the
  JWT). This is "dependency injection": routes just declare what they need and
  FastAPI supplies it. It also makes testing easy (swap in fakes).
- **`router.py`** — combines all route modules under the `/api` prefix.

### 5.9 `main.py` — the assembly point

Creates the FastAPI app, adds CORS (so the browser on `:5173` may call `:8000`),
registers the exception handler that maps domain errors → HTTP codes, mounts the
routes, and on startup **creates the tables and seeds the demo users**. That
startup seeding is why the app "just works" on first run with no manual steps.

---

## 6. The Request Lifecycle

Let's trace one real request: **"Save my document"** (autosave fires a
`PATCH /api/documents/5`).

```
1. BROWSER: Axios sends
   PATCH http://localhost:8000/api/documents/5
   Headers: Authorization: Bearer eyJhbGc...
   Body:    { "title": "My Doc", "content": "<p>hello</p>" }

2. FastAPI receives it and matches the route in routes/documents.py:
      update_document(document_id=5, payload, current_user, service)

3. DEPENDENCIES resolve (deps.py):
   • get_db()            → opens a database session
   • repositories built  → DocumentRepository, ShareRepository
   • get_document_service→ DocumentService(documents, shares)
   • get_current_user()  → reads the Bearer token, decodes the JWT,
                           loads the User. If the token is bad → 401.

4. SCHEMA validation: the JSON body is parsed into DocumentUpdate.
   If title is blank or > 100 chars → automatic 422 error.

5. ROUTE calls the SERVICE:
      service.update(5, current_user.id, payload)

6. SERVICE (document_service.py):
   • Loads document 5 via the repository. Not found → NotFoundError (404).
   • Checks permission: is the user the owner OR is it shared with them?
     If neither → ForbiddenError (403).
   • Applies the new title/content, rebuilds content_text from the HTML.
   • Calls repository.update(document) to persist.

7. REPOSITORY (document_repository.py):
   • db.add(document); db.commit(); db.refresh(document)  ← the only SQL layer

8. RESPONSE: the updated Document is serialized through the DocumentRead
   schema into JSON and returned with HTTP 200.

9. BROWSER: TanStack Query updates its cache; the "Saved" indicator turns green.
```

Every endpoint follows this same shape. If any step fails, a domain error is
raised and the central handler returns the correct HTTP status with a clean
`{ "detail": "..." }` message.

---

## 7. Frontend Deep Dive

### 7.1 Entry & providers

- **`main.tsx`** — the entry point. Finds the `<div id="root">` and renders
  `<App />`.
- **`App.tsx`** — wraps everything in four providers (order matters, outermost
  first):
  1. `QueryClientProvider` (TanStack Query — server data + caching)
  2. `ThemeProvider` (light/dark mode)
  3. `AuthProvider` (who is logged in)
  4. `BrowserRouter` (page routing)
  Then renders `<AppRoutes />` and the `<Toaster />` (notifications).

### 7.2 Routing (`routes/`)

- **`AppRoutes.tsx`** — the route table:
  - `/login` → `LoginPage`
  - `/` → `DashboardPage` (protected)
  - `/documents/:id` → `EditorPage` (protected)
  - `*` → `NotFoundPage`
- **`ProtectedRoute.tsx`** — a gate. If you're not logged in, it redirects you to
  `/login` (remembering where you were trying to go). While it's checking your
  session, it shows a spinner.

### 7.3 The API layer (`api/`)

- **`client.ts`** — the heart of frontend↔backend communication:
  - Creates one configured Axios instance pointing at `VITE_API_BASE_URL`
    (defaults to `http://localhost:8000/api`).
  - A **request interceptor** automatically attaches your JWT token to every
    request.
  - A **response interceptor** watches for `401 Unauthorized` — if your token
    expired, it clears it and bounces you to `/login`.
  - `getApiErrorMessage()` extracts a friendly message from any backend error.
- **`auth.ts`, `documents.ts`, `shares.ts`, `uploads.ts`** — thin typed wrappers,
  one function per endpoint (e.g. `listOwnedDocuments()`, `shareDocument(id, email)`).

### 7.4 Auth state (`features/auth/AuthContext.tsx`)

A React Context that answers "who is logged in?" everywhere in the app. It:
- On startup, if a token exists, calls `/auth/me` to restore your session.
- Exposes `user`, `isAuthenticated`, `isLoading`, `login()`, `logout()`.
- `login()` stores the token and fetches the user; `logout()` clears everything.

### 7.5 Server data (`features/documents/`)

This is where **TanStack Query** does the heavy lifting. Instead of manually
tracking loading states and refetching, we define hooks:

- **`useDocuments.ts`** — `useOwnedDocuments`, `useSharedDocuments`,
  `useDocumentSearch`, `useDocument(id)`, plus mutations `useCreateDocument`,
  `useUpdateDocument`, `useDeleteDocument`.
- **`useShares.ts`** — `useShares`, `useShareDocument`, `useRevokeShare`.
- **`useUpload.ts`** — `useUploadDocument`.
- **`queryKeys.ts`** — centralized cache keys so that after (say) creating a
  document, we invalidate exactly the "owned documents" list and it refetches
  automatically.

**Why this matters:** when you share a document, the code just says "invalidate
the shares query" and TanStack Query refetches and re-renders the list. No manual
wiring.

### 7.6 Pages (`pages/`)

- **`LoginPage.tsx`** — email/password form (React Hook Form + Zod validation),
  with clickable demo-account chips that auto-fill the credentials. On success it
  redirects to the dashboard.
- **`DashboardPage.tsx`** — the home screen. Shows:
  - A search box (debounced — see §10) that switches the view to search results.
  - **My Documents** section (owned) with cards.
  - **Shared With Me** section (shared with you).
  - New Document + Upload buttons.
  - Loading skeletons, empty states, a share modal, and a delete-confirm dialog.
- **`EditorPage.tsx`** — the document editor. Loads the document, shows an
  editable title, the rich-text editor, the save indicator, and the live
  word/character count. Owns the autosave logic (§10). Owner sees a Share button.
- **`NotFoundPage.tsx`** — 404 screen.

### 7.7 The editor (`components/editor/`)

- **`RichTextEditor.tsx`** — wraps **TipTap** with the StarterKit (paragraphs,
  bold, italic, headings, lists), the Underline extension, and a placeholder. It
  emits the HTML on every change and reports character/word counts.
- **`EditorToolbar.tsx`** — a data-driven row of formatting buttons (Bold, Italic,
  Underline, H1, H2, bullet list, numbered list). Each button highlights when its
  formatting is active at the cursor.

### 7.8 Reusable UI (`components/ui/`)

`Button`, `Input`, `Modal`, `ConfirmDialog`, `Skeleton` (+ `DocumentGridSkeleton`),
`EmptyState`, `Spinner`. These are generic, themed, accessible building blocks
used across pages so styling stays consistent and there's no duplicated markup.

Feature components: `DocumentCard` (a document tile with a ⋮ menu for
share/delete), `ShareModal` (share-by-email + list of people with access),
`UploadButton` (hidden file input + upload), `ThemeToggle`, and `AppHeader`
(the top nav bar).

### 7.9 Hooks & utils

- **`hooks/useDebounce.ts`** — delays a value (used for search and, conceptually,
  autosave timing).
- **`hooks/useTheme.tsx`** — light/dark mode, persisted to `localStorage`,
  respects the OS preference on first visit.
- **`utils/cn.ts`** — merges Tailwind class names cleanly.
- **`utils/validators.ts`** — Zod schemas for login, title, and share forms
  (mirrors the backend's rules, including max-100-char titles).
- **`utils/format.ts`** — "3 hours ago" style relative timestamps.

---

## 8. End-to-End Feature Walkthroughs

These show how frontend and backend cooperate for each feature.

### Login
1. You type credentials (pre-filled with a demo account) and submit.
2. `AuthContext.login()` → `POST /api/auth/login`.
3. Backend `AuthService.authenticate` verifies the bcrypt hash, returns a JWT.
4. Frontend stores the token, calls `/auth/me` to get your profile, redirects to `/`.

### Create a document
1. Click **New Document** → `useCreateDocument` → `POST /api/documents`.
2. Backend creates the row, returns it. The "owned" list is invalidated.
3. Frontend navigates to `/documents/<newId>` — you're in the editor.

### Edit + autosave
1. You type. The editor reports new HTML.
2. A 2-second timer starts; the indicator shows "Unsaved changes".
3. After 2s of silence → `PATCH /api/documents/:id` → indicator shows "Saved".
4. `Ctrl+S` bypasses the timer and saves immediately. (Details in §10.)

### Upload
1. Click **Upload**, pick a `.md` file → `POST /api/uploads` (multipart).
2. Backend `UploadService` validates type/size/encoding, converts Markdown→HTML,
   creates a document.
3. Bad file type (e.g. `.png`) → 422 with "Unsupported file type" toast.
4. On success, frontend navigates into the new document.

### Share
1. Owner opens a doc → **Share** → types the other user's email.
2. `POST /api/documents/:id/shares` → `ShareService` runs all the rules
   (owner-only, real user, not self, not duplicate).
3. Success → the "people with access" list refreshes.
4. The other user logs in and sees the doc under **Shared With Me** (a
   `GET /api/documents/shared` call), and can open/edit it.

### Search (bonus)
1. Type in the dashboard search box; the query is debounced 300ms.
2. `GET /api/documents/search?q=...` → backend matches title OR the plain-text
   content projection, across docs you own or that are shared with you.
3. Results replace the normal sections until you clear the box.

### Delete
1. Card ⋮ menu → Delete → confirm dialog → `DELETE /api/documents/:id`.
2. Backend allows it **only if you're the owner**; the owned list refreshes.

---

## 9. The Data Model

```
User                         Document                       DocumentShare
────                         ────────                       ─────────────
id           (PK)            id            (PK)             id            (PK)
email (unique)               title  (≤ 100 chars)           document_id   (FK → Document)
full_name                    content       (HTML)           user_id       (FK → User)
hashed_password              content_text  (search text)    created_at
created_at                   owner_id (FK → User)           UNIQUE(document_id, user_id)
                             created_at / updated_at
```

- A **User** owns many **Documents** (one-to-many).
- **DocumentShare** is the bridge that grants a user access to a document
  (many-to-many). The `UNIQUE(document_id, user_id)` rule makes duplicate shares
  impossible at the database level.
- Deleting a document cascades to delete its shares, so no orphan rows remain.

**Why store both `content` and `content_text`?** `content` is the rich HTML
(preserves formatting). `content_text` is the same text with tags stripped —
searching that avoids matching on HTML tag names and is fast.

---

## 10. How Autosave Actually Works

This is the trickiest part of the frontend, so here's exactly how it behaves
(`EditorPage.tsx`):

- The freshest title and content are kept in a **ref** (`latest`), not in React
  state. Why? If content were in state, every keystroke would re-render and could
  re-mount the editor, resetting your cursor.
- Every edit calls `scheduleSave()`, which:
  - Sets the indicator to **"Unsaved changes"**.
  - Clears any existing 2-second timer and starts a fresh one.
- When the timer fires, `persist()` runs: it validates the title isn't blank, sets
  the indicator to **"Saving…"**, sends the `PATCH`, and on success sets **"Saved"**.
- **Ctrl/Cmd+S** calls `saveNow()` — it cancels the timer and saves immediately.
- The editor is **mounted only after the document has loaded**, and receives the
  real content as its initial value (keyed by document id). This avoids a race
  where the editor initializes empty before the data arrives (see §13).

**State machine of the indicator:** `idle → dirty → saving → saved` (and back to
`dirty` on the next edit or on error).

---

## 11. Running, Testing, Deploying

### Run locally (two terminals)
```bash
# Terminal 1 — backend
cd backend
python -m venv .venv
source .venv/Scripts/activate        # Windows Git Bash (see README for PowerShell/macOS)
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000     # http://localhost:8000 (docs at /docs)

# Terminal 2 — frontend
cd frontend
npm install
npm run dev                                     # http://localhost:5173
```
Log in with `omkar@example.com` / `password123` (or `demo@example.com`).

### Test
```bash
cd backend
pytest        # 20 tests: document CRUD, sharing, upload validation → all pass
```

### Deploy
- **Backend → Render:** uses `backend/render.yaml`. Build `pip install -r
  requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set
  `BACKEND_CORS_ORIGINS` to your Vercel URL. (`Dockerfile` also provided.)
- **Frontend → Vercel:** root dir `frontend`, Vite preset, `vercel.json` handles
  SPA routing. Set `VITE_API_BASE_URL` to your Render URL + `/api`.

---

## 12. Key Design Decisions & Tradeoffs

| Decision | Chosen | Why | Tradeoff |
| --- | --- | --- | --- |
| Database | SQLite | Zero setup, persists to a file, allowed by the brief | Single-writer; would move to Postgres for scale |
| Schema | `create_all` on startup + Alembic included | Frictionless first run *and* real migrations exist | Slight duplication of intent |
| Rich text | Stored as HTML | Renders anywhere, easy to project to search text | Larger than a compact JSON doc |
| Markdown import | Tiny in-house converter | Avoids a heavy dependency for a small feature | Supports a subset, not full CommonMark |
| Errors | Domain exceptions + one handler | Services stay independent of FastAPI | A little more setup code |
| Auth | Seeded users + JWT | Matches the assignment; keeps focus on core | No registration/OAuth |
| Sharing | Single access tier | Simple, working, demonstrates intent | No viewer-vs-editor roles |

---

## 13. Bugs Found & Fixed While Building

These were caught by **actually running the app in a browser**, not by types or
tests — a good reminder that verification matters:

1. **Character count always showed 0.** The official TipTap `CharacterCount`
   extension returned `0` under React StrictMode's mount/remount timing. Fix:
   removed the extension and compute counts directly from the editor's plain text.
2. **Editor loaded empty / counts stuck at 0.** The editor was created from empty
   state before the document's content arrived, and the "sync it in later" effect
   raced with StrictMode. Fix: **only mount the editor after the document has
   loaded**, passing the real content as its initial value (keyed by id). Now the
   editor is created once, correctly, every time.
3. **FastAPI startup deprecation.** Switched from the deprecated `@app.on_event`
   to the modern `lifespan` context manager.

---

## 14. How to Extend It

Common next steps and where they'd go:

- **Add a new field to documents** (e.g. `is_favorite`):
  model (`models/document.py`) → migration → schema (`schemas/document.py`) →
  service/repository if logic is needed → frontend type + UI.
- **Add a new endpoint:** create a service method (logic), a repository method
  (query), then a thin route in `api/routes/`, and register it in `router.py`.
  Add a wrapper in the frontend `api/` and a TanStack Query hook.
- **Viewer vs. editor roles:** add a `role` column to `DocumentShare`, check it in
  `DocumentService.get_for_editor`, and reflect it in the share UI.
- **Real-time collaboration / version history / comments:** see
  `KNOWN_LIMITATIONS.md` for why they were deprioritized and the suggested
  approach for each.
- **Frontend tests:** add Vitest + React Testing Library (the backend already has
  Pytest).

**The rule of thumb:** logic goes in services, queries go in repositories, routes
stay thin, and the frontend talks to the backend only through the `api/` wrappers
and query hooks.

---

## 15. Glossary

- **API** — the set of URLs the backend exposes (e.g. `POST /api/auth/login`).
- **Endpoint / Route** — one such URL + method.
- **JWT (JSON Web Token)** — a signed string proving you're logged in; sent on
  every request in the `Authorization` header.
- **ORM (SQLAlchemy)** — lets you work with database rows as Python objects.
- **Migration (Alembic)** — a versioned change to the database schema.
- **Pydantic schema** — defines/validates the shape of API data.
- **Repository** — a class that holds all database queries for one entity.
- **Service** — a class that holds business logic and permission checks.
- **Dependency Injection** — the framework supplies the objects a route needs
  (DB session, services, current user) rather than the route building them.
- **CORS** — browser security that must be configured to let the `:5173` site call
  the `:8000` API.
- **TanStack Query** — frontend library that fetches, caches, and refreshes server
  data automatically.
- **Debounce** — waiting until activity stops before acting (used for autosave and
  search).
- **TipTap** — the rich-text editor engine.
- **Toast** — a small temporary notification (via Sonner).
- **Skeleton** — a gray placeholder shown while data loads.

---

*For setup, credentials, and deployment specifics see [README.md](./README.md).
For design rationale see [ARCHITECTURE.md](./ARCHITECTURE.md). For what's done vs.
deferred see [SUBMISSION.md](./SUBMISSION.md) and [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md).*
