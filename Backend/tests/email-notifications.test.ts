import assert from "node:assert";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDatabase } from "../src/config/db";
import { Participant } from "../src/models/participant.model";
import { Team } from "../src/models/team.model";
import { Opportunity } from "../src/models/opportunity.model";
import { EmailNotificationLog } from "../src/models/email-notification-log.model";
import { MentoringSession } from "../src/models/mentoring-session.model";
import { TaskAssignment } from "../src/models/task-assignment.model";
import { AdminAnnouncement } from "../src/models/admin-announcement.model";
import { MentorAssignment } from "../src/models/mentor-assignment.model";
import {
  flushPendingEmailTasks,
  processEmailNotificationDispatch,
  setEmailTestOverrides,
} from "../src/services/email.service";
import {
  renderAssignmentDeadlineChangedTemplate,
  renderAssignmentUpdatedTemplate,
  renderImportantAnnouncementTemplate,
  renderNewAssignmentAssignedTemplate,
  renderNewFeedbackReceivedTemplate,
  renderNewMentorAssignedTemplate,
  renderNewSessionAssignedTemplate,
  renderSessionCancelledTemplate,
  renderSessionRescheduledTemplate,
} from "../src/services/email-templates.service";
import {
  triggerAnnouncementEmails,
  triggerFeedbackReceivedEmails,
  triggerMentorAssignedToTeamEmails,
  triggerSessionAssignedEmails,
  triggerSessionCancelledEmails,
  triggerSessionUpdatedEmails,
  triggerTaskAssignmentEmails,
} from "../src/services/notification-events.service";

const BASE_URL = "http://localhost:5000/api/v1";

function extractCookie(res: Response): string {
  const raw = res.headers.get("set-cookie") || "";
  return raw ? raw.split(";")[0] : "";
}

