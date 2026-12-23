"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Handshake, Menu, PlusCircle, X, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";

const PUBLIC_LINKS = [
  { href: "/organizations", label: "Organization Directory", icon: Building2 },
  { href: "/organizations/submit", label: "List Your Org", icon: PlusCircle },
  { href: "/partner-with-us", label: "Partner With Us", icon: Handshake },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 shadow-xs">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 lg:gap-6 min-w-0">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 -ml-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              aria-label="Open navigation menu"
              aria-expanded={open}
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/organizations"
              className="flex items-center gap-2 transition-opacity hover:opacity-90 shrink-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
                alt="HackKro"
                className="h-7 sm:h-8 w-auto object-contain"
              />
              <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] sm:text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-700/10">
                Ecosystem
              </span>
            </Link>

            <nav
              aria-label="Public ecosystem navigation"
              className="hidden lg:flex items-center space-x-1 ml-2"
            >
              {PUBLIC_LINKS.map((link) => {
                const active =
                  pathname === link.href ||
                  (link.href === "/organizations" &&
                    pathname.startsWith("/organizations/") &&
                    pathname !== "/organizations/submit");
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`whitespace-nowrap px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                      active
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

          <div className="flex items-center gap-2 shrink-0">
            <Button asChild variant="outline" size="sm" className="text-xs font-semibold">
              <Link href="/login" className="flex items-center gap-1.5">
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Public navigation sidebar"
        >
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <span className="font-extrabold text-base text-slate-900">
                Hack<span className="text-blue-600">Kro</span> Ecosystem
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {PUBLIC_LINKS.map((link) => {
                const Icon = link.icon;
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-blue-50 text-blue-700 font-semibold"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-3">
              <Button asChild className="w-full" size="sm">
                <Link href="/login">Sign In to Portal</Link>
              </Button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
