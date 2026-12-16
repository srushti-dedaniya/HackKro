# HackKro Platform — Backend API

Production-ready TypeScript / Express.js REST API for the **HackKro Platform**, supporting four role-based portals: **Participant**, **Judge / Evaluator**, **Placement Officer**, and **Mentor**. Built with MongoDB/Mongoose, JWT role-based authentication, Zod validation, and automated integration tests.

---

## 1. Technology Stack

- **Runtime:** Node.js (v18+)
- **Framework:** Express.js 4
- **Language:** TypeScript
- **Database:** MongoDB & Mongoose
- **Authentication:** JWT (`HS256`) with secure `HttpOnly` cookies, bcrypt password hashing, and per-role middleware guards
- **Validation:** Zod schemas
- **CORS:** Configured for credentials and explicit frontend origin
- **Cookie Parsing:** cookie-parser

---

## 2. Roles & Authentication

Supported roles: `participant`, `judge`, `placement_officer`, `mentor`.

- Registration supports role selection with role-specific required fields (college/course/year for participants; designation/organization for professional roles).
- Login validates the selected role against the stored account role and rejects mismatches with `HTTP 403`.
- Route guards: `requireParticipantAuth`, `requireJudgeAuth`, `requirePlacementOfficerAuth`, `requireMentorAuth`, `requireAnyAuth`.

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/signup` | Register account (participant / judge / placement_officer / mentor) | No |
| `POST` | `/login` | Authenticate with role selection and set HttpOnly cookie | No |
| `POST` | `/logout` | Clear session cookie | No |
| `GET` | `/me` | Get current logged-in profile from session | **Yes** |

---

## 3. API Endpoints

### Participant Profile (`/api/v1/participants`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `GET` | `/` | Get full participant profile | Participant |
| `PUT` | `/` | Update personal, college, skills, links & resume | Participant |

### Opportunities (`/api/v1/opportunities`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `GET` | `/` | List opportunities with search, category, status & mode filters | No |
| `GET` | `/:id` | Get opportunity specifications, rounds, and rules | No |

### Registrations (`/api/v1/registrations`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/` | Register for opportunity with pass ID generation and duplicate prevention | Participant |
| `GET` | `/my` | List authenticated participant's active registrations | Participant |
| `GET` | `/:id` | Get single registration details | Participant |
| `PATCH` | `/:id/cancel` | Cancel registration | Participant |

### Teams & Squads (`/api/v1/teams`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/` | Create team and generate invite code | Participant |
| `GET` | `/my` | List participant's active teams | Participant |
| `POST` | `/join` | Join squad with invite code (enforces team capacity) | Participant |
| `GET` | `/invitations/my` | View pending team invitations | Participant |
| `PATCH` | `/invitations/:id` | Accept or decline invitation | Participant |
| `GET` | `/:id` | Get squad details and members | Participant |

### Submissions (`/api/v1/submissions`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/` | Submit deliverable URL (GitHub / Figma / Loom / Drive) | Participant |
| `GET` | `/my` | View deliverable submission history & jury remarks | Participant |
| `GET` | `/:id` | View single submission details | Participant |

### Notifications (`/api/v1/notifications`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `GET` | `/` | Get announcements, milestones & alerts | Participant |
| `PATCH` | `/:id/read` | Mark single notification as read | Participant |
| `PATCH` | `/read-all` | Mark all notifications as read | Participant |

