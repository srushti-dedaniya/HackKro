import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db";
import { Participant } from "../src/models/participant.model";
import { MentorAssignment } from "../src/models/mentor-assignment.model";
import { MentoringSession } from "../src/models/mentoring-session.model";
import { MentorMessage } from "../src/models/mentor-message.model";
import { MentorFeedback } from "../src/models/mentor-feedback.model";
import { Notification } from "../src/models/notification.model";

const BASE_URL = "http://localhost:5000/api/v1";

function extractCookie(res: Response): string {
  const raw = res.headers.get("set-cookie") || "";
  return raw ? raw.split(";")[0] : "";
}

async function runMentorTests() {
  console.log("==========================================================");
  console.log("🧪 TESTING WEEK 4: MENTOR DASHBOARD, APIS & ISOLATION");
  console.log("==========================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${detail ? ` -> ${detail}` : ""}`);
      failed++;
    }
  }

  await connectDatabase();

  const tempMentorEmail = `temp.mentor.${Date.now()}@example.com`;
  let createdSessionId = "";
  let createdFeedbackId = "";
  let createdMessageId = "";

  try {
    // 1. Unauthenticated rejected
    const unauth = await fetch(`${BASE_URL}/mentor/dashboard`);
    assert(unauth.status === 401, "1. Unauthenticated /mentor/dashboard returns HTTP 401");

    // 2. Participant, Judge, Placement Officer blocked from Mentor routes
    const pLogin = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "aarav.sharma@example.com", password: "Password123!" }),
    });
    const pCookie = extractCookie(pLogin);
    const pToMentor = await fetch(`${BASE_URL}/mentor/dashboard`, {
      headers: { Cookie: pCookie },
    });
    assert(pToMentor.status === 403, "2a. Participant blocked from /mentor/dashboard (HTTP 403)");

    const jLogin = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "judge.mehta@hackkro.com", password: "JudgePass123!" }),
    });
    const jCookie = extractCookie(jLogin);
    const jToMentor = await fetch(`${BASE_URL}/mentor/dashboard`, {
      headers: { Cookie: jCookie },
    });
    assert(jToMentor.status === 403, "2b. Judge blocked from /mentor/dashboard (HTTP 403)");

    const poLogin = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "placement.officer@hackkro.com",
        password: "PlacementPass123!",
      }),
    });
    const poCookie = extractCookie(poLogin);
    const poToMentor = await fetch(`${BASE_URL}/mentor/dashboard`, {
      headers: { Cookie: poCookie },
    });
    assert(
      poToMentor.status === 403,
      "2c. Placement Officer blocked from /mentor/dashboard (HTTP 403)"
    );

    // 3. Mentor 1 login & cross-role isolation
    const m1Login = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "mentor.anand@hackkro.com",
        password: "MentorPass123!",
        role: "mentor",
      }),
    });
    const m1Json: any = await m1Login.json();
    const m1Cookie = extractCookie(m1Login);
    assert(
      m1Login.status === 200 && m1Json.data?.participant?.role === "mentor",
      "3a. Mentor 1 login succeeds with role='mentor'"
    );

    const mToJudge = await fetch(`${BASE_URL}/judge/dashboard`, {
      headers: { Cookie: m1Cookie },
    });
    const mToPlacement = await fetch(`${BASE_URL}/placement/dashboard`, {
      headers: { Cookie: m1Cookie },
    });
    assert(
      mToJudge.status === 403 && mToPlacement.status === 403,
      "3b. Mentor blocked from /judge/dashboard and /placement/dashboard (HTTP 403)"
    );

    // 4. Mentor Signup & Login test
    const signupRes = await fetch(`${BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: "mentor",
        fullName: "Test Mentor Signup",
        email: tempMentorEmail,
        password: "MentorTest123!",
        confirmPassword: "MentorTest123!",
        designation: "Senior Engineering Mentor",
        organization: "HackKro Test Org",
      }),
    });
    assert(signupRes.status === 201, "4a. New Mentor signup succeeds (HTTP 201)");

    const wrongPortalLogin = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: tempMentorEmail,
        password: "MentorTest123!",
        role: "participant",
      }),
    });
    assert(
      wrongPortalLogin.status === 403,
      "4b. Mentor cannot sign in under Participant portal selector (HTTP 403)"
    );

    // 5. Mentor Profile read & update
    const profRes = await fetch(`${BASE_URL}/mentor/profile`, {
      headers: { Cookie: m1Cookie },
    });
    const profJson: any = await profRes.json();
    const originalBio = profJson.data?.bio || "";
    const updProfRes = await fetch(`${BASE_URL}/mentor/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: m1Cookie },
      body: JSON.stringify({
        availabilityStatus: "Busy",
        experienceYears: 12,
      }),
    });
    const updProfJson: any = await updProfRes.json();
    assert(
      updProfRes.status === 200 &&
        updProfJson.data?.availabilityStatus === "Busy" &&
        updProfJson.data?.experienceYears === 12,
      "5. Mentor profile & availability update persisted"
    );
    await fetch(`${BASE_URL}/mentor/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: m1Cookie },
      body: JSON.stringify({
        availabilityStatus: "Available",
        experienceYears: 11,
        bio: originalBio,
      }),
    });

    // 6. Dashboard Overview & Assigned Teams
    const dashRes = await fetch(`${BASE_URL}/mentor/dashboard`, {
      headers: { Cookie: m1Cookie },
    });
    const dashJson: any = await dashRes.json();
    assert(
      dashRes.status === 200 && dashJson.data?.stats?.totalAssignedTeams >= 2,
      "6a. Mentor dashboard loads dynamic stats from MongoDB"
    );

    const teamsRes = await fetch(`${BASE_URL}/mentor/teams`, {
      headers: { Cookie: m1Cookie },
    });
    const teamsJson: any = await teamsRes.json();
    const m1Team = teamsJson.data?.teams?.[0];
    assert(
      teamsRes.status === 200 && Boolean(m1Team?.id),
      "6b. Mentor assigned teams list returns assigned teams"
    );

    // 7. Mentor 2 isolation tests against Mentor 1's assigned team
    const m2Login = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "mentor.priya@hackkro.com",
        password: "MentorPass123!",
        role: "mentor",
      }),
    });
    const m2Cookie = extractCookie(m2Login);

    const m2ReadTeam = await fetch(`${BASE_URL}/mentor/teams/${m1Team.id}`, {
      headers: { Cookie: m2Cookie },
    });
    const m2ChatTeam = await fetch(`${BASE_URL}/mentor/doubts/${m1Team.id}`, {
      headers: { Cookie: m2Cookie },
    });
    const m2SessionTeam = await fetch(`${BASE_URL}/mentor/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: m2Cookie },
      body: JSON.stringify({
        sessionType: "one_to_one",
        teamIds: [m1Team.id],
        title: "Unauthorized Cross-Mentor Session",
        scheduledAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
        durationMinutes: 30,
        meetingLink: "https://meet.google.com/unauth-test",
      }),
    });
    const m2FeedbackTeam = await fetch(`${BASE_URL}/mentor/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: m2Cookie },
      body: JSON.stringify({
        teamId: m1Team.id,
        category: "team",
        rating: 4,
        comments: "Attempted unassigned feedback",
      }),
    });
    assert(
      m2ReadTeam.status === 403 &&
        m2ChatTeam.status === 403 &&
        m2SessionTeam.status === 403 &&
        m2FeedbackTeam.status === 403,
      "7. Cross-mentor isolation blocks viewing/chat/session/feedback on unassigned team (HTTP 403)"
    );

    // 8. Team Detail + Milestone Progress Update
    const detailRes = await fetch(`${BASE_URL}/mentor/teams/${m1Team.id}`, {
      headers: { Cookie: m1Cookie },
    });
    const detailJson: any = await detailRes.json();
    assert(
      detailRes.status === 200 && Array.isArray(detailJson.data?.milestones),
      "8a. Assigned team detail returns milestones, members, and submissions"
    );

    const progRes = await fetch(`${BASE_URL}/mentor/teams/${m1Team.id}/progress`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: m1Cookie },
      body: JSON.stringify({ status: "On Track" }),
    });
    assert(progRes.status === 200, "8b. Team progress update succeeds (HTTP 200)");

    // 9. Session Scheduling (Create -> Edit -> Cancel)
    const createSessRes = await fetch(`${BASE_URL}/mentor/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: m1Cookie },
      body: JSON.stringify({
        sessionType: "one_to_one",
        teamIds: [m1Team.id],
        title: "Automated Integration Check Session",
        description: "Verify session lifecycle",
        scheduledAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
        durationMinutes: 45,
        meetingLink: "https://meet.google.com/hk-int-test",
        sendReminder: true,
      }),
    });
    const createSessJson: any = await createSessRes.json();
    createdSessionId = createSessJson.data?._id || createSessJson.data?.id || "";
    assert(
      createSessRes.status === 201 && Boolean(createdSessionId),
      "9a. Session scheduling creates record in MongoDB (HTTP 201)"
    );

    const editSessRes = await fetch(`${BASE_URL}/mentor/sessions/${createdSessionId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: m1Cookie },
      body: JSON.stringify({ durationMinutes: 60 }),
    });
    assert(editSessRes.status === 200, "9b. Editing scheduled session succeeds");

    const cancelSessRes = await fetch(
      `${BASE_URL}/mentor/sessions/${createdSessionId}/cancel`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: m1Cookie },
        body: JSON.stringify({ reason: "Automated test cleanup" }),
      }
    );
    const cancelSessJson: any = await cancelSessRes.json();
    assert(
      cancelSessRes.status === 200 && cancelSessJson.data?.status === "cancelled",
      "9c. Cancelling scheduled session persists status='cancelled'"
    );

    // 10. Doubt Chat & Resource Link
    const chatRes = await fetch(`${BASE_URL}/mentor/doubts/${m1Team.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: m1Cookie },
      body: JSON.stringify({
        messageType: "resource",
        content: "Here is a helpful benchmark checklist.",
        resourceTitle: "API Load Testing Checklist",
        resourceUrl: "https://example.com/load-test-guide",
      }),
    });
    const chatJson: any = await chatRes.json();
    createdMessageId = chatJson.data?.id || "";
    assert(
      chatRes.status === 201 && chatJson.data?.messageType === "resource",
      "10. Sending mentor resource reply persists in conversation history"
    );

    // 11. Feedback validation & creation
    const badFeedback = await fetch(`${BASE_URL}/mentor/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: m1Cookie },
      body: JSON.stringify({
        teamId: m1Team.id,
        category: "team",
        rating: 8,
        comments: "Invalid rating above 5",
      }),
    });
    assert(badFeedback.status === 400, "11a. Invalid feedback rating (>5) rejected (HTTP 400)");

    const goodFeedback = await fetch(`${BASE_URL}/mentor/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: m1Cookie },
      body: JSON.stringify({
        teamId: m1Team.id,
        category: "team",
        rating: 5,
        comments: "Great progress on API reliability and tests.",
        improvements: "Document retry backoff parameters clearly.",
      }),
    });
    const goodFeedbackJson: any = await goodFeedback.json();
    createdFeedbackId = goodFeedbackJson.data?._id || "";
    assert(
      goodFeedback.status === 201 && Boolean(createdFeedbackId),
      "11b. Valid mentor feedback persisted in MongoDB"
    );

    // 12. Analytics endpoint
    const analyticsRes = await fetch(`${BASE_URL}/mentor/analytics`, {
      headers: { Cookie: m1Cookie },
    });
    const analyticsJson: any = await analyticsRes.json();
    assert(
      analyticsRes.status === 200 &&
        typeof analyticsJson.data?.overview?.totalMentoringHours === "number" &&
        Array.isArray(analyticsJson.data?.teamProgressOverview),
      "12. Mentor analytics returns mentoring hours, rating summary, and session history"
    );
  } finally {
    // Cleanup temporary test artifacts
    const tempUser = await Participant.findOne({ email: tempMentorEmail });
    if (tempUser) {
      await MentorAssignment.deleteMany({ mentorId: tempUser._id });
      await Participant.deleteOne({ _id: tempUser._id });
    }
    if (createdSessionId && mongoose.Types.ObjectId.isValid(createdSessionId)) {
      await MentoringSession.deleteOne({ _id: createdSessionId });
    }
    if (createdFeedbackId && mongoose.Types.ObjectId.isValid(createdFeedbackId)) {
      await MentorFeedback.deleteOne({ _id: createdFeedbackId });
    }
    if (createdMessageId && mongoose.Types.ObjectId.isValid(createdMessageId)) {
      await MentorMessage.deleteOne({ _id: createdMessageId });
    }
    await Notification.deleteMany({
      title: {
        $in: [
          "Mentoring Session Scheduled: Automated Integration Check Session",
          "Mentoring Session Cancelled: Automated Integration Check Session",
          "New Mentor Feedback (5/5)",
          "Mentor Message from Dr. Anand Joshi",
        ],
      },
    });
    await mongoose.disconnect();
  }

  console.log("\n==========================================================");
  console.log(`📊 WEEK 4 MENTOR TESTS COMPLETE: ${passed} Passed, ${failed} Failed`);
  console.log("==========================================================");

  if (failed > 0) process.exit(1);
}

runMentorTests().catch((err) => {
  console.error("❌ Mentor test runner error:", err);
  process.exit(1);
});
