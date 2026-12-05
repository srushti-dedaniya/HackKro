# HackKro Participant Dashboard — Full-Stack Application

Production-ready full-stack application for the **HackKro Participant Dashboard**, built for the official HackKro ecosystem. This repository contains the complete Next.js 14 frontend and a decoupled, modular Express.js + TypeScript + MongoDB backend.

---

## 1. Project Directory Structure

```text
HackKro_participant/
│
├── README.md                          # Root setup and architecture guide
│
├── Frontend/                          # Next.js 14 Participant Frontend
│   ├── app/                           # Next.js App Router pages and layouts
│   │   ├── layout.tsx                 # Root layout with Inter font and Sonner Toaster
│   │   ├── page.tsx                   # Root redirect to /participant/dashboard
│   │   ├── globals.css                # Tailwind design tokens & brand colors
│   │   ├── login/page.tsx             # Official HackKro Participant Sign In page
│   │   ├── signup/page.tsx            # Official HackKro Participant Registration page
│   │   └── participant/
│   │       ├── layout.tsx             # Protected shell with session verification guard
│   │       ├── dashboard/page.tsx     # Student Dashboard (Profile card, Stats, Tabs, Filters)
│   │       ├── explore/page.tsx       # Opportunities catalog with search, category & mode filters
│   │       ├── opportunities/[id]/    # Opportunity details, rounds, prizes, and registration modal
│   │       ├── my-opportunities/      # Registered competitions, pass IDs, milestone tracker
│   │       ├── teams/page.tsx         # Squad management, create team, join by code, invitations
│   │       ├── submissions/page.tsx   # Deliverables, GitHub repo links, mentor feedback
│   │       ├── profile/page.tsx       # Profile & Resume editor with skills & live strength meter
│   │       └── notifications/page.tsx # Announcements, deadlines, mark-as-read
│   │
│   ├── components/                    # UI Components
│   │   ├── participant/
│   │   │   ├── layout/                # Navbar.tsx (with functional Logout), Footer.tsx
│   │   │   ├── dashboard/             # ProfileCard, StatsCards, DashboardTabs, CompetitionsTab
│   │   │   ├── opportunities/         # OpportunityCard, RegistrationModal
│   │   │   ├── teams/                 # CreateTeamModal, JoinTeamModal
│   │   │   └── submissions/           # SubmitProjectModal
│   │   └── ui/                        # Radix UI and Shadcn primitives
│   │
│   ├── data/                          # Mock seed data and initial constants
│   ├── lib/                           # Frontend utilities & API client
│   │   └── participant/
│   │       ├── api.ts                 # Full backend integration client with HttpOnly cookies
│   │       ├── validations.ts         # Zod validation schemas
│   │       └── utils.ts               # Date formatters, pass ID formatters, helpers
│   │
│   ├── types/                         # TypeScript interfaces (Domain types)
│   ├── public/                        # Static assets and official brand icons
│   ├── .env.local                     # Environment variables for frontend
│   ├── package.json
│   ├── tsconfig.json
│   └── tailwind.config.ts
│
└── Backend/                           # Node.js + Express + TypeScript + MongoDB Backend
    ├── src/
    │   ├── config/
    │   │   ├── env.ts                 # Validated environment configuration with Zod
    │   │   └── db.ts                  # MongoDB connection with DNS resolution fix & graceful shutdown
    │   ├── controllers/               # Express request handlers
    │   │   ├── auth.controller.ts     # Signup, login, logout, me (JWT HttpOnly cookies)
    │   │   ├── profile.controller.ts  # Get and update participant profile & credentials
    │   │   ├── opportunity.controller.ts # Catalog with search, status, and category filtering
    │   │   ├── registration.controller.ts # Registration with HK pass ID format & duplicate prevention
    │   │   ├── team.controller.ts     # Squad creation, join codes, invitations, roster management
    │   │   ├── submission.controller.ts # Deliverable URLs, notes, and mentor reviews
    │   │   └── notification.controller.ts # Participant notifications & mark-read
    │   ├── middleware/
    │   │   ├── auth.middleware.ts     # JWT extraction from HttpOnly cookies & role verification
    │   │   └── error.middleware.ts    # Global centralized error handler
    │   ├── models/                    # Mongoose schemas & interfaces
    │   │   ├── participant.model.ts   # Participant credentials, college, skills, links
    │   │   ├── opportunity.model.ts   # Hackathons, ideathons, workshops, rounds, prizes
    │   │   ├── registration.model.ts  # HK-XXX-XXXXXX pass IDs, participation type, status
    │   │   ├── team.model.ts          # Squad rosters, leader reference, unique join codes
    │   │   ├── invitation.model.ts    # Team invitations & pending/accepted states
    │   │   ├── submission.model.ts    # Project deliverables, repositories, feedback
    │   │   └── notification.model.ts  # System notifications with read status
    │   ├── routes/                    # Express modular routes mounted under /api/v1
    │   ├── services/
    │   │   └── seed.service.ts        # Database seed service with official events & demo user
    │   ├── validators/                # Zod request payload schemas
    │   └── server.ts                  # Application bootstrap, CORS, cookie-parser, health check
    │
    ├── tests/
    │   ├── api.test.ts                # General module tests (14 test cases)
    │   └── auth-flow.test.ts          # End-to-end authentication tests (10 test scenarios)
    │
    ├── .env.example                   # Environment variable template
    ├── .env                           # Local environment configuration
    ├── package.json
    ├── tsconfig.json
    └── README.md                      # Backend-specific architecture and API documentation
```

