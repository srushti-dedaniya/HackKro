# HackKro Platform — Frontend

Production-ready, responsive Next.js 14 frontend for the **HackKro Platform**, featuring four role-based portals: **Participant**, **Judge / Evaluator**, **Placement Officer**, and **Mentor**.

---

## 1. Technology Stack

- **Framework:** Next.js 14 (App Router)
- **UI & Components:** React 18, TypeScript, Tailwind CSS 3.4
- **Primitives & Icons:** Radix UI, Lucide React
- **Forms & Validation:** React Hook Form, Zod
- **Notifications & Toasts:** Sonner
- **Package Manager:** npm

---

## 2. Design Identity & Branding

- **Brand Theme:** Clean light theme (`#f8fafc` background, `#ffffff` cards, subtle borders `#e2e8f0`).
- **Brand Colors:**
  - Primary Blue: `#2563eb`
  - Indigo Accent: `#4f46e5`
  - Emerald Success: `#059669`
  - Amber Warning/Points: `#f59e0b`
- **Navigation:** Role-specific horizontal navigation bars with responsive mobile sidebar/drawer navigation.

---

## 3. Portal Routes

### Authentication
| Route | Description |
|---|---|
| `/login` | Role-aware sign in with Participant / Judge / Placement / Mentor selector; redirects to matching dashboard |
| `/signup` | Role-aware registration with role-specific fields; redirects to `/login` |

### Participant Portal (`/participant/*`)
| Route | Key Features |
|---|---|
| `/participant/dashboard` | Profile card, 4 statistics cards, tabs (Competitions, Certificates, Profile Details), search, status filters, refresh |
| `/participant/explore` | Opportunities catalog with search and category/status/mode filters, registration modal |
| `/participant/opportunities/[id]` | Opportunity overview, eligibility, round timelines, prizes, instructions, registration action card |
| `/participant/my-opportunities` | Registered competitions, Pass IDs, round milestone tracker, deliverable submission trigger |
| `/participant/teams` | Active teams, members, leader badges, invite code copy, create/join team, invitations |
| `/participant/submissions` | Deliverable records, repo links, jury/mentor feedback, new submission modal |
| `/participant/profile` | Editable personal/college info, skills tag manager, resume URL, profile strength meter |
| `/participant/notifications` | Read/unread tracking, category filters, mark individual or all as read |

### Judge Portal (`/judge/*`)
| Route | Key Features |
|---|---|
| `/judge/dashboard` | Assigned events, upcoming deadlines, pending evaluation queue, recent activity |
| `/judge/events` | Assigned events & rounds with search and status filters |
| `/judge/submissions` | Scoped submission queue with event, round, review & evaluation filters |
| `/judge/submissions/[id]` | Blind submission preview, dynamic rubric scoring, draft saving, locked final submission |
| `/judge/evaluations` | Active drafts and pending evaluations checklist |
| `/judge/history` | Evaluation history with score breakdown & audit timeline |

### Placement Officer Portal (`/placement/*`)
| Route | Key Features |
|---|---|
| `/placement/dashboard` | Placement KPIs, recent drives, application summary |
| `/placement/drives` | Placement drive listing, create/edit/close/delete drive dialogs |
| `/placement/applications` | Application tracking with stage updates and candidate details |
| `/placement/students` | Candidate discovery with branch, academic year, CGPA, skills & placement status filters |
| `/placement/reports` | Placement summary reports, company breakdown, CSV export |

### Mentor Portal (`/mentor/*`)
| Route | Key Features |
|---|---|
| `/mentor/dashboard` | Assigned teams, upcoming sessions, pending doubts, action items |
| `/mentor/teams` | Assigned teams list with search, event & status filters |
| `/mentor/teams/[id]` | Team detail, roster, milestones, progress updates, submissions |
| `/mentor/sessions` | Mentoring sessions with list & calendar views, schedule/edit/cancel |
| `/mentor/doubts` | Doubt threads, team chat, resource sharing |
| `/mentor/feedback` | Feedback/remarks list and creation form |
| `/mentor/analytics` | Mentoring hours, ratings, team progress & session analytics |
| `/mentor/profile` | Mentor profile, expertise, experience, availability status & slots |

---

## 4. Folder Structure

```text
Frontend/
├── app/
│   ├── layout.tsx, page.tsx, globals.css
│   ├── login/page.tsx, signup/page.tsx
│   ├── participant/        # Participant portal pages & protected layout
│   ├── judge/              # Judge portal pages & protected layout
│   ├── placement/          # Placement Officer portal pages & protected layout
│   └── mentor/             # Mentor portal pages & protected layout
├── components/
│   ├── participant/        # Participant navbar/footer, dashboard, modals
│   ├── judge/layout/       # JudgeNavbar, JudgeFooter
│   ├── placement/layout/   # PlacementNavbar, PlacementFooter
│   ├── mentor/layout/      # MentorNavbar, MentorFooter
│   ├── common/MobileSidebar.tsx
│   └── ui/                 # Shadcn/Radix primitives
├── lib/
│   ├── participant/api.ts  # Auth + participant API client
│   ├── judge/api.ts
│   ├── placement/api.ts
│   └── mentor/api.ts
├── types/
│   ├── participant.ts, judge.ts, placement.ts, mentor.ts
└── package.json
```

---

## 5. Auth & Role Guards

- All portal layouts (`participant`, `judge`, `placement`, `mentor`) call `GET /api/v1/auth/me`.
- Unauthenticated users are redirected to `/login`.
- Authenticated users accessing another role's portal are redirected to their own dashboard.
- Logout clears the HttpOnly cookie via `POST /api/v1/auth/logout`.

---

## 6. Running the Project

```bash
# Install dependencies
npm install

# Run development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Start production server
npm run start
```

Ensure the backend is running on `http://localhost:5000` and `NEXT_PUBLIC_API_URL` points to its API base if customized.
