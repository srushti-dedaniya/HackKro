import bcrypt from "bcryptjs";
import { Participant } from "../models/participant.model";
import { Opportunity } from "../models/opportunity.model";
import { Registration } from "../models/registration.model";
import { Team } from "../models/team.model";
import { Invitation } from "../models/invitation.model";
import { Submission } from "../models/submission.model";
import { Notification } from "../models/notification.model";
import { Rubric } from "../models/rubric.model";
import { JudgeAssignment } from "../models/judge-assignment.model";
import { PlacementDrive } from "../models/placement-drive.model";
import { PlacementApplication } from "../models/placement-application.model";
import { MentorAssignment } from "../models/mentor-assignment.model";
import { MentoringSession } from "../models/mentoring-session.model";
import { MentorMessage } from "../models/mentor-message.model";
import { MentorFeedback } from "../models/mentor-feedback.model";
import { Organization } from "../models/organization.model";
import { OrganizationListingRequest } from "../models/organization-listing-request.model";
import { PartnershipInquiry } from "../models/partnership-inquiry.model";

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
}

export async function seedDatabaseIfNeeded() {
  try {
    // 1. Seed Participant if none exists
    let participant = await Participant.findOne({ email: "aarav.sharma@example.com" });
    if (!participant) {
      const passwordHash = await bcrypt.hash("Password123!", 10);
      participant = await Participant.create({
        email: "aarav.sharma@example.com",
        passwordHash,
        fullName: "Aarav Sharma",
        phone: "+91 98765 43210",
        college: "Netaji Subhas Institute of Technology",
        course: "B.Tech Computer Science",
        graduationYear: "3rd Year (Class of 2026)",
        bio: "Full-stack developer passionate about building scalable web applications, open source, and participating in national hackathons.",
        skills: ["React", "Next.js", "TypeScript", "Node.js", "Tailwind CSS", "Python", "PostgreSQL", "Git"],
        points: 120,
        badges: ["Student Hacker", "Early Bird", "Problem Solver"],
        resumeUrl: "https://example.com/aarav_resume_2026.pdf",
        links: {
          github: "https://github.com/aaravsharma",
          linkedin: "https://linkedin.com/in/aaravsharma",
          portfolio: "https://aarav.dev",
        },
        certificates: [
          {
            id: "cert1",
            title: "Winner - HackMatrix National Sprint",
            event: "HackMatrix 2025",
            issuedAt: daysFromNow(-45),
            credentialUrl: "https://hackkro.com/verify/HK-HM-8842",
          },
          {
            id: "cert2",
            title: "Top 10 Finalist & Special Track Award",
            event: "FinTech Innovation Cup 2025",
            issuedAt: daysFromNow(-80),
            credentialUrl: "https://hackkro.com/verify/HK-FT-2091",
          },
        ],
      });
      console.log("✅ Default participant seeded: aarav.sharma@example.com (Password123!)");
    }

    // 2. Seed Opportunities if none exist
    const oppCount = await Opportunity.countDocuments();
    if (oppCount === 0) {
      const initialOpportunities = [
        {
          _id: "op1",
          title: "HackKro National Hackathon 2026",
          organizer: "HackKro Foundation",
          category: "hackathon",
          mode: "Online",
          location: "Virtual (Pan-India)",
          status: "open",
          banner: "blue",
          registrationDeadline: daysFromNow(5),
          startDate: daysFromNow(12),
          endDate: daysFromNow(14),
          prize: "₹5,00,000",
          teamSize: { min: 2, max: 4 },
          description:
            "India's flagship 36-hour hackathon. Build innovative solutions around AI, fintech, sustainability, and developer tooling with mentorship from top engineers at Google, Microsoft, and leading startups.",
          eligibility: [
            "Open to enrolled college and university students across India",
            "Participants must be 18 or older",
            "Teams of 2–4 members from any accredited institution",
            "Cross-college teams are permitted and encouraged",
          ],
          tags: ["AI & ML", "Fintech", "Web3", "Open Innovation"],
          rounds: [
            {
              name: "Idea & PPT Abstract Submission",
              date: daysFromNow(5),
              description: "Submit your problem statement choice, proposed architecture, and team deck.",
              status: "upcoming",
            },
            {
              name: "36-Hour Virtual Build Sprint",
              date: daysFromNow(12),
              description: "Intensive virtual hacking sprint with live mentor checkpoints and code reviews.",
              status: "upcoming",
            },
            {
              name: "Grand Finale Live Demo",
              date: daysFromNow(14),
              description: "Top 20 teams present live working prototypes to the celebrity jury panel.",
              status: "upcoming",
            },
          ],
          prizes: [
            { position: "Champion", reward: "₹2,50,000 + Incubation Grant + Direct Fast-track Interviews" },
            { position: "First Runner-up", reward: "₹1,50,000 + Cloud Credits & Swag Pack" },
            { position: "Second Runner-up", reward: "₹1,00,000 + Premium Access & Mentorship" },
          ],
          instructions: [
            "Register with your official student email address.",
            "Form or join your team before the idea submission deadline.",
            "The official problem statement bank will be unlocked upon registration confirmation.",
          ],
        },
        {
          _id: "op2",
          title: "Smart Campus Ideathon 2026",
          organizer: "HackKro Campus Network",
          category: "ideathon",
          mode: "Hybrid",
          location: "New Delhi + Virtual",
          status: "open",
          banner: "indigo",
          registrationDeadline: daysFromNow(2),
          startDate: daysFromNow(8),
          endDate: daysFromNow(9),
          prize: "₹1,50,000",
          teamSize: { min: 1, max: 3 },
          description:
            "Pitch transformative solutions for next-generation campus life: smart attendance, mental health support, energy efficiency, and decentralized credential verification.",
          eligibility: [
            "All undergraduate and postgraduate students",
            "Solo participants or teams up to 3 members",
            "Original concepts with high social and practical feasibility",
          ],
          tags: ["Campus Tech", "Social Impact", "IoT"],
          rounds: [
            {
              name: "Slide Deck Submission",
              date: daysFromNow(2),
              description: "Submit a 10-slide deck summarizing problem, validation, and proposed tech stack.",
              status: "upcoming",
            },
            {
              name: "Jury Pitch Round",
              date: daysFromNow(8),
              description: "7-minute pitch followed by 3 minutes of Q&A with venture partners.",
              status: "upcoming",
            },
          ],
          prizes: [
            { position: "Winner", reward: "₹90,000 + Pilot deployment support at partner colleges" },
            { position: "Runner-up", reward: "₹60,000 + Prototype development grant" },
          ],
          instructions: [
            "Pitch decks must follow the official HackKro template provided upon registration.",
            "Teams can participate virtually or at the Delhi innovation center.",
          ],
        },
        {
          _id: "op3",
          title: "HackKro SDE Elite Hiring Challenge",
          organizer: "HackKro Recruit & Partner Ecosystem",
          category: "hiring",
          mode: "Online",
          location: "Virtual Proctored Platform",
          status: "open",
          banner: "emerald",
          registrationDeadline: daysFromNow(9),
          startDate: daysFromNow(14),
          endDate: daysFromNow(14),
          prize: "Direct SDE-1 Offers (12–24 LPA)",
          teamSize: { min: 1, max: 1 },
          description:
            "A rigorous 3-hour algorithmic coding and systems assessment. Top 50 ranked coders skip resume screening and receive direct technical interviews with tier-1 product companies.",
          eligibility: [
            "Graduating batches of 2025, 2026, and 2027",
            "Individual participation strictly enforced",
            "Languages allowed: C++, Java, Python, Go, TypeScript",
          ],
          tags: ["DSA", "Problem Solving", "Hiring", "Algorithms"],
          rounds: [
            {
              name: "Proctored Coding Assessment",
              date: daysFromNow(14),
              description: "3 Hard/Medium DSA challenges + 20 core CS MCQ questions (180 minutes).",
              status: "upcoming",
            },
          ],
          prizes: [
            { position: "Top 50 Rankers", reward: "Direct interview invites from hiring partners" },
          ],
          instructions: ["Webcam and screen monitoring are mandatory during test window."],
        },
        {
          _id: "op4",
          title: "Full-Stack Generative AI Workshop Series",
          organizer: "HackKro Learn & Developer Guild",
          category: "workshop",
          mode: "Online",
          location: "Live Interactive Stream",
          status: "open",
          banner: "amber",
          registrationDeadline: daysFromNow(6),
          startDate: daysFromNow(10),
          endDate: daysFromNow(11),
          prize: "Verified Certification + Swag",
          teamSize: { min: 1, max: 1 },
          description:
            "Master modern LLM engineering from prompt tuning to RAG architectures, LangChain, vector databases, and deploying autonomous agent systems on AWS and Vercel.",
          eligibility: [
            "Open to developers of all skill levels",
            "Basic understanding of JavaScript/TypeScript or Python recommended",
          ],
          tags: ["Generative AI", "RAG", "LLMs", "Hands-on"],
          rounds: [
            {
              name: "Live Masterclass & Capstone Project",
              date: daysFromNow(10),
              description: "Hands-on guided sprint building a functional multi-agent assistant.",
              status: "upcoming",
            },
          ],
          prizes: [
            { position: "All Completers", reward: "HackKro Verified Skill Credential + Digital Badge" },
          ],
          instructions: ["Ensure you have Node.js 18+ and a GitHub account set up prior to session."],
        },
        {
          _id: "op5",
          title: "GreenTech & Climate Sustainability Hack",
          organizer: "EcoTech Consortium & HackKro",
          category: "hackathon",
          mode: "Offline",
          location: "Bengaluru Tech Hub",
          status: "open",
          banner: "emerald",
          registrationDeadline: daysFromNow(1),
          startDate: daysFromNow(7),
          endDate: daysFromNow(8),
          prize: "₹3,00,000",
          teamSize: { min: 2, max: 4 },
          description:
            "Tackle urgent environmental challenges: smart EV grid charging, industrial carbon footprint tracking, precision agriculture, and IoT waste categorization.",
          eligibility: [
            "Engineering and design students across India",
            "Teams of 2 to 4 members",
            "Mandatory physical attendance at the Bengaluru venue",
          ],
          tags: ["Climate Tech", "IoT", "Clean Energy", "Hardware"],
          rounds: [
            {
              name: "24-Hour Hardware & Software Sprint",
              date: daysFromNow(7),
              description: "Non-stop building with hardware mentors and lab access.",
              status: "upcoming",
            },
          ],
          prizes: [
            { position: "1st Place", reward: "₹1,50,000 Cash + Seed Incubation Support" },
          ],
          instructions: ["Hardware kits are provided at the venue."],
        },
        {
          _id: "op6",
          title: "HackKro Winter CodeSprint 2026",
          organizer: "HackKro Core",
          category: "hackathon",
          mode: "Online",
          location: "Virtual Code Hub",
          status: "ongoing",
          banner: "blue",
          registrationDeadline: daysFromNow(-3),
          startDate: daysFromNow(-2),
          endDate: daysFromNow(4),
          prize: "₹2,00,000",
          teamSize: { min: 2, max: 4 },
          description:
            "A fast-paced 5-day product building sprint currently underway. Registered teams are actively working through milestone reviews with industry mentors.",
          eligibility: ["Registrations closed – registered teams only"],
          tags: ["Product Sprint", "Full Stack", "Open Source"],
          rounds: [
            {
              name: "Problem Statements Released",
              date: daysFromNow(-2),
              description: "Tracks revealed: FinTech API integration and Web Security.",
              status: "completed",
            },
            {
              name: "Mid-Sprint Milestone Review",
              date: daysFromNow(1),
              description: "Submit GitHub repo URL and Loom video demonstration.",
              status: "active",
            },
            {
              name: "Final Product Evaluation",
              date: daysFromNow(4),
              description: "Deployed app link and final automated test validation.",
              status: "upcoming",
            },
          ],
          prizes: [{ position: "Grand Winner", reward: "₹1,00,000 Cash + Cloud Infra Grants" }],
          instructions: ["Follow submission formats in the My Submissions tab."],
        },
      ];

      await Opportunity.insertMany(initialOpportunities);
      console.log(`✅ Seeded ${initialOpportunities.length} opportunities into MongoDB.`);
    }

    // 3. Seed Registration and Teams for default participant if none
    const regCount = await Registration.countDocuments({ participantId: participant._id });
    if (regCount === 0) {
      const team1 = await Team.create({
        name: "Byte Builders",
        opportunityId: "op6",
        opportunityTitle: "HackKro Winter CodeSprint 2026",
        code: "HK-BYTM-42",
        maxSize: 4,
        leaderId: participant._id,
        members: [
          { participantId: participant._id, name: participant.fullName, email: participant.email, role: "leader" },
          { name: "Diya Patel", email: "diya.patel@example.com", role: "member" },
          { name: "Rohan Mehta", email: "rohan.mehta@example.com", role: "member" },
        ],
      });

      const team2 = await Team.create({
        name: "Neural Ninjas",
        opportunityId: "op1",
        opportunityTitle: "HackKro National Hackathon 2026",
        code: "HK-NRNL-87",
        maxSize: 4,
        leaderId: participant._id,
        members: [
          { name: "Ishita Rao", email: "ishita.rao@example.com", role: "leader" },
          { participantId: participant._id, name: participant.fullName, email: participant.email, role: "member" },
        ],
      });

      await Registration.create([
        {
          opportunityId: "op6",
          eventId: "op6",
          eventTitle: "HackKro Winter CodeSprint 2026",
          registrationId: "HK-WCS-2026-0421",
          participantId: participant._id,
          name: participant.fullName,
          email: participant.email,
          phone: participant.phone || "+91 98765 43210",
          college: participant.college || "NSUT",
          participationType: "team",
          teamId: team1._id.toString(),
          teamName: "Byte Builders",
          currentRound: 1,
          roundStatuses: ["completed", "active", "upcoming"],
          status: "registered",
        },
        {
          opportunityId: "op1",
          eventId: "op1",
          eventTitle: "HackKro National Hackathon 2026",
          registrationId: "HK-NAT-2026-0184",
          participantId: participant._id,
          name: participant.fullName,
          email: participant.email,
          phone: participant.phone || "+91 98765 43210",
          college: participant.college || "NSUT",
          participationType: "team",
          teamId: team2._id.toString(),
          teamName: "Neural Ninjas",
          currentRound: 0,
          roundStatuses: ["upcoming", "upcoming", "upcoming"],
          status: "registered",
        },
      ]);

      await Invitation.create([
        {
          teamId: "team9",
          teamName: "Quantum Quokkas",
          opportunityTitle: "AI for Bharat Vernacular Challenge",
          from: "Kabir Singh",
          toEmail: participant.email,
          toParticipantId: participant._id,
          status: "pending",
        },
      ]);

      await Submission.create([
        {
          opportunityId: "op6",
          opportunityTitle: "HackKro Winter CodeSprint 2026",
          round: "Problem Statements Released",
          participantId: participant._id,
          teamId: team1._id.toString(),
          type: "link",
          value: "https://github.com/aaravsharma/codesprint-winter-build",
          status: "selected",
          feedback: "High quality architecture design and clear microservices boundaries.",
        },
      ]);

      await Notification.create([
        {
          participantId: participant._id,
          type: "registration",
          title: "Registration Confirmed!",
          message: "You are officially confirmed for HackKro National Hackathon 2026. Your Pass ID is HK-NAT-2026-0184.",
          read: false,
        },
        {
          participantId: participant._id,
          type: "round",
          title: "Winter CodeSprint: Mid-Sprint Checkpoint Active",
          message: "Round 2 Mid-Sprint milestone is now active. Please submit your progress repository.",
          read: false,
        },
      ]);

      console.log("✅ Seeded initial registrations, teams, submissions, and notifications.");
    }

    // 4. Seed Judge Accounts, Rubrics, Additional Submissions & Judge Assignments
    let judge1 = await Participant.findOne({ email: "judge.mehta@hackkro.com" });
    if (!judge1) {
      const judgeHash = await bcrypt.hash("JudgePass123!", 10);
      judge1 = await Participant.create({
        email: "judge.mehta@hackkro.com",
        passwordHash: judgeHash,
        role: "judge",
        fullName: "Dr. Vikram Mehta",
        phone: "+91 98111 22334",
        designation: "Principal AI Architect",
        organization: "TechCorp India",
        bio: "12+ years building distributed cloud systems and AI developer tooling. Jury member for national hackathons.",
        skills: ["System Architecture", "AI/ML", "Cloud Native", "Product Strategy"],
        points: 0,
        badges: ["Verified Judge", "Core Jury"],
      });
      console.log("✅ Seeded Judge 1: judge.mehta@hackkro.com (JudgePass123!)");
    }

    let judge2 = await Participant.findOne({ email: "judge.kapoor@hackkro.com" });
    if (!judge2) {
      const judgeHash = await bcrypt.hash("JudgePass123!", 10);
      judge2 = await Participant.create({
        email: "judge.kapoor@hackkro.com",
        passwordHash: judgeHash,
        role: "judge",
        fullName: "Ananya Kapoor",
        phone: "+91 98222 33445",
        designation: "VP of Engineering",
        organization: "FinStack Labs",
        bio: "Fintech engineering leader mentoring early-stage founders and campus innovators.",
        skills: ["FinTech", "Security", "Product Design", "Scalability"],
        points: 0,
        badges: ["Verified Judge"],
      });
      console.log("✅ Seeded Judge 2: judge.kapoor@hackkro.com (JudgePass123!)");
    }

    // Seed additional participant (for realistic multi-submission evaluation queue)
    let participant2 = await Participant.findOne({ email: "diya.patel@example.com" });
    if (!participant2) {
      const p2Hash = await bcrypt.hash("Password123!", 10);
      participant2 = await Participant.create({
        email: "diya.patel@example.com",
        passwordHash: p2Hash,
        role: "participant",
        fullName: "Diya Patel",
        college: "IIIT Hyderabad",
        course: "B.Tech CSE",
        graduationYear: "2026",
      });
    }

    // Seed Rubrics (Development Default — flagged clearly as development_default)
    const rubricCount = await Rubric.countDocuments();
    if (rubricCount === 0) {
      await Rubric.create([
        {
          opportunityId: "op6",
          round: "Mid-Sprint Milestone Review",
          version: 1,
          source: "development_default",
          isBlind: false,
          totalMaxScore: 100,
          criteria: [
            {
              key: "innovation",
              title: "Innovation & Problem Relevance",
              description: "Originality of approach and clarity in addressing the chosen hackathon track.",
              maxScore: 25,
              required: true,
            },
            {
              key: "architecture",
              title: "Technical Complexity & Architecture",
              description: "Code modularity, API design, database structure, and engineering rigor.",
              maxScore: 25,
              required: true,
            },
            {
              key: "execution",
              title: "Execution & Working Prototype",
              description: "Completeness of mid-sprint build, working repository, and demo quality.",
              maxScore: 30,
              required: true,
            },
            {
              key: "presentation",
              title: "Documentation & Impact",
              description: "README clarity, demo walkthrough, and real-world feasibility.",
              maxScore: 20,
              required: true,
            },
          ],
        },
        {
          opportunityId: "op6",
          round: "Problem Statements Released",
          version: 1,
          source: "development_default",
          isBlind: false,
          totalMaxScore: 50,
          criteria: [
            {
              key: "problem_clarity",
              title: "Problem Definition & Scope",
              description: "Clear articulation of target users, pain points, and measurable scope.",
              maxScore: 25,
              required: true,
            },
            {
              key: "feasibility",
              title: "Proposed Solution & Tech Stack",
              description: "Soundness of initial system architecture and milestone plan.",
              maxScore: 25,
              required: true,
            },
          ],
        },
        {
          opportunityId: "op1",
          round: "Idea & PPT Abstract Submission",
          version: 1,
          source: "development_default",
          isBlind: false,
          totalMaxScore: 50,
          criteria: [
            {
              key: "novelty",
              title: "Novelty & Value Proposition",
              description: "Differentiation and potential ecosystem impact.",
              maxScore: 20,
              required: true,
            },
            {
              key: "technical_plan",
              title: "Technical Feasibility",
              description: "Realistic architecture and security considerations.",
              maxScore: 20,
              required: true,
            },
            {
              key: "clarity",
              title: "Abstract Clarity",
              description: "Well-structured problem/solution narrative.",
              maxScore: 10,
              required: true,
            },
          ],
        },
        {
          opportunityId: "op2",
          round: "Slide Deck Submission",
          version: 1,
          source: "development_default",
          isBlind: false,
          totalMaxScore: 50,
          criteria: [
            {
              key: "campus_impact",
              title: "Campus Impact & Adoption",
              description: "Direct benefit to campus community and ease of deployment.",
              maxScore: 25,
              required: true,
            },
            {
              key: "viability",
              title: "Practical Viability",
              description: "Cost effectiveness and sustainability on campus.",
              maxScore: 25,
              required: true,
            },
          ],
        },
      ]);
      console.log("✅ Seeded development default rubrics for assigned rounds.");
    }

    // Seed Additional Submissions across assigned events for rich Judge Queue
    const midSprintSubs = await Submission.countDocuments({
      opportunityId: "op6",
      round: "Mid-Sprint Milestone Review",
    });
    if (midSprintSubs === 0) {
      const existingTeam1 = await Team.findOne({ opportunityId: "op6" });
      const existingTeam2 = await Team.findOne({ opportunityId: "op1" });

      await Submission.create([
        {
          opportunityId: "op6",
          opportunityTitle: "HackKro Winter CodeSprint 2026",
          round: "Mid-Sprint Milestone Review",
          participantId: participant._id,
          teamId: existingTeam1?._id.toString(),
          type: "link",
          value: "https://github.com/aaravsharma/codesprint-fintech-gateway",
          notes: "Implemented FinTech webhook reconciliation engine, idempotency keys, and Loom walkthrough.",
          status: "submitted",
          feedback: "",
          submittedAt: new Date(Date.now() - 8 * 3600 * 1000),
        },
        {
          opportunityId: "op6",
          opportunityTitle: "HackKro Winter CodeSprint 2026",
          round: "Mid-Sprint Milestone Review",
          participantId: participant2._id,
          type: "link",
          value: "https://github.com/diyapatel/zero-trust-api-shield",
          notes: "Web Security track: JWT rotation analyzer and automated OWASP endpoint scanner.",
          status: "submitted",
          feedback: "",
          submittedAt: new Date(Date.now() - 4 * 3600 * 1000),
        },
        {
          opportunityId: "op1",
          opportunityTitle: "HackKro National Hackathon 2026",
          round: "Idea & PPT Abstract Submission",
          participantId: participant._id,
          teamId: existingTeam2?._id.toString(),
          type: "link",
          value: "https://drive.google.com/file/d/hackkro-neural-ninjas-abstract",
          notes: "AI & ML track abstract: Real-time multilingual clinical triage assistant.",
          status: "submitted",
          feedback: "",
          submittedAt: new Date(Date.now() - 2 * 3600 * 1000),
        },
        {
          opportunityId: "op2",
          opportunityTitle: "Smart Campus Ideathon 2026",
          round: "Slide Deck Submission",
          participantId: participant2._id,
          type: "link",
          value: "https://figma.com/@diyapatel/smart-campus-energy-deck",
          notes: "IoT hostel energy optimization & occupancy dashboard pitch deck.",
          status: "submitted",
          feedback: "",
          submittedAt: new Date(Date.now() - 6 * 3600 * 1000),
        },
      ]);
      console.log("✅ Seeded multi-event submissions for judge evaluation queue.");
    }

    // Seed Judge Assignments (isolated per judge)
    const assignmentCount = await JudgeAssignment.countDocuments();
    if (assignmentCount === 0) {
      await JudgeAssignment.create([
        {
          judgeId: judge1._id,
          opportunityId: "op6",
          round: "Mid-Sprint Milestone Review",
          evaluationDeadline: new Date(daysFromNow(2)),
          status: "active",
          assignedBy: "HackKro Organizer System",
        },
        {
          judgeId: judge1._id,
          opportunityId: "op6",
          round: "Problem Statements Released",
          evaluationDeadline: new Date(daysFromNow(-1)),
          status: "completed",
          assignedBy: "HackKro Organizer System",
        },
        {
          judgeId: judge1._id,
          opportunityId: "op1",
          round: "Idea & PPT Abstract Submission",
          evaluationDeadline: new Date(daysFromNow(6)),
          status: "upcoming",
          assignedBy: "HackKro Organizer System",
        },
        {
          judgeId: judge2._id,
          opportunityId: "op2",
          round: "Slide Deck Submission",
          evaluationDeadline: new Date(daysFromNow(3)),
          status: "active",
          assignedBy: "HackKro Organizer System",
        },
      ]);
      console.log("✅ Seeded scoped judge assignments for Judge 1 & Judge 2.");
    }

    // 5. Seed Placement Officer, Academic Student Profiles, Placement Drives & Applications
    let officer = await Participant.findOne({ email: "placement.officer@hackkro.com" });
    if (!officer) {
      const officerHash = await bcrypt.hash("PlacementPass123!", 10);
      officer = await Participant.create({
        email: "placement.officer@hackkro.com",
        passwordHash: officerHash,
        role: "placement_officer",
        fullName: "Prof. Rajeev Kulkarni",
        phone: "+91 98100 44556",
        designation: "Training & Placement Officer",
        organization: "HackKro Campus Placement Cell",
        bio: "Coordinating campus recruitment drives, corporate relations, and student placement readiness.",
        skills: ["Campus Recruitment", "Career Counseling", "Corporate Relations"],
        points: 0,
        badges: ["Placement Officer"],
      });
      console.log(
        "✅ Seeded Placement Officer: placement.officer@hackkro.com (PlacementPass123!)"
      );
    }

    // Ensure baseline CGPA / academicYear exist on default students & seed 3 additional branch students
    await Participant.updateOne(
      { email: "aarav.sharma@example.com", cgpa: { $exists: false } },
      { $set: { cgpa: 8.85, academicYear: "3rd Year", placementStatus: "Unplaced" } }
    );
    await Participant.updateOne(
      { email: "diya.patel@example.com" },
      {
        $set: {
          cgpa: 9.15,
          academicYear: "Final Year",
          skills: ["React", "TypeScript", "Node.js", "AWS", "System Design"],
        },
      }
    );

    const extraStudents = [
      {
        email: "rohan.mehta@example.com",
        fullName: "Rohan Mehta",
        college: "Netaji Subhas Institute of Technology",
        course: "B.Tech Information Technology",
        graduationYear: "2026",
        academicYear: "Final Year",
        cgpa: 8.45,
        skills: ["Java", "Spring Boot", "PostgreSQL", "Docker", "Microservices"],
        placementStatus: "Unplaced" as const,
      },
      {
        email: "ishita.rao@example.com",
        fullName: "Ishita Rao",
        college: "Netaji Subhas Institute of Technology",
        course: "B.Tech Electronics & Communication",
        graduationYear: "2026",
        academicYear: "Final Year",
        cgpa: 8.72,
        skills: ["Python", "Embedded C", "Machine Learning", "TensorFlow", "SQL"],
        placementStatus: "Unplaced" as const,
      },
      {
        email: "kabir.verma@example.com",
        fullName: "Kabir Verma",
        college: "Delhi Technological University",
        course: "B.Tech Computer Science",
        graduationYear: "2025",
        academicYear: "Final Year",
        cgpa: 7.95,
        skills: ["JavaScript", "React", "MongoDB", "Express", "Tailwind CSS"],
        placementStatus: "Unplaced" as const,
      },
    ];

    for (const st of extraStudents) {
      const exists = await Participant.findOne({ email: st.email });
      if (!exists) {
        const hash = await bcrypt.hash("Password123!", 10);
        await Participant.create({
          ...st,
          passwordHash: hash,
          role: "participant",
        });
      }
    }

    const driveCount = await PlacementDrive.countDocuments();
    if (driveCount === 0) {
      const drives = await PlacementDrive.create([
        {
          companyName: "FinStack Technologies",
          jobTitle: "Software Development Engineer - I",
          jobDescription:
            "Build high-throughput payment reconciliation services, real-time fraud pipelines, and distributed settlement APIs.",
          jobLocation: "Bengaluru (Hybrid)",
          requiredSkills: ["TypeScript", "Node.js", "PostgreSQL", "System Design"],
          eligibilityCriteria: "B.Tech CSE/IT with minimum 7.5 CGPA and zero active backlogs.",
          eligibleBranches: ["B.Tech Computer Science", "B.Tech Information Technology", "CSE", "IT"],
          minCgpa: 7.5,
          graduationYear: "2026",
          packageCtc: "16 LPA",
          applicationDeadline: new Date(daysFromNow(7)),
          driveDate: new Date(daysFromNow(12)),
          vacancies: 8,
          status: "Active",
          createdBy: officer._id,
        },
        {
          companyName: "CloudScale Systems",
          jobTitle: "Backend & Cloud Infrastructure Engineer",
          jobDescription:
            "Work on Kubernetes automation, observability pipelines, and multi-region SaaS deployments.",
          jobLocation: "Pune / Remote",
          requiredSkills: ["Java", "Docker", "Microservices", "AWS"],
          eligibilityCriteria: "Open to CSE, IT, and ECE students with CGPA >= 7.0.",
          eligibleBranches: ["CSE", "IT", "ECE", "B.Tech Computer Science", "B.Tech Information Technology"],
          minCgpa: 7.0,
          graduationYear: "2026",
          packageCtc: "14 LPA",
          applicationDeadline: new Date(daysFromNow(10)),
          driveDate: new Date(daysFromNow(16)),
          vacancies: 6,
          status: "Active",
          createdBy: officer._id,
        },
        {
          companyName: "NovaAI Analytics",
          jobTitle: "Associate ML & Data Engineer",
          jobDescription:
            "Develop LLM evaluation pipelines, vector search indexes, and enterprise analytics dashboards.",
          jobLocation: "Hyderabad",
          requiredSkills: ["Python", "Machine Learning", "SQL", "TensorFlow"],
          eligibilityCriteria: "CGPA >= 8.0 across CSE, IT, and ECE branches.",
          eligibleBranches: ["CSE", "IT", "ECE"],
          minCgpa: 8.0,
          graduationYear: "2026",
          packageCtc: "18 LPA",
          applicationDeadline: new Date(daysFromNow(15)),
          driveDate: new Date(daysFromNow(22)),
          vacancies: 4,
          status: "Upcoming",
          createdBy: officer._id,
        },
        {
          companyName: "PixelForge Digital",
          jobTitle: "Frontend Product Engineer",
          jobDescription:
            "Craft accessible React and Next.js design systems for enterprise SaaS products.",
          jobLocation: "Gurugram",
          requiredSkills: ["React", "TypeScript", "Tailwind CSS"],
          eligibilityCriteria: "All engineering branches with strong frontend portfolio.",
          eligibleBranches: ["CSE", "IT", "ECE"],
          minCgpa: 6.5,
          graduationYear: "2025",
          packageCtc: "11 LPA",
          applicationDeadline: new Date(daysFromNow(-10)),
          driveDate: new Date(daysFromNow(-5)),
          vacancies: 3,
          status: "Closed",
          createdBy: officer._id,
        },
      ]);

      const rohan = await Participant.findOne({ email: "rohan.mehta@example.com" });
      const ishita = await Participant.findOne({ email: "ishita.rao@example.com" });
      const kabir = await Participant.findOne({ email: "kabir.verma@example.com" });

      const appSeeds: any[] = [];
      if (participant2) {
        appSeeds.push({
          driveId: drives[0]._id,
          studentId: participant2._id,
          status: "Selected",
          notes: "Cleared all 3 technical & system design rounds with top evaluation.",
        });
        await Participant.updateOne(
          { _id: participant2._id },
          {
            $set: {
              placementStatus: "Placed",
              placedCompany: drives[0].companyName,
              placedRole: drives[0].jobTitle,
              placedPackage: drives[0].packageCtc,
            },
          }
        );
      }
      if (participant) {
        appSeeds.push({
          driveId: drives[0]._id,
          studentId: participant._id,
          status: "Interview",
          notes: "Shortlisted after OA; scheduled for final system architecture round.",
        });
      }
      if (rohan) {
        appSeeds.push({
          driveId: drives[1]._id,
          studentId: rohan._id,
          status: "Shortlisted",
          notes: "Strong Java & Docker background.",
        });
      }
      if (ishita) {
        appSeeds.push({
          driveId: drives[2]._id,
          studentId: ishita._id,
          status: "Applied",
          notes: "Meets 8.0+ CGPA criteria.",
        });
      }
      if (kabir) {
        appSeeds.push({
          driveId: drives[3]._id,
          studentId: kabir._id,
          status: "Selected",
          notes: "Offered full-time Frontend Product Engineer role.",
        });
        await Participant.updateOne(
          { _id: kabir._id },
          {
            $set: {
              placementStatus: "Placed",
              placedCompany: drives[3].companyName,
              placedRole: drives[3].jobTitle,
              placedPackage: drives[3].packageCtc,
            },
          }
        );
      }

      if (appSeeds.length > 0) {
        await PlacementApplication.insertMany(appSeeds);
      }
      console.log(`✅ Seeded ${drives.length} placement drives & ${appSeeds.length} applications.`);
    }

    // 6. Seed Week 4 Mentor Accounts, Assigned Teams, Progress Milestones, Sessions, Doubts & Feedback
    let mentor1 = await Participant.findOne({ email: "mentor.anand@hackkro.com" });
    if (!mentor1) {
      const mHash = await bcrypt.hash("MentorPass123!", 10);
      mentor1 = await Participant.create({
        email: "mentor.anand@hackkro.com",
        passwordHash: mHash,
        role: "mentor",
        fullName: "Dr. Anand Joshi",
        phone: "+91 98220 11223",
        designation: "Principal Solutions Architect",
        organization: "CloudScale Labs",
        bio: "Guiding student hackathon teams on distributed architecture, FinTech APIs, AI/ML deployment, and live demo storytelling.",
        expertiseAreas: ["Distributed Systems", "FinTech APIs", "Cloud Architecture", "Product Pitching"],
        skills: ["TypeScript", "Node.js", "Next.js", "PostgreSQL", "AWS", "System Design"],
        experienceYears: 11,
        availabilityStatus: "Available",
        availabilitySlots: [
          { day: "Mon & Wed", timeRange: "6:00 PM - 8:00 PM IST" },
          { day: "Saturday", timeRange: "11:00 AM - 2:00 PM IST" },
        ],
        points: 0,
        badges: ["Verified Mentor", "Architecture Lead"],
        links: {
          github: "https://github.com/anandjoshi",
          linkedin: "https://linkedin.com/in/anandjoshi",
        },
      });
      console.log("✅ Seeded Mentor 1: mentor.anand@hackkro.com (MentorPass123!)");
    }

    let mentor2 = await Participant.findOne({ email: "mentor.priya@hackkro.com" });
    if (!mentor2) {
      const mHash2 = await bcrypt.hash("MentorPass123!", 10);
      mentor2 = await Participant.create({
        email: "mentor.priya@hackkro.com",
        passwordHash: mHash2,
        role: "mentor",
        fullName: "Priya Nair",
        phone: "+91 98220 77889",
        designation: "Staff AI Engineer",
        organization: "NovaAI Research",
        bio: "Mentoring campus innovators on LLM workflows, UX polish, and rapid prototyping.",
        expertiseAreas: ["Applied AI & LLMs", "Product UX", "Python Backends"],
        skills: ["Python", "PyTorch", "React", "FastAPI"],
        experienceYears: 8,
        availabilityStatus: "Available",
        availabilitySlots: [{ day: "Tue & Thu", timeRange: "5:30 PM - 7:30 PM IST" }],
        points: 0,
        badges: ["Verified Mentor"],
      });
      console.log("✅ Seeded Mentor 2: mentor.priya@hackkro.com (MentorPass123!)");
    }

    // Ensure at least 3 teams exist for realistic scoped Mentor assignments
    let teamCodeCrafters = await Team.findOne({ opportunityId: "op6" });
    let teamNeuralNinjas = await Team.findOne({ opportunityId: "op1" });
    let teamCampusPulse = await Team.findOne({ code: "HK-CAMPUS" });

    if (!teamCampusPulse) {
      const rohanUser = await Participant.findOne({ email: "rohan.mehta@example.com" });
      const ishitaUser = await Participant.findOne({ email: "ishita.rao@example.com" });
      if (rohanUser) {
        teamCampusPulse = await Team.create({
          name: "CampusPulse",
          opportunityId: "op2",
          opportunityTitle: "Smart Campus Ideathon 2026",
          code: "HK-CAMPUS",
          maxSize: 3,
          leaderId: rohanUser._id,
          members: [
            {
              participantId: rohanUser._id,
              name: rohanUser.fullName,
              email: rohanUser.email,
              role: "leader",
              joinedAt: new Date(),
            },
            ...(ishitaUser
              ? [
                  {
                    participantId: ishitaUser._id,
                    name: ishitaUser.fullName,
                    email: ishitaUser.email,
                    role: "member" as const,
                    joinedAt: new Date(),
                  },
                ]
              : []),
          ],
        });
      }
    }

    const mentorAssignmentCount = await MentorAssignment.countDocuments();
    if (mentorAssignmentCount === 0) {
      const createdAssignments: any[] = [];
      if (teamCodeCrafters) {
        createdAssignments.push({
          mentorId: mentor1._id,
          teamId: teamCodeCrafters._id,
          opportunityId: teamCodeCrafters.opportunityId,
          projectTitle: "FinTech Webhook & Reconciliation Engine",
          projectDescription:
            "Idempotent payment reconciliation pipeline with real-time settlement alerts and merchant anomaly dashboards.",
          status: "On Track",
          progressPercent: 67,
          milestones: [
            {
              id: "m-cc-1",
              title: "Architecture & Data Modeling",
              description: "Finalize idempotency key strategy and ledger schemas.",
              status: "completed",
              completedAt: new Date(Date.now() - 4 * 24 * 3600 * 1000),
            },
            {
              id: "m-cc-2",
              title: "Webhook Ingestion & Retry Queue",
              description: "Implement exponential backoff workers and signature checks.",
              status: "completed",
              completedAt: new Date(Date.now() - 1 * 24 * 3600 * 1000),
            },
            {
              id: "m-cc-3",
              title: "Load Testing & Demo Pitch Deck",
              description: "Run 500 req/s stress benchmark and polish final jury slides.",
              status: "in_progress",
              dueDate: new Date(daysFromNow(3)),
            },
          ],
          updates: [
            {
              id: "upd-cc-1",
              authorName: teamCodeCrafters.members[0]?.name || "Aarav Sharma",
              authorRole: "team",
              message: "Webhook signature verifier and MongoDB ledger write-ahead log completed.",
              createdAt: new Date(Date.now() - 12 * 3600 * 1000),
            },
          ],
          assignedBy: "HackKro Organizer System",
        });
      }

      if (teamNeuralNinjas) {
        createdAssignments.push({
          mentorId: mentor1._id,
          teamId: teamNeuralNinjas._id,
          opportunityId: teamNeuralNinjas.opportunityId,
          projectTitle: "Multilingual Clinical Triage Assistant",
          projectDescription:
            "Voice-enabled symptom intake assistant routing rural clinic cases with structured summary handoffs.",
          status: "Needs Attention",
          progressPercent: 33,
          milestones: [
            {
              id: "m-nn-1",
              title: "Problem Abstract & Clinical Flow",
              description: "Define triage severity tiers and supported regional languages.",
              status: "completed",
              completedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000),
            },
            {
              id: "m-nn-2",
              title: "Speech-to-Text Pipeline Integration",
              description: "Benchmark latency on low-bandwidth mobile devices.",
              status: "in_progress",
              dueDate: new Date(daysFromNow(4)),
            },
            {
              id: "m-nn-3",
              title: "Doctor Handoff Dashboard",
              description: "Build triage summary cards and alert queue.",
              status: "pending",
              dueDate: new Date(daysFromNow(8)),
            },
          ],
          updates: [
            {
              id: "upd-nn-1",
              authorName: teamNeuralNinjas.members[0]?.name || "Aarav Sharma",
              authorRole: "team",
              message: "Submitted abstract deck; currently resolving mobile audio chunking latency.",
              createdAt: new Date(Date.now() - 18 * 3600 * 1000),
            },
          ],
          assignedBy: "HackKro Organizer System",
        });
      }

      if (teamCampusPulse) {
        createdAssignments.push({
          mentorId: mentor2._id,
          teamId: teamCampusPulse._id,
          opportunityId: teamCampusPulse.opportunityId,
          projectTitle: "Smart Hostel Energy & Occupancy Optimizer",
          projectDescription:
            "Campus IoT telemetry dashboard predicting peak HVAC loads across academic blocks.",
          status: "On Track",
          progressPercent: 50,
          milestones: [
            {
              id: "m-cp-1",
              title: "Sensor Telemetry Schema",
              description: "Ingest simulated smart-meter feeds cleanly.",
              status: "completed",
              completedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000),
            },
            {
              id: "m-cp-2",
              title: "Jury Slide Deck Polish",
              description: "Quantify projected 18% kWh savings for campus pitch.",
              status: "in_progress",
              dueDate: new Date(daysFromNow(2)),
            },
          ],
          updates: [],
          assignedBy: "HackKro Organizer System",
        });
      }

      if (createdAssignments.length > 0) {
        await MentorAssignment.insertMany(createdAssignments);
      }

      // Seed Mentoring Sessions for Mentor 1
      if (teamCodeCrafters && teamNeuralNinjas) {
        const seededSessions = await MentoringSession.create([
          {
            mentorId: mentor1._id,
            sessionType: "one_to_one",
            teamIds: [teamCodeCrafters._id],
            title: "Webhook Idempotency & Architecture Review",
            description: "Deep dive on dead-letter queue handling and database index tuning.",
            scheduledAt: new Date(Date.now() + 24 * 3600 * 1000),
            durationMinutes: 45,
            meetingLink: "https://meet.google.com/hk-fintech-arch",
            status: "upcoming",
            reminderSent: true,
          },
          {
            mentorId: mentor1._id,
            sessionType: "group",
            teamIds: [teamCodeCrafters._id, teamNeuralNinjas._id],
            title: "Demo Storytelling & Jury Pitch Clinic",
            description: "Joint workshop covering 3-minute live prototype demos and Q&A prep.",
            scheduledAt: new Date(Date.now() + 3 * 24 * 3600 * 1000),
            durationMinutes: 60,
            meetingLink: "https://meet.google.com/hk-pitch-clinic",
            status: "upcoming",
            reminderSent: true,
          },
          {
            mentorId: mentor1._id,
            sessionType: "one_to_one",
            teamIds: [teamCodeCrafters._id],
            title: "Sprint Kickoff & Schema Sign-off",
            description: "Initial system boundary review and milestone breakdown.",
            scheduledAt: new Date(Date.now() - 3 * 24 * 3600 * 1000),
            durationMinutes: 45,
            meetingLink: "https://meet.google.com/hk-kickoff-01",
            status: "completed",
            reminderSent: true,
          },
          {
            mentorId: mentor1._id,
            sessionType: "one_to_one",
            teamIds: [teamNeuralNinjas._id],
            title: "Triage Flow Scoping Session",
            description: "Reviewed clinical prompt guardrails and dataset privacy checks.",
            scheduledAt: new Date(Date.now() - 2 * 24 * 3600 * 1000),
            durationMinutes: 60,
            meetingLink: "https://meet.google.com/hk-triage-scope",
            status: "completed",
            reminderSent: true,
          },
        ]);

        // Seed Doubt Resolution & Chat Messages
        await MentorMessage.create([
          {
            mentorId: mentor1._id,
            teamId: teamCodeCrafters._id,
            senderRole: "participant",
            senderName: teamCodeCrafters.members[0]?.name || "Aarav Sharma",
            messageType: "doubt",
            content:
              "Hi Dr. Anand! Should we store raw Stripe/Razorpay webhook payloads in a separate collection or inside the reconciliation log?",
            readByMentor: true,
            createdAt: new Date(Date.now() - 10 * 3600 * 1000),
          },
          {
            mentorId: mentor1._id,
            teamId: teamCodeCrafters._id,
            senderId: mentor1._id,
            senderRole: "mentor",
            senderName: mentor1.fullName,
            messageType: "resource",
            content:
              "Keep raw webhook events immutable in an append-only collection with a TTL/archive strategy, and reference eventId from your reconciliation log.",
            resourceTitle: "Idempotent Webhook Design Pattern Guide",
            resourceUrl: "https://stripe.com/docs/webhooks/best-practices",
            readByMentor: true,
            createdAt: new Date(Date.now() - 9 * 3600 * 1000),
          },
          {
            mentorId: mentor1._id,
            teamId: teamCodeCrafters._id,
            senderRole: "participant",
            senderName: teamCodeCrafters.members[0]?.name || "Aarav Sharma",
            messageType: "doubt",
            content:
              "Got it! One follow-up: for the mid-sprint load test, should we benchmark 500 concurrent requests against local Mongo or Atlas?",
            readByMentor: false,
            createdAt: new Date(Date.now() - 2 * 3600 * 1000),
          },
          {
            mentorId: mentor1._id,
            teamId: teamNeuralNinjas._id,
            senderRole: "participant",
            senderName: teamNeuralNinjas.members[0]?.name || "Aarav Sharma",
            messageType: "doubt",
            content:
              "Dr. Anand, our browser audio buffer spikes on 3G throttling. Do you recommend streaming WebM chunks every 2s instead of waiting for stop?",
            readByMentor: false,
            createdAt: new Date(Date.now() - 3 * 3600 * 1000),
          },
        ]);

        // Seed initial Feedback for completed session 1 (leaving session 2 pending feedback!)
        await MentorFeedback.create([
          {
            mentorId: mentor1._id,
            teamId: teamCodeCrafters._id,
            sessionId: seededSessions[2]._id,
            category: "session",
            rating: 5,
            comments:
              "Excellent schema clarity and fast turnaround on idempotency key edge cases during the kickoff.",
            improvements:
              "Add automated duplicate webhook replay tests and latency percentile metrics before the next checkpoint.",
          },
        ]);
      }

      console.log("✅ Seeded Week 4 Mentor workspace (teams, sessions, doubts & feedback).");
    }

    // 7. Seed Week 5 Admin Account, Organization Directory, Listing Requests & Partnership Inquiries
    let adminUser = await Participant.findOne({ email: "admin@hackkro.com" });
    if (!adminUser) {
      const adminHash = await bcrypt.hash("AdminPass123!", 10);
      adminUser = await Participant.create({
        email: "admin@hackkro.com",
        passwordHash: adminHash,
        role: "admin",
        fullName: "Vikramaditya Rao",
        phone: "+91 98111 22334",
        designation: "Platform Administrator",
        organization: "HackKro Private Limited",
        bio: "Overseeing organization directory approvals, partnership inquiries, and platform governance.",
        skills: ["Platform Governance", "Operations", "Partnerships"],
        points: 0,
        badges: ["HackKro Admin"],
      });
      console.log("✅ Seeded Week 5 Admin: admin@hackkro.com (AdminPass123!)");
    }

    const orgCount = await Organization.countDocuments();
    if (orgCount === 0) {
      await Organization.create([
        {
          name: "CloudScale Labs",
          slug: "cloudscale-labs",
          category: "Enterprise",
          description:
            "Distributed cloud infrastructure partner sponsoring pan-India systems hackathons, Kubernetes bootcamps, and campus backend hiring sprints.",
          website: "https://cloudscale.example.com",
          logoUrl: "https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png",
          location: "Bengaluru, India",
          contactEmail: "partnerships@cloudscale.example.com",
          contactPersonName: "Meera Nair",
          status: "approved",
          isPublished: true,
          approvedBy: adminUser._id,
          approvedAt: new Date(Date.now() - 14 * 24 * 3600 * 1000),
        },
        {
          name: "FinStack Technologies",
          slug: "finstack-technologies",
          category: "Startup",
          description:
            "High-throughput payment reconciliation startup partnering with college builders on FinTech problem statements and API sandboxes.",
          website: "https://finstack.example.com",
          logoUrl: "",
          location: "Mumbai, India",
          contactEmail: "devrel@finstack.example.com",
          contactPersonName: "Raghav Kapoor",
          status: "approved",
          isPublished: true,
          approvedBy: adminUser._id,
          approvedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000),
        },
        {
          name: "NSUT Innovation Cell",
          slug: "nsut-innovation-cell",
          category: "College",
          description:
            "Student-led engineering innovation council hosting regional ideathons, mentor clinics, and annual campus placement prep cohorts.",
          website: "https://nsut-ic.example.edu",
          logoUrl: "",
          location: "New Delhi, India",
          contactEmail: "ic@nsut.example.edu",
          contactPersonName: "Prof. Sanjay Gupta",
          status: "approved",
          isPublished: true,
          approvedBy: adminUser._id,
          approvedAt: new Date(Date.now() - 7 * 24 * 3600 * 1000),
        },
        {
          name: "OpenBuild India",
          slug: "openbuild-india",
          category: "Community",
          description:
            "Nationwide open-source builder guild supporting student maintainers, AI safety study jams, and public-good software challenges.",
          website: "https://openbuild.example.org",
          logoUrl: "",
          location: "Pune, India",
          contactEmail: "hello@openbuild.example.org",
          contactPersonName: "Ananya Verma",
          status: "approved",
          isPublished: true,
          approvedBy: adminUser._id,
          approvedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000),
        },
      ]);
      console.log("✅ Seeded Week 5 approved public organizations.");
    }

    const reqCount = await OrganizationListingRequest.countDocuments();
    if (reqCount === 0) {
      await OrganizationListingRequest.create([
        {
          organizationName: "Vertex AI Research Collective",
          organizationType: "Research Lab",
          description:
            "Applied machine learning lab providing GPU credits, dataset benchmarks, and weekend mentorship to university hackathon teams.",
          website: "https://vertexlab.example.org",
          logoUrl: "",
          location: "Hyderabad, India",
          contactPersonName: "Dr. Karthik Iyer",
          contactEmail: "karthik@vertexlab.example.org",
          contactPhone: "+91 98450 33221",
          submittedByName: "Dr. Karthik Iyer",
          status: "pending",
        },
        {
          organizationName: "DraftHidden Org (Unreviewed)",
          organizationType: "Startup",
          description:
            "Early developer tooling collective pending administrator compliance verification before directory publishing.",
          website: "https://drafthidden.example.com",
          logoUrl: "",
          location: "Chennai, India",
          contactPersonName: "Neha Sinha",
          contactEmail: "neha@drafthidden.example.com",
          contactPhone: "+91 98400 77665",
          submittedByName: "Neha Sinha",
          status: "pending",
        },
      ]);
      console.log("✅ Seeded Week 5 pending organization listing requests.");
    }

    const inqCount = await PartnershipInquiry.countDocuments();
    if (inqCount === 0) {
      await PartnershipInquiry.create([
        {
          organizationName: "QuantEdge Analytics",
          contactName: "Siddharth Menon",
          email: "siddharth@quantedge.example.com",
          phone: "+91 99001 44552",
          organizationType: "Enterprise",
          partnershipInterest: "Hackathon Sponsorship",
          message:
            "We would like to sponsor the FinTech & Data Engineering track at the upcoming HackKro National Hackathon with problem statements and internship fast-tracks.",
          status: "NEW",
        },
        {
          organizationName: "GreenGrid Mobility",
          contactName: "Pooja Deshmukh",
          email: "pooja@greengrid.example.com",
          phone: "+91 98230 99881",
          organizationType: "Startup",
          partnershipInterest: "Campus Drive",
          message:
            "Interested in partnering with verified HackKro college placement cells for our 2026 graduate EV telemetry engineering cohort.",
          status: "CONTACTED",
          adminNotes: "Shared sponsorship & placement brochure via email.",
        },
      ]);
      console.log("✅ Seeded Week 5 partnership inquiries.");
    }
  } catch (error) {
    console.error("⚠️ Error seeding database:", error);
  }
}
