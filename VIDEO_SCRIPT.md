# Walkthrough Video Script (~5 minutes)

An unlisted Loom or YouTube link is fine. Aim for 3–5 minutes, screen-share with
voiceover. Timings are guidance, not hard cuts.

---

## 0:00 – 0:30 · Introduction

> "Hi, I'm walking through **DocFlow**, a lightweight collaborative document
> workspace I built for this assignment. It's a full-stack app — a FastAPI +
> SQLite backend and a React 19 + TypeScript frontend — that lets users create,
> edit, upload, and share rich-text documents. My goal was a focused, polished
> product slice rather than a shallow Google Docs clone."

Show the login screen.

---

## 0:30 – 1:15 · Authentication & Dashboard

- Point out the two seeded demo accounts and click one to auto-fill.
- Sign in.

> "There's no registration by design — two seeded users, JWT auth. Notice the
> session persists on refresh, and there's a clean dashboard split into
> **My Documents** and **Shared With Me**."

- Show the dashboard: existing documents, the New Document and Upload buttons,
  loading skeletons/empty states if visible.
- Toggle **dark mode** to show theming.

---

## 1:15 – 2:30 · Editor (the core)

- Open a document.

> "The editor is built on TipTap. I've got bold, italic, underline, two heading
> levels, and bullet and numbered lists."

- Demonstrate each formatting button on some text.
- Type new content and **pause** — point at the indicator.

> "Autosave kicks in two seconds after I stop typing — you can see it go from
> 'Unsaved changes' to 'Saving' to 'Saved'. I can also hit **Ctrl+S** to save
> instantly."

- Press Ctrl+S.
- Point at the **live word/character count** at the bottom.
- Edit the title inline to show rename.
- Go back, reopen the doc.

> "Content and formatting are fully preserved — it's stored as HTML in SQLite, so
> it survives refreshes and restarts."

---

## 2:30 – 3:15 · Upload

- Click **Upload**, choose a `.md` file with a heading, bold text, and a list.

> "I can import a `.txt` or `.md` file and it becomes an editable document —
> notice the Markdown converted to real headings, bold, and lists."

- Try uploading an unsupported file (e.g. a `.png`).

> "Unsupported formats are rejected with a clear message, both in the UI and at
> the API."

---

## 3:15 – 4:15 · Sharing (the collaboration story)

- In a document you own, click **Share**, enter `demo@example.com`, confirm.

> "Sharing is by email. I'll share this with the demo user."

- Briefly show the validation:

> "The app prevents sharing with yourself and prevents duplicate shares, and
> returns proper error codes for unknown users."

- Log out, log in as **demo**.

> "Now as the demo user, the document shows up under **Shared With Me**, labeled
> with the owner's name — and I can open and edit it."

- Open the shared doc.

---

## 4:15 – 4:45 · Architecture & AI workflow

> "Under the hood the backend follows clean architecture — routes call services,
> services call repositories, repositories are the only thing that touches the
> database. No business logic lives in the routes, and services raise
> framework-agnostic domain errors that map to proper HTTP codes."

> "On AI: I used Claude to accelerate scaffolding, boilerplate, and docs — but I
> rejected suggestions that put logic in routes or coupled services to FastAPI,
> and I caught a couple of real editor bugs only by testing in a live browser.
> Twenty backend tests cover CRUD, sharing, and upload."

---

## 4:45 – 5:00 · Tradeoffs & Conclusion

> "I deliberately deprioritized real-time collaboration, version history, and
> comments — each is a large feature, and I chose depth in editing, upload, and
> sharing instead. That reasoning is documented in KNOWN_LIMITATIONS.md."

> "That's DocFlow — a focused, working, deployable collaborative editor. Thanks
> for watching."
