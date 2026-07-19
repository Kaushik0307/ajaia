# Testing

## Automated Tests (Backend)

The backend ships with **20 Pytest tests**. Each test runs against a fresh
in-memory SQLite database seeded with the two demo users, so tests are fully
isolated and never touch your local `docflow.db`.

### How to run

```bash
cd backend
# activate the virtualenv first (see README), then:
pytest
```

Expected output:

```
tests/test_documents.py ......... (9)
tests/test_sharing.py ......      (6)
tests/test_upload.py .....        (5)
======================= 20 passed =======================
```

### What's covered

| File | Coverage |
| --- | --- |
| `tests/test_documents.py` | Create, list, get, update (rename + content), delete, persistence, title-required (422), title-max-length (422), auth required (401), non-owner cannot access (403), non-owner cannot delete (403) |
| `tests/test_sharing.py` | Owner can share & recipient sees it under "Shared With Me", cannot share with self (422), cannot share twice (409), unknown email (404), non-owner cannot share (403), revoke removes access (403 afterwards) |
| `tests/test_upload.py` | `.txt` → document, `.md` → converted HTML (headings/bold/lists), unsupported type rejected (422), non-UTF-8 rejected (422), auth required (401) |

---

## Manual Testing Checklist

Run backend (`:8000`) and frontend (`:5173`), then walk through:

### Auth
- [ ] Visit `/` while logged out → redirected to `/login`.
- [ ] Click a demo account chip → form auto-fills.
- [ ] Sign in → land on the dashboard; a welcome toast appears.
- [ ] Refresh the page → still logged in (session restored).
- [ ] Click Logout → redirected to login.

### Documents
- [ ] Click **New Document** → editor opens with an "Untitled document".
- [ ] Type a title and body → indicator shows "Unsaved changes" then "Saved" after ~2s.
- [ ] Press **Ctrl+S** → saves immediately.
- [ ] Use toolbar: Bold, Italic, Underline, H1, H2, bullet & numbered lists.
- [ ] Watch the live **word / character count** update as you type.
- [ ] Go **Back** → the document appears in "My Documents" with its title.
- [ ] Reopen it → content and formatting are preserved.
- [ ] Refresh / restart the backend → document still there (persistence).
- [ ] Delete a document (⋮ menu → Delete → confirm) → it disappears.

### Validation
- [ ] Clear the title and wait → "Title is required" toast; not saved blank.
- [ ] Title cannot exceed 100 characters (input is capped).

### Upload
- [ ] Click **Upload**, choose a `.txt` file → opens as a document with its text.
- [ ] Upload a `.md` file with `# heading`, `**bold**`, and `- list` → formatting converts.
- [ ] Try a `.png`/`.pdf` → rejected with "Unsupported file type" toast.

### Sharing
- [ ] As **omkar**, open a doc → **Share** → enter `demo@example.com` → success toast.
- [ ] Try sharing with `omkar@example.com` (self) → error.
- [ ] Share the same email again → "already shared" error.
- [ ] Share with `nobody@example.com` → "no user found" error.
- [ ] Log in as **demo** → the document appears under **Shared With Me** (with owner name).
- [ ] Open it as demo → can view/edit.
- [ ] As omkar, revoke demo's access → demo can no longer open it.

### Search (bonus)
- [ ] Type in the dashboard search box → results filter by title/content.
- [ ] Clear the search → normal sections return.

### UI / UX
- [ ] Toggle dark mode (moon/sun icon) → persists across reloads.
- [ ] Resize to mobile width → layout stays usable and responsive.
- [ ] Empty states render when a section has no documents.
- [ ] Loading skeletons appear briefly on first dashboard load.
