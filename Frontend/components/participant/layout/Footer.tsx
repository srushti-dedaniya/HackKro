import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white py-6 mt-auto">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>&copy; {new Date().getFullYear()} HackKro. All rights reserved.</span>
          <span className="text-slate-300">|</span>
          <span className="font-medium text-slate-600">Student Participant Portal</span>
        </div>
        <div className="flex items-center space-x-6">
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
        </div>
      </div>
    </footer>
  );
}

