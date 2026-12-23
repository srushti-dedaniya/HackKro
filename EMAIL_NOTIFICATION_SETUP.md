# HackKro Email Notification Setup Guide (Resend API)

This guide explains how HackKro's transactional email notification system works using the **Resend API**, and how the company can configure its Resend API key and verified sender domain before production email delivery.

---

## 1. How the Resend Integration Works

- **Backend-Only Execution:** All Resend SDK calls live strictly on the Node.js/Express backend ([email.service.ts](Backend/src/services/email.service.ts)) and never expose secrets to the Next.js frontend.
- **Non-Blocking Delivery:** Creating or updating a mentoring session, assignment/task, team mentor pairing, feedback, or Admin announcement commits to MongoDB immediately and queues emails asynchronously via an internal background worker. Platform actions never fail or roll back if `RESEND_API_KEY` is blank or if Resend returns a transient error.
- **Safe Local Development Mode:** When `RESEND_API_KEY` is left blank, HackKro starts normally, logs a startup warning, prints a sanitized `[Email Dev Preview]` log for each triggered email, and marks each database log row as **`Skipped`** (`Not Configured: RESEND_API_KEY is blank`).
- **In-App + Email Notifications:** Existing in-app notifications (`Notification` collection) are preserved and complemented by transactional HTML emails.
- **Duplicate & Preference Guard:** Duplicate events with the same `(eventType, relatedEntityId, dedupeScope, recipientEmail)` are automatically skipped, and per-user preferences (`sessions`, `assignments`, `teamUpdates`, `announcements`, `feedback`) stored on the `Participant` profile are respected.

---

## 2. Obtaining a Resend API Key

1. Sign in to the company's Resend dashboard at [https://resend.com](https://resend.com).
2. Navigate to **API Keys** → **Create API Key**.
3. Grant **Sending access** (scoped to the verified HackKro domain if desired).
4. Copy the generated key (starts with `re_...`). Never commit this key to GitHub.

---

## 3. Configuring the Environment Variables

Update `Backend/.env` (never commit `.env`; `.env` is already listed in `.gitignore`). Keep `Backend/.env.example` using placeholders only:

```env
RESEND_API_KEY=
EMAIL_FROM=HackKro <notifications@your-verified-domain.com>
EMAIL_NOTIFICATIONS_ENABLED=true
```

### Variable Reference

| Variable | Description | Default / Placeholder |
| --- | --- | --- |
| `RESEND_API_KEY` | Secret API key from Resend (`re_...`). Leave blank locally to skip real sending safely. | *(blank)* |
| `EMAIL_FROM` | Sender display name + verified domain email address. | `HackKro <notifications@your-verified-domain.com>` |
| `EMAIL_NOTIFICATIONS_ENABLED` | Master switch (`true` or `false`) to enable/pause outgoing email dispatch. | `true` |

> **Important:** The company **must** replace the blank `RESEND_API_KEY=` with a real key and replace `notifications@your-verified-domain.com` with an address on a **Resend-verified domain** before real production emails can be delivered.

---

## 4. Configuring a Verified Sender Domain in Resend

1. In the Resend dashboard, open **Domains** → **Add Domain** (for example `hackkro.com` or `mail.hackkro.com`).
2. Add the **SPF**, **DKIM**, and optional **DMARC** DNS records provided by Resend at your DNS provider.
3. Wait until Resend displays the domain status as **Verified**.
4. Set `EMAIL_FROM=HackKro <notifications@hackkro.com>` (using your verified domain) in `Backend/.env`.

---

## 5. Supported Notification Events & Reusable Templates

Nine responsive HTML email templates matching HackKro's light design tokens are implemented in `Backend/src/services/email-templates.service.ts`:

1. `NEW_SESSION_ASSIGNED` — **New Session Assigned** (Mentor or Admin creates/assigns a session)
2. `SESSION_RESCHEDULED` — **Session Rescheduled** (Session date/time changed, plus detail updates and reminders)
3. `SESSION_CANCELLED` — **Session Cancelled** (Session cancelled with reason)
4. `NEW_ASSIGNMENT_ASSIGNED` — **New Assignment Assigned** (Mentor or Admin assigns a task or milestone)
5. `ASSIGNMENT_UPDATED` — **Assignment Updated** (Task details updated, reassigned, or cancelled)
6. `ASSIGNMENT_DEADLINE_CHANGED` — **Assignment Deadline Changed** (Previous and new deadline highlighted)
7. `NEW_MENTOR_ASSIGNED` — **New Mentor Assigned** (Mentor assigned to a team — notifies mentor + team members, plus team membership joins)
8. `IMPORTANT_ANNOUNCEMENT` — **Important Announcement** (Admin broadcast by role or audience)
9. `NEW_FEEDBACK_RECEIVED` — **New Feedback Received** (Mentor feedback or Jury evaluation feedback)

---

## 6. Testing the Integration

### Automated Tests (Mocked Resend + Local DB)
Run the test suite with Backend running on port `5000`:

```bash
cd Backend
npm run test:email
```

This verifies:
- Rendering all 9 dynamic HTML templates
- Missing `RESEND_API_KEY` handling (`Skipped` / `Not Configured`)
- Mocked Resend API success (`Sent` + `resendEmailId`)
- Per-user preference opt-out (`Skipped`)
- Duplicate notification prevention
- Provider error handling and secret redaction (`Failed`)
- Role-based recipient resolution across Participant, Mentor, Judge, and Admin
- Live HTTP session/assignment creation succeeding with a blank API key

### Manual Verification in Admin Portal
1. Log in as Admin at `/login` (`admin` tab) and open **Notifications** (`/admin/notifications`).
2. Check the **Resend Email Provider Status** banner (shows `Not Configured` locally until a key is set, never exposes any API key).
3. Publish a test announcement or assign a session/task and inspect the **Email Delivery Logs** table and **Detail Drawer**.

---

## 7. Troubleshooting Common Resend Errors

| Issue / Status | Cause | Resolution |
| --- | --- | --- |
| Status `Skipped` (`Not Configured`) | `RESEND_API_KEY` is blank in `Backend/.env`. | Add your real `re_...` key to `Backend/.env` and restart the Backend server. |
| `401 Unauthorized` / Invalid API key | Key is revoked, mistyped, or has trailing whitespace. | Regenerate a sending key in Resend and update `RESEND_API_KEY`. |
| `403 Domain not verified` | `EMAIL_FROM` uses an unverified domain (such as the placeholder `@your-verified-domain.com`). | Verify your domain DNS records in Resend and update `EMAIL_FROM`. |
| Status `Skipped` (`Recipient opted out`) | User unchecked that notification category in `/participant/profile`. | Expected behavior respecting user preferences. |
| Rate limit (`429`) | Burst sending exceeded plan quota. | Emails remain recorded as `Failed` with sanitized error details for audit inspection. |
