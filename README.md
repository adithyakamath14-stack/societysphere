# Nivora - Every Community. One Platform.

A society (apartment community) management app built with the MERN stack: visitor and delivery passes, gate console for
guards, home-services marketplace, community, SOS, payments, amenity booking, shift roster and more.

For what each feature does, its rules and the API, see **[FEATURES.md](FEATURES.md)**. This file is the setup guide.

## Roles

| Role | Can do |
|---|---|
| Super Admin | Create and manage societies and admins |
| Society Admin | Approve residents, post notices, run complaints, billing, amenities, vendors |
| Resident | Pre-approve visitors, book services and amenities, pay dues, raise complaints, SOS |
| Security / Guard | Gate console, scan passes, check daily help in/out, respond to SOS |
| Staff / Vendor | Shifts, service jobs and schedule |

## Tech stack

- **Backend**: Node.js, Express, MongoDB (Mongoose), Socket.io, JWT, bcryptjs, Razorpay, Cloudinary, Nodemailer, web-push
- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Axios, Leaflet, html5-qrcode
- **Tests**: Jest + Supertest (`backend/tests`)

## Project structure

```
backend/
  models/       MongoDB schemas
  routes/       API routes (/api/...)
  middleware/   auth, error handling, input sanitising
  utils/        helpers (slots, passes, notifications, insights...)
  content/      in-app user manuals per role
  scripts/      createAdmin.js, seedData.js, seedCommunity.js
  tests/        Jest tests
  server.js     Express + Socket.io entry point
frontend/
  src/pages/        screens
  src/components/   reusable UI
  src/contexts/     auth, language, location, socket
  src/i18n/         English / Hindi / Telugu
  public/           PWA manifest, icons, service worker
```

## Quick start (about 5 minutes)

**Needs:** Node.js 16+, and MongoDB (local, or a free MongoDB Atlas cluster).

### 1. Backend

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`. The minimum to run:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/mygate     # Atlas: mongodb+srv://user:pass@cluster.mongodb.net/mygate
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
```

```bash
npm run dev        # http://localhost:5000  (health check: /api/health)
```

### 2. Frontend (new terminal)

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

### 3. Create the first admin and (optionally) demo data

```bash
cd backend
npm run create-admin          # super admin: admin@mygate.com / admin123  (change it!)
npm run seed                  # optional demo data, see below
```

Custom admin: `npm run create-admin <email> <password> "<name>" <phone> <super_admin|society_admin>`.
Later admins can be created from the Societies screen, or `POST /api/auth/create-admin` with a super admin's token
(a `society_admin` also needs a `societyId`).

New accounts verify email and mobile with a 6-digit code. With no email or SMS configured, the code is printed in the
backend terminal.

## Demo data (`npm run seed`)

Creates 2 societies, about 30 users, and sample visitors, deliveries, vehicles, notices, complaints, payments, bookings,
notifications, home-service vendors and bookings, community posts, daily help, documents, votes, upkeep jobs and shifts.

> **The seed deletes existing data first. Never run it against production.**

| Role | Login | Password |
|---|---|---|
| Super Admin | `superadmin@mygate.com` | `admin123` |
| Society Admin | `admin1@society.com` | `admin123` |
| Resident | `resident1@example.com` (also 2, 3...) | `resident123` |
| Security | `security1@example.com` | `security123` |
| Staff | `staff1@example.com` | `staff123` |
| Vendor | printed by the seed (`vendor1.<code>@example.com`) | `vendor123` |

## Optional services (the app runs without them)

Put these in `backend/.env`, then restart the backend.

| Service | Variables | Notes |
|---|---|---|
| **Password-reset email** | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS` | Gmail: turn on 2-Step Verification, create an App Password at myaccount.google.com/apppasswords. Any SMTP works (Brevo, SendGrid: host `smtp.sendgrid.net`, user `apikey`). Without it, the reset link prints in the backend terminal in development. |
| **Online payments** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Use Test Mode keys. Test card `4111 1111 1111 1111`, any future expiry/CVV/OTP. Without keys, admins can still record cash, cheque and UPI. Live keys need Razorpay KYC. Never put the secret in the frontend. |
| **Photos** | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Without it, photos go to `backend/uploads` (many hosts wipe this on deploy, so use Cloudinary in production). 5 MB max, JPG/PNG/GIF/WebP. |
| **Push notifications** | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Generate once: `npx web-push generate-vapid-keys`. Needs https (or localhost). iPhone: add the site to the Home Screen first. |
| **SMS** | `SMS_PROVIDER` (`console` default, `2factor`, `fast2sms`, `textbee`, `twilio`) plus that provider's key; Twilio uses `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`, `SMS_DEFAULT_COUNTRY_CODE` | `console` prints the text in the backend terminal. Twilio trial can only text verified numbers; India needs DLT registration. |
| **Camera QR scan** | none | Browsers allow the camera only on https or localhost. Over plain http on a phone, type the pass code instead. |

## Testing

```bash
cd backend
npm test
```

## Deployment

**Backend** (Render, Railway, Heroku or DigitalOcean): root folder `backend`, build `npm install`, start `npm start`.
Set `NODE_ENV=production`, `MONGODB_URI` (MongoDB Atlas: allow the host's IP, create a database user), a strong
`JWT_SECRET`, `FRONTEND_URL` (several origins can be comma-separated), plus any optional service variables above.
The live backend is on Render; `.github/workflows/keep-alive.yml` pings `/api/health` every 10 minutes so the free
instance does not sleep.

**Frontend** (Vercel or Netlify): root folder `frontend`, build `npm run build`, output `dist`. Add the redirect
`/* /index.html 200` so React Router works on refresh. Set `VITE_API_URL=https://<your-backend>/api` if the frontend and
backend are on different hosts.

**Checklist after deploying**

- [ ] Backend and frontend both load; `/api/health` responds
- [ ] CORS: `FRONTEND_URL` matches the frontend address exactly
- [ ] Strong `JWT_SECRET`, HTTPS on, default admin password changed, seed script never run
- [ ] Email, Razorpay and Cloudinary configured if you need them (uploads and push need persistent storage / https)
- [ ] Sign up, sign in, and one core flow (a visitor pass) work end to end

## Troubleshooting

| Problem | Fix |
|---|---|
| MongoDB connection failed | Check `MONGODB_URI`, that MongoDB is running, or Atlas IP allow-list and credentials |
| Port in use | Change `PORT` in `backend/.env`, or the Vite port in `frontend/vite.config.js` |
| CORS errors | `FRONTEND_URL` must match the address you open |
| Socket.io not connecting | Check CORS origins and that the host supports WebSockets |
| Cannot sign in as admin | In MongoDB, the user needs `isApproved: true` and `isActive: true` |
| "Module not found" | Delete `node_modules` and `package-lock.json`, run `npm install` |

## License

Educational project. Make sure you have proper accounts and permissions before using payment gateways and other
third-party services in production.
