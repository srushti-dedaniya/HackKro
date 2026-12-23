import Link from "next/link";
import { CookieSettingsButton } from "@/components/common/CookieSettingsButton";

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white py-6 mt-auto">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-center sm:text-left">
          <span>&copy; {new Date().getFullYear()} HackKro. All rights reserved.</span>
          <span className="text-slate-300 hidden sm:inline">|</span>
          <span className="font-medium text-slate-600">Student Participant Portal</span>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-5 gap-y-2">
          <Link href="/participant/dashboard" className="hover:text-blue-600 transition-colors">
            Dashboard
          </Link>
          <Link href="/participant/explore" className="hover:text-blue-600 transition-colors">
            Explore Hackathons
          </Link>
          <Link href="/participant/profile" className="hover:text-blue-600 transition-colors">
            Profile & Resume
          </Link>
          <a
            href="https://www.hackkro.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-blue-600 transition-colors"
          >
            Official Website
          </a>
          <Link href="/organizations" className="hover:text-blue-600 transition-colors">
            Organizations
          </Link>
          <Link href="/partner-with-us" className="hover:text-blue-600 transition-colors">
            Partner With Us
          </Link>
          <Link href="/privacy-policy" className="hover:text-blue-600 transition-colors">
            Privacy
          </Link>
          <CookieSettingsButton />
        </div>
      </div>
    </footer>
  );
}

