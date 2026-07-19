# Architecture

This document explains the design decisions behind DocFlow, the tradeoffs made
under the time box, how the code is organized, and the data model.

---

## 1. Guiding Principles

- **Ship a coherent product slice, not a shallow clone.** Depth in the three
  areas the assignment weights most — editing, upload, and sharing — over broad
  but thin coverage.
- **Clean architecture with real layering.** Business logic must never live in
  route handlers. Every request flows through a predictable pipeline.
- **Type safety end to end.** Pydantic on the backend, TypeScript + Zod on the
  frontend, so contracts are enforced at both boundaries.
- **Reviewer-friendly.** Zero-config local run, seeded data, one command to test.

---

## 2. Backend Design

### 2.1 Layered flow (Clean Architecture)

```
HTTP Request
   │
   ▼
Routes (app/api/routes)        ← thin controllers: parse input, call a service, return a schema
   │
   ▼
Services (app/services)        ← business logic + authorization rules
   │
   ▼
Repositories (app/repositories)← the ONLY layer that talks to the ORM/session
   │
   ▼
Models (app/models) → Database (SQLite via SQLAlchemy)
```

**Why this matters:** routes contain no business logic. For example,
`documents.py` simply calls `service.update(...)`; the rules for *who* may edit,
*what* validation applies, and *how* the searchable text projection is rebuilt
live in `DocumentService`. Repositories isolate all SQLAlchemy queries, so the
database can be swapped (e.g. SQLite → Postgres) by touching one layer.

### 2.2 Dependency injection

`app/api/deps.py` is the composition root. FastAPI's `Depends` builds the graph
per request: a DB session → repositories → services → the current user (resolved
from the JWT). This keeps wiring in one place and makes every layer trivially
unit-testable by substituting a fake repository.

### 2.3 Error handling

Services raise **framework-agnostic domain errors** (`NotFoundError`,
`ForbiddenError`, `ConflictError`, `ValidationError`, `AuthenticationError`).
A single exception handler in `main.py` maps them to the correct HTTP status
codes (404/403/409/422/401). This decouples business logic from FastAPI and
guarantees consistent, clean error responses.

### 2.4 Authentication & security

- Passwords hashed with **bcrypt** (Passlib).
- **JWT** access tokens (python-jose), subject = user id, HS256.
- All security concerns are isolated in `core/security.py`; no other module
  imports the crypto libraries directly.

### 2.5 Rich-text persistence

Documents are stored as **TipTap-generated HTML** in the `content` column, so
formatting is preserved verbatim across restarts. A parallel `content_text`
column holds a tag-stripped plain-text projection, rebuilt on every write, which
powers case-insensitive search without HTML noise.

### 2.6 File upload

`UploadService` validates the extension (`.txt` / `.md`), enforces a 1 MB limit,
decodes UTF-8, and converts to HTML. Markdown is converted with a small,
**dependency-free** converter (`utils/markdown.py`) covering the subset the editor
produces (headings, bold, italic, lists) — avoiding a heavyweight library for a
small feature. Plain text is converted to safe, escaped paragraph HTML.

---

## 3. Frontend Design

### 3.1 Structure by responsibility

- `api/` — a single configured Axios instance (token injection + global 401
  handling) with thin, typed wrappers per resource.
- `features/` — domain logic: the `AuthContext` and TanStack Query hooks
  (`useDocuments`, `useShares`, `useUpload`) that own server state, caching, and
  cache invalidation.
- `components/` — reusable, presentational UI (`Button`, `Input`, `Modal`,
  `Skeleton`, `EmptyState`, …) plus feature components (`DocumentCard`,
  `ShareModal`, editor).
- `pages/` + `routes/` — screens and the route table, with a `ProtectedRoute`
  gate.

### 3.2 Server state vs. UI state

**TanStack Query** owns all server state (documents, shares) with centralized
query keys (`features/documents/queryKeys.ts`) for precise invalidation. React
`useState`/refs own transient UI state. This separation avoids manual refetch
juggling — creating, deleting, or sharing a document invalidates exactly the
affected queries.

### 3.3 Autosave

The editor keeps the freshest title/content in a **ref** and debounces saves by
2 seconds. Content is deliberately kept out of React state so the editor is never
re-mounted mid-typing (which would reset the cursor). `Ctrl/Cmd+S` flushes the
pending save immediately. A `SaveState` state machine (`idle → dirty → saving →
saved`) drives the visible indicator.

### 3.4 Editor

TipTap (`StarterKit` + `Underline` + `Placeholder`) provides the rich-text
surface. The toolbar is a data-driven list of commands with active-state
highlighting. Character/word counts are computed from the editor's plain text for
version-proof reliability.

---

## 4. Data Model

```
User                         Document                     DocumentShare
────                         ────────                     ─────────────
id           (PK)            id            (PK)           id            (PK)
email (unique)               title (≤100)                 document_id   (FK→Document, cascade)
full_name                    content (HTML)               user_id       (FK→User, cascade)
hashed_password              content_text (search)        created_at
created_at                   owner_id (FK→User, cascade)  UNIQUE(document_id, user_id)
                             created_at / updated_at
```

- **One-to-many:** a `User` owns many `Document`s.
- **Many-to-many (access):** `DocumentShare` is the join table granting a user
  access to a document. The `UNIQUE(document_id, user_id)` constraint enforces
  the "no duplicate share" rule **at the database level**, not just in code.
- **Cascade deletes** keep the graph consistent: deleting a document removes its
  shares.

### Why SQLite?

The assignment explicitly permits it, it requires zero setup for reviewers, and
it persists to a file so documents survive restarts. Because all DB access is
behind repositories and the URL is configurable via `DATABASE_URL`, moving to
Postgres later is a configuration change, not a rewrite.

---

## 5. Key Tradeoffs

| Decision | Chosen | Alternative | Why |
| --- | --- | --- | --- |
| Storage | SQLite | Postgres/Supabase | Zero-config for reviewers; abstracted behind repos so it's swappable. |
| Schema management | `create_all` on startup **+** Alembic migrations included | Migrations only | Frictionless first run, while still shipping a real migration for production discipline. |
| Rich-text format | HTML | JSON (ProseMirror doc) | HTML renders anywhere, is human-readable, and trivially converts to a search projection. |
| Markdown import | Tiny in-house converter | `markdown` / `mistune` lib | Avoids a heavy dependency for a small, well-scoped feature. |
| Collaboration | Sharing + access control | Real-time CRDT sync | Real-time is out of scope for the timebox (see KNOWN_LIMITATIONS.md). |
| Auth | Seeded users + JWT | Full registration/OAuth | Matches the assignment; keeps focus on core product surfaces. |

---

## 6. What I Would Harden With More Time

- Split the frontend bundle (route-level code splitting) to drop the main chunk
  under 500 kB.
- Add frontend component tests (Vitest + Testing Library) alongside the backend
  suite.
- Move to Postgres for concurrent production writes and add per-document
  read/write role distinctions.
