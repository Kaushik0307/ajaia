# Known Limitations

These features were **intentionally deprioritized** to keep the project within
the 4–6 hour timebox and to prioritize depth in the core surfaces (editing,
upload, sharing) as the assignment advises. Each is a deliberate scope cut, not
an oversight.

---

## 1. Real-time collaboration — not implemented

**What's missing:** simultaneous multi-user editing, live cursors, and presence
indicators.

**Why:** true real-time collaboration requires conflict resolution (operational
transforms or CRDTs), a WebSocket transport, and careful state reconciliation.
Doing it well is a multi-day effort on its own and would have consumed the entire
budget at the expense of a polished core. DocFlow instead delivers a solid
**asynchronous** collaboration model: shared access, autosave, and preserved
formatting. Two users can both edit a shared document; the last autosaved write
wins.

**Next step:** add a `y-websocket` / Yjs layer bound to the TipTap document, plus
a presence channel for cursors.

---

## 2. Version history — not implemented

**What's missing:** snapshots of past revisions and the ability to restore them.

**Why:** it needs a revision table, diffing/snapshot strategy, and a history UI.
Valuable, but secondary to getting create/edit/share/persist working reliably.
The current model always persists the latest state correctly.

**Next step:** append-only `document_versions` rows on save (throttled), with a
restore action that writes a chosen version back to `content`.

---

## 3. Comments / suggestions — not implemented

**What's missing:** inline comments and suggestion (track-changes) mode.

**Why:** this depends on anchoring annotations to positions in the rich-text
document and a resolve/threading workflow — a significant feature area that would
dilute the core slice. Not required by the core assignment.

**Next step:** a `comments` table keyed to document ranges, rendered as TipTap
marks with a side thread panel.

---

## Other, smaller notes

- **Access is single-tier.** A collaborator can view and edit; there is no
  separate read-only role. Owner-only actions (delete, manage sharing) *are*
  enforced.
- **SQLite, single-writer.** Perfect for this scope and for reviewers, but for
  production concurrency I'd move to Postgres (the repository layer makes this a
  config change).
- **Frontend bundle is one chunk.** Fine functionally; route-level code splitting
  is the obvious optimization.
- **Automated tests are backend-only.** The backend has 20 tests; frontend
  behavior was verified manually and via a real browser walkthrough (see
  AI_WORKFLOW.md). Frontend unit tests are the first thing I'd add next.
