"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Menu,
  ChevronDown,
  User,
  LogOut,
  Sparkles,
  LayoutDashboard,
  Compass,
  Trophy,
  Users,
  UploadCloud,
  Building2,
  Handshake,
} from "lucide-react";
import { MobileSidebar } from "@/components/common/MobileSidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getProfile, getNotifications, logout } from "@/lib/participant/api";
import { ParticipantProfile, ParticipantNotification } from "@/types/participant";
import { getInitials } from "@/lib/participant/utils";
import { toast } from "sonner";

const NAV_LINKS = [
  { href: "/participant/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/participant/explore", label: "Explore", icon: Compass },
  { href: "/participant/my-opportunities", label: "My Opportunities", icon: Trophy },
  { href: "/participant/teams", label: "My Teams", icon: Users },
  { href: "/participant/submissions", label: "Submissions", icon: UploadCloud },
  { href: "/organizations", label: "Organizations", icon: Building2 },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [profile, setProfile] = React.useState<ParticipantProfile | null>(null);
  const [notifications, setNotifications] = React.useState<ParticipantNotification[]>([]);

  const loadData = React.useCallback(async () => {
    try {
      const [p, n] = await Promise.all([getProfile(), getNotifications()]);
      setProfile(p);
      setNotifications(n);
    } catch {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    loadData();
    const handleStorageUpdate = () => {
      loadData();
    };
    window.addEventListener("hk_storage_update", handleStorageUpdate);
    return () => window.removeEventListener("hk_storage_update", handleStorageUpdate);
  }, [loadData]);

  // Close mobile menu when route changes
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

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
        {/* Left: Mobile Sidebar Toggle + Brand Logo + Desktop Links */}
        <div className="flex items-center gap-2.5 sm:gap-4 lg:gap-6 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            aria-label="Open navigation sidebar"
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            href="/participant/dashboard"
            className="flex items-center gap-2 transition-opacity hover:opacity-90 shrink-0"
          >
            <div className="relative flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
                alt="HackKro"
                className="h-7 sm:h-8 w-auto object-contain"
                onError={(e) => {
                  // Fallback if network blocked
                  e.currentTarget.style.display = "none";
                  const fallback = e.currentTarget.parentElement?.querySelector(".logo-fallback");
                  if (fallback) fallback.classList.remove("hidden");
                }}
              />
              <div className="logo-fallback hidden flex items-center font-extrabold text-lg sm:text-xl tracking-tight text-slate-900">
                Hack<span className="text-blue-600">Kro</span>
              </div>
            </div>
            <span className="inline-flex items-center rounded-md bg-blue-50 px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-700/10">
              Participant
            </span>
          </Link>

          {/* Laptop / Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1 ml-2">
            {NAV_LINKS.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/participant/dashboard" && pathname.startsWith(link.href));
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

        {/* Right Actions: Notifications & Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Notifications Bell */}
          <Link
            href="/participant/notifications"
            className={`relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors ${
              pathname === "/participant/notifications" ? "bg-slate-100 text-blue-600" : ""
            }`}
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white shadow-xs animate-pulse">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          {/* User Profile Dropdown */}
          <div className="hidden sm:block">
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-sm font-medium shadow-2xs hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                <Avatar className="h-7 w-7 rounded-lg">
                  <AvatarFallback className="rounded-lg text-xs bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold">
                    {getInitials(profile?.fullName || "Aarav Sharma")}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-[120px] truncate text-slate-800 font-semibold">
                  {profile?.fullName || "Aarav Sharma"}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 p-1.5">
                <DropdownMenuLabel className="font-normal px-2 py-2">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-bold text-slate-900 leading-none">
                      {profile?.fullName || "Aarav Sharma"}
                    </p>
                    <p className="text-xs text-slate-500 truncate leading-none pt-0.5">
                      {profile?.email || "aarav.sharma@example.com"}
                    </p>
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md mt-1.5 w-fit">
                      <Sparkles className="h-3 w-3" />
                      {profile?.points ?? 120} HackKro Points
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/participant/profile" className="flex items-center gap-2 cursor-pointer">
                    <User className="h-4 w-4 text-slate-500" />
                    <span>My Profile & Resume</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/participant/notifications" className="flex items-center gap-2 cursor-pointer">
                    <Bell className="h-4 w-4 text-slate-500" />
                    <span>Notifications</span>
                    {unreadCount > 0 && (
                      <span className="ml-auto bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/organizations" className="flex items-center gap-2 cursor-pointer">
                    <Building2 className="h-4 w-4 text-slate-500" />
                    <span>Organization Directory</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/partner-with-us" className="flex items-center gap-2 cursor-pointer">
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

          {/* Mobile Sidebar Trigger kept on left; profile trigger shown sm+ */}
        </div>
      </div>
    </header>

    <MobileSidebar
      open={mobileMenuOpen}
      onClose={() => setMobileMenuOpen(false)}
      homeHref="/participant/dashboard"
      roleLabel="Participant"
      roleBadgeClassName="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-700/10"
      navItems={NAV_LINKS}
      secondaryItems={[
        { href: "/participant/profile", label: "My Profile & Resume", icon: User },
        {
          href: "/participant/notifications",
          label: "Notifications",
          icon: Bell,
          badgeCount: unreadCount,
        },
        { href: "/partner-with-us", label: "Partner With Us", icon: Handshake },
      ]}
      pathname={pathname}
      userName={profile?.fullName || "Participant"}
      userEmail={profile?.email || ""}
      userMetaBadge={
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
          <Sparkles className="h-3 w-3" />
          {profile?.points ?? 0} HackKro Points
        </span>
      }
      onLogout={handleLogout}
      footerLabel="Student Participant Portal"
    />
    </>
  );
}

