import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db";
import { Participant } from "../src/models/participant.model";

const BASE_URL = "http://localhost:5000/api/v1";

async function runAuthFlowTests() {
  console.log("=================================================");
  console.log("🧪 TESTING PARTICIPANT AUTHENTICATION FLOW (10 SCENARIOS)");
  console.log("=================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${detail ? ` (${detail})` : ""}`);
      failed++;
    }
  }

  // Connect to DB for direct model assertions
  await connectDatabase();

  const timestamp = Date.now();
  const testUser = {
    fullName: "Priya Patel",
    email: `priya.patel.${timestamp}@example.com`,
    password: "Password@2026",
    confirmPassword: "Password@2026",
    college: "Delhi Technological University",
    course: "B.Tech Information Technology",
    graduationYear: "2026",
  };

  let sessionCookie = "";

  try {
    // ------------------------------------------------------------------
    // SCENARIO 1: A completely new user registers successfully
    // ------------------------------------------------------------------
    console.log("Scenario 1: New participant registration...");
    const signupRes = await fetch(`${BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testUser),
    });
    const signupData: any = await signupRes.json();

    assert(
      signupRes.status === 201 && signupData.success === true,
      "Scenario 1: Completely new user registers successfully (HTTP 201)",
      JSON.stringify(signupData)
    );

    // ------------------------------------------------------------------
    // SCENARIO 2: The registered user appears in MongoDB
    // ------------------------------------------------------------------
    console.log("\nScenario 2: Verify user document in MongoDB...");
    const dbUser = await Participant.findOne({ email: testUser.email });
    assert(
      !!dbUser &&
        dbUser.fullName === testUser.fullName &&
        dbUser.college === testUser.college &&
        dbUser.course === testUser.course &&
        dbUser.graduationYear === testUser.graduationYear &&
        dbUser.role === "participant" &&
        dbUser.passwordHash.startsWith("$2"),
      "Scenario 2: Registered user appears in MongoDB with hashed password and participant role"
    );

    // ------------------------------------------------------------------
    // SCENARIO 3: The same email cannot register again
    // ------------------------------------------------------------------
    console.log("\nScenario 3: Duplicate email registration check...");
    const dupRes = await fetch(`${BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testUser),
    });
    const dupData: any = await dupRes.json();
    assert(
      dupRes.status === 409 && dupData.success === false,
      "Scenario 3: Duplicate email registration rejected (HTTP 409 Conflict)",
      dupData.message
    );

    // ------------------------------------------------------------------
    // SCENARIO 4: The registered user can log in with the correct password
    // ------------------------------------------------------------------
    console.log("\nScenario 4: Login with correct password...");
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testUser.email,
        password: testUser.password,
      }),
    });
    const loginData: any = await loginRes.json();
    const rawCookie = loginRes.headers.get("set-cookie") || "";
    if (rawCookie) {
      sessionCookie = rawCookie.split(";")[0];
    }

    assert(
      loginRes.status === 200 &&
        loginData.success === true &&
        loginData.data.participant.email === testUser.email &&
        rawCookie.includes("token=") &&
        rawCookie.toLowerCase().includes("httponly"),
      "Scenario 4: Registered user logs in successfully with HttpOnly cookie (HTTP 200)"
    );

    // ------------------------------------------------------------------
    // SCENARIO 5: An incorrect password is rejected
    // ------------------------------------------------------------------
    console.log("\nScenario 5: Login with incorrect password...");
    const wrongPwRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testUser.email,
        password: "WrongPassword123!",
      }),
    });
    const wrongPwData: any = await wrongPwRes.json();
    assert(
      wrongPwRes.status === 401 && wrongPwData.success === false,
      "Scenario 5: Incorrect password correctly rejected (HTTP 401 Unauthorized)"
    );

    // ------------------------------------------------------------------
    // SCENARIO 6: An unregistered email cannot log in
    // ------------------------------------------------------------------
    console.log("\nScenario 6: Login with unregistered email...");
    const unregRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `nonexistent.${timestamp}@example.com`,
        password: "AnyPassword123!",
      }),
    });
    const unregData: any = await unregRes.json();
    assert(
      unregRes.status === 401 && unregData.success === false,
      "Scenario 6: Unregistered email cannot log in (HTTP 401 Unauthorized)"
    );

    // ------------------------------------------------------------------
    // SCENARIO 7: After login, the participant reaches the dashboard (/auth/me)
    // ------------------------------------------------------------------
    console.log("\nScenario 7: Access /auth/me with session cookie...");
    const meRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Cookie: sessionCookie },
    });
    const meData: any = await meRes.json();
    assert(
      meRes.status === 200 &&
        meData.success === true &&
        meData.data.participant.email === testUser.email,
      "Scenario 7: Session cookie validates and returns participant profile (HTTP 200)"
    );

    // ------------------------------------------------------------------
    // SCENARIO 8: Refreshing the page does not log the participant out
    // ------------------------------------------------------------------
    console.log("\nScenario 8: Repeated session access (page refresh simulation)...");
    const refreshRes1 = await fetch(`${BASE_URL}/participants/profile`, {
      headers: { Cookie: sessionCookie },
    });
    const refreshRes2 = await fetch(`${BASE_URL}/participants/profile`, {
      headers: { Cookie: sessionCookie },
    });
    assert(
      refreshRes1.status === 200 && refreshRes2.status === 200,
      "Scenario 8: Repeated requests persist authentication session across page reloads"
    );

    // ------------------------------------------------------------------
    // SCENARIO 9: Logging out ends the authenticated session
    // ------------------------------------------------------------------
    console.log("\nScenario 9: Logout session...");
    const logoutRes = await fetch(`${BASE_URL}/auth/logout`, {
      method: "POST",
      headers: { Cookie: sessionCookie },
    });
    const logoutCookie = logoutRes.headers.get("set-cookie") || "";
    assert(
      logoutRes.status === 200 &&
        (logoutCookie.includes("token=;") || logoutCookie.includes("Max-Age=0")),
      "Scenario 9: Logout clears session cookie (HTTP 200)"
    );

    // ------------------------------------------------------------------
    // SCENARIO 10: A logged-out user cannot access protected participant APIs
    // ------------------------------------------------------------------
    console.log("\nScenario 10: Access protected APIs after logout...");
    const protectedRes = await fetch(`${BASE_URL}/participants/profile`, {
      headers: { Cookie: "token=;" },
    });
    const protectedData: any = await protectedRes.json();
    assert(
      protectedRes.status === 401 && protectedData.success === false,
      "Scenario 10: Unauthenticated/logged-out user cannot access protected participant APIs (HTTP 401)"
    );

    // Clean up test user
    await Participant.deleteOne({ email: testUser.email });

    console.log("\n=================================================");
    console.log(`Summary: ${passed} passed, ${failed} failed.`);
    console.log("=================================================");

    await mongoose.disconnect();

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error("Test execution error:", error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

runAuthFlowTests();
