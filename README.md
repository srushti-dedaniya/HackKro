# HackKro — Full-Stack Platform (Participant, Judge, Placement & Mentor Portals)

Production-ready full-stack application for the **HackKro ecosystem**, built with a Next.js 14 App Router frontend and a decoupled, modular Express.js + TypeScript + MongoDB backend. The platform now ships with **four role-based portals** protected by JWT `HttpOnly` cookie authentication:

| Portal | Role | Dashboard Route |
|---|---|---|
| Participant | `participant` | `/participant/dashboard` |
| Judge / Evaluator | `judge` | `/judge/dashboard` |
| Placement Officer | `placement_officer` | `/placement/dashboard` |
| Mentor | `mentor` | `/mentor/dashboard` |

---

## 1. Project Directory Structure

```text
HackKro_participant/
│
├── README.md                          # Root setup and architecture guide
│
├── Frontend/                          # Next.js 14 App Router frontend
│   ├── app/
│   │   ├── layout.tsx                 # Root layout with Inter font and Sonner Toaster
│   │   ├── page.tsx                   # Root entry
│   │   ├── globals.css                # Tailwind design tokens & brand colors
│   │   ├── login/page.tsx             # Role-aware Sign In (Participant / Judge / Placement / Mentor)
│   │   ├── signup/page.tsx            # Role-aware Registration page
│   │   │
│   │   ├── participant/               # Participant Portal
│   │   │   ├── layout.tsx             # Protected participant shell with role guard
│   │   │   ├── dashboard/page.tsx     # Profile card, stats, competitions, certificates, profile tabs
│   │   │   ├── explore/page.tsx       # Opportunities catalog with search & filters
│   │   │   ├── opportunities/[id]/    # Opportunity details, rounds, prizes, registration modal
│   │   │   ├── my-opportunities/      # Registered competitions, pass IDs, milestone tracker
│   │   │   ├── teams/page.tsx         # Squad management, create team, join by code, invitations
│   │   │   ├── submissions/page.tsx   # Deliverable links, notes, mentor/jury feedback
│   │   │   ├── profile/page.tsx       # Profile & resume editor with skills & strength meter
│   │   │   ├── notifications/page.tsx # Announcements, deadlines, mark-as-read
│   │   │   ├── login/                 # Legacy nested login route
│   │   │   └── signup/                # Legacy nested signup route
│   │   │
│   │   ├── judge/                     # Judge / Evaluator Portal
│   │   │   ├── layout.tsx             # Protected judge shell with role guard
│   │   │   ├── dashboard/page.tsx     # Assigned events, pending queue, deadlines, activity
│   │   │   ├── events/page.tsx        # Assigned events & rounds with status filters
│   │   │   ├── submissions/page.tsx   # Scoped submission queue with search/filters
│   │   │   ├── submissions/[id]/      # Blind preview + rubric scoring, draft & final submit
│   │   │   ├── evaluations/page.tsx   # Active drafts and pending evaluations
│   │   │   └── history/page.tsx       # Evaluation history and audit timeline
│   │   │
│   │   ├── placement/                 # Placement Officer Portal
│   │   │   ├── layout.tsx             # Protected placement shell with role guard
│   │   │   ├── dashboard/page.tsx     # Placement KPIs, recent drives, applications overview
│   │   │   ├── drives/page.tsx        # Placement drive CRUD, close & delete drives
│   │   │   ├── applications/page.tsx  # Application tracking & stage updates
│   │   │   ├── students/page.tsx      # Candidate discovery & student placement profiles
│   │   │   └── reports/page.tsx       # Placement reports, company breakdown, CSV export
│   │   │
│   │   └── mentor/                    # Mentor Portal
│   │       ├── layout.tsx             # Protected mentor shell with role guard
│   │       ├── dashboard/page.tsx     # Assigned teams, upcoming sessions, action items
│   │       ├── teams/page.tsx         # Assigned teams with event & status filters
│   │       ├── teams/[id]/page.tsx    # Team detail, milestones, progress updates, submissions
│   │       ├── sessions/page.tsx      # Mentoring session scheduling (list & calendar views)
│   │       ├── doubts/page.tsx        # Doubt inbox & team chat/resource threads
│   │       ├── feedback/page.tsx      # Mentor feedback & remarks
│   │       ├── analytics/page.tsx     # Mentoring hours, ratings, session & team analytics
│   │       └── profile/page.tsx       # Mentor profile, expertise, availability slots
│   │
│   ├── components/
│   │   ├── participant/               # Participant navbar/footer, dashboard cards, modals
│   │   ├── judge/layout/              # JudgeNavbar.tsx, JudgeFooter.tsx
│   │   ├── placement/layout/          # PlacementNavbar.tsx, PlacementFooter.tsx
│   │   ├── mentor/layout/             # MentorNavbar.tsx, MentorFooter.tsx
│   │   ├── common/MobileSidebar.tsx   # Responsive mobile sidebar drawer
│   │   └── ui/                        # Shadcn/Radix primitives
│   │
│   ├── lib/
│   │   ├── participant/api.ts         # Auth + participant API client
│   │   ├── participant/utils.ts       # Date/format helpers
│   │   ├── participant/validations.ts # Zod validation schemas
│   │   ├── judge/api.ts               # Judge API client
│   │   ├── placement/api.ts           # Placement API client (incl. CSV download)
│   │   └── mentor/api.ts              # Mentor API client
│   │
│   ├── types/
│   │   ├── participant.ts             # Participant domain types
│   │   ├── judge.ts                   # Judge/Evaluation domain types
│   │   ├── placement.ts               # Placement drives/applications/students types
│   │   └── mentor.ts                  # Mentor teams/sessions/messages/feedback types
│   │
│   ├── public/                        # Static assets and brand icons
│   ├── .env.local                     # Frontend environment variables
│   └── package.json
│
└── Backend/                           # Node.js + Express + TypeScript + MongoDB API
    ├── src/
    │   ├── config/
    │   │   ├── env.ts                 # Validated environment configuration with Zod
    │   │   └── db.ts                  # MongoDB connection & graceful shutdown
    │   ├── controllers/
    │   │   ├── auth.controller.ts     # Role-aware signup, login, logout, me
    │   │   ├── profile.controller.ts  # Participant profile & resume
    │   │   ├── opportunity.controller.ts
    │   │   ├── registration.controller.ts
    │   │   ├── team.controller.ts
    │   │   ├── submission.controller.ts
    │   │   ├── notification.controller.ts
    │   │   ├── judge.controller.ts    # Judge dashboard, events, submissions, evaluations
    │   │   ├── placement.controller.ts# Dashboard, drives, applications, candidate discovery, reports/CSV
    │   │   └── mentor.controller.ts   # Dashboard, profile, teams, sessions, doubts, feedback, analytics
    │   ├── middleware/
    │   │   ├── auth.middleware.ts     # Cookie/Bearer JWT auth + per-role guards
    │   │   └── error.middleware.ts    # Centralized error handler
    │   ├── models/
    │   │   ├── participant.model.ts   # Role-aware account: participant | judge | placement_officer | mentor
    │   │   ├── opportunity.model.ts
    │   │   ├── registration.model.ts
    │   │   ├── team.model.ts
    │   │   ├── invitation.model.ts
    │   │   ├── submission.model.ts
    │   │   ├── notification.model.ts
    │   │   ├── rubric.model.ts
    │   │   ├── evaluation.model.ts
    │   │   ├── judge-assignment.model.ts
    │   │   ├── placement-drive.model.ts
    │   │   ├── placement-application.model.ts
    │   │   ├── mentor-assignment.model.ts
    │   │   ├── mentoring-session.model.ts
    │   │   ├── mentor-message.model.ts
    │   │   └── mentor-feedback.model.ts
    │   ├── routes/                    # Modular routes mounted under /api/v1
    │   │   ├── auth.routes.ts
    │   │   ├── profile.routes.ts
    │   │   ├── opportunity.routes.ts
    │   │   ├── registration.routes.ts
    │   │   ├── team.routes.ts
    │   │   ├── submission.routes.ts
    │   │   ├── notification.routes.ts
    │   │   ├── judge.routes.ts
    │   │   ├── placement.routes.ts
    │   │   └── mentor.routes.ts
    │   ├── services/seed.service.ts   # Seeds events, demo users for all roles, drives, teams, sessions
    │   ├── validators/                # Zod schemas (auth, judge, placement, mentor)
    │   └── server.ts                  # App bootstrap, CORS, cookie-parser, health check
    │
    ├── tests/
    │   ├── api.test.ts                # General API integration tests (14 test cases)
    │   ├── auth-flow.test.ts          # Authentication flow tests (10 scenarios)
    │   ├── judge-flow.test.ts         # Judge security & evaluation workflow tests (23 tests)
    │   ├── placement-flow.test.ts     # Placement officer workflow tests (19 tests)
    │   └── mentor-flow.test.ts        # Mentor workflow & isolation tests (21 tests)
    │
    ├── .env.example
    └── package.json
```