---

## 2. Authentication System & Security Architecture

1. **New User Registration (`POST /api/v1/auth/signup`):**
   - **Form Fields:** Full Name, Email Address, Password, Confirm Password, College Name, Course / Branch, Graduation Year.
   - **Validation:** Required fields validated via Zod; password length >= 6; password and confirm password matching enforced.
   - **Duplicate Email Prevention:** Enforced in both application logic and MongoDB unique index. Duplicate registration attempts return `HTTP 409 Conflict`.
   - **Password Security:** Salted and hashed using `bcryptjs` (10 rounds). Plaintext passwords are never stored.
   - **Role Assignment:** Strictly locked to `"participant"` on the server; clients cannot select admin or organizer roles.
   - **Redirect Workflow:** Upon successful registration, returns `HTTP 201 Created` and redirects to `/login` without automatic login.

2. **User Login (`POST /api/v1/auth/login`):**
   - **Form Fields:** Email Address, Password.
   - **Verification:** Looks up participant by case-insensitive email and verifies password hash using bcrypt.
   - **Error Handling:** Returns generic `HTTP 401 Unauthorized` ("Invalid email address or password.") for unexisting emails or wrong passwords.
   - **Session Security:** Generates signed JWT (`HS256`, 7 days expiration) and sets a secure `HttpOnly`, `SameSite=lax` cookie named `token`.
   - **Redirect Workflow:** Returns `HTTP 200 OK` and redirects to `/participant/dashboard`.

