import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { Participant } from "../models/participant.model";
import { PlacementDrive } from "../models/placement-drive.model";
import {
  PlacementApplication,
  PlacementApplicationStatus,
} from "../models/placement-application.model";
import { Notification } from "../models/notification.model";
import {
  createDriveSchema,
  updateDriveSchema,
  createApplicationSchema,
  updateApplicationStatusSchema,
} from "../validators/placement.validator";
import { sendSuccess, sendError } from "../utils/response";

/**
 * Recompute and synchronize a student's placementStatus, placedCompany,
 * placedRole, and placedPackage from their Selected PlacementApplications.
 */
async function syncStudentPlacementStatus(studentId: mongoose.Types.ObjectId) {
  const selectedApp = await PlacementApplication.findOne({
    studentId,
    status: "Selected",
  })
    .sort({ updatedAt: -1 })
    .populate("driveId");

  const student = await Participant.findById(studentId);
  if (!student) return;

  if (selectedApp && selectedApp.driveId) {
    const drive: any = selectedApp.driveId;
    student.placementStatus = "Placed";
    student.placedCompany = drive.companyName || "";
    student.placedRole = drive.jobTitle || "";
    student.placedPackage = drive.packageCtc || "";
  } else {
    student.placementStatus = "Unplaced";
    student.placedCompany = "";
    student.placedRole = "";
    student.placedPackage = "";
  }

  await student.save();
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// --- MODULE 1: Dashboard Overview ---
export async function getPlacementDashboard(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const now = new Date();
    const [
      totalStudents,
      activeDrivesCount,
      totalApplications,
      placedStudentsCount,
      recentDrives,
      upcomingDrives,
      recentApplications,
    ] = await Promise.all([
      Participant.countDocuments({ role: "participant" }),
      PlacementDrive.countDocuments({ status: "Active" }),
      PlacementApplication.countDocuments(),
      Participant.countDocuments({ role: "participant", placementStatus: "Placed" }),
      PlacementDrive.find().sort({ createdAt: -1 }).limit(5),
      PlacementDrive.find({
        status: { $in: ["Active", "Upcoming"] },
        applicationDeadline: { $gte: now },
      })
        .sort({ applicationDeadline: 1 })
        .limit(5),
      PlacementApplication.find()
        .sort({ updatedAt: -1 })
        .limit(6)
        .populate("studentId", "fullName email course graduationYear cgpa")
        .populate("driveId", "companyName jobTitle packageCtc status"),
    ]);

    const recentActivities = recentApplications.map((app: any) => ({
      id: app._id.toString(),
      studentName: app.studentId?.fullName || "Student",
      studentEmail: app.studentId?.email || "",
      companyName: app.driveId?.companyName || "Company",
      jobTitle: app.driveId?.jobTitle || "Role",
      status: app.status,
      updatedAt: app.updatedAt,
    }));

    return sendSuccess(res, {
      stats: {
        totalStudents,
        activeDrives: activeDrivesCount,
        totalApplications,
        placedStudents: placedStudentsCount,
      },
      recentDrives,
      upcomingDeadlines: upcomingDrives,
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
}

// --- MODULE 2: Placement Drive CRUD ---
export async function listDrives(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { search, status } = req.query;
    const query: any = {};

    if (status && typeof status === "string" && status !== "all") {
      query.status = status;
    }

    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim();
      query.$or = [
        { companyName: { $regex: q, $options: "i" } },
        { jobTitle: { $regex: q, $options: "i" } },
        { jobLocation: { $regex: q, $options: "i" } },
        { requiredSkills: { $regex: q, $options: "i" } },
      ];
    }

    const drives = await PlacementDrive.find(query).sort({ createdAt: -1 });
    const driveIds = drives.map((d) => d._id);

    const appCounts = await PlacementApplication.aggregate([
      { $match: { driveId: { $in: driveIds } } },
      {
        $group: {
          _id: "$driveId",
          total: { $sum: 1 },
          selected: {
            $sum: { $cond: [{ $eq: ["$status", "Selected"] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = new Map(
      appCounts.map((c) => [c._id.toString(), { total: c.total, selected: c.selected }])
    );

    const enriched = drives.map((d) => {
      const counts = countMap.get(d._id.toString()) || { total: 0, selected: 0 };
      return {
        ...d.toJSON(),
        applicationsCount: counts.total,
        selectedCount: counts.selected,
      };
    });

    return sendSuccess(res, enriched);
  } catch (err) {
    next(err);
  }
}

export async function getDriveById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid placement drive ID.", 400);
    }

    const drive = await PlacementDrive.findById(id);
    if (!drive) {
      return sendError(res, "Placement drive not found.", 404);
    }

    const applications = await PlacementApplication.find({ driveId: drive._id })
      .sort({ appliedAt: -1 })
      .populate("studentId", "fullName email course graduationYear cgpa placementStatus");

    return sendSuccess(res, {
      drive: drive.toJSON(),
      applications,
    });
  } catch (err) {
    next(err);
  }
}

export async function createDrive(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const officer = req.participant!;
    const validated = createDriveSchema.parse(req.body);

    const deadline = new Date(validated.applicationDeadline);
    const driveDate = new Date(validated.driveDate);
    if (Number.isNaN(deadline.getTime()) || Number.isNaN(driveDate.getTime())) {
      return sendError(res, "Please provide valid dates for deadline and drive date.", 400);
    }

    const drive = await PlacementDrive.create({
      ...validated,
      applicationDeadline: deadline,
      driveDate,
      createdBy: officer._id,
    });

    return sendSuccess(res, drive.toJSON(), "Placement drive created successfully", 201);
  } catch (err) {
    next(err);
  }
}

export async function updateDrive(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid placement drive ID.", 400);
    }

    const validated = updateDriveSchema.parse(req.body);
    const drive = await PlacementDrive.findById(id);
    if (!drive) {
      return sendError(res, "Placement drive not found.", 404);
    }

    const updates: any = { ...validated };
    if (validated.applicationDeadline) {
      const d = new Date(validated.applicationDeadline);
      if (Number.isNaN(d.getTime())) return sendError(res, "Invalid application deadline date.", 400);
      updates.applicationDeadline = d;
    }
    if (validated.driveDate) {
      const d = new Date(validated.driveDate);
      if (Number.isNaN(d.getTime())) return sendError(res, "Invalid drive date.", 400);
      updates.driveDate = d;
    }

    Object.assign(drive, updates);
    await drive.save();

    return sendSuccess(res, drive.toJSON(), "Placement drive updated successfully");
  } catch (err) {
    next(err);
  }
}

export async function closeDrive(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid placement drive ID.", 400);
    }

    const drive = await PlacementDrive.findById(id);
    if (!drive) {
      return sendError(res, "Placement drive not found.", 404);
    }

    if (drive.status === "Closed") {
      return sendError(res, "This placement drive is already closed.", 400);
    }

    drive.status = "Closed";
    await drive.save();

    return sendSuccess(res, drive.toJSON(), "Placement drive closed successfully");
  } catch (err) {
    next(err);
  }
}

export async function deleteDrive(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid placement drive ID.", 400);
    }

    const drive = await PlacementDrive.findById(id);
    if (!drive) {
      return sendError(res, "Placement drive not found.", 404);
    }

    // Collect affected students with Selected applications to resync their placement status
    const affectedSelectedApps = await PlacementApplication.find({
      driveId: drive._id,
      status: "Selected",
    });

    await PlacementApplication.deleteMany({ driveId: drive._id });
    await PlacementDrive.deleteOne({ _id: drive._id });

    for (const app of affectedSelectedApps) {
      await syncStudentPlacementStatus(app.studentId);
    }

    return sendSuccess(res, null, "Placement drive deleted successfully");
  } catch (err) {
    next(err);
  }
}

