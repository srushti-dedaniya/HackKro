"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  ChevronDown,
  LogOut,
  ShieldCheck,
  Award,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logout } from "@/lib/participant/api";
import { ParticipantProfile } from "@/types/participant";
import { getInitials } from "@/lib/participant/utils";
import { toast } from "sonner";

const JUDGE_NAV_LINKS = [
  { href: "/judge/dashboard", label: "Dashboard" },
  { href: "/judge/events", label: "Assigned Events" },
  { href: "/judge/submissions", label: "Submissions" },
  { href: "/judge/evaluations", label: "My Evaluations" },
  { href: "/judge/history", label: "Evaluation History" },
];

interface JudgeNavbarProps {
  judge: ParticipantProfile;
}

export function JudgeNavbar({ judge }: JudgeNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      router.push("/login");
    } catch {
      router.push("/login");
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 shadow-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo + Judge Badge */}
        <div className="flex items-center gap-6">
          <Link
            href="/judge/dashboard"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-90"
          >
            <div className="relative flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
                alt="HackKro"
                className="h-8 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const fallback = e.currentTarget.parentElement?.querySelector(".logo-fallback");
                  if (fallback) fallback.classList.remove("hidden");
                }}
              />
              <div className="logo-fallback hidden flex items-center font-extrabold text-xl tracking-tight text-slate-900">
                Hack<span className="text-blue-600">Kro</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-700/10">
              <ShieldCheck className="h-3 w-3" />
              Judge
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-1.5 ml-2">
            {JUDGE_NAV_LINKS.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/judge/dashboard" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                    isActive
                      ? "text-blue-600 bg-blue-50/90 font-semibold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Actions: Profile Dropdown */}
        <div className="flex items-center space-x-3">
          <div className="hidden sm:block">
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-sm font-medium shadow-2xs hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                <Avatar className="h-7 w-7 rounded-lg">
                  <AvatarFallback className="rounded-lg text-xs bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold">
                    {getInitials(judge.fullName)}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-[140px] truncate text-slate-800 font-semibold">
                  {judge.fullName}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 p-1.5">
                <DropdownMenuLabel className="font-normal px-2 py-2">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-bold text-slate-900 leading-none">
                      {judge.fullName}
                    </p>
                    <p className="text-xs text-slate-500 truncate leading-none pt-0.5">
                      {judge.email}
                    </p>
                    {(judge.designation || judge.organization) && (
                      <p className="text-[11px] font-medium text-slate-600 pt-1">
                        {[judge.designation, judge.organization].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md mt-1.5 w-fit">
                      <Award className="h-3 w-3" />
                      Official Evaluator
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-red-600 focus:text-red-700 focus:bg-red-50 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-4 space-y-1 shadow-md">
          {JUDGE_NAV_LINKS.map((link) => {
            const isActive =
              pathname === link.href ||
              (link.href !== "/judge/dashboard" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <div className="border-t border-slate-100 pt-3 mt-2 flex items-center justify-between px-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{judge.fullName}</p>
              <p className="text-xs text-slate-500 truncate">{judge.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 px-2.5 py-1.5 rounded-md hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