3. **Protected Participant Dashboard:**
   - Client-side auth guard in [Frontend/app/participant/layout.tsx](file:///c:/Users/admin/OneDrive/Desktop/HackKro_participant/Frontend/app/participant/layout.tsx) checks `GET /api/v1/auth/me`.
   - Unauthenticated visitors are automatically redirected to `/login`.
   - Clicking **Logout** in the Navbar calls `POST /api/v1/auth/logout`, clears the HttpOnly cookie, and redirects to `/login`.
   - Protected APIs return `HTTP 401 Unauthorized` if no valid token is present.

---

## 3. Quick Start Guide

### Prerequisites
1. **Node.js** (v18 or later)
2. **MongoDB** running locally on `localhost:27017`

### Step 1: Start the Backend Server

```bash
cd Backend
npm install
npm run dev
```
Backend listens on **`http://localhost:5000`** with API base **`http://localhost:5000/api/v1`**.

### Step 2: Start the Frontend Application

```bash
cd Frontend
npm install
npm run dev
```
Frontend runs on **`http://localhost:3000`**.

---

## 4. How to Test Locally End-to-End

### Manual Browser Verification:
1. Navigate to **[http://localhost:3000/signup](http://localhost:3000/signup)**.
2. Fill in the registration form:
   - **Full Name:** e.g. `Rhea Kapoor`
   - **Email:** e.g. `rhea.kapoor@example.com`
   - **College:** e.g. `IIT Delhi`
   - **Course:** e.g. `B.Tech Computer Science`
   - **Graduation Year:** `2026`
   - **Password:** `Secret123!`
   - **Confirm Password:** `Secret123!`
3. Click **Create account**:
   - Success toast appears: *"Participant account registered successfully. Please sign in with your credentials."*
   - Page redirects to **[http://localhost:3000/login](http://localhost:3000/login)**.
4. Try registering again with the same email:
   - Error appears: *"An account with this email address already exists. Please sign in instead."* (HTTP 409).
5. On the Login page:
   - Try logging in with wrong password -> Error: *"Invalid email address or password."* (HTTP 401).
   - Enter correct credentials -> Success toast appears and redirects to **`/participant/dashboard`**.
6. On the Dashboard:
   - Verify the profile card displays Rhea Kapoor, IIT Delhi, B.Tech CS.
   - Refresh the page -> User remains authenticated (session persists via HttpOnly cookie).
7. In the Navbar:
   - Click the profile avatar and select **Logout**.
   - Session cookie is cleared and user is redirected to `/login`.
8. Try visiting `/participant/dashboard` again -> Automatically redirected back to `/login`.

---

## 5. Automated Verification Tests (All 10 Scenarios)

An automated integration test suite verifies all 10 authentication scenarios end-to-end against MongoDB:

```bash
cd Backend
npm run test:auth
```

### Test Suite Execution Output:
```text
=================================================
🧪 TESTING PARTICIPANT AUTHENTICATION FLOW (10 SCENARIOS)
=================================================

✅ MongoDB Connected successfully to database: hackkro_participant_db
Scenario 1: New participant registration...
  ✅ PASS: Scenario 1: Completely new user registers successfully (HTTP 201)

Scenario 2: Verify user document in MongoDB...
  ✅ PASS: Scenario 2: Registered user appears in MongoDB with hashed password and participant role

Scenario 3: Duplicate email registration check...
  ✅ PASS: Scenario 3: Duplicate email registration rejected (HTTP 409 Conflict)

Scenario 4: Login with correct password...
  ✅ PASS: Scenario 4: Registered user logs in successfully with HttpOnly cookie (HTTP 200)

Scenario 5: Login with incorrect password...
  ✅ PASS: Scenario 5: Incorrect password correctly rejected (HTTP 401 Unauthorized)

Scenario 6: Login with unregistered email...
  ✅ PASS: Scenario 6: Unregistered email cannot log in (HTTP 401 Unauthorized)

Scenario 7: Access /auth/me with session cookie...
  ✅ PASS: Scenario 7: Session cookie validates and returns participant profile (HTTP 200)

Scenario 8: Repeated session access (page refresh simulation)...
  ✅ PASS: Scenario 8: Repeated requests persist authentication session across page reloads

Scenario 9: Logout session...
  ✅ PASS: Scenario 9: Logout clears session cookie (HTTP 200)

Scenario 10: Access protected APIs after logout...
  ✅ PASS: Scenario 10: Unauthenticated/logged-out user cannot access protected participant APIs (HTTP 401)

=================================================
Summary: 10 passed, 0 failed.
=================================================
```

You can also run the full general API integration test suite anytime:
```bash
cd Backend
npm test
```
**Results:** **14 passed, 0 failed** (100% pass rate).

---

## 6. Week 2: Judge / Evaluator Dashboard Module

The Judge / Evaluator workspace extends the same HackKro codebase on branch `Srushti` while reusing the existing JWT `HttpOnly` cookie authentication, `Opportunity`, `Submission`, `Team`, and `Participant` schemas.

### Judge Routes (Frontend)
- `/judge/dashboard` — Overview stats, assigned events/rounds, upcoming deadlines, pending queue, recent evaluation activity
- `/judge/events` — Assigned events & rounds list with search & status filters (`all`, `upcoming`, `active`, `completed`)
- `/judge/submissions` — Scoped submission queue with search, event, round, review status, and evaluation status filters
- `/judge/submissions/[id]` — Blind submission preview + dynamic rubric scoring form, draft saving, and locked final evaluation submission
- `/judge/evaluations` — Active drafts and pending evaluations checklist
- `/judge/history` — Judge's personal evaluation history with score breakdown & audit timeline

### Judge APIs (`/api/v1/judge/*` — protected by `requireJudgeAuth`)
- `GET /api/v1/judge/dashboard`
- `GET /api/v1/judge/events`
- `GET /api/v1/judge/submissions`
- `GET /api/v1/judge/submissions/:id`
- `POST /api/v1/judge/evaluations/draft`
- `POST /api/v1/judge/evaluations/submit`
- `GET /api/v1/judge/evaluations/history`
- `GET /api/v1/judge/evaluations/:id`

### Seeded Development Judge Accounts
- **Judge 1 (Assigned to Winter CodeSprint & National Hackathon):** `judge.mehta@hackkro.com` / `JudgePass123!`
- **Judge 2 (Assigned exclusively to Smart Campus Ideathon — for cross-judge isolation testing):** `judge.kapoor@hackkro.com` / `JudgePass123!`

### Automated Judge Security & Workflow Tests
```bash
cd Backend
npm run test:judge
```
**Results:** **17 passed, 0 failed** (covers RBAC, role escalation prevention, assignment isolation, blind PII protection, negative/over-max/incomplete/tampered score rejection, draft persistence, final locking, duplicate prevention, and cross-judge isolation).

