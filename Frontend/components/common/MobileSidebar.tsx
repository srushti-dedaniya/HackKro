"use client";

import * as React from "react";
import Link from "next/link";
import { X, LogOut, LucideIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/lib/participant/utils";

export interface SidebarNavItem {
  href: string;
  label: string;
  icon?: LucideIcon;
  badgeCount?: number;
}

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
  homeHref: string;
  roleLabel: string;
  roleBadgeClassName: string;
  roleIcon?: React.ReactNode;
  navItems: SidebarNavItem[];
  secondaryItems?: SidebarNavItem[];
  pathname: string;
  userName: string;
  userEmail: string;
  userMetaBadge?: React.ReactNode;
  onLogout: () => void;
  footerLabel?: string;
}

export function MobileSidebar({
  open,
  onClose,
  homeHref,
  roleLabel,
  roleBadgeClassName,
  roleIcon,
  navItems,
  secondaryItems = [],
  pathname,
  userName,
  userEmail,
  userMetaBadge,
  onLogout,
  footerLabel = "HackKro Portal",
}: MobileSidebarProps) {
  // Close on Escape and lock background body scroll while sidebar is open
  React.useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isLinkActive = (href: string) =>
    pathname === href || (href !== homeHref && pathname.startsWith(href));

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${roleLabel} navigation sidebar`}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Left Sidebar Drawer */}
      <aside className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl animate-in slide-in-from-left duration-200">
        {/* Sidebar Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-4">
          <Link
            href={homeHref}
            onClick={onClose}
            className="flex items-center gap-2 min-w-0"
          >
            <div className="relative flex items-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
                alt="HackKro"
                className="h-7 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const fallback =
                    e.currentTarget.parentElement?.querySelector(".logo-fallback");
                  if (fallback) fallback.classList.remove("hidden");
                }}
              />
              <div className="logo-fallback hidden flex items-center font-extrabold text-lg tracking-tight text-slate-900">
                Hack<span className="text-blue-600">Kro</span>
              </div>
            </div>
            <span className={roleBadgeClassName}>
              {roleIcon}
              {roleLabel}
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Close navigation sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Profile Summary Card */}
        <div className="p-4 border-b border-slate-100">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
            <Avatar className="h-10 w-10 rounded-xl shrink-0">
              <AvatarFallback className="rounded-xl text-xs bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold">
                {getInitials(userName || "User")}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 truncate">
                {userName}
              </p>
              <p className="text-xs text-slate-500 truncate">{userEmail}</p>
              {userMetaBadge && <div className="mt-1.5">{userMetaBadge}</div>}
            </div>
          </div>
        </div>

        {/* Scrollable Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </p>
          {navItems.map((item) => {
            const active = isLinkActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-50 text-blue-700 font-semibold ring-1 ring-inset ring-blue-600/15"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {Icon && (
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-blue-600" : "text-slate-400"
                      }`}
                    />
                  )}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badgeCount !== undefined && item.badgeCount > 0 && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.badgeCount > 9 ? "9+" : item.badgeCount}
                  </span>
                )}
              </Link>
            );
          })}

          {secondaryItems.length > 0 && (
            <>
              <div className="my-3 h-px bg-slate-200/80" />
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Account
              </p>
              {secondaryItems.map((item) => {
                const active = isLinkActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-blue-50 text-blue-700 font-semibold ring-1 ring-inset ring-blue-600/15"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {Icon && (
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? "text-blue-600" : "text-slate-400"
                          }`}
                        />
                      )}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badgeCount !== undefined && item.badgeCount > 0 && (
                      <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {item.badgeCount > 9 ? "9+" : item.badgeCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        {/* Sidebar Footer */}
        <div className="shrink-0 border-t border-slate-200/80 p-3 space-y-2 bg-slate-50/50">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
          <p className="text-center text-[11px] font-medium text-slate-400">
            {footerLabel}
          </p>
        </div>
      </aside>
    </div>
  );
}
