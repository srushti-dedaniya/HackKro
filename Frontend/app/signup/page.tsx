"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Lock,
  Building,
  GraduationCap,
  Calendar,
  ArrowLeft,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Briefcase,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signup } from "@/lib/participant/api";
import { CookieSettingsButton } from "@/components/common/CookieSettingsButton";
import { toast } from "sonner";

type PortalRole = "participant" | "judge" | "placement_officer" | "mentor";

export default function SignupPage() {
  const router = useRouter();
  const [role, setRole] = React.useState<PortalRole>("participant");

  const [formData, setFormData] = React.useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    college: "",
    course: "",
    graduationYear: "",
    designation: "",
    organization: "",
  });

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      setError("Please enter your full name (minimum 2 characters).");
      return;
    }

    if (!formData.email.trim() || !formData.email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (role === "participant") {
      if (!formData.college.trim()) {
        setError("Please enter your college / university name.");
        return;
      }
      if (!formData.course.trim()) {
        setError("Please enter your course / branch (e.g. B.Tech Computer Science).");
        return;
      }
      if (!formData.graduationYear.trim()) {
        setError("Please enter your expected graduation year (e.g. 2026).");
        return;
      }
    } else {
      if (!formData.designation.trim()) {
        setError(
          role === "judge"
            ? "Please enter your designation / role title (e.g. Senior Engineer)."
            : role === "mentor"
            ? "Please enter your designation / role title (e.g. Principal Architect)."
            : "Please enter your designation (e.g. Training & Placement Officer)."
        );
        return;
      }
      if (!formData.organization.trim()) {
        setError(
          role === "judge"
            ? "Please enter your organization / company name."
            : role === "mentor"
            ? "Please enter your organization / company name."
            : "Please enter your college / placement cell name."
        );
        return;
      }
    }

    if (!formData.password || formData.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await signup({
        role,
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        ...(role === "participant"
          ? {
              college: formData.college.trim(),
              course: formData.course.trim(),
              graduationYear: formData.graduationYear.trim(),
            }
          : {
              designation: formData.designation.trim(),
              organization: formData.organization.trim(),
            }),
      });

      toast.success(
        res.message || "Registration successful! Please sign in with your credentials."
      );
      router.push("/login");
    } catch (err: any) {
      setError(err?.message || "Registration failed. Please check your details.");
      toast.error(err?.message || "Failed to register.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 sm:p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50/70 via-slate-50 to-slate-100 py-8 sm:py-12">
      <div className="w-full max-w-[490px] mb-3 sm:mb-0">
        <Link
          href="/login"
          className="sm:fixed sm:top-5 sm:left-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign in
        </Link>
      </div>

      <div className="w-full max-w-[490px] rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-md">
        {/* Brand header */}
        <div className="flex flex-col items-center gap-2 mb-5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
            alt="HackKro Logo"
            className="h-11 w-auto object-contain"
          />
          <span
            className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full ${
              role === "judge"
                ? "bg-indigo-100 text-indigo-700"
                : role === "placement_officer"
                ? "bg-emerald-100 text-emerald-700"
                : role === "mentor"
                ? "bg-amber-100 text-amber-800"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {role === "judge"
              ? "Judge Portal"
              : role === "placement_officer"
              ? "Placement Portal"
              : role === "mentor"
              ? "Mentor Portal"
              : "Participant Portal"}
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1">
            Create your account
          </h1>
          <p className="text-xs text-slate-500">
            {role === "judge"
              ? "Register as an evaluator to review assigned hackathon submissions."
              : role === "placement_officer"
              ? "Register as a placement officer to manage campus placement drives."
              : role === "mentor"
              ? "Register as a mentor to guide assigned teams, schedule sessions, and give feedback."
              : "Join national hackathons, ideathons, and hiring challenges."}
          </p>
        </div>

        {/* Role Selector (Participant vs Judge vs Placement vs Mentor) */}
        <div className="mb-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Register as
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setRole("participant");
                setError("");
              }}
              className={`flex items-center justify-center gap-1 py-2 px-1 sm:px-2 rounded-lg text-[10.5px] sm:text-[11px] font-bold transition-all ${
                role === "participant"
                  ? "bg-white text-blue-700 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Participant</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("judge");
                setError("");
              }}
              className={`flex items-center justify-center gap-1 py-2 px-1 sm:px-2 rounded-lg text-[10.5px] sm:text-[11px] font-bold transition-all ${
                role === "judge"
                  ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Judge</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("placement_officer");
                setError("");
              }}
              className={`flex items-center justify-center gap-1 py-2 px-1 sm:px-2 rounded-lg text-[10.5px] sm:text-[11px] font-bold transition-all ${
                role === "placement_officer"
                  ? "bg-white text-emerald-700 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Placement</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("mentor");
                setError("");
              }}
              className={`flex items-center justify-center gap-1 py-2 px-1 sm:px-2 rounded-lg text-[10.5px] sm:text-[11px] font-bold transition-all ${
                role === "mentor"
                  ? "bg-white text-amber-700 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Mentor</span>
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Signup Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700" htmlFor="fullName">
              Full Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder={
                  role === "judge"
                    ? "Dr. Vikram Mehta"
                    : role === "placement_officer"
                    ? "Prof. Rajeev Kulkarni"
                    : "Aarav Sharma"
                }
                value={formData.fullName}
                onChange={handleChange}
                className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700" htmlFor="email">
              Email Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                required
              />
            </div>
          </div>

          {role === "participant" ? (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700" htmlFor="college">
                  College / University Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="college"
                    name="college"
                    type="text"
                    placeholder="Netaji Subhas Institute of Technology"
                    value={formData.college}
                    onChange={handleChange}
                    className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700" htmlFor="course">
                    Course / Branch <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="course"
                      name="course"
                      type="text"
                      placeholder="B.Tech CS"
                      value={formData.course}
                      onChange={handleChange}
                      className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700" htmlFor="graduationYear">
                    Graduation Year <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="graduationYear"
                      name="graduationYear"
                      type="text"
                      placeholder="2026"
                      value={formData.graduationYear}
                      onChange={handleChange}
                      className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                      required
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700" htmlFor="designation">
                  Designation / Role <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="designation"
                    name="designation"
                    type="text"
                    placeholder={
                      role === "judge"
                        ? "Principal Architect"
                        : role === "mentor"
                        ? "Principal Solutions Architect"
                        : "Training & Placement Officer"
                    }
                    value={formData.designation}
                    onChange={handleChange}
                    className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700" htmlFor="organization">
                  {role === "judge" || role === "mentor"
                    ? "Organization / Company"
                    : "College / Placement Cell"}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="organization"
                    name="organization"
                    type="text"
                    placeholder={
                      role === "judge" ? "TechCorp India" : "Campus Placement Cell"
                    }
                    value={formData.organization}
                    onChange={handleChange}
                    className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700" htmlFor="password">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Min 6 chars"
                  value={formData.password}
                  onChange={handleChange}
                  className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700" htmlFor="confirmPassword">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                  required
                />
              </div>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-10 font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : role === "judge" ? (
              "Create Judge account"
            ) : role === "placement_officer" ? (
              "Create Placement Officer account"
            ) : role === "mentor" ? (
              "Create Mentor account"
            ) : (
              "Create Participant account"
            )}
          </Button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-blue-600 hover:text-blue-700 hover:underline"
          >
            Sign in
          </Link>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500">
          <Link href="/privacy-policy" className="hover:text-blue-600 transition-colors">
            Privacy Policy
          </Link>
          <span className="text-slate-300">·</span>
          <Link href="/cookie-policy" className="hover:text-blue-600 transition-colors">
            Cookie Policy
          </Link>
          <span className="text-slate-300">·</span>
          <CookieSettingsButton />
        </div>
      </div>
    </div>
  );
}
