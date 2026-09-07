# Zewelra Full Stack (Aligned)

## Structure
- `frontend/` React + Vite luxury jewellery UI
- `backend/` Express + MongoDB API

## 1) Backend
Copy `backend/.env.example` to `backend/.env` and fill values.

```bash
cd backend
npm install
npm run seed
npm run dev
```

Backend default: `http://localhost:5000`
Health: `http://localhost:5000/api/health`

## 2) Frontend
Copy `frontend/.env.example` to `frontend/.env`.

```bash
cd frontend
npm install
npm run dev
```

Frontend default: `http://localhost:5173`

## Google Login
Create a Google OAuth Web Client ID and set the same value in:
- frontend `.env`: `VITE_GOOGLE_CLIENT_ID=...`
- backend `.env`: `GOOGLE_CLIENT_ID=...`

Add `http://localhost:5173` and your production frontend domain to Google Authorized JavaScript origins.

## Auth flow
- Email register: `POST /api/auth/register`
- Email login: `POST /api/auth/login`
- Google login: `POST /api/auth/google`
- Current user: `GET /api/auth/me`
- Logout: client clears JWT; backend `/api/auth/logout` also returns success
- Account and checkout routes are protected in the frontend
- Admin route requires `role: admin`

## Production
Frontend: set `VITE_API_URL=https://YOUR-BACKEND-DOMAIN/api`
Backend: set `CLIENT_URL=https://YOUR-FRONTEND-DOMAIN` (comma-separated origins supported)

Do not commit real `.env` secrets.

## New jewellery image pack
High-quality generated jewellery assets are included in `frontend/src/assets/jewellery/` and are already wired into the homepage hero, product fallbacks, and sparkle cards.
