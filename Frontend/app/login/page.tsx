"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  ArrowLeft,
  Loader2,
  AlertCircle,
  GraduationCap,
  ShieldCheck,
  Briefcase,
  Compass,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login } from "@/lib/participant/api";
import { CookieSettingsButton } from "@/components/common/CookieSettingsButton";
import { toast } from "sonner";

type PortalRole =
  | "participant"
  | "judge"
  | "placement_officer"
  | "mentor"
  | "admin";

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = React.useState<PortalRole>("participant");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please fill in both your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const data = await login({ email: email.trim(), password, role });
      toast.success(`Welcome back, ${data.participant.fullName}!`);
      if (data.participant.role === "judge") {
        router.push("/judge/dashboard");
      } else if (data.participant.role === "placement_officer") {
        router.push("/placement/dashboard");
      } else if (data.participant.role === "mentor") {
        router.push("/mentor/dashboard");
      } else if (data.participant.role === "admin") {
        router.push("/admin/listing-requests");
      } else {
        router.push("/participant/dashboard");
      }
    } catch (err: any) {
      setError(err?.message || "Invalid email address or password.");
      toast.error(err?.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const portalLabel =
    role === "judge"
      ? "Judge Portal"
      : role === "placement_officer"
      ? "Placement Portal"
      : role === "mentor"
      ? "Mentor Portal"
      : role === "admin"
      ? "Admin Portal"
      : "Participant Portal";

  const backHref =
    role === "judge"
      ? "/judge/dashboard"
      : role === "placement_officer"
      ? "/placement/dashboard"
      : role === "mentor"
      ? "/mentor/dashboard"
      : role === "admin"
      ? "/admin/listing-requests"
      : "/participant/dashboard";

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 sm:p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50/70 via-slate-50 to-slate-100">
      <div className="w-full max-w-[470px] mb-3 sm:mb-0">
        <Link
          href={backHref}
          className="sm:fixed sm:top-5 sm:left-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="w-full max-w-[470px] rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-md">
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
                : role === "admin"
                ? "bg-slate-900 text-white"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {portalLabel}
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1">
            Welcome back
          </h1>
          <p className="text-xs text-slate-500">
            {role === "judge"
              ? "Sign in to review assigned submissions and submit evaluations."
              : role === "placement_officer"
              ? "Sign in to manage campus drives, candidates, and placement reports."
              : role === "mentor"
              ? "Sign in to guide assigned teams, schedule sessions, and resolve doubts."
              : role === "admin"
              ? "Sign in as a verified administrator to review directory listings and partnerships."
              : "Sign in to track your competitions, teams, and submissions."}
          </p>
        </div>

        {/* Role Selector */}
        <div className="mb-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Sign in as
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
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
            <button
              type="button"
              onClick={() => {
                setRole("admin");
                setError("");
              }}
              className={`col-span-2 sm:col-span-1 flex items-center justify-center gap-1 py-2 px-1 sm:px-1.5 rounded-lg text-[10.5px] sm:text-[11px] font-bold transition-all ${
                role === "admin"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Shield className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Admin</span>
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700" htmlFor="email">
              Email Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={
                  role === "judge"
                    ? "judge.mehta@hackkro.com"
                    : role === "placement_officer"
                    ? "placement.officer@hackkro.com"
                    : role === "mentor"
                    ? "mentor.anand@hackkro.com"
                    : role === "admin"
                    ? "admin@hackkro.com"
                    : "you@example.com"
                }
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700" htmlFor="password">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9 h-10 text-xs sm:text-sm border-slate-200 focus-visible:ring-blue-600"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-10 font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : role === "judge" ? (
              "Sign in as Judge"
            ) : role === "placement_officer" ? (
              "Sign in as Placement Officer"
            ) : role === "mentor" ? (
              "Sign in as Mentor"
            ) : role === "admin" ? (
              "Sign in as Admin"
            ) : (
              "Sign in as Participant"
            )}
          </Button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500">
          New to HackKro?{" "}
          <Link
            href="/signup"
            className="font-bold text-blue-600 hover:text-blue-700 hover:underline"
          >
            Create an account
          </Link>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500">
          <Link href="/organizations" className="font-medium text-blue-600 hover:underline">
            Organization Directory
          </Link>
          <span className="text-slate-300">·</span>
          <Link href="/partner-with-us" className="font-medium text-blue-600 hover:underline">
            Partner With Us
          </Link>
          <span className="text-slate-300">·</span>
          <Link href="/privacy-policy" className="hover:text-blue-600 transition-colors">
            Privacy Policy
          </Link>
          <span className="text-slate-300">·</span>
          <CookieSettingsButton />
        </div>
      </div>
    </div>
  );
}