// --- MODULE 3: Application Tracking ---
export async function listApplications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { driveId, status, search } = req.query;
    const query: any = {};

    if (driveId && typeof driveId === "string" && driveId !== "all") {
      if (!mongoose.Types.ObjectId.isValid(driveId)) {
        return sendError(res, "Invalid placement drive filter ID.", 400);
      }
      query.driveId = new mongoose.Types.ObjectId(driveId);
    }

    if (status && typeof status === "string" && status !== "all") {
      query.status = status;
    }

    const apps = await PlacementApplication.find(query)
      .sort({ appliedAt: -1 })
      .populate(
        "studentId",
        "fullName email phone college course graduationYear academicYear cgpa skills placementStatus resumeUrl"
      )
      .populate(
        "driveId",
        "companyName jobTitle packageCtc jobLocation status applicationDeadline driveDate"
      );

    let formatted = apps.map((app: any) => ({
      id: app._id.toString(),
      driveId: app.driveId?._id?.toString() || "",
      companyName: app.driveId?.companyName || "Unknown Company",
      jobTitle: app.driveId?.jobTitle || "Role",
      packageCtc: app.driveId?.packageCtc || "",
      driveStatus: app.driveId?.status || "Active",
      studentId: app.studentId?._id?.toString() || "",
      studentName: app.studentId?.fullName || "Unknown Student",
      studentEmail: app.studentId?.email || "",
      studentBranch: app.studentId?.course || "N/A",
      studentCgpa: app.studentId?.cgpa ?? 0,
      graduationYear: app.studentId?.graduationYear || "",
      studentSkills: app.studentId?.skills || [],
      resumeUrl: app.studentId?.resumeUrl || "",
      status: app.status as PlacementApplicationStatus,
      notes: app.notes || "",
      appliedAt: app.appliedAt,
      updatedAt: app.updatedAt,
    }));

    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim().toLowerCase();
      formatted = formatted.filter(
        (item) =>
          item.studentName.toLowerCase().includes(q) ||
          item.studentEmail.toLowerCase().includes(q) ||
          item.companyName.toLowerCase().includes(q) ||
          item.jobTitle.toLowerCase().includes(q)
      );
    }

    return sendSuccess(res, formatted);
  } catch (err) {
    next(err);
  }
}

