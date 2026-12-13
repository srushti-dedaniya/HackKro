import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db";
import { Participant } from "../src/models/participant.model";
import { PlacementDrive } from "../src/models/placement-drive.model";
import { PlacementApplication } from "../src/models/placement-application.model";
import { Notification } from "../src/models/notification.model";

const BASE_URL = "http://localhost:5000/api/v1";

function extractCookie(res: Response): string {
  const raw = res.headers.get("set-cookie") || "";
  return raw ? raw.split(";")[0] : "";
}

async function runPlacementTests() {
  console.log("==========================================================");
  console.log("🧪 TESTING WEEK 3: PLACEMENT OFFICER DASHBOARD & APIS");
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

  let testDriveId = "";
  let closableDriveId = "";
  let testAppId = "";
  const tempOfficerEmail = `temp.officer.${Date.now()}@example.com`;
  const tempStudentEmail = `temp.student.${Date.now()}@example.com`;

  try {
    // 1. Unauthenticated blocked
    const unauthRes = await fetch(`${BASE_URL}/placement/dashboard`);
    assert(
      unauthRes.status === 401,
      "1. Unauthenticated access to /placement/dashboard rejected (HTTP 401)"
    );

    // 2. Participant & Judge blocked from Placement routes
    const pLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "aarav.sharma@example.com",
        password: "Password123!",
      }),
    });
    const participantCookie = extractCookie(pLoginRes);
    const pToPlacement = await fetch(`${BASE_URL}/placement/dashboard`, {
      headers: { Cookie: participantCookie },
    });
    assert(
      pToPlacement.status === 403,
      "2a. Participant role blocked from Placement Officer routes (HTTP 403)"
    );

    const jLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "judge.mehta@hackkro.com",
        password: "JudgePass123!",
      }),
    });
    const judgeCookie = extractCookie(jLoginRes);
    const jToPlacement = await fetch(`${BASE_URL}/placement/dashboard`, {
      headers: { Cookie: judgeCookie },
    });
    assert(
      jToPlacement.status === 403,
      "2b. Judge role blocked from Placement Officer routes (HTTP 403)"
    );

    // 3. Signup Placement Officer & Login
    const signupOfficerRes = await fetch(`${BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: "placement_officer",
        fullName: "Test Placement Officer",
        email: tempOfficerEmail,
        password: "Password123!",
        confirmPassword: "Password123!",
        designation: "TPO",
        organization: "Test Placement Cell",
      }),
    });
    assert(
      signupOfficerRes.status === 201,
      "3a. Placement Officer registration succeeds (HTTP 201)"
    );

    const officerLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "placement.officer@hackkro.com",
        password: "PlacementPass123!",
        role: "placement_officer",
      }),
    });
    const officerData: any = await officerLoginRes.json();
    const officerCookie = extractCookie(officerLoginRes);
    assert(
      officerLoginRes.status === 200 &&
        officerData.data?.participant?.role === "placement_officer" &&
        officerCookie.includes("token="),
      "3b. Placement Officer logs in cleanly with HttpOnly cookie & role='placement_officer'"
    );

    // Role isolation: Placement officer blocked from Participant and Judge endpoints
    const oToParticipant = await fetch(`${BASE_URL}/participants/profile`, {
      headers: { Cookie: officerCookie },
    });
    const oToJudge = await fetch(`${BASE_URL}/judge/dashboard`, {
      headers: { Cookie: officerCookie },
    });
    assert(
      oToParticipant.status === 403 && oToJudge.status === 403,
      "3c. Placement Officer isolated from Participant & Judge endpoints (HTTP 403)"
    );

    // 4. Dashboard Overview returns dynamic stats
    const dashRes = await fetch(`${BASE_URL}/placement/dashboard`, {
      headers: { Cookie: officerCookie },
    });
    const dashData: any = await dashRes.json();
    assert(
      dashRes.status === 200 &&
        typeof dashData.data?.stats?.totalStudents === "number" &&
        dashData.data.stats.totalStudents >= 5 &&
        Array.isArray(dashData.data?.recentDrives),
      "4. Placement Dashboard Overview returns dynamic DB stats & recent drives"
    );

    // 5. Placement Drive CRUD: Create -> Edit -> View -> Close -> Delete
    const createDriveRes = await fetch(`${BASE_URL}/placement/drives`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: officerCookie },
      body: JSON.stringify({
        companyName: "TestCorp Cloud",
        jobTitle: "Platform Software Engineer",
        jobDescription: "Build cloud automation APIs and distributed systems.",
        jobLocation: "Bengaluru",
        requiredSkills: ["TypeScript", "Node.js"],
        eligibilityCriteria: "B.Tech CSE/IT CGPA >= 7.5",
        eligibleBranches: ["CSE", "IT"],
        minCgpa: 7.5,
        graduationYear: "2026",
        packageCtc: "15 LPA",
        applicationDeadline: new Date(Date.now() + 7 * 86400000).toISOString(),
        driveDate: new Date(Date.now() + 14 * 86400000).toISOString(),
        vacancies: 4,
        status: "Active",
      }),
    });
    const createDriveData: any = await createDriveRes.json();
    testDriveId = createDriveData.data?.id || "";
    assert(
      createDriveRes.status === 201 && !!testDriveId,
      "5a. Placement drive created in MongoDB (HTTP 201)"
    );

    const editDriveRes = await fetch(`${BASE_URL}/placement/drives/${testDriveId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: officerCookie },
      body: JSON.stringify({ packageCtc: "17 LPA", vacancies: 6 }),
    });
    const editDriveData: any = await editDriveRes.json();
    assert(
      editDriveRes.status === 200 &&
        editDriveData.data?.packageCtc === "17 LPA" &&
        editDriveData.data?.vacancies === 6,
      "5b. Placement drive edited cleanly (HTTP 200)"
    );

    // Create a second drive to test Close + Delete + Closed application rejection
    const closeTargetRes = await fetch(`${BASE_URL}/placement/drives`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: officerCookie },
      body: JSON.stringify({
        companyName: "Closable Systems",
        jobTitle: "QA Engineer",
        jobDescription: "Automated API and UI testing role for graduates.",
        jobLocation: "Pune",
        requiredSkills: ["TypeScript"],
        eligibilityCriteria: "All branches CGPA >= 6.5",
        eligibleBranches: ["CSE", "IT", "ECE"],
        minCgpa: 6.5,
        graduationYear: "2026",
        packageCtc: "9 LPA",
        applicationDeadline: new Date(Date.now() + 5 * 86400000).toISOString(),
        driveDate: new Date(Date.now() + 10 * 86400000).toISOString(),
        vacancies: 2,
        status: "Active",
      }),
    });
    const closeTargetData: any = await closeTargetRes.json();
    closableDriveId = closeTargetData.data?.id || "";

    const closeRes = await fetch(`${BASE_URL}/placement/drives/${closableDriveId}/close`, {
      method: "PATCH",
      headers: { Cookie: officerCookie },
    });
    const closeData: any = await closeRes.json();
    assert(
      closeRes.status === 200 && closeData.data?.status === "Closed",
      "5c. Active placement drive closed cleanly (HTTP 200)"
    );

    // Create temporary student for application + placement sync testing
    const tempStudent = await Participant.create({
      email: tempStudentEmail,
      passwordHash: "hashed",
      role: "participant",
      fullName: "Nikhil Joshi",
      college: "NSUT",
      course: "B.Tech Computer Science",
      graduationYear: "2026",
      academicYear: "Final Year",
      cgpa: 8.9,
      skills: ["TypeScript", "React", "Docker"],
      placementStatus: "Unplaced",
    });

    // Closed drive rejects new applications
    const closedAppRes = await fetch(`${BASE_URL}/placement/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: officerCookie },
      body: JSON.stringify({
        driveId: closableDriveId,
        studentId: tempStudent._id.toString(),
      }),
    });
    assert(
      closedAppRes.status === 400,
      "5d. Closed placement drive rejects new student applications (HTTP 400)"
    );

    const deleteDriveRes = await fetch(`${BASE_URL}/placement/drives/${closableDriveId}`, {
      method: "DELETE",
      headers: { Cookie: officerCookie },
    });
    assert(
      deleteDriveRes.status === 200,
      "5e. Placement drive deleted cleanly (HTTP 200)"
    );

    // 6. Application Tracking + Duplicate Prevention + Status Sync
    const applyRes = await fetch(`${BASE_URL}/placement/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: officerCookie },
      body: JSON.stringify({
        driveId: testDriveId,
        studentId: tempStudent._id.toString(),
        notes: "Strong TypeScript skills",
      }),
    });
    const applyData: any = await applyRes.json();
    testAppId = applyData.data?.id || "";
    assert(
      applyRes.status === 201 && applyData.data?.status === "Applied",
      "6a. Student application recorded on active drive (HTTP 201)"
    );

    const dupAppRes = await fetch(`${BASE_URL}/placement/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: officerCookie },
      body: JSON.stringify({
        driveId: testDriveId,
        studentId: tempStudent._id.toString(),
      }),
    });
    assert(
      dupAppRes.status === 409,
      "6b. Duplicate application for same student & drive rejected (HTTP 409 Conflict)"
    );

    const selectAppRes = await fetch(
      `${BASE_URL}/placement/applications/${testAppId}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: officerCookie },
        body: JSON.stringify({
          status: "Selected",
          notes: "Cleared final HR & architecture interview",
        }),
      }
    );
    const updatedStudentDoc = await Participant.findById(tempStudent._id);
    assert(
      selectAppRes.status === 200 &&
        updatedStudentDoc?.placementStatus === "Placed" &&
        updatedStudentDoc?.placedCompany === "TestCorp Cloud" &&
        updatedStudentDoc?.placedPackage === "17 LPA",
      "6c. Updating application to 'Selected' syncs student status to 'Placed' in MongoDB"
    );

    // 7. Candidate Discovery & Filtering
    const discoverRes = await fetch(
      `${BASE_URL}/placement/students?branch=Computer&minCgpa=8.5&skills=TypeScript,Docker&placementStatus=Placed`,
      { headers: { Cookie: officerCookie } }
    );
    const discoverData: any = await discoverRes.json();
    const foundNikhil = (discoverData.data || []).some(
      (s: any) => s.email === tempStudentEmail
    );
    assert(
      discoverRes.status === 200 && foundNikhil,
      "7a. Candidate multi-filter (branch + minCgpa + skills + placementStatus) returns exact match"
    );

    const studentDetailRes = await fetch(
      `${BASE_URL}/placement/students/${tempStudent._id.toString()}`,
      { headers: { Cookie: officerCookie } }
    );
    const studentDetailData: any = await studentDetailRes.json();
    assert(
      studentDetailRes.status === 200 &&
        studentDetailData.data?.student?.email === tempStudentEmail &&
        studentDetailData.data?.applications?.length === 1,
      "7b. Student profile detail endpoint returns academic info & application history"
    );

    // 8. Placement Reports & CSV Export
    const reportRes = await fetch(`${BASE_URL}/placement/reports`, {
      headers: { Cookie: officerCookie },
    });
    const reportData: any = await reportRes.json();
    assert(
      reportRes.status === 200 &&
        typeof reportData.data?.summary?.placementPercentage === "number" &&
        Array.isArray(reportData.data?.companyWisePlacements),
      "8a. Placement summary report calculates real percentages & company breakdown"
    );

    const csvRes = await fetch(`${BASE_URL}/placement/reports/export`, {
      headers: { Cookie: officerCookie },
    });
    const csvText = await csvRes.text();
    assert(
      csvRes.status === 200 &&
        (csvRes.headers.get("content-type") || "").includes("text/csv") &&
        csvText.includes("Student Name,Email,College") &&
        csvText.includes("TestCorp Cloud"),
      "8b. Placement CSV export generates valid CSV from live MongoDB records"
    );

    // Cleanup temporary test data
    await Participant.deleteOne({ email: tempOfficerEmail });
    await Notification.deleteMany({ participantId: tempStudent._id });
    await PlacementApplication.deleteMany({ driveId: testDriveId });
    await PlacementDrive.deleteMany({ _id: testDriveId });
    await Participant.deleteOne({ _id: tempStudent._id });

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

runPlacementTests();