### Judge (`/api/v1/judge`)
All routes protected by `requireJudgeAuth` (role `judge`).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/dashboard` | Judge dashboard stats, assigned rounds, deadlines & pending queue |
| `GET` | `/events` | Assigned events/rounds with search & status filters |
| `GET` | `/submissions` | Scoped submission queue with event, round & status filters |
| `GET` | `/submissions/:id` | Blind submission detail with backend rubric |
| `POST` | `/evaluations/draft` | Save draft evaluation with server-calculated totals |
| `POST` | `/evaluations/submit` | Submit locked final evaluation |
| `GET` | `/evaluations/history` | Evaluation history for the authenticated judge |
| `GET` | `/evaluations/:id` | Single evaluation detail (owner-scoped) |

### Placement Officer (`/api/v1/placement`)
All routes protected by `requirePlacementOfficerAuth` (role `placement_officer`).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/dashboard` | Placement KPIs, recent drives & application summary |
| `GET` | `/drives` | List placement drives with search/filter |
| `GET` | `/drives/:id` | Get single drive detail |
| `POST` | `/drives` | Create placement drive |
| `PUT` | `/drives/:id` | Update placement drive |
| `PATCH` | `/drives/:id/close` | Close placement drive |
| `DELETE` | `/drives/:id` | Delete placement drive |
| `GET` | `/applications` | List applications with search/filter |
| `POST` | `/applications` | Create application (enforces eligibility, duplicates, closed drives) |
| `PATCH` | `/applications/:id/status` | Update application stage; syncs student placement status when `Selected` |
| `GET` | `/students` | Discover candidates with branch, year, CGPA, skills & placement filters |
| `GET` | `/students/:id` | Student detail with academic info & application history |
| `GET` | `/reports` | Placement summary report and company breakdown |
| `GET` | `/reports/export` | Export placement report as CSV |

### Mentor (`/api/v1/mentor`)
All routes protected by `requireMentorAuth` (role `mentor`).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/dashboard` | Mentor dashboard stats, assigned teams & upcoming sessions |
| `GET` | `/profile` | Get mentor profile, expertise & availability |
| `PUT` | `/profile` | Update mentor profile, expertise, availability slots & links |
| `GET` | `/teams` | List assigned teams with event/status filters |
| `GET` | `/teams/:teamId` | Team detail: members, milestones, submissions & updates |
| `PATCH` | `/teams/:teamId/progress` | Update milestones, progress percent, status & updates |
| `GET` | `/sessions` | List mentoring sessions |
| `POST` | `/sessions` | Schedule mentoring session |
| `PUT` | `/sessions/:id` | Update mentoring session |
| `PATCH` | `/sessions/:id/cancel` | Cancel mentoring session |
| `GET` | `/doubts` | Doubt thread summaries for assigned teams |
| `GET` | `/doubts/:teamId` | Team conversation history |
| `POST` | `/doubts/:teamId` | Send doubt reply / resource message |
| `GET` | `/feedback` | List mentor feedback records |
| `POST` | `/feedback` | Create feedback/remark for a team/session |
| `GET` | `/analytics` | Mentoring hours, ratings, team progress & session history |

---

## 4. Seeded Development Accounts

| Role | Email | Password |
|---|---|---|
| Participant | `aarav.sharma@example.com` | `Password123!` |
| Participant | `diya.patel@example.com` | `Password123!` |
| Judge | `judge.mehta@hackkro.com` | `JudgePass123!` |
| Judge | `judge.kapoor@hackkro.com` | `JudgePass123!` |
| Placement Officer | `placement.officer@hackkro.com` | `PlacementPass123!` |
| Mentor | `mentor.anand@hackkro.com` | `MentorPass123!` |
| Mentor | `mentor.priya@hackkro.com` | `MentorPass123!` |

Seed service also creates sample opportunities, registrations, teams, submissions, rubrics, judge assignments, placement drives/applications, mentor assignments, sessions, messages, feedback, and notifications.

---

## 5. Environment Variables

Create `.env` inside `Backend/`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/hackkro_participant_db
JWT_SECRET=hackkro_dev_jwt_secret_key_2026_super_secure
FRONTEND_URL=http://localhost:3000
COOKIE_DOMAIN=localhost
```

---

## 6. Running the Backend

```bash
# Install dependencies
npm install

# Start development server with hot-reload
npm run dev

# Or build & start production server
npm run build
npm start

# General API integration tests
npm test

# Role-specific integration test suites
npm run test:auth        # 10 scenarios
npm run test:judge       # 23 tests
npm run test:placement   # 19 tests
npm run test:mentor      # 21 tests
```

Tests require the dev server running on `http://localhost:5000/api/v1` and MongoDB at `localhost:27017`.
