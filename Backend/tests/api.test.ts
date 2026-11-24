import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db";
import { seedDatabaseIfNeeded } from "../src/services/seed.service";
import { Participant } from "../src/models/participant.model";
import { Opportunity } from "../src/models/opportunity.model";
import { Registration } from "../src/models/registration.model";
import { Team } from "../src/models/team.model";
import { Submission } from "../src/models/submission.model";
import { Notification } from "../src/models/notification.model";
import bcrypt from "bcryptjs";

async function runTests() {
  console.log("🧪 Starting Backend Integration & Verification Tests...\n");
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    // 1. Database Connection
    const conn = await connectDatabase();
    assert(conn.connection.readyState === 1, "Database connection established");

    // 2. Seeding
    await seedDatabaseIfNeeded();

    // 3. Participant authentication verification
    const participant = await Participant.findOne({ email: "aarav.sharma@example.com" });
    assert(!!participant, "Default participant found in database");

    if (participant) {
      const validPw = await participant.comparePassword("Password123!");
      assert(validPw === true, "Valid password matches hashed password");

      const invalidPw = await participant.comparePassword("WrongPassword!");
      assert(invalidPw === false, "Invalid password correctly rejected");
    }

    // 4. Participant signup test
    const testEmail = `test.hacker.${Date.now()}@example.com`;
    const passwordHash = await bcrypt.hash("Hacker123!", 10);
    const newParticipant = await Participant.create({
      email: testEmail,
      passwordHash,
      fullName: "Test Hacker",
      phone: "+91 99999 88888",
      college: "IIT Delhi",
      course: "B.Tech IT",
      graduationYear: "2026",
    });
    assert(!!newParticipant._id, "New participant can be created in database");

    // Duplicate email rejected
    try {
      await Participant.create({
        email: testEmail,
        passwordHash,
        fullName: "Duplicate Hacker",
      });
      assert(false, "Duplicate participant email correctly rejected");
    } catch {
      assert(true, "Duplicate participant email correctly rejected");
    }

    // 5. Opportunities retrieval
    const opps = await Opportunity.find();
    assert(opps.length > 0, `Opportunities retrieved from database (count: ${opps.length})`);

    const op1 = await Opportunity.findById("op1");
    assert(!!op1 && op1.title.includes("HackKro"), "Opportunity op1 details retrieved with correct title");

    // 6. Registration & Duplicate Prevention
    const testRegId = `HK-TEST-${Math.floor(100000 + Math.random() * 900000)}`;
    const reg = await Registration.create({
      opportunityId: "op2",
      eventTitle: "Smart Campus Ideathon 2026",
      registrationId: testRegId,
      participantId: newParticipant._id,
      name: newParticipant.fullName,
      email: newParticipant.email,
      phone: newParticipant.phone,
      college: newParticipant.college,
      participationType: "solo",
    });
    assert(!!reg._id, "Participant can register for an opportunity");

    // Duplicate check logic
    const duplicate = await Registration.findOne({
      opportunityId: "op2",
      email: newParticipant.email,
      status: { $ne: "cancelled" },
    });
    assert(!!duplicate, "Duplicate registration check detected existing active registration");

    // 7. Team Creation & Join
    const team = await Team.create({
      name: "Alpha Squad",
      opportunityId: "op1",
      opportunityTitle: "HackKro National Hackathon 2026",
      code: `HK-ALPH-${Math.floor(10 + Math.random() * 90)}`,
      maxSize: 4,
      leaderId: newParticipant._id,
      members: [
        {
          participantId: newParticipant._id,
          name: newParticipant.fullName,
          email: newParticipant.email,
          role: "leader",
          joinedAt: new Date(),
        },
      ],
    });
    assert(team.members.length === 1, "Team created with leader as initial member");

    // 8. Submission Creation
    const sub = await Submission.create({
      opportunityId: "op1",
      opportunityTitle: "HackKro National Hackathon 2026",
      round: "Idea & PPT Abstract Submission",
      participantId: newParticipant._id,
      type: "link",
      value: "https://github.com/hackkro/test-project",
      notes: "Initial prototype repository",
    });
    assert(!!sub._id && sub.status === "submitted", "Project deliverable submission recorded");

    // 9. Notifications
    const notif = await Notification.create({
      participantId: newParticipant._id,
      type: "update",
      title: "Test Notification",
      message: "Testing notification delivery",
      read: false,
    });
    assert(notif.read === false, "Unread notification created");

    notif.read = true;
    await notif.save();
    assert(notif.read === true, "Notification read state can be updated");

    // Clean up test participant
    await Participant.deleteOne({ _id: newParticipant._id });
    await Registration.deleteOne({ _id: reg._id });
    await Team.deleteOne({ _id: team._id });
    await Submission.deleteOne({ _id: sub._id });
    await Notification.deleteOne({ _id: notif._id });

    console.log(`\n================================`);
    console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
    console.log(`================================\n`);

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ Test suite encountered error:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runTests();
