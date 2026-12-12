# SocietySphere

Frontend for a residential society management system. React, Vite, TypeScript, Tailwind v4, `motion`, `lucide-react`. Four dashboards (admin, resident, security, staff) that run on either the real Express backend or built-in sample data. Besides the everyday pages (visitors, complaints, payments, bookings, notices) there are three safety pages: **Emergency** (SOS), **Deliveries** and **Daily help**.

## Run it

Live mode needs MongoDB, the backend and this app:

```powershell
# 1. MongoDB running locally, then once: cd ..\backend ; npm run seed
cd ..\backend ; npm start          # API on :5000
cd ..\societysphere ; npm run dev  # http://localhost:5174 (proxies /api to :5000)
```

Or double-click `start-demo.bat all` in the parent folder (starts the backend, Nivora and SocietySphere). `start-demo.bat` alone starts SocietySphere only, which is enough for sample-data mode.

| Command | What it does |
|---|---|
| `npm run dev` | dev server on :5174 |
| `npm run build` | type-check, then production build into `dist/` |
| `npm run preview` | serve the built `dist/` |
| `npm run typecheck` | TypeScript only |

Point at a different backend with `VITE_PROXY_TARGET=http://host:port npm run dev`, or set `VITE_API_URL` to call an API directly.

## Two modes

Open `/login`. The badge in the top bar shows which mode you are in.

- **Live data**: sign in with a real account. Everything is read from and written to the backend.
- **Sample data**: "Look around with sample data" needs no backend. Changes reset on reload.

Sign-in details are not kept in this repository. Create your own set with the script in `backend/`:

```
cd backend
node scripts/createDemoLogins.js "Green Valley Apartments" "<a file outside the project>"
```

It creates one society admin, two residents (A Block 1001 and 1002), a guard and a maintenance staff member, each with a random password, and writes the passwords to the file you name. It also deactivates every other account (nothing is deleted). Emails look like `admin@societysphere.example`, `resident@...`, `resident2@...`, `security@...`, `staff@...`.

`super_admin` and `vendor` accounts have no dashboard here and are turned away at sign-in.

## Demo route

1. `/` - landing page. Splash, then the animated campus map and phone.
2. `/login` - pick a role.
3. `/resident` - invite a visitor (gets a pass code), approve walk-ins, **press SOS**, **expect a delivery**, **add a maid or cook** (gets a daily gate code), raise a complaint, book a facility, see dues.
4. `/security` - check visitors in and out (invited guests need their pass code, walk-ins need the resident's approval). **Answer SOS alarms**, **log couriers**, **check daily help in by code**.
5. `/staff` - jobs assigned to you: add a note, mark done (needs a note). Routine tasks and shift summary.
6. `/admin` - 16 pages: complaints board, visitors, parking, payments, notices, polls, events, bookings, reports, records, **emergency** (alerts and the list of numbers), **deliveries**, **daily help** (attendance, bar a helper).

### Three-window demo

Sign-in is stored per browser profile, so two roles in the same browser would replace each other. Use three separate profiles (or one normal window, one private window, and a second browser).

1. Resident signs in as `resident@societysphere.example`, the guard as `security@societysphere.example` and the admin as `admin@societysphere.example`. All three are in Green Valley Apartments.
2. Resident: **Emergency**, pick a type, hold the button. The guard and admin windows show a dark banner within about 12 seconds, with a short beep once the page has been clicked. The guard presses "I am responding", the resident sees "Help is coming", the guard closes it with a note.
3. Resident: **Deliveries**, "Expect a delivery". Guard: **Deliveries**, "Log arrival", then "Handed over". The resident's Home shows it at the gate in between.
4. Resident: **Daily help**, "Add someone" and note the six digit code. Guard: **Daily help**, type the code, "Check in", later "Check out". The resident sees "Inside since..." and the attendance drawer fills in.
5. Resident invites a visitor and gets a pass code. The guard checks them in with it. Admin sees them on Overview.

With the real backend the pages re-read the changing data (visitors, alerts, deliveries, daily help, complaints) every 12 seconds while the tab is open. Sample mode has no second person, so it shows the same screens with sample data and a "Demo:" button where another role would act.

## What the backend does not cover

These work in sample mode and are limited or sample-only in live mode:

- Parking slots (the backend has no slot model, so they stay sample data).
- Payment reminders, blocking a booking slot, uploading documents, adding an office log entry by hand, unassigning a complaint. The UI shows a clear message.
- Online payment (Razorpay is not enabled on this server).
- Admins cannot approve visitors; only the resident can.
- Staff on-duty switch is read-only in live mode.
- Delivery codes are shown once, when the delivery is created. The backend never sends the code to the guard, so the guard logs couriers by name instead of by code.
- Daily-help QR passes only exist in live mode. Sample mode shows the six digit code.

## Data and code layout

- `src/api/` is the only place that talks to data. `stores.ts` holds state, `live.ts` converts backend documents to UI types and loads them, `client.ts` is the fetch wrapper, and each other file exposes actions (`operations`, `people`, `money`, `community`, `safety`, `deliveries`, `helpers`).
- `src/components/desk/` holds the screens the guard and the admin share (emergency, deliveries, daily help).
- `src/data/sample/` is the sample data used in sample mode.
- `src/pages/<role>/` holds each dashboard.
