# AI Workflow

This is an AI-forward role, so here is an honest account of how AI tooling was
used to build DocFlow — where it helped, what I rejected, and how I verified the
result. The goal was **practical leverage without outsourcing judgment.**

---

## Tools Used

- **Claude (Anthropic)** — primary pair-programmer for scaffolding, boilerplate,
  and documentation drafting.
- **Editor/IDE autocomplete** — for line-level completions and repetitive
  edits.

---

## Where AI Materially Sped Things Up

1. **Backend scaffolding.** Generating the repetitive shape of the clean-
   architecture layers — repositories, services, Pydantic schemas, and the
   FastAPI dependency wiring — was fast to draft with AI and then refine. This
   saved the most time.
2. **Frontend boilerplate.** The reusable UI primitives (`Button`, `Input`,
   `Modal`, `Skeleton`, `EmptyState`) and the typed Axios wrappers were quick to
   produce and adjust.
3. **Tailwind styling.** Iterating on class lists for the responsive, dark-mode
   layout was much faster with AI suggestions than hand-writing every utility.
4. **Documentation.** First drafts of the README, architecture notes, and this
   file were AI-assisted, then edited for accuracy against the real code.
5. **Test enumeration.** AI helped brainstorm edge cases to cover (self-share,
   duplicate share, non-owner access, non-UTF-8 upload), which I then wrote and
   ran.

---

## What AI Output I Changed or Rejected

- **Business logic in routes.** Initial suggestions placed validation and
  authorization directly inside route handlers. I rejected this and pushed all of
  it into the service layer to honor the clean-architecture requirement.
- **`HTTPException` inside services.** The straightforward suggestion was to raise
  FastAPI's `HTTPException` from services. I replaced this with framework-agnostic
  **domain exceptions** + a central handler, so services don't depend on the web
  framework.
- **TipTap `CharacterCount` extension.** AI suggested the official
  `@tiptap/extension-character-count`. In practice its `characters()` returned `0`
  under React StrictMode's mount/remount timing. I **verified this in the browser**,
  removed the extension, and computed counts directly from the editor's plain text
  — simpler and version-proof.
- **Editor content syncing.** The first approach seeded the editor from empty
  state and synced via an effect, which raced with StrictMode and left the editor
  empty / counts at zero. I refactored to **mount the editor only after the
  document loads**, passing the real content as its initial value (keyed by
  document id). Caught by live browser testing, not by types.
- **A heavyweight Markdown library.** Rejected in favor of a small in-house
  converter to avoid an outsized dependency for a minor feature.
- **Over-broad CORS (`*`).** Tightened to an explicit, configurable origin list.

---

## How I Verified Correctness, UX, and Reliability

- **Automated tests.** 20 Pytest cases covering document CRUD + authorization,
  the full sharing flow and its validation rules, and upload validation. All
  green (`pytest` → `20 passed`).
- **Live API checks.** Exercised every endpoint against the running server
  (login → create → share → upload → reject-bad-type) and confirmed status codes
  and payloads.
- **Real browser walkthrough.** Ran both servers and drove the actual UI:
  logged in as both seeded users, created/edited documents, confirmed autosave
  fired a `PATCH` (200) after the 2s debounce, verified the live character/word
  count, and confirmed a document shared by `omkar` appeared under
  **Shared With Me** for `demo`. Several bugs above were found *only* this way.
- **Production build.** `npm run build` (with `tsc --noEmit`) passes with no type
  errors, confirming the TypeScript contracts hold.

**Principle:** AI accelerated the *typing*, but every architectural decision,
every security boundary, and every "does this actually work" check was verified
by running the code — not by trusting the generated output.