export async function createApplication(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const validated = createApplicationSchema.parse(req.body);

    if (
      !mongoose.Types.ObjectId.isValid(validated.driveId) ||
      !mongoose.Types.ObjectId.isValid(validated.studentId)
    ) {
      return sendError(res, "Invalid driveId or studentId format.", 400);
    }

    const [drive, student] = await Promise.all([
      PlacementDrive.findById(validated.driveId),
      Participant.findOne({ _id: validated.studentId, role: "participant" }),
    ]);

    if (!drive) {
      return sendError(res, "Placement drive not found.", 404);
    }
    if (!student) {
      return sendError(res, "Student participant record not found.", 404);
    }

    // Enforce closed-drive rule
    if (drive.status === "Closed") {
      return sendError(
        res,
        "Cannot apply or enroll: This placement drive is already closed.",
        400
      );
    }

    const existing = await PlacementApplication.findOne({
      driveId: drive._id,
      studentId: student._id,
    });
    if (existing) {
      return sendError(
        res,
        "Duplicate application rejected: This student has already applied to this placement drive.",
        409
      );
    }

    const app = await PlacementApplication.create({
      driveId: drive._id,
      studentId: student._id,
      status: "Applied",
      notes: validated.notes || "",
      appliedAt: new Date(),
    });

    await Notification.create({
      participantId: student._id,
      type: "registration",
      title: `Placement Drive Application: ${drive.companyName}`,
      message: `Your application for ${drive.jobTitle} at ${drive.companyName} (${drive.packageCtc}) has been recorded.`,
    });

    return sendSuccess(res, app.toJSON(), "Application recorded successfully", 201);
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const officer = req.participant!;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid application ID.", 400);
    }

    const validated = updateApplicationStatusSchema.parse(req.body);
    const app = await PlacementApplication.findById(id).populate("driveId");
    if (!app) {
      return sendError(res, "Placement application not found.", 404);
    }

    app.status = validated.status;
    if (validated.notes !== undefined) {
      app.notes = validated.notes;
    }
    app.updatedBy = officer._id;
    await app.save();

    // Synchronize student's overall placement status
    await syncStudentPlacementStatus(app.studentId);

    const drive: any = app.driveId;
    await Notification.create({
      participantId: app.studentId,
      type: "update",
      title: `Placement Status Updated: ${drive?.companyName || "Campus Drive"}`,
      message: `Your application status for ${drive?.jobTitle || "role"} at ${
        drive?.companyName || "company"
      } is now '${validated.status}'.`,
    });

    return sendSuccess(
      res,
      app.toJSON(),
      `Application status updated to '${validated.status}'`
    );
  } catch (err) {
    next(err);
  }
}