---

## 2. Role-Based Authentication & Security Architecture

1. **Registration (`POST /api/v1/auth/signup`):**
   - Supports role selection: `participant`, `judge`, `placement_officer`, `mentor`.
   - Participant fields: Full Name, Email, Password, Confirm Password, College, Course / Branch, Graduation Year.
   - Professional roles (Judge / Placement Officer / Mentor) require Designation and Organization.
   - Passwords are hashed with `bcryptjs` (10 rounds).
   - Duplicate email registration returns `HTTP 409 Conflict`.
   - New accounts receive default profile metadata and seeded dev assignments where applicable (e.g. judge assignments, mentor baseline assignment).
   - Redirects to `/login` after successful signup (no auto-login).

2. **Login (`POST /api/v1/auth/login`):**
   - Role selector on the login page (`Participant`, `Judge`, `Placement`, `Mentor`).
   - Verifies credentials and rejects role mismatches with `HTTP 403 Forbidden`.
   - Issues a signed JWT (`HS256`, 7 days) in an `HttpOnly`, `SameSite=lax` cookie named `token`.
   - Redirects users to their role dashboard:
     - `participant` → `/participant/dashboard`
     - `judge` → `/judge/dashboard`
     - `placement_officer` → `/placement/dashboard`
     - `mentor` → `/mentor/dashboard`

