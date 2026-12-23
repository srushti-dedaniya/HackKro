"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  ChevronDown,
  LogOut,
  Shield,
  ClipboardList,
  Building2,
  Handshake,
  History,
  ExternalLink,
  Bell,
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

const ADMIN_NAV_LINKS = [
  { href: "/admin/listing-requests", label: "Listing Requests", icon: ClipboardList },
  { href: "/admin/organizations", label: "Organizations", icon: Building2 },
  { href: "/admin/inquiries", label: "Partnership Inquiries", icon: Handshake },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: History },
];

interface AdminNavbarProps {
  admin: ParticipantProfile;
}

export function AdminNavbar({ admin }: AdminNavbarProps) {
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
          <div className="flex items-center gap-2.5 sm:gap-4 lg:gap-5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 -ml-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              aria-label="Open admin navigation sidebar"
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/admin/listing-requests"
              className="flex items-center gap-2 transition-opacity hover:opacity-90 shrink-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
                alt="HackKro"
                className="h-7 sm:h-8 w-auto object-contain"
              />
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[11px] sm:text-xs font-semibold text-white">
                <Shield className="h-3 w-3" />
                Admin
              </span>
            </Link>

            <nav
              aria-label="Admin portal navigation"
              className="hidden lg:flex items-center space-x-1 ml-1"
            >
              {ADMIN_NAV_LINKS.map((link) => {
                const isActive =
                  pathname === link.href || pathname.startsWith(link.href);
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

          <div className="flex items-center space-x-3 shrink-0">
            <Link
              href="/organizations"
              className="hidden md:inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
            >
              Public Directory
              <ExternalLink className="h-3 w-3" />
            </Link>

            <div className="hidden sm:block">
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-sm font-medium shadow-2xs hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                  <Avatar className="h-7 w-7 rounded-lg">
                    <AvatarFallback className="rounded-lg text-xs bg-slate-900 text-white font-bold">
                      {getInitials(admin.fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="max-w-[140px] truncate text-slate-800 font-semibold">
                    {admin.fullName}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 p-1.5">
                  <DropdownMenuLabel className="font-normal px-2 py-2">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-bold text-slate-900 leading-none">
                        {admin.fullName}
                      </p>
                      <p className="text-xs text-slate-500 truncate leading-none pt-0.5">
                        {admin.email}
                      </p>
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md mt-1.5 w-fit">
                        <Shield className="h-3 w-3" />
                        Platform Administrator
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/organizations" className="cursor-pointer">
                      <Building2 className="h-4 w-4 mr-2 text-slate-500" />
                      Public Directory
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
        homeHref="/admin/listing-requests"
        roleLabel="Admin"
        roleBadgeClassName="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white"
        roleIcon={<Shield className="h-3 w-3" />}
        navItems={ADMIN_NAV_LINKS}
        secondaryItems={[
          { href: "/organizations", label: "Public Directory", icon: Building2 },
          { href: "/partner-with-us", label: "Partner With Us", icon: Handshake },
        ]}
        pathname={pathname}
        userName={admin.fullName}
        userEmail={admin.email}
        userMetaBadge={
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
            <Shield className="h-3 w-3" />
            Administrator
          </span>
        }
        onLogout={handleLogout}
        footerLabel="HackKro Admin Governance Portal"
      />
    </>
  );
}
