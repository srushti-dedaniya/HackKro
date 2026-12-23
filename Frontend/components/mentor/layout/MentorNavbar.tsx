"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  ChevronDown,
  LogOut,
  Compass,
  LayoutDashboard,
  Users,
  CalendarClock,
  MessageSquareText,
  MessageSquarePlus,
  BarChart3,
  User,
  Building2,
  Handshake,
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
import { MobileSidebar } from "@/components/common/MobileSidebar";
import { logout } from "@/lib/participant/api";
import { ParticipantProfile } from "@/types/participant";
import { getInitials } from "@/lib/participant/utils";
import { toast } from "sonner";

const MENTOR_NAV_LINKS = [
  { href: "/mentor/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/mentor/teams", label: "Assigned Teams", icon: Users },
  { href: "/mentor/sessions", label: "Sessions", icon: CalendarClock },
  { href: "/mentor/doubts", label: "Doubts", icon: MessageSquareText },
  { href: "/mentor/feedback", label: "Feedback", icon: MessageSquarePlus },
  { href: "/mentor/analytics", label: "Analytics", icon: BarChart3 },
];

interface MentorNavbarProps {
  mentor: ParticipantProfile;
}

export function MentorNavbar({ mentor }: MentorNavbarProps) {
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
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 shadow-xs">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          {/* Left: Mobile Sidebar Toggle + Brand Logo + Mentor Badge */}
          <div className="flex items-center gap-2.5 sm:gap-4 lg:gap-5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 -ml-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              aria-label="Open navigation sidebar"
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/mentor/dashboard"
              className="flex items-center gap-2 transition-opacity hover:opacity-90 shrink-0"
            >
              <div className="relative flex items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
                  alt="HackKro"
                  className="h-7 sm:h-8 w-auto object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                    const fallback =
                      e.currentTarget.parentElement?.querySelector(".logo-fallback");
                    if (fallback) fallback.classList.remove("hidden");
                  }}
                />
                <div className="logo-fallback hidden flex items-center font-extrabold text-lg sm:text-xl tracking-tight text-slate-900">
                  Hack<span className="text-blue-600">Kro</span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-700/15">
                <Compass className="h-3 w-3" />
                Mentor
              </span>
            </Link>

            {/* Laptop / Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center space-x-1 ml-1">
              {MENTOR_NAV_LINKS.map((link) => {
                const isActive =
                  pathname === link.href ||
                  (link.href !== "/mentor/dashboard" && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`whitespace-nowrap px-2.5 xl:px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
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
          <div className="flex items-center space-x-3 shrink-0">
            <div className="hidden sm:block">
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-sm font-medium shadow-2xs hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                  <Avatar className="h-7 w-7 rounded-lg">
                    <AvatarFallback className="rounded-lg text-xs bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold">
                      {getInitials(mentor.fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="max-w-[140px] truncate text-slate-800 font-semibold">
                    {mentor.fullName}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 p-1.5">
                  <DropdownMenuLabel className="font-normal px-2 py-2">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-bold text-slate-900 leading-none">
                        {mentor.fullName}
                      </p>
                      <p className="text-xs text-slate-500 truncate leading-none pt-0.5">
                        {mentor.email}
                      </p>
                      {(mentor.designation || mentor.organization) && (
                        <p className="text-[11px] font-medium text-slate-600 pt-1">
                          {[mentor.designation, mentor.organization]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md mt-1.5 w-fit">
                        <Compass className="h-3 w-3" />
                        {mentor.availabilityStatus || "Available"} Mentor
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link
                      href="/mentor/profile"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <User className="h-4 w-4 text-slate-500" />
                      <span>Profile &amp; Availability</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/organizations"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Building2 className="h-4 w-4 text-slate-500" />
                      <span>Organization Directory</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/partner-with-us"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Handshake className="h-4 w-4 text-slate-500" />
                      <span>Partner With Us</span>
                    </Link>
                  </DropdownMenuItem>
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
          </div>
        </div>
      </header>

      <MobileSidebar
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        homeHref="/mentor/dashboard"
        roleLabel="Mentor"
        roleBadgeClassName="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-700/15"
        roleIcon={<Compass className="h-3 w-3" />}
        navItems={MENTOR_NAV_LINKS}
        secondaryItems={[
          { href: "/mentor/profile", label: "Profile & Availability", icon: User },
          { href: "/organizations", label: "Organization Directory", icon: Building2 },
          { href: "/partner-with-us", label: "Partner With Us", icon: Handshake },
        ]}
        pathname={pathname}
        userName={mentor.fullName}
        userEmail={mentor.email}
        userMetaBadge={
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            <Compass className="h-3 w-3" />
            {mentor.availabilityStatus || "Available"} Mentor
          </span>
        }
        onLogout={handleLogout}
        footerLabel="HackKro Mentor Workspace"
      />
    </>
  );
}
