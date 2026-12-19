# Babi Cars Website

A simple car-listing site for **Babi** that pulls posts from the public Telegram channel preview at `https://t.me/s/babiscar` and links visitors to `https://t.me/babiscar`.

## Structure

- `backend/` — Node.js + Express + TypeScript API
  - `GET /api/health`
  - `GET /api/cars` → `{ "cars": [...] }`
- `frontend/` — React + Vite + TypeScript UI

## Local development

### Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on `http://localhost:4000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and proxies `/api` to the backend.

## Deployment

### Backend on Render

Use the included `render.yaml` or create a Web Service manually:

- Root directory: `backend`
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Env vars:
  - `TELEGRAM_CHANNEL=babiscar`
  - `NODE_ENV=production`

### Frontend on Vercel

Import the repo into Vercel. The included `vercel.json` builds the frontend from the repo root.

Set this environment variable in Vercel:

- `VITE_API_URL` = your Render backend URL, e.g. `https://babi-backend.onrender.com`

## Notes

- The backend scrapes Telegram’s public channel preview (`t.me/s/<channel>`). If Telegram changes that page or the channel is private, the scraper may need adjustment.
- Car fields are extracted heuristically: title, description, optional price, image, post link, and date.
