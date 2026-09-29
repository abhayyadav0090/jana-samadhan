# Jan Samadhan – Backend

Express + MongoDB API with Claude-powered problem analysis.

## Run it

1. Start MongoDB locally (or use a free MongoDB Atlas URI).
2. In `server/`:
   ```
   cp .env.example .env      # then edit the values
   npm install
   npm run seed              # optional demo data (wipes the database!)
   npm run dev               # http://localhost:5000
   ```
3. In the project root: `npm install && npm run dev` (Vite proxies `/api` and `/uploads` to port 5000).

Demo logins after seeding (password `Password@123`): `citizen@demo.in`, `nit@demo.in`, `ism@demo.in`, `industry@demo.in`, `gov@demo.in`.

Run the logic tests with `npm test` (no database or API key needed).

## How the AI part works

When a citizen submits a problem (`POST /api/problems`):

1. **Duplicate check** – TF-IDF text similarity plus GPS distance against recent problems. A duplicate is merged into the original and raises its `reportCount`.
2. **Claude analysis** (`services/ai.js`) – returns category, urgency, impact, needed expertise tags, a one-line summary, and a spam flag. The first photo is sent to Claude as visual evidence. If there is no `ANTHROPIC_API_KEY`, or the call fails, a keyword fallback is used so the app never breaks.
3. **Priority** – `urgency*0.6 + impact*0.4`, scaled to 0-100, then High / Medium / Low.
4. **Human verification** – a government user approves or rejects (`PATCH /api/problems/:id/review`).
5. **University matching** – `GET /api/university/recommendations` scores verified problems by overlap between the AI's expertise tags and the university's expertise.
6. **Projects** – universities form teams and log milestones, industry offers mentorship / funding / prototyping, government sees stats.

## Endpoints

| Method | Path | Who |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | anyone |
| GET | `/api/auth/me`, `/api/auth/meta` | logged in / anyone |
| POST | `/api/problems` (multipart) | citizen |
| GET | `/api/problems/mine` | citizen |
| GET | `/api/problems` | government, university, industry |
| PATCH | `/api/problems/:id/review` | government |
| GET | `/api/university/recommendations` | university |
| POST | `/api/projects` | university |
| GET | `/api/projects` | university, industry, government |
| PATCH | `/api/projects/:id/progress` | university (owner), government |
| POST | `/api/projects/:id/support` | industry |
| GET | `/api/stats` | government |
