import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db";
import { Participant } from "../src/models/participant.model";
import { Submission } from "../src/models/submission.model";
import { Evaluation } from "../src/models/evaluation.model";

const BASE_URL = "http://localhost:5000/api/v1";

function extractCookie(res: Response): string {
  const raw = res.headers.get("set-cookie") || "";
  return raw ? raw.split(";")[0] : "";
}

async function runJudgeTests() {
  console.log("==========================================================");
  console.log("🧪 TESTING WEEK 2: JUDGE DASHBOARD SECURITY & WORKFLOW");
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

  let testSubmissionId = "";
  let createdEvaluationId = "";
  const createdTempEmail = `temp.role.check.${Date.now()}@example.com`;

  try {
    // 1. Unauthenticated request blocked
    const unauthRes = await fetch(`${BASE_URL}/judge/dashboard`);
    assert(
      unauthRes.status === 401,
      "1. Unauthenticated access to /judge/dashboard rejected (HTTP 401)"
    );

    // 2. Participant cannot access Judge routes
    const pLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "aarav.sharma@example.com",
        password: "Password123!",
      }),
    });
    const participantCookie = extractCookie(pLoginRes);
    const pToJudgeRes = await fetch(`${BASE_URL}/judge/dashboard`, {
      headers: { Cookie: participantCookie },
    });
    assert(
      pToJudgeRes.status === 403,
      "2. Participant role blocked from Judge endpoints (HTTP 403)"
    );

    // 3a. Signup rejects admin/organizer role escalation
    const escalationRes = await fetch(`${BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Role Test User",
        email: createdTempEmail,
        password: "Password123!",
        confirmPassword: "Password123!",
        college: "Test Institute",
        course: "B.Tech",
        graduationYear: "2026",
        role: "admin",
      }),
    });
    assert(
      escalationRes.status === 400,
      "3a. Signup strictly rejects admin/organizer role escalation (HTTP 400)"
    );

    // 3b. Signup supports new Judge registration cleanly
    const judgeSignupRes = await fetch(`${BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: "judge",
        fullName: "Judge Signup Test",
        email: createdTempEmail,
        password: "Password123!",
        confirmPassword: "Password123!",
        designation: "Tech Lead",
        organization: "HackKro Test Org",
      }),
    });
    const judgeSignupData: any = await judgeSignupRes.json();
    assert(
      judgeSignupRes.status === 201 &&
        judgeSignupData.data?.participant?.role === "judge",
      "3b. Signup allows registering a new Judge account with role='judge' (HTTP 201)"
    );

    // 3c. Login rejects mismatched role selection
    const mismatchLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "aarav.sharma@example.com",
        password: "Password123!",
        role: "judge",
      }),
    });
    assert(
      mismatchLoginRes.status === 403,
      "3c. Login rejects Participant logging into Judge option (HTTP 403)"
    );

    // 4. Judge 1 Login
    const j1LoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "judge.mehta@hackkro.com",
        password: "JudgePass123!",
      }),
    });
    const j1LoginData: any = await j1LoginRes.json();
    const judge1Cookie = extractCookie(j1LoginRes);
    assert(
      j1LoginRes.status === 200 &&
        j1LoginData.data?.participant?.role === "judge" &&
        judge1Cookie.includes("token="),
      "4. Judge 1 logs in via existing /auth/login with HttpOnly cookie & role='judge'"
    );

    // 5. Judge cannot access Participant profile routes
    const jToParticipantRes = await fetch(`${BASE_URL}/participants/profile`, {
      headers: { Cookie: judge1Cookie },
    });
    assert(
      jToParticipantRes.status === 403,
      "5. Judge role isolated from Participant-only routes (HTTP 403)"
    );

    // 6. Judge 1 Assigned Events scoping
    const j1EventsRes = await fetch(`${BASE_URL}/judge/events`, {
      headers: { Cookie: judge1Cookie },
    });
    const j1EventsData: any = await j1EventsRes.json();
    const assignedOppIds = new Set(
      (j1EventsData.data || []).map((e: any) => e.opportunityId)
    );
    assert(
      j1EventsRes.status === 200 &&
        assignedOppIds.has("op6") &&
        assignedOppIds.has("op1") &&
        !assignedOppIds.has("op2") &&
        !assignedOppIds.has("op3"),
      "6. Judge 1 receives ONLY assigned events (op6, op1) and NOT unassigned events (op2, op3)"
    );

    // 7. Judge 1 Submissions Queue & Cross-assignment access denial
    const j1SubsRes = await fetch(`${BASE_URL}/judge/submissions`, {
      headers: { Cookie: judge1Cookie },
    });
    const j1SubsData: any = await j1SubsRes.json();
    const targetSub = (j1SubsData.data || []).find(
      (s: any) => s.opportunityId === "op6" && s.round === "Mid-Sprint Milestone Review"
    );
    assert(
      j1SubsRes.status === 200 && !!targetSub,
      "7a. Judge 1 retrieves scoped submissions for Mid-Sprint Milestone Review"
    );
    testSubmissionId = targetSub?.id || "";

    // Find a submission belonging to Judge 2's op2 event
    const op2Sub = await Submission.findOne({ opportunityId: "op2" });
    if (op2Sub) {
      const forbiddenSubRes = await fetch(
        `${BASE_URL}/judge/submissions/${op2Sub._id.toString()}`,
        { headers: { Cookie: judge1Cookie } }
      );
      assert(
        forbiddenSubRes.status === 403,
        "7b. Judge 1 blocked from accessing unassigned op2 submission (HTTP 403)"
      );
    }

    // 8. Team Visibility & PII Privacy Check
    const subDetailRes = await fetch(
      `${BASE_URL}/judge/submissions/${testSubmissionId}`,
      { headers: { Cookie: judge1Cookie } }
    );
    const subDetailData: any = await subDetailRes.json();
    const detailJsonStr = JSON.stringify(subDetailData.data?.submission || {});
    assert(
      subDetailRes.status === 200 &&
        Boolean(subDetailData.data?.submission?.submitterLabel) &&
        !detailJsonStr.includes("aarav.sharma@example.com") &&
        !detailJsonStr.includes("passwordHash") &&
        subDetailData.data?.rubric?.criteria?.length > 0,
      "8. Team/submitter visible without leaking email/PII & backend rubric returned"
    );

    // Clean any pre-existing evaluation on testSubmissionId by judge1 before testing validation/draft/final
    const judge1User = await Participant.findOne({ email: "judge.mehta@hackkro.com" });
    if (judge1User && testSubmissionId) {
      await Evaluation.deleteMany({
        judgeId: judge1User._id,
        submissionId: new mongoose.Types.ObjectId(testSubmissionId),
      });
    }

    // 9. Validation checks: Negative score, above-max score, mismatched total, incomplete final
    const negRes = await fetch(`${BASE_URL}/judge/evaluations/draft`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: judge1Cookie },
      body: JSON.stringify({
        submissionId: testSubmissionId,
        criteriaScores: [{ criterionKey: "innovation", score: -5 }],
        feedback: "Draft test",
      }),
    });
    assert(negRes.status === 400, "9a. Negative criterion score rejected (HTTP 400)");

    const maxRes = await fetch(`${BASE_URL}/judge/evaluations/draft`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: judge1Cookie },
      body: JSON.stringify({
        submissionId: testSubmissionId,
        criteriaScores: [{ criterionKey: "innovation", score: 999 }],
        feedback: "Draft test",
      }),
    });
    assert(maxRes.status === 400, "9b. Score exceeding criterion maximum rejected (HTTP 400)");

    const incompleteFinalRes = await fetch(`${BASE_URL}/judge/evaluations/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: judge1Cookie },
      body: JSON.stringify({
        submissionId: testSubmissionId,
        criteriaScores: [{ criterionKey: "innovation", score: 20 }],
        feedback: "Missing other required criteria",
        reviewDecision: "review",
      }),
    });
    assert(
      incompleteFinalRes.status === 400,
      "9c. Incomplete final evaluation missing required criteria rejected (HTTP 400)"
    );

    const mismatchedTotalRes = await fetch(`${BASE_URL}/judge/evaluations/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: judge1Cookie },
      body: JSON.stringify({
        submissionId: testSubmissionId,
        criteriaScores: [
          { criterionKey: "innovation", score: 20 },
          { criterionKey: "architecture", score: 20 },
          { criterionKey: "execution", score: 25 },
          { criterionKey: "presentation", score: 15 },
        ],
        totalScore: 99, // mismatch with 80
        feedback: "Tampered total score",
        reviewDecision: "review",
      }),
    });
    assert(
      mismatchedTotalRes.status === 400,
      "9d. Mismatched totalScore vs criterion sum rejected (HTTP 400)"
    );

    // 10. Save Draft + Reopen Persistence
    const draftRes = await fetch(`${BASE_URL}/judge/evaluations/draft`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: judge1Cookie },
      body: JSON.stringify({
        submissionId: testSubmissionId,
        criteriaScores: [
          { criterionKey: "innovation", score: 21 },
          { criterionKey: "architecture", score: 22 },
        ],
        totalScore: 43,
        feedback: "Solid fintech engine, finishing execution review.",
        reviewDecision: "review",
      }),
    });
    const draftData: any = await draftRes.json();
    assert(
      draftRes.status === 200 &&
        draftData.data?.status === "draft" &&
        draftData.data?.totalScore === 43,
      "10. Draft evaluation saved cleanly with server-calculated totalScore (HTTP 200)"
    );

    // 11. Final Evaluation Submit
    const finalRes = await fetch(`${BASE_URL}/judge/evaluations/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: judge1Cookie },
      body: JSON.stringify({
        submissionId: testSubmissionId,
        criteriaScores: [
          { criterionKey: "innovation", score: 22 },
          { criterionKey: "architecture", score: 23 },
          { criterionKey: "execution", score: 26 },
          { criterionKey: "presentation", score: 18 },
        ],
        totalScore: 89,
        feedback: "Excellent idempotency design and clean webhook architecture.",
        reviewDecision: "shortlisted",
      }),
    });
    const finalData: any = await finalRes.json();
    createdEvaluationId = finalData.data?._id || "";
    assert(
      finalRes.status === 201 &&
        finalData.data?.status === "final" &&
        finalData.data?.totalScore === 89 &&
        !!finalData.data?.submittedAt &&
        finalData.data?.auditLogs?.length >= 2,
      "11. Final evaluation submitted with locked status, timestamp & audit trail (HTTP 201)"
    );

    // 12. Duplicate Final / Draft Modify Locked Check
    const dupFinalRes = await fetch(`${BASE_URL}/judge/evaluations/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: judge1Cookie },
      body: JSON.stringify({
        submissionId: testSubmissionId,
        criteriaScores: [
          { criterionKey: "innovation", score: 10 },
          { criterionKey: "architecture", score: 10 },
          { criterionKey: "execution", score: 10 },
          { criterionKey: "presentation", score: 10 },
        ],
        totalScore: 40,
        feedback: "Attempting duplicate final overwrite",
        reviewDecision: "rejected",
      }),
    });
    assert(
      dupFinalRes.status === 409,
      "12. Duplicate final evaluation strictly rejected (HTTP 409 Conflict)"
    );

    // 13. Judge 2 Isolation Check: Cannot view Judge 1's evaluation
    const j2LoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "judge.kapoor@hackkro.com",
        password: "JudgePass123!",
      }),
    });
    const judge2Cookie = extractCookie(j2LoginRes);
    const j2CrossEvalRes = await fetch(
      `${BASE_URL}/judge/evaluations/${createdEvaluationId}`,
      { headers: { Cookie: judge2Cookie } }
    );
    assert(
      j2CrossEvalRes.status === 403,
      "13. Cross-judge isolation: Judge 2 blocked from Judge 1's evaluation (HTTP 403)"
    );

    // 14. End-to-End Participant -> Judge -> Participant Round-Trip Connection
    const pNewSubRes = await fetch(`${BASE_URL}/submissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: participantCookie },
      body: JSON.stringify({
        opportunityId: "op6",
        round: "Mid-Sprint Milestone Review",
        type: "link",
        value: "https://github.com/aaravsharma/e2e-connected-project",
        notes: "Connected E2E deliverable submission test",
      }),
    });
    const pNewSubData: any = await pNewSubRes.json();
    const connectedSubId = pNewSubData.data?._id || "";
    assert(
      pNewSubRes.status === 201 && !!connectedSubId,
      "14a. Participant submits deliverable to op6 Mid-Sprint Milestone Review"
    );

    const jSeeSubRes = await fetch(`${BASE_URL}/judge/submissions`, {
      headers: { Cookie: judge1Cookie },
    });
    const jSeeSubData: any = await jSeeSubRes.json();
    const foundByJudge = (jSeeSubData.data || []).find(
      (s: any) => s.id === connectedSubId
    );
    assert(
      !!foundByJudge,
      "14b. Judge immediately sees Participant's new submission in Judge Queue"
    );

    const jEvalConnectedRes = await fetch(`${BASE_URL}/judge/evaluations/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: judge1Cookie },
      body: JSON.stringify({
        submissionId: connectedSubId,
        criteriaScores: [
          { criterionKey: "innovation", score: 24 },
          { criterionKey: "architecture", score: 22 },
          { criterionKey: "execution", score: 28 },
          { criterionKey: "presentation", score: 18 },
        ],
        totalScore: 92,
        feedback: "Outstanding connected E2E prototype!",
        reviewDecision: "shortlisted",
      }),
    });
    assert(
      jEvalConnectedRes.status === 201,
      "14c. Judge evaluates Participant's submission & marks shortlisted (HTTP 201)"
    );

    const pCheckSubsRes = await fetch(`${BASE_URL}/submissions/my`, {
      headers: { Cookie: participantCookie },
    });
    const pCheckSubsData: any = await pCheckSubsRes.json();
    const updatedForParticipant = (pCheckSubsData.data || []).find(
      (s: any) => s._id === connectedSubId
    );

    const pNotifRes = await fetch(`${BASE_URL}/notifications`, {
      headers: { Cookie: participantCookie },
    });
    const pNotifData: any = await pNotifRes.json();
    const evalNotif = (pNotifData.data || []).find(
      (n: any) => n.title === "Submission Evaluated by Jury"
    );
    assert(
      updatedForParticipant?.status === "shortlisted" &&
        updatedForParticipant?.feedback === "Outstanding connected E2E prototype!" &&
        !!evalNotif,
      "14d. Participant sees Judge's shortlisted status, feedback, and unread notification"
    );

    // Cleanup temporary test artifacts so seeded state stays pristine for demo
    const tempUser = await Participant.findOne({ email: createdTempEmail });
    if (tempUser) {
      const AssignmentModel = mongoose.models.JudgeAssignment;
      await AssignmentModel?.deleteMany({ judgeId: tempUser._id });
      await Participant.deleteOne({ _id: tempUser._id });
    }
    if (createdEvaluationId) {
      await Evaluation.deleteOne({ _id: createdEvaluationId });
    }
    if (connectedSubId) {
      await Evaluation.deleteMany({ submissionId: new mongoose.Types.ObjectId(connectedSubId) });
      await Submission.deleteOne({ _id: connectedSubId });
      const pUser = await Participant.findOne({ email: "aarav.sharma@example.com" });
      if (pUser) {
        const NotificationModel = mongoose.models.Notification;
        await NotificationModel?.deleteMany({
          participantId: pUser._id,
          title: { $in: ["Deliverable Submitted", "Submission Evaluated by Jury"] },
        });
      }
    }
    if (testSubmissionId) {
      await Submission.updateOne(
        { _id: testSubmissionId },
        { $set: { status: "submitted", feedback: "" } }
      );
    }

    console.log("\n==========================================================");
    console.log(`Summary: ${passed} passed, ${failed} failed.`);
    console.log("==========================================================");

    await mongoose.disconnect();
    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error("Test execution error:", err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

runJudgeTests();
