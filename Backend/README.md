# HackKro Participant Dashboard — Backend API

Production-ready TypeScript / Express.js REST API for the **HackKro Participant Module**, built following official HackKro schemas and MongoDB architecture.

---

## 1. Technology Stack

- **Runtime:** Node.js (v18+)
- **Framework:** Express.js 4
- **Language:** TypeScript
- **Database:** MongoDB & Mongoose
- **Authentication:** JWT (JSON Web Tokens) with secure HttpOnly cookies & bcrypt password hashing
- **Validation:** Zod schemas
- **CORS:** Configured for credentials and explicit frontend origin
- **Cookie Parsing:** cookie-parser

---

## 2. API Endpoints

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/signup` | Register new participant account | No |
| `POST` | `/login` | Authenticate participant and set HttpOnly cookie | No |
| `POST` | `/logout` | Clear session cookie | No |
| `GET` | `/me` | Get current logged-in participant from session | **Yes** |

### Participant Profile (`/api/v1/participants`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `GET` | `/` | Get full participant profile | **Yes** |
| `PUT` | `/` | Update personal, college, skills, links & resume | **Yes** |

### Opportunities (`/api/v1/opportunities`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `GET` | `/` | List opportunities with search, category, status & mode filters | No |
| `GET` | `/:id` | Get opportunity specifications, rounds, and rules | No |

### Registrations (`/api/v1/registrations`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/` | Register for opportunity with pass generation and duplicate prevention | **Yes** |
| `GET` | `/my` | List authenticated participant's active registrations | **Yes** |
| `GET` | `/:id` | Get single registration details | **Yes** |
| `PATCH` | `/:id/cancel` | Cancel registration | **Yes** |

### Teams & Squads (`/api/v1/teams`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/` | Create team and generate 8-character invite code | **Yes** |
| `GET` | `/my` | List participant's active teams | **Yes** |
| `POST` | `/join` | Join squad with invite code (enforces team capacity) | **Yes** |
| `GET` | `/invitations/my` | View pending team invitations | **Yes** |
| `PATCH` | `/invitations/:id` | Accept or decline invitation | **Yes** |
| `GET` | `/:id` | Get squad details and members | **Yes** |

### Submissions (`/api/v1/submissions`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `POST` | `/` | Submit deliverable URL (GitHub / Figma / Loom / Drive) | **Yes** |
| `GET` | `/my` | View deliverable submission history & jury remarks | **Yes** |
| `GET` | `/:id` | View single submission details | **Yes** |

### Notifications (`/api/v1/notifications`)
| Method | Endpoint | Description | Protected |
|---|---|---|---|
| `GET` | `/` | Get announcements, milestones & alerts | **Yes** |
| `PATCH` | `/:id/read` | Mark single notification as read | **Yes** |
| `PATCH` | `/read-all` | Mark all notifications as read | **Yes** |

---

## 3. Environment Variables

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

## 4. Running the Backend

```bash
# Install dependencies
npm install

# Start development server with hot-reload
npm run dev

# Or build & start production server
npm run build
npm start

# Run integration tests
npm test
```
