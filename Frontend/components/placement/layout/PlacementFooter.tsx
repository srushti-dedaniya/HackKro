import Link from "next/link";

export function PlacementFooter() {
  return (
    <footer className="border-t border-slate-200/80 bg-white py-6 mt-auto">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>&copy; {new Date().getFullYear()} HackKro. All rights reserved.</span>
          <span className="text-slate-300">|</span>
          <span className="font-medium text-slate-600">College Placement Cell Portal</span>
        </div>
        <div className="flex items-center space-x-6">
          <Link href="/placement/dashboard" className="hover:text-blue-600 transition-colors">
            Dashboard
          </Link>
          <Link href="/placement/drives" className="hover:text-blue-600 transition-colors">
            Drives
          </Link>
          <Link href="/placement/applications" className="hover:text-blue-600 transition-colors">
            Applications
          </Link>
          <Link href="/placement/students" className="hover:text-blue-600 transition-colors">
            Candidates
          </Link>
          <Link href="/placement/reports" className="hover:text-blue-600 transition-colors">
            Reports
          </Link>
        </div>
      </div>
    </footer>
  );
}
