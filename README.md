# PassFlow

A full-stack **Event Ticketing & Live QR Check-in Platform** built with the MERN stack, featuring atomic seat-hold checkout, **HMAC-SHA256 signed QR passes**, live camera gate verification, an **Organizer Studio**, and a protected **`/studio` Admin Dashboard** for monitoring logins and platform usage.

Styled with a bold, color-blocked **neo-pop Bento UI** (light and dark mode) powered by **React 19**, **Tailwind CSS v4**, **Framer Motion**, and **Anton / Titan One / Plus Jakarta Sans** typography.

---

## Features

### Attendees
- **Event Discovery (`/explore`)**: Search and filter live published events by title, city, venue, or category (`Tech`, `Music`, `Workshop`, `Conference`, `Sports`, `Comedy`, `Other`).
- **Tiered Pass Selection (`/events/:slug`)**: View real-time seat availability, apply percentage or flat promo codes, and lock seats atomically for **10 minutes** inside a MongoDB transaction.
- **Checkout (`/checkout/:bookingId`)**: Live countdown hold timer with three checkout modes:
  - **Free (`₹0`)** instant confirmation
  - **Razorpay** checkout popup + raw-body webhook verification
  - **Local Dev Payment Simulator** when Razorpay keys are omitted
- **Pass Vault (`/passes`)**: Tamper-proof **HMAC-SHA256 signed QR passes** with fullscreen gate display, PNG download, and token copy.

### Organizers (`/organizer/studio`)
- **Event Management**: Create, publish/draft, and delete multi-tier events with venue, schedule, and inventory caps.
- **Promo Code Engine (`/organizer/events/:eventId/promos`)**: Usage-capped percentage (with optional max discount) and flat `₹` coupons, toggleable on/off.
- **Live Gate Check-in Console (`/organizer/events/:eventId/checkin`)**: Camera QR scanner (`html5-qrcode`) plus manual pass-code/token lookup, constant-time HMAC signature verification, atomic duplicate-scan protection, tier attendance bars, searchable attendee roster, and CSV export.

### Admins (`/studio`)
- Protected by `ADMIN` role authentication (`GET/PATCH /api/admin/*`).
- Real-time monitoring for **total / 24h / 7d / failed logins**, user growth, gross revenue, conversion rate, QR check-in rate, active events, and promo redemptions.
- **14-day trend bar chart** (switchable between Logins, Signups, and Confirmed Bookings).
- **Live Activity Audit Feed** tracking `LOGIN`, `LOGIN_FAILED`, `GOOGLE_LOGIN`, `REGISTER`, `EMAIL_VERIFIED`, `LOGOUT`, `PASSWORD_RESET`, `EVENT_CREATED`, `BOOKING_HOLD`, `BOOKING_CONFIRMED`, `PASS_CHECKED_IN`, and `ROLE_UPDATED`.
- **User Directory** with `loginCount`, `lastLoginAt`, role filter/switcher (prevents self-demotion), and CSV export, plus a platform-wide **Events** view.

### Auth & Security
- JWT access tokens + HTTP-only refresh token cookies with automatic rotation (`trust proxy` enabled for Render/reverse proxies).
- Email signup with 6-digit OTP verification, resend cooldown, and password reset links.
- Google OAuth support (`google-auth-library`) with role selection.
- Transactional emails via **Brevo HTTP API** (with automatic console preview fallback in local development), including QR PNG ticket attachments.
- Security headers via `helmet`, strict CORS allowlist, `zod` input validation, and `bcryptjs` password hashing.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`client/`)** | React 19, Vite 8, Tailwind CSS v4, React Router 7, Framer Motion, Axios, Lucide Icons, `html5-qrcode`, Oxlint |
| **Backend (`server/`)** | Node.js (ESM), Express 5, MongoDB + Mongoose 9, JWT, `bcryptjs`, Zod 4, Razorpay, `qrcode`, `google-auth-library`, Helmet, Morgan |
| **Emails** | Brevo HTTP API (`BREVO_API_KEY`) with dev console fallback |

---

## Project Structure

```text
passflow/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   └── spatial/     # FloatingPillNav, GlassPanel, SpatialCanvas, SpatialPrimitives
│   │   ├── context/         # AuthContext, ThemeContext
│   │   ├── lib/             # Axios API client with token refresh
│   │   └── pages/
│   │       ├── admin/       # AdminStudioPage (/studio)
│   │       ├── auth/        # Login, Register, Verify Email, Forgot/Reset Password
│   │       ├── checkout/    # CheckoutPage with hold timer & Razorpay/dev simulator
│   │       ├── events/      # ExploreEventsPage, EventDetailPage
│   │       ├── organizer/   # Studio, Create Event, Promos, Gate Check-in
│   │       ├── passes/      # MyPassesPage (QR vault)
│   │       ├── DashboardPage.jsx
│   │       └── DesignSystemPage.jsx
│   ├── index.html
│   └── vercel.json          # SPA rewrite config
└── server/                  # Express + MongoDB backend
    └── src/
        ├── config/          # MongoDB connection
        ├── controllers/     # auth, event, promo, booking, payment, pass, checkin, admin
        ├── middlewares/     # JWT protect, requireVerified, authorizeRoles, errorHandler
        ├── models/          # User, Event, Booking, TicketPass, PromoCode, ActivityLog
        ├── routes/          # /api/* routers
        ├── scripts/         # makeAdmin.js CLI helper
        ├── services/        # activityService, bookingConfirmService, emailService, holdExpiryService
        ├── utils/           # AppError, qrSecurity (HMAC-SHA256), tokens
        ├── app.js
        └── server.js
```

