# CodeMentor AI

Learn an unfamiliar codebase through cited answers, a visualizer, and tested practice.
Paste a public GitHub repository, ask questions, every factual claim carries file and
line citations validated before display, or the answer refuses plainly. No citation
toggle exists anywhere.

Final-year project, BS Computer Science, Abdul Wali Khan University Mardan.
Built in public over a 40-day plan, 31 Dec 2026 to 8 Feb 2027. Application first,
no marketing pages until the product works and a real demo video exists.

## Stack

- Backend: FastAPI (`backend/`), one `/v1` API for web and mobile, contract in `docs/api-contract.md`
- Web: React 19, TanStack Start, Tailwind, shadcn/ui restyled to the design tokens (`apps/web/`, shell landed Day 3)
- Mobile: Expo, thin client over the same API (`apps/mobile/`, shell landed Day 3)
- Data: Postgres (Neon free in production), Qdrant vectors plus BM25, Docker sandbox behind a provider seam
- Hosting at zero cost: Vercel web, Render backend, Neon database, Qdrant managed free

## Run locally

```bash
docker compose up -d          # Postgres and Qdrant
cd backend && pip install -r requirements-dev.txt
COOKIE_SECURE=0 uvicorn app.main:app --reload # http://localhost:8000/health
python -m pytest -q
cd ../apps/web && npm install && npm run dev   # http://localhost:3000
cd ../apps/mobile && npm install && npm start  # Expo, same account as web
```

## Rules the code keeps

Public repositories only, index pinned to a commit SHA, no stored GitHub credentials.
Hosted model with credits, keys server-side only. Free plan hard-capped, plan gates
checked server-side before expensive calls. Sandbox limits: 5s CPU, 256 MB, 64 KB
output, no network.
