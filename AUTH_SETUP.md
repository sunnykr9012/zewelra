# Zewelra Authentication Setup

The code is wired for:

- Email/password registration
- Email/password login
- Persistent JWT session
- Logout
- Protected Account and Checkout routes
- Google Identity Services login
- Automatic user creation on first Google sign-in
- Existing-user login on later Google sign-ins

## 1. Backend local environment

Copy `backend/.env.example` to `backend/.env` and set:

```env
PORT=5000
MONGO_URI=YOUR_MONGODB_URI
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

Run:

```bash
cd backend
npm install
npm run dev
```

Verify:

`http://localhost:5000/api/health`

## 2. Frontend local environment

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

Run:

```bash
cd frontend
npm install
npm run dev
```

## 3. Google Cloud Console

Create an OAuth 2.0 Client ID with application type **Web application**.

Add Authorized JavaScript origins:

- `http://localhost:5173`
- Your production frontend origin, for example `https://zewelra-frontend.vercel.app`

Use the SAME client ID in:

- Frontend: `VITE_GOOGLE_CLIENT_ID`
- Backend: `GOOGLE_CLIENT_ID`

No Google client secret is needed for this Google Identity Services ID-token flow.

## 4. Production frontend (Vercel)

Set environment variables:

```env
VITE_API_URL=https://YOUR-BACKEND-DOMAIN/api
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

Then redeploy the frontend. Vite environment variables are baked into the production build, so changing them requires a redeploy.

## 5. Production backend (Render example)

Set:

```env
MONGO_URI=YOUR_MONGODB_URI
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_EXPIRE=7d
CLIENT_URL=https://YOUR-FRONTEND.vercel.app
GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

If you use both localhost and production while testing:

```env
CLIENT_URL=http://localhost:5173,https://YOUR-FRONTEND.vercel.app
```

## Why registration previously showed only "Registration failed"

The production frontend defaulted to a backend URL that was not configured/reachable. The new frontend now gives a clear server/configuration error instead of silently failing.

## Why "Continue with Google" previously appeared to do nothing

When `VITE_GOOGLE_CLIENT_ID` was missing, the old fallback button was disabled. The new version shows a clear configuration message and the real Google button is rendered when the client ID is present.