3. **Session Verification & Route Guards:**
   - `GET /api/v1/auth/me` returns the current session profile.
   - Backend guards: `requireParticipantAuth`, `requireJudgeAuth`, `requirePlacementOfficerAuth`, `requireMentorAuth`, `requireAnyAuth`.
   - Frontend layouts verify the role and redirect unauthorized sessions to `/login` or their own dashboard.
   - `POST /api/v1/auth/logout` clears the cookie and redirects to `/login`.

---

## 3. Feature Modules

### 3.1 Participant Dashboard (`/participant/*`)
- Profile card with stats, competitions, certificates and profile detail tabs.
- Explore opportunities with search, category, mode and status filters.
- Register solo or as a team, generate HackKro Pass IDs and track round milestones.
- Team creation, join by invite code, invitations and roster management.
- Deliverable submissions with GitHub/Figma/Loom/Drive links, feedback and notifications.
- Editable profile, skills manager, resume URL and live profile strength meter.

### 3.2 Judge / Evaluator Dashboard (`/judge/*`)
- Dashboard: assigned events, rounds, deadlines, pending evaluation queue and recent activity.
- Assigned events (`/judge/events`) with search and status filters.
- Scoped submissions (`/judge/submissions`) with event, round, review and evaluation filters.
- Blind submission preview and dynamic rubric scoring form (`/judge/submissions/[id]`).
- Save draft evaluations and submit locked final evaluations with server-side validation.
- My Evaluations (`/judge/evaluations`) and Evaluation History (`/judge/history`).
- APIs under `/api/v1/judge/*` protected by `requireJudgeAuth`:
  - `GET /dashboard`, `GET /events`, `GET /submissions`, `GET /submissions/:id`
  - `POST /evaluations/draft`, `POST /evaluations/submit`
  - `GET /evaluations/history`, `GET /evaluations/:id`

### 3.3 Placement Officer Dashboard (`/placement/*`)
- Dashboard with placement KPIs, recent drives and application status summary.
- Placement Drives (`/placement/drives`): create, edit, close and delete drives with eligibility criteria.
- Applications (`/placement/applications`): track applications and update stages (`Applied`, `Shortlisted`, `Interview`, `Selected`, `Rejected`); selecting a candidate syncs student placement status.
- Candidate Discovery (`/placement/students`): search/filter students by branch, academic year, CGPA, skills and placement status; view detailed profiles.
- Reports (`/placement/reports`): placement statistics, company breakdown and CSV export.
- APIs under `/api/v1/placement/*` protected by `requirePlacementOfficerAuth`:
  - `GET /dashboard`
  - `GET /drives`, `GET /drives/:id`, `POST /drives`, `PUT /drives/:id`, `PATCH /drives/:id/close`, `DELETE /drives/:id`
  - `GET /applications`, `POST /applications`, `PATCH /applications/:id/status`
  - `GET /students`, `GET /students/:id`
  - `GET /reports`, `GET /reports/export`

