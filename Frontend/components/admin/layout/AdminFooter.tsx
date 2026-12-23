import Link from "next/link";
import { CookieSettingsButton } from "@/components/common/CookieSettingsButton";

export function AdminFooter() {
  return (
    <footer className="border-t border-slate-200/80 bg-white py-6 mt-auto">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-center sm:text-left">
          <span>&copy; {new Date().getFullYear()} HackKro. All rights reserved.</span>
          <span className="text-slate-300 hidden sm:inline">|</span>
          <span className="font-medium text-slate-600">
            HackKro Admin Governance Portal
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-5 gap-y-2">
          <Link
            href="/admin/listing-requests"
            className="hover:text-blue-600 transition-colors"
          >
            Listing Requests
          </Link>
          <Link
            href="/admin/organizations"
            className="hover:text-blue-600 transition-colors"
          >
            Organizations
          </Link>
          <Link href="/admin/inquiries" className="hover:text-blue-600 transition-colors">
            Inquiries
          </Link>
          <Link href="/admin/notifications" className="hover:text-blue-600 transition-colors">
            Notifications
          </Link>
          <Link href="/admin/audit-logs" className="hover:text-blue-600 transition-colors">
            Audit Logs
          </Link>
          <CookieSettingsButton />
        </div>
      </div>
    </footer>
  );
}
