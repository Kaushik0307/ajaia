# Deployment Guide — Make DocFlow Live

This is a **click-by-click** guide to put DocFlow on the public internet so anyone
can use and test it. It takes ~20 minutes and uses **only free tiers** (no card
required).

You will deploy:
- **Backend** (FastAPI) → **Render**
- **Frontend** (React) → **Vercel**
- Source code → **GitHub** (both hosts deploy from it)

> **Why you have to do this part (not the AI):** deploying requires signing into
> your own GitHub/Render/Vercel accounts and authorizing them. Nobody else can do
> that for you. Everything else is already prepared — the config files, build
> commands, and environment variables below are correct and tested.

---

## Prerequisites (free, ~3 min)

Create these accounts if you don't have them (sign up with GitHub to make it fast):
- [github.com](https://github.com)
- [render.com](https://render.com) → "Get Started" → **Sign in with GitHub**
- [vercel.com](https://vercel.com) → "Sign Up" → **Continue with GitHub**

---

## Step 1 — Put the code on GitHub (~5 min)

A local git repository has **already been initialized and committed for you** (see
the bottom of this file). You just need to create an empty GitHub repo and push.

1. Go to [github.com/new](https://github.com/new).
2. Repository name: `docflow` · visibility: **Public** (so reviewers can see it) ·
   **do NOT** add a README/.gitignore (the project already has them).
3. Click **Create repository**. GitHub shows you a URL like
   `https://github.com/<you>/docflow.git`.
4. In a terminal, from the project folder (`C:\Users\HP\OneDrive\Desktop\honey`):

   ```bash
   git remote add origin https://github.com/<you>/docflow.git
   git branch -M main
   git push -u origin main
   ```

   If asked to log in, use your GitHub username + a **Personal Access Token** as
   the password (GitHub → Settings → Developer settings → Tokens), or sign in via
   the browser popup.

That's it — your code is on GitHub.

---

## Step 2 — Deploy the Backend to Render (~7 min)

1. Go to the [Render Dashboard](https://dashboard.render.com) → **New +** →
   **Web Service**.
2. **Connect** your GitHub and pick the `docflow` repo.
3. Render will detect Python. Fill in (most may auto-fill):
   - **Name:** `docflow-api`
   - **Root Directory:** `backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** **Free**
4. Expand **Advanced** → **Add Environment Variable** and add:
   | Key | Value |
   | --- | --- |
   | `PYTHON_VERSION` | `3.11.9` |
   | `SECRET_KEY` | any long random string (e.g. mash your keyboard) |
   | `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` |
   | `DATABASE_URL` | `sqlite:///./docflow.db` |
   | `BACKEND_CORS_ORIGINS` | `*`  *(temporary — you'll tighten this in Step 4)* |
5. Click **Create Web Service**. Wait for the log to show `Application startup
   complete`.
6. Copy your backend URL — it looks like `https://docflow-api.onrender.com`.
7. **Test it:** open `https://docflow-api.onrender.com/health` in a browser → you
   should see `{"status":"healthy"}`. Also try `/docs` for the interactive API.

> The database tables and the two demo users are created **automatically** on
> first startup — no manual migration or seeding needed.

> **Alternative (one click):** Because a `render.yaml` blueprint is included, you
> can instead choose **New + → Blueprint**, select the repo, and Render reads the
> config automatically. You'll still set `BACKEND_CORS_ORIGINS` afterward.

---

## Step 3 — Deploy the Frontend to Vercel (~5 min)

1. Go to the [Vercel Dashboard](https://vercel.com/dashboard) → **Add New…** →
   **Project**.
2. **Import** the `docflow` GitHub repo.
3. Configure:
   - **Root Directory:** click **Edit** → select **`frontend`**.
   - **Framework Preset:** Vite (auto-detected).
   - Build Command / Output are auto-filled (`npm run build` → `dist`).
4. Expand **Environment Variables** and add:
   | Key | Value |
   | --- | --- |
   | `VITE_API_BASE_URL` | `https://docflow-api.onrender.com/api` *(your Render URL + `/api`)* |
5. Click **Deploy**. When it finishes, copy your frontend URL, e.g.
   `https://docflow.vercel.app`.

---

## Step 4 — Connect them (fix CORS) (~2 min)

Right now the backend allows all origins (`*`). Lock it to your real frontend:

1. Back in **Render** → your `docflow-api` service → **Environment**.
2. Edit `BACKEND_CORS_ORIGINS` → set it to your Vercel URL **with no trailing
   slash**, e.g. `https://docflow.vercel.app`.
3. Save → Render redeploys automatically (~1 min).

---

## Step 5 — Verify the live app (~2 min)

1. Open your Vercel URL: `https://docflow.vercel.app`.
2. Log in with `omkar@example.com` / `password123` (or click the demo chip).
3. Create a document, type, watch it autosave.
4. Share it with `demo@example.com`, then log in as demo to see it.

**Share these with reviewers/testers:**
- Live URL: `https://docflow.vercel.app`
- Credentials: `omkar@example.com` / `password123` and `demo@example.com` / `password123`

---

## Important free-tier notes (tell your reviewers)

1. **Render free instances sleep after ~15 min idle.** The first request then
   takes ~30–60 seconds to wake up. **Warm it up** by opening the `/health` URL a
   minute before demoing or recording your video.
2. **SQLite is ephemeral on Render free tier.** The database lives on a disk that
   resets when the service restarts or redeploys. Effect: the two demo users and
   the welcome document are always re-created (so login and the demo always work),
   but documents *created by users* are lost on a restart. This is fine for a demo.
   - **To make data durable** (optional, ~5 min): in Render, add a **Disk** mounted
     at `/opt/render/project/src/backend` (or set `DATABASE_URL` to a free Render
     **PostgreSQL** instance — the code needs no changes because storage is behind
     the repository layer; just `pip install psycopg2-binary` and set the URL).

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Frontend loads but login fails / network error | CORS or wrong API URL | Ensure `VITE_API_BASE_URL` = Render URL + `/api`, and `BACKEND_CORS_ORIGINS` = exact Vercel URL (no trailing slash). Redeploy. |
| Backend build fails on Render | Python version | Ensure `PYTHON_VERSION=3.11.9` is set. |
| `404` on refresh of `/documents/1` in prod | SPA routing | Already handled by `frontend/vercel.json` rewrites — make sure Root Directory is `frontend`. |
| First request very slow | Render free instance was asleep | Open `/health` to wake it, then retry. |
| Login works but data disappeared | SQLite reset on redeploy | Expected on free tier; add a Disk or Postgres (see notes). |

---

## Git status

A local git repository has been initialized and an initial commit created for you,
so Step 1 is just "create repo + push". To confirm:

```bash
git log --oneline -1      # shows the initial commit
git status                # should be clean
```

If `git remote -v` shows nothing, add your GitHub remote as in Step 1.
