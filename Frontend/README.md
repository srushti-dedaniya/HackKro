# HackKro – Participant Dashboard (Frontend)

Production-ready, responsive Next.js 14 frontend for the **HackKro Participant Module**. Designed to seamlessly match the official HackKro student dashboard layout and design system.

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
  - Primary Blue: `#2563eb` (HSL `221.2 83.2% 53.3%`)
  - Indigo Accent: `#4f46e5`
  - Emerald Success: `#059669`
  - Amber Warning/Points: `#f59e0b`
- **Navigation:** Single unified horizontal navigation bar across all pages. No duplicate navigation, no sidebars. Responsive mobile drawer navigation.

---

## 3. Project & Folder Structure

```text
HackKro_participant/
│
├── app/
│   ├── layout.tsx                     # Root HTML & body layout with Inter font and Sonner Toaster
│   ├── page.tsx                       # Root route -> redirects to /participant/dashboard
│   ├── globals.css                    # Tailwind tokens, variables, and card-hover utilities
│   └── participant/
│       ├── layout.tsx                 # Participant shell with single Navbar and Footer
│       ├── dashboard/
│       │   └── page.tsx               # Student Dashboard (Profile card, Stats, Tabs, Filters)
│       ├── explore/
│       │   └── page.tsx               # Opportunities catalog with live search & filters
│       ├── opportunities/
│       │   └── [id]/
│       │       └── page.tsx           # Full opportunity specifications, rounds, and registration
│       ├── my-opportunities/
│       │   └── page.tsx               # Registered hackathons, pass IDs, and round milestone tracker
│       ├── teams/
│       │   └── page.tsx               # Squad management, create team, join by code, invitations
│       ├── submissions/
│       │   └── page.tsx               # Deliverables, GitHub repo links, feedback reviews
│       ├── profile/
│       │   └── page.tsx               # Profile & Resume editor with skills manager and live strength meter
│       └── notifications/
│           └── page.tsx               # Announcements, milestone updates, mark-as-read
│
├── components/
│   ├── participant/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx             # Single horizontal navigation bar with mobile drawer
│   │   │   └── Footer.tsx             # Clean student footer
│   │   ├── dashboard/
│   │   │   ├── ProfileCard.tsx        # Participant avatar, points, contact info, strength meter
│   │   │   ├── StatsCards.tsx         # 4 KPI cards (Registrations, Ongoing, Certificates, Points)
│   │   │   ├── DashboardTabs.tsx      # Tab controller + refresh button
│   │   │   ├── CompetitionsTab.tsx    # Search, status segmented filters, list & empty state
│   │   │   ├── CertificatesTab.tsx    # Digital credentials and verify links
│   │   │   └── ProfileDetailsTab.tsx  # Detailed student info grid & resume
│   │   ├── opportunities/
│   │   │   ├── OpportunityCard.tsx    # Opportunity listing card with tags and prize pool
│   │   │   └── RegistrationModal.tsx  # Solo, Create Team, or Join Team registration modal
│   │   ├── teams/
│   │   │   ├── CreateTeamModal.tsx    # Team creation dialog
│   │   │   └── JoinTeamModal.tsx      # Team joining by 8-character code
│   │   └── submissions/
│   │       └── SubmitProjectModal.tsx # Project deliverable submission modal
│   └── ui/                            # Shadcn UI primitives (Button, Badge, Card, Dialog, Tabs, etc.)
│
├── data/
│   └── mock/
│       └── mock-data.ts               # Isolated mock datasets (profile, opportunities, teams, etc.)
│
├── lib/
│   └── participant/
│       ├── api.ts                     # API service layer with localStorage persistence and reactive updates
│       ├── validations.ts             # Zod validation schemas
│       └── utils.ts                   # Date formatting, deadline calculators, cn utility
│
├── types/
│   └── participant.ts                 # Full TypeScript interfaces for all domain entities
│
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

---

## 4. Participant Routes

| Route | Page | Key Features |
|---|---|---|
| `/` | Root | Automatically redirects to `/participant/dashboard` |
| `/participant/dashboard` | Dashboard | Profile card, 4 statistics cards, tabs (Competitions, Certificates, Profile Details), search, status filters, and refresh |
| `/participant/explore` | Explore Opportunities | Catalog listing, debounced search, category/status/mode filters, opportunity cards, registration modal |
| `/participant/opportunities/[id]` | Opportunity Details | Detailed overview, eligibility, round timelines, prizes, instructions, sticky registration action card |
| `/participant/my-opportunities` | My Opportunities | Registered competitions, Pass IDs, round milestone tracker, deliverable submission trigger |
| `/participant/teams` | My Teams | Active teams, members list, team leader badges, invite code copy, create team, join with code, invitations |
| `/participant/submissions` | My Submissions | Project deliverable records, repo links, jury review feedback, new submission modal |
| `/participant/profile` | My Profile | Editable personal info, college/course details, interactive skills tag manager, resume URL, live strength meter |
| `/participant/notifications` | Notifications | Read/unread tracking, category filters, mark individual or all notifications as read |

---

## 5. Mock Data & Reactive State Layer

All sample data is strictly decoupled in `data/mock/mock-data.ts` and interfaced through `lib/participant/api.ts`.
- Changes (registrations, team creations, submissions, profile updates, notification reads) persist in the browser's `localStorage` with key prefix `hk_participant_`.
- A reactive custom event (`hk_storage_update`) notifies components in real-time across routes so that stats, counters, and badges remain perfectly synchronized.

---

## 6. Future Backend Integration

When integrating with the official HackKro production backend:
1. Set `NEXT_PUBLIC_API_URL` in `.env.local` to the backend endpoint.
2. In `lib/participant/api.ts`, flip `USE_MOCK_DATA = false`.
3. Wire the functions in `lib/participant/api.ts` to your production endpoints:
   - `GET /api/participant/me` & `PATCH /api/participant/me`
   - `GET /api/opportunities` & `GET /api/opportunities/:id`
   - `GET /api/participant/registrations` & `POST /api/participant/registrations`
   - `GET /api/participant/teams` & `POST /api/participant/teams` & `POST /api/participant/teams/join`
   - `GET /api/participant/submissions` & `POST /api/participant/submissions`
   - `GET /api/participant/notifications` & `PATCH /api/participant/notifications`

---

## 7. Running the Project

```bash
# 1. Install dependencies (if not already installed)
npm install

# 2. Run the development server
npm run dev

# 3. Build for production
npm run build

# 4. Start production server
npm run start
```