// --- MODULE 4: Candidate Discovery & Filtering ---
export async function discoverStudents(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { search, branch, academicYear, minCgpa, skills, placementStatus } = req.query;

    const query: any = { role: "participant" };

    if (branch && typeof branch === "string" && branch !== "all" && branch.trim()) {
      query.course = { $regex: branch.trim(), $options: "i" };
    }

    if (
      academicYear &&
      typeof academicYear === "string" &&
      academicYear !== "all" &&
      academicYear.trim()
    ) {
      const yr = academicYear.trim();
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { academicYear: { $regex: yr, $options: "i" } },
          { graduationYear: { $regex: yr, $options: "i" } },
        ],
      });
    }

    if (minCgpa !== undefined && minCgpa !== "" && !Number.isNaN(Number(minCgpa))) {
      query.cgpa = { $gte: Number(minCgpa) };
    }

    if (
      placementStatus &&
      typeof placementStatus === "string" &&
      placementStatus !== "all"
    ) {
      query.placementStatus = placementStatus;
    }

    if (skills && typeof skills === "string" && skills.trim()) {
      const skillTokens = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (skillTokens.length > 0) {
        query.skills = {
          $all: skillTokens.map((t) => new RegExp(t, "i")),
        };
      }
    }

    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim();
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { fullName: { $regex: q, $options: "i" } },
          { email: { $regex: q, $options: "i" } },
          { college: { $regex: q, $options: "i" } },
          { course: { $regex: q, $options: "i" } },
          { skills: { $regex: q, $options: "i" } },
        ],
      });
    }

    const students = await Participant.find(query)
      .select("-passwordHash")
      .sort({ cgpa: -1, fullName: 1 });

    const studentIds = students.map((s) => s._id);
    const apps = await PlacementApplication.find({ studentId: { $in: studentIds } });
    const appCountMap = new Map<string, number>();
    for (const a of apps) {
      const k = a.studentId.toString();
      appCountMap.set(k, (appCountMap.get(k) || 0) + 1);
    }

    const result = students.map((s) => ({
      id: s._id.toString(),
      fullName: s.fullName,
      email: s.email,
      phone: s.phone || "",
      college: s.college || "",
      branch: s.course || "Not Specified",
      graduationYear: s.graduationYear || "",
      academicYear: s.academicYear || "Final Year",
      cgpa: s.cgpa ?? 8.0,
      skills: s.skills || [],
      placementStatus: s.placementStatus || "Unplaced",
      placedCompany: s.placedCompany || "",
      placedRole: s.placedRole || "",
      placedPackage: s.placedPackage || "",
      resumeUrl: s.resumeUrl || "",
      links: s.links || {},
      applicationsCount: appCountMap.get(s._id.toString()) || 0,
    }));

    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function getStudentDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid student ID.", 400);
    }

    const student = await Participant.findOne({ _id: id, role: "participant" }).select(
      "-passwordHash"
    );
    if (!student) {
      return sendError(res, "Student not found.", 404);
    }

    const applications = await PlacementApplication.find({ studentId: student._id })
      .sort({ appliedAt: -1 })
      .populate("driveId", "companyName jobTitle packageCtc jobLocation driveDate status");

    return sendSuccess(res, {
      student: {
        ...student.toJSON(),
        branch: student.course || "Not Specified",
      },
      applications: applications.map((a: any) => ({
        id: a._id.toString(),
        driveId: a.driveId?._id?.toString() || "",
        companyName: a.driveId?.companyName || "",
        jobTitle: a.driveId?.jobTitle || "",
        packageCtc: a.driveId?.packageCtc || "",
        status: a.status,
        notes: a.notes || "",
        appliedAt: a.appliedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

// --- MODULE 5: Placement Status & Reports + CSV Export ---
export async function getPlacementReports(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { search, status } = req.query;
    const students = await Participant.find({ role: "participant" })
      .select("-passwordHash")
      .sort({ placementStatus: 1, fullName: 1 });

    const totalEligibleStudents = students.length;
    const allPlaced = students.filter((s) => s.placementStatus === "Placed");
    const allUnplaced = students.filter((s) => s.placementStatus !== "Placed");

    const placementPercentage =
      totalEligibleStudents > 0
        ? Math.round((allPlaced.length / totalEligibleStudents) * 1000) / 10
        : 0;

    // Company-wise aggregation from Selected applications + placedCompany
    const companyMap = new Map<
      string,
      { companyName: string; hiredCount: number; packages: string[]; roles: Set<string> }
    >();

    for (const s of allPlaced) {
      const comp = s.placedCompany || "Campus Offer";
      if (!companyMap.has(comp)) {
        companyMap.set(comp, {
          companyName: comp,
          hiredCount: 0,
          packages: [],
          roles: new Set(),
        });
      }
      const entry = companyMap.get(comp)!;
      entry.hiredCount++;
      if (s.placedPackage) entry.packages.push(s.placedPackage);
      if (s.placedRole) entry.roles.add(s.placedRole);
    }

    const companyWisePlacements = Array.from(companyMap.values()).map((c) => ({
      companyName: c.companyName,
      hiredCount: c.hiredCount,
      packages: Array.from(new Set(c.packages)),
      roles: Array.from(c.roles),
    }));

    let filteredStudents = students.map((s) => ({
      id: s._id.toString(),
      fullName: s.fullName,
      email: s.email,
      branch: s.course || "Not Specified",
      graduationYear: s.graduationYear || "",
      cgpa: s.cgpa ?? 8.0,
      placementStatus: s.placementStatus || "Unplaced",
      placedCompany: s.placedCompany || "",
      placedRole: s.placedRole || "",
      placedPackage: s.placedPackage || "",
    }));

    if (status && typeof status === "string" && status !== "all") {
      filteredStudents = filteredStudents.filter(
        (s) => s.placementStatus.toLowerCase() === status.toLowerCase()
      );
    }

    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim().toLowerCase();
      filteredStudents = filteredStudents.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.branch.toLowerCase().includes(q) ||
          s.placedCompany.toLowerCase().includes(q)
      );
    }

    return sendSuccess(res, {
      summary: {
        totalEligibleStudents,
        placedStudents: allPlaced.length,
        unplacedStudents: allUnplaced.length,
        placementPercentage,
      },
      companyWisePlacements,
      students: filteredStudents,
    });
  } catch (err) {
    next(err);
  }
}

export async function exportPlacementCsv(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const students = await Participant.find({ role: "participant" })
      .select("-passwordHash")
      .sort({ placementStatus: 1, fullName: 1 });

    const header = [
      "Student Name",
      "Email",
      "College",
      "Branch",
      "Graduation Year",
      "CGPA",
      "Placement Status",
      "Selected Company",
      "Role",
      "Package / CTC",
    ];

    const rows = students.map((s) =>
      [
        escapeCsvCell(s.fullName),
        escapeCsvCell(s.email),
        escapeCsvCell(s.college || ""),
        escapeCsvCell(s.course || ""),
        escapeCsvCell(s.graduationYear || ""),
        escapeCsvCell(s.cgpa ?? 8.0),
        escapeCsvCell(s.placementStatus || "Unplaced"),
        escapeCsvCell(s.placedCompany || "-"),
        escapeCsvCell(s.placedRole || "-"),
        escapeCsvCell(s.placedPackage || "-"),
      ].join(",")
    );

    const csvContent = [header.join(","), ...rows].join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="hackkro-placement-report-${new Date().toISOString().split("T")[0]}.csv"`
    );

    return res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
}