---

## Local Setup

### Prerequisites
- **Node.js** 18+
- **MongoDB** (Atlas replica set recommended, required for multi-document transactions on seat holds & ticket minting)

### 1. Clone the repository
```bash
git clone https://github.com/pranjalguptanna-lang/PassFlow.git
cd PassFlow
```

### 2. Configure & start the Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your values:

```env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/passflow?retryWrites=true&w=majority

JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

QR_HMAC_SECRET=your_private_qr_signing_secret

# Optional: Google OAuth
GOOGLE_CLIENT_ID=

# Optional: Brevo HTTP API for real emails (falls back to console preview if omitted)
BREVO_API_KEY=
EMAIL_FROM="PassFlow <noreply@passflow.app>"

# Optional: Razorpay (leave blank to use the built-in local dev payment simulator)
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

Start the API server:
```bash
npm run dev
```

### 3. Configure & start the Frontend (`client/`)
Open a new terminal:
```bash
cd client
npm install
cp .env.example .env
```

Set `client/.env`:
```env
VITE_API_URL=http://localhost:5001/api
```

Start Vite dev server:
```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Promoting an Admin Account (`/studio`)

1. Register and verify your account through the app UI.
2. Run the helper script from `server/`:
   ```bash
   node src/scripts/makeAdmin.js your-email@example.com
   ```
3. Sign out and sign back in to refresh your session token.
4. Visit **http://localhost:5173/studio** (or `https://<your-domain>/studio` in production).

---

## Frontend Routes

| Route | Access | Description |
| --- | --- | --- |
| `/explore` | Public | Browse, search, and filter live events |
| `/events/:slug` | Public | Event details, tier selector, promo validation |
| `/design-system` | Public | UI tokens and component showcase |
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password/:token` | Public | Authentication flows |
| `/dashboard` | Authenticated | Account overview and quick links |
| `/passes` | Authenticated | QR Pass Vault with PNG download |
| `/checkout/:bookingId` | Authenticated | 10-minute seat hold checkout |
| `/organizer/studio` | Organizer / Admin | Organizer metrics and event list |
| `/organizer/events/new` | Organizer / Admin | Create a multi-tier event |
| `/organizer/events/:eventId/promos` | Organizer / Admin | Manage event promo codes |
| `/organizer/events/:eventId/checkin` | Organizer / Admin | Live QR gate scanner & roster |
| `/studio` | Admin only | Platform logins, analytics, audit log & user management |

---

## API Overview

Base URL: `/api`

- **Health**: `GET /health`
- **Auth (`/api/auth`)**: `POST /register`, `POST /verify-otp`, `POST /resend-otp`, `POST /login`, `POST /google`, `POST /refresh`, `POST /logout`, `POST /forgot-password`, `POST /reset-password/:token`, `GET /me`, `PATCH /select-role`
- **Events (`/api/events`)**: `GET /`, `GET /:slug`, `GET /organizer/me`, `POST /`, `PATCH /:id`, `DELETE /:id`
- **Promos (`/api/promos`)**: `POST /validate`, `POST /`, `GET /event/:eventId`, `PATCH /:id/toggle`
- **Bookings (`/api/bookings`)**: `POST /hold`, `GET /me`, `GET /:id`, `POST /:id/cancel`
- **Payments (`/api/payments`)**: `POST /create-order`, `POST /verify`, `POST /webhook` (raw body)
- **Passes (`/api/passes`)**: `GET /me`, `GET /booking/:bookingId`
- **Check-in (`/api/checkin`)**: `POST /scan`, `GET /event/:eventId/summary`
- **Admin (`/api/admin`)**: `GET /overview`, `GET /users`, `PATCH /users/:userId/role`, `GET /activity`, `GET /events`

---

## Deployment Notes

- **Frontend (Vercel)**: Set root directory to `client`, configure `VITE_API_URL` to your deployed API URL (`https://<api-host>/api`). SPA routing is pre-configured in `client/vercel.json`.
- **Backend (Render / Node host)**: Set root directory to `server`, start command `npm start`, and configure all required env vars plus `CLIENT_URL` (comma-separated origins allowed for CORS and cookies). `trust proxy` is enabled so `Secure` refresh cookies work properly over HTTPS.

---

## Useful Scripts

```bash
# Backend
cd server
npm run dev       # Start with nodemon
npm start         # Start production server

# Frontend
cd client
npm run dev       # Start Vite dev server
npm run build     # Build production bundle to dist/
npm run lint      # Run oxlint
npm run preview   # Preview production build
```

---

## License

ISC