async function runEmailTests() {
  console.log("==========================================================");
  console.log("🧪 TESTING HACKKRO RESEND EMAIL NOTIFICATION SYSTEM");
  console.log("==========================================================\n");

  let passed = 0;
  let failed = 0;

  function check(cond: boolean, name: string, detail?: string) {
    if (cond) {
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${name}${detail ? ` -> ${detail}` : ""}`);
      failed++;
    }
  }

  await connectDatabase();

  const ts = Date.now();
  const createdUserIds: mongoose.Types.ObjectId[] = [];
  let testOppId = "";
  let testTeamId: mongoose.Types.ObjectId | null = null;
  let testSessionId: mongoose.Types.ObjectId | null = null;
  let testTaskId: mongoose.Types.ObjectId | null = null;
  let testAnnId: mongoose.Types.ObjectId | null = null;

  const participantEmail = `email.part.${ts}@example.com`;
  const optedOutEmail = `email.optout.${ts}@example.com`;
  const mentorEmail = `email.mentor.${ts}@example.com`;
  const judgeEmail = `email.judge.${ts}@example.com`;
  const adminEmail = `email.admin.${ts}@example.com`;
  const password = "TestPassword@123";

  try {
    // Seed isolated test users, opportunity, and team
    const passwordHash = await bcrypt.hash(password, 10);
    const [participant, optedOutUser, mentor, judge, admin] = await Participant.create([
      {
        email: participantEmail,
        passwordHash,
        fullName: "Test Email Participant",
        role: "participant",
        college: "HackKro Test Institute",
        course: "B.Tech CSE",
        graduationYear: "2027",
      },
      {
        email: optedOutEmail,
        passwordHash,
        fullName: "Opted Out Participant",
        role: "participant",
        college: "HackKro Test Institute",
        course: "B.Tech IT",
        graduationYear: "2027",
        emailPreferences: {
          sessions: true,
          assignments: false,
          teamUpdates: true,
          announcements: true,
          feedback: true,
        },
      },
      {
        email: mentorEmail,
        passwordHash,
        fullName: "Test Email Mentor",
        role: "mentor",
        designation: "Principal Architect",
        organization: "HackKro Mentors",
      },
      {
        email: judgeEmail,
        passwordHash,
        fullName: "Test Email Judge",
        role: "judge",
        designation: "Staff Engineer",
        organization: "HackKro Jury",
      },
      {
        email: adminEmail,
        passwordHash,
        fullName: "Test Email Admin",
        role: "admin",
        designation: "Platform Admin",
        organization: "HackKro HQ",
      },
    ]);

    createdUserIds.push(
      participant._id as mongoose.Types.ObjectId,
      optedOutUser._id as mongoose.Types.ObjectId,
      mentor._id as mongoose.Types.ObjectId,
      judge._id as mongoose.Types.ObjectId,
      admin._id as mongoose.Types.ObjectId
    );

    const opp = await Opportunity.findOne().lean();
    testOppId = opp ? String(opp._id) : "op1";

    const team = await Team.create({
      name: `EmailTestTeam_${ts}`,
      opportunityId: testOppId,
      opportunityTitle: opp?.title || "HackKro Sprint",
      code: `HK-ET-${ts.toString().slice(-4)}`,
      maxSize: 4,
      leaderId: participant._id,
      members: [
        {
          participantId: participant._id,
          name: participant.fullName,
          email: participant.email,
          role: "leader",
          joinedAt: new Date(),
        },
        {
          participantId: optedOutUser._id,
          name: optedOutUser.fullName,
          email: optedOutUser.email,
          role: "member",
          joinedAt: new Date(),
        },
      ],
    });
    testTeamId = team._id as mongoose.Types.ObjectId;

    await MentorAssignment.create({
      mentorId: mentor._id,
      teamId: team._id,
      opportunityId: testOppId,
      projectTitle: "Resend Notification Pipeline",
      projectDescription: "Automated test project",
      status: "On Track",
      progressPercent: 40,
      assignedBy: "Automated Test Suite",
    });

    // TEST 1: All 9 HTML email templates render dynamically with HackKro branding
    const templates = [
      renderNewSessionAssignedTemplate({
        recipientName: "Asha",
        sessionTitle: "System Design Sync",
        mentorName: "Mentor X",
        assignedTarget: "Team Alpha",
        sessionDate: "25 Dec 2026",
        startTime: "10:00",
        endTime: "10:45",
        meetingLink: "https://meet.google.com/abc",
      }),
      renderSessionRescheduledTemplate({
        recipientName: "Asha",
        sessionTitle: "System Design Sync",
        mentorName: "Mentor X",
        assignedTarget: "Team Alpha",
        sessionDate: "26 Dec 2026",
        startTime: "11:00",
        endTime: "11:45",
        previousDateTime: "25 Dec 2026 (10:00 - 10:45)",
      }),
      renderSessionCancelledTemplate({
        recipientName: "Asha",
        sessionTitle: "System Design Sync",
        mentorName: "Mentor X",
        assignedTarget: "Team Alpha",
        originalDate: "26 Dec 2026",
        originalTime: "11:00 - 11:45",
        cancelReason: "Holiday rescheduling",
      }),
      renderNewAssignmentAssignedTemplate({
        recipientName: "Asha",
        assignmentTitle: "API Contract Spec",
        assignedBy: "Mentor X",
        assignedTarget: "Team Alpha",
        submissionDeadline: "28 Dec 2026",
        resourceUrl: "https://docs.hackkro.com/spec",
      }),
      renderAssignmentUpdatedTemplate({
        recipientName: "Asha",
        assignmentTitle: "API Contract Spec",
        assignedBy: "Mentor X",
        assignedTarget: "Team Alpha",
        submissionDeadline: "28 Dec 2026",
        updateAction: "updated",
      }),
      renderAssignmentDeadlineChangedTemplate({
        recipientName: "Asha",
        assignmentTitle: "API Contract Spec",
        assignedBy: "Mentor X",
        assignedTarget: "Team Alpha",
        previousDeadline: "28 Dec 2026",
        submissionDeadline: "30 Dec 2026",
      }),
      renderNewMentorAssignedTemplate({
        recipientName: "Asha",
        headline: "Meet Your Mentor",
        summary: "Mentor X paired with Team Alpha",
        teamName: "Team Alpha",
        mentorName: "Mentor X",
      }),
      renderImportantAnnouncementTemplate({
        recipientName: "Asha",
        title: "Demo Day Guidelines",
        message: "Submit slides before Friday.",
        sentBy: "Admin",
        audienceLabel: "All Users",
      }),
      renderNewFeedbackReceivedTemplate({
        recipientName: "Asha",
        teamName: "Team Alpha",
        reviewerName: "Mentor X",
        categoryLabel: "Team Feedback",
        ratingLabel: "5 / 5",
        comments: "Strong architecture!",
      }),
    ];

    const templateNames = new Set(templates.map((t) => t.templateName));
    const allHaveHtmlAndBrand = templates.every(
      (t) =>
        t.html.includes("Hack_Kro_Logo.png") &&
        t.html.includes("View") || t.html.includes("Open")
    );
    check(
      templateNames.size === 9 && allHaveHtmlAndBrand,
      "1. All 9 named responsive HTML email templates render with HackKro branding & CTA",
      `rendered=${templateNames.size}`
    );

    // TEST 2: Missing API key marks logs as Skipped without crashing
    setEmailTestOverrides({
      apiKeyOverride: "",
      enabledOverride: true,
      resendSendOverride: null,
    });
    const missingKeyRes = await processEmailNotificationDispatch({
      eventType: "SESSION_ASSIGNED",
      relatedEntityType: "session",
      relatedEntityId: `missing-key-${ts}`,
      recipients: [{ userId: participant._id as any, email: participant.email, name: participant.fullName, role: "participant" }],
      buildContent: () => templates[0],
    });
    const missingLog = await EmailNotificationLog.findOne({
      relatedEntityId: `missing-key-${ts}`,
    }).lean();
    check(
      missingKeyRes.skipped === 1 &&
        missingLog?.status === "Skipped" &&
        missingLog.statusReason.includes("Not Configured"),
      "2. Missing RESEND_API_KEY safely logs Skipped ('Not Configured') without throwing"
    );

    // TEST 3: Successful email sending with mocked Resend API response + Resend Email ID recorded
    const mockedPayloads: any[] = [];
    setEmailTestOverrides({
      apiKeyOverride: "re_test_mock_key_123456",
      enabledOverride: true,
      resendSendOverride: async (payload) => {
        mockedPayloads.push(payload);
        return { data: { id: `re_mock_msg_${mockedPayloads.length}` }, error: null };
      },
    });

    const successRes = await processEmailNotificationDispatch({
      eventType: "ASSIGNMENT_CREATED",
      relatedEntityType: "assignment",
      relatedEntityId: `mock-ok-${ts}`,
      preferenceCategory: "assignments",
      recipients: [
        {
          userId: participant._id as any,
          email: participant.email,
          name: participant.fullName,
          role: "participant",
          emailPreferences: participant.emailPreferences,
        },
        {
          userId: optedOutUser._id as any,
          email: optedOutUser.email,
          name: optedOutUser.fullName,
          role: "participant",
          emailPreferences: optedOutUser.emailPreferences,
        },
      ],
      buildContent: () => templates[3],
    });

    const sentLog = await EmailNotificationLog.findOne({
      relatedEntityId: `mock-ok-${ts}`,
      recipientEmail: participant.email,
    }).lean();
    const optedOutLog = await EmailNotificationLog.findOne({
      relatedEntityId: `mock-ok-${ts}`,
      recipientEmail: optedOutUser.email,
    }).lean();

    check(
      successRes.sent === 1 &&
        successRes.skipped === 1 &&
        sentLog?.status === "Sent" &&
        Boolean(sentLog.resendEmailId) &&
        Boolean(sentLog.sentAt) &&
        optedOutLog?.status === "Skipped",
      "3. Mocked Resend API sends email -> Sent with resendEmailId; opted-out user -> Skipped"
    );

    // TEST 4: Duplicate notification prevention for same event + scope + recipient
    const dupRes = await processEmailNotificationDispatch({
      eventType: "ASSIGNMENT_CREATED",
      relatedEntityType: "assignment",
      relatedEntityId: `mock-ok-${ts}`,
      preferenceCategory: "assignments",
      recipients: [
        {
          userId: participant._id as any,
          email: participant.email,
          name: participant.fullName,
          role: "participant",
        },
      ],
      buildContent: () => templates[3],
    });
    check(
      dupRes.queued === 0 && dupRes.sent === 0,
      "4. Duplicate notification prevention avoids re-sending same event to same recipient"
    );

    // TEST 5: Invalid API key / provider error handling + secret redaction
    const leakedSecret = "re_test_secret_token_987654";
    setEmailTestOverrides({
      apiKeyOverride: leakedSecret,
      enabledOverride: true,
      resendSendOverride: async () => ({
        data: null,
        error: { message: `Invalid API key ${leakedSecret} provided`, statusCode: 401 },
      }),
    });

    const failRes = await processEmailNotificationDispatch({
      eventType: "SESSION_CANCELLED",
      relatedEntityType: "session",
      relatedEntityId: `mock-fail-${ts}`,
      recipients: [
        {
          userId: participant._id as any,
          email: participant.email,
          name: participant.fullName,
          role: "participant",
        },
      ],
      buildContent: () => templates[2],
    });
    const failedLog = await EmailNotificationLog.findOne({
      relatedEntityId: `mock-fail-${ts}`,
    }).lean();
    check(
      failRes.failed === 1 &&
        failedLog?.status === "Failed" &&
        !failedLog.errorDetails?.includes(leakedSecret) &&
        Boolean(failedLog.errorDetails?.includes("[REDACTED")),
      "5. Provider errors mark log Failed and redact API secrets from errorDetails"
    );

    // TEST 6: Role-based orchestrator triggers across Session, Task, Mentor, Announcement, Feedback
    setEmailTestOverrides({
      apiKeyOverride: "re_test_orchestrator_123",
      enabledOverride: true,
      resendSendOverride: async (p) => ({
        data: { id: `re_orch_${Date.now()}_${p.to[0]}` },
        error: null,
      }),
    });

    const session = await MentoringSession.create({
      mentorId: mentor._id,
      sessionType: "one_to_one",
      teamIds: [team._id],
      title: `Orch Session ${ts}`,
      description: "Architecture check-in",
      scheduledAt: new Date(Date.now() + 86400000),
      durationMinutes: 45,
      meetingLink: "https://meet.google.com/orch-test",
      status: "upcoming",
    });
    testSessionId = session._id as mongoose.Types.ObjectId;

    await triggerSessionAssignedEmails({
      session,
      mentorName: mentor.fullName,
      includeMentorRecipient: true,
    });
    await triggerSessionUpdatedEmails({
      session,
      mentorName: mentor.fullName,
      previousScheduledAt: new Date(Date.now() + 43200000),
      isRescheduled: true,
      dedupeScope: `resched-${ts}`,
    });
    await triggerSessionCancelledEmails({ session, mentorName: mentor.fullName });

    const task = await TaskAssignment.create({
      title: `Orch Task ${ts}`,
      description: "Build API endpoints",
      instructions: "Include Zod validation",
      resourceUrl: "https://docs.hackkro.com/task",
      dueDate: new Date(Date.now() + 172800000),
      teamId: team._id,
      assignedByUserId: mentor._id,
      assignedByName: mentor.fullName,
      assignedByRole: "mentor",
    });
    testTaskId = task._id as mongoose.Types.ObjectId;

    await triggerTaskAssignmentEmails({ task, action: "created", dedupeScope: `c-${ts}` });
    await triggerTaskAssignmentEmails({
      task,
      action: "deadline_changed",
      previousDeadline: new Date(Date.now() + 86400000),
      dedupeScope: `d-${ts}`,
    });
    await triggerTaskAssignmentEmails({ task, action: "updated", dedupeScope: `u-${ts}` });

    await triggerMentorAssignedToTeamEmails({
      mentorId: mentor._id as any,
      teamId: team._id as any,
      projectTitle: "Resend Notification Pipeline",
      assignedBy: admin.fullName,
    });

    const ann = await AdminAnnouncement.create({
      title: `Orch Announcement ${ts}`,
      message: "Demo day briefing at 5 PM.",
      targetAudience: "judge",
      priority: "important",
      createdByUserId: admin._id,
      createdByName: admin.fullName,
    });
    testAnnId = ann._id as mongoose.Types.ObjectId;

    await triggerAnnouncementEmails({
      announcement: ann,
      explicitRecipientIds: [String(judge._id)],
    });

    await triggerFeedbackReceivedEmails({
      teamId: team._id as any,
      teamName: team.name,
      feedbackId: `fb-${ts}`,
      reviewerName: mentor.fullName,
      reviewerRole: "Mentor",
      categoryLabel: "Team Feedback",
      ratingLabel: "5 / 5",
      comments: "Excellent execution!",
    });

    await flushPendingEmailTasks();

    const sessLogs = await EmailNotificationLog.find({
      relatedEntityId: session._id.toString(),
    }).lean();
    const taskLogs = await EmailNotificationLog.find({
      relatedEntityId: task._id.toString(),
    }).lean();
    const mentorTeamLog = await EmailNotificationLog.findOne({
      relatedEntityId: team._id.toString(),
      recipientEmail: mentor.email,
      eventType: "MENTOR_ASSIGNED",
    }).lean();
    const judgeAnnLog = await EmailNotificationLog.findOne({
      relatedEntityId: ann._id.toString(),
      recipientEmail: judge.email,
      eventType: "ANNOUNCEMENT_SENT",
    }).lean();
    const fbLog = await EmailNotificationLog.findOne({
      relatedEntityId: `fb-${ts}`,
      recipientEmail: participant.email,
      eventType: "FEEDBACK_RECEIVED",
    }).lean();

    check(
      sessLogs.some((l) => l.templateName === "NEW_SESSION_ASSIGNED" && l.recipientRole === "mentor") &&
        sessLogs.some((l) => l.templateName === "SESSION_RESCHEDULED") &&
        sessLogs.some((l) => l.templateName === "SESSION_CANCELLED") &&
        taskLogs.some((l) => l.templateName === "NEW_ASSIGNMENT_ASSIGNED") &&
        taskLogs.some((l) => l.templateName === "ASSIGNMENT_DEADLINE_CHANGED") &&
        taskLogs.some((l) => l.templateName === "ASSIGNMENT_UPDATED") &&
        mentorTeamLog?.status === "Sent" &&
        judgeAnnLog?.status === "Sent" &&
        fbLog?.status === "Sent",
      "6. All event orchestrators dispatch exact templates to intended roles (participant, mentor, judge)"
    );

    // TEST 7: Live HTTP API check (session/task succeeds with blank RESEND_API_KEY + Admin RBAC)
    setEmailTestOverrides(null);

    const loginAdminRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: adminEmail, password, role: "admin" }),
    });
    const adminCookie = extractCookie(loginAdminRes);

    const loginMentorRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: mentorEmail, password, role: "mentor" }),
    });
    const mentorCookie = extractCookie(loginMentorRes);

    // Non-admin denied from Admin Notification endpoints
    const nonAdminSummaryRes = await fetch(`${BASE_URL}/admin/notifications/summary`, {
      headers: { Cookie: mentorCookie },
    });
    check(
      nonAdminSummaryRes.status === 403,
      "7a. Non-admin user is blocked (HTTP 403) from /api/v1/admin/notifications/*"
    );

    // Mentor session creation succeeds via HTTP even if RESEND_API_KEY is blank on running server
    const createSessRes = await fetch(`${BASE_URL}/mentor/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: mentorCookie },
      body: JSON.stringify({
        sessionType: "one_to_one",
        teamIds: [team._id.toString()],
        title: `Live HTTP Session ${ts}`,
        description: "Live API verification session",
        scheduledAt: new Date(Date.now() + 3600000).toISOString(),
        durationMinutes: 45,
        meetingLink: "https://meet.google.com/live-http-test",
      }),
    });
    const createSessJson: any = await createSessRes.json();

    // Mentor assignment creation succeeds via HTTP
    const createTaskRes = await fetch(`${BASE_URL}/mentor/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: mentorCookie },
      body: JSON.stringify({
        title: `Live HTTP Task ${ts}`,
        description: "Verify API response",
        dueDate: new Date(Date.now() + 86400000).toISOString(),
        teamId: team._id.toString(),
      }),
    });
    const createTaskJson: any = await createTaskRes.json();

    // Admin Notification summary returns metrics without leaking apiKey
    const adminSumRes = await fetch(`${BASE_URL}/admin/notifications/summary`, {
      headers: { Cookie: adminCookie },
    });
    const adminSumText = await adminSumRes.text();
    const adminSumJson = JSON.parse(adminSumText);

    check(
      createSessRes.status === 201 &&
        Boolean(createSessJson.data?._id) &&
        createTaskRes.status === 201 &&
        Boolean(createTaskJson.data?._id) &&
        adminSumRes.status === 200 &&
        typeof adminSumJson.data?.counts?.sent === "number" &&
        !adminSumText.includes("RESEND_API_KEY") &&
        !adminSumText.includes("apiKey"),
      "7b. Mentor session/task creation succeeds without Resend key; Admin summary hides provider secrets"
    );

    if (createSessJson.data?._id) {
      await MentoringSession.deleteOne({ _id: createSessJson.data._id });
    }
    if (createTaskJson.data?._id) {
      await TaskAssignment.deleteOne({ _id: createTaskJson.data._id });
    }
  } finally {
    setEmailTestOverrides(null);
    // Clean up test data
    if (testSessionId) await MentoringSession.deleteOne({ _id: testSessionId });
    if (testTaskId) await TaskAssignment.deleteOne({ _id: testTaskId });
    if (testAnnId) await AdminAnnouncement.deleteOne({ _id: testAnnId });
    if (testTeamId) {
      await MentorAssignment.deleteMany({ teamId: testTeamId });
      await Team.deleteOne({ _id: testTeamId });
    }
    await EmailNotificationLog.deleteMany({
      $or: [
        { recipientEmail: { $in: [participantEmail, optedOutEmail, mentorEmail, judgeEmail, adminEmail] } },
        { relatedEntityId: { $regex: String(ts) } },
      ],
    });
    if (createdUserIds.length > 0) {
      await Participant.deleteMany({ _id: { $in: createdUserIds } });
    }
  }

  console.log("\n==========================================================");
  console.log(`📊 EMAIL NOTIFICATION RESULTS: ${passed} passed, ${failed} failed`);
  console.log("==========================================================");

  assert.strictEqual(failed, 0, `${failed} email notification tests failed`);
  await mongoose.disconnect();
}

runEmailTests().catch((err) => {
  console.error("Test runner failed:", err);
  process.exit(1);
});