### 3.4 Mentor Dashboard (`/mentor/*`)
- Dashboard: assigned teams, upcoming sessions, pending doubts and action items.
- Assigned Teams (`/mentor/teams` and `/mentor/teams/[id]`): team roster, project details, milestones, progress updates and updates feed.
- Sessions (`/mentor/sessions`): schedule, edit and cancel mentoring sessions with calendar/list views.
- Doubts (`/mentor/doubts`): doubt threads and team chat with resource sharing.
- Feedback (`/mentor/feedback`): create and view feedback/remarks for teams and sessions.
- Analytics (`/mentor/analytics`): mentoring hours, team progress, ratings and session history.
- Profile (`/mentor/profile`): expertise areas, experience, availability status and available slots.
- APIs under `/api/v1/mentor/*` protected by `requireMentorAuth`:
  - `GET /dashboard`
  - `GET /profile`, `PUT /profile`
  - `GET /teams`, `GET /teams/:teamId`, `PATCH /teams/:teamId/progress`
  - `GET /sessions`, `POST /sessions`, `PUT /sessions/:id`, `PATCH /sessions/:id/cancel`
  - `GET /doubts`, `GET /doubts/:teamId`, `POST /doubts/:teamId`
  - `GET /feedback`, `POST /feedback`
  - `GET /analytics`

---

## 4. Seeded Development Accounts

The backend seeds demo accounts and sample data automatically on startup:

| Role | Email | Password |
|---|---|---|
| Participant | `aarav.sharma@example.com` | `Password123!` |
| Participant | `diya.patel@example.com` | `Password123!` |
| Judge (assigned to Winter CodeSprint & National Hackathon) | `judge.mehta@hackkro.com` | `JudgePass123!` |
| Judge (assigned exclusively to Smart Campus Ideathon) | `judge.kapoor@hackkro.com` | `JudgePass123!` |
| Placement Officer | `placement.officer@hackkro.com` | `PlacementPass123!` |
| Mentor (assigned to Winter CodeSprint & National Hackathon teams) | `mentor.anand@hackkro.com` | `MentorPass123!` |
| Mentor (assigned to Smart Campus Ideathon team) | `mentor.priya@hackkro.com` | `MentorPass123!` |

Additional sample participants (`rohan.mehta@example.com`, `ishita.rao@example.com`, `kabir.verma@example.com`) are seeded with `Password123!` for placement discovery and mentor/team demos.

---

## 5. Quick Start Guide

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

## 6. Manual End-to-End Verification

1. Open **[http://localhost:3000/signup](http://localhost:3000/signup)** and choose a role (Participant / Judge / Placement / Mentor).
2. Register a new account with valid details and confirm redirection to `/login`.
3. On **[http://localhost:3000/login](http://localhost:3000/login)**, select the matching role tab and sign in.
4. Verify role-based dashboard redirect:
   - Participant → `/participant/dashboard`
   - Judge → `/judge/dashboard`
   - Placement Officer → `/placement/dashboard`
   - Mentor → `/mentor/dashboard`
5. Try signing in with the wrong role tab → blocked with role mismatch error.
6. Refresh the page → session persists via HttpOnly cookie.
7. Click **Logout** → cookie cleared and redirected to `/login`.
8. Visit a protected route after logout → redirected back to `/login`.

---

## 7. Automated Test Suites

All integration tests run against the live backend at `http://localhost:5000/api/v1` and MongoDB:

```bash
cd Backend

# Authentication flow (10 scenarios)
npm run test:auth

# Judge security & evaluation workflow (23 passed, 0 failed)
npm run test:judge

# Placement officer workflow (19 passed, 0 failed)
npm run test:placement

# Mentor workflow & isolation (21 passed, 0 failed)
npm run test:mentor

# General API integration tests (14 test cases)
npm test
```

Coverage highlights:
- **Auth:** registration validation, duplicate email prevention, password hashing, login, wrong password, invalid email, session persistence, logout, protected endpoint access.
- **Judge:** RBAC & escalation prevention, assignment scoping, blind PII protection, score validation (negative/over-max/incomplete/tampered totals), draft persistence, final locking, duplicate prevention, cross-judge isolation, participant submission → judge evaluation → participant feedback loop.
- **Placement:** role isolation, dashboard stats, drive CRUD, closing drives, closed-drive application rejection, duplicate application prevention, application status → student placement sync, candidate multi-filter discovery, reports & CSV export.
- **Mentor:** role isolation, signup/login, profile & availability updates, dynamic dashboard, assigned teams, cross-mentor isolation, milestone progress updates, session scheduling/edit/cancel, chat/resource messaging, feedback validation, analytics.
