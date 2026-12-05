import Link from "next/link";

export function JudgeFooter() {
  return (
    <footer className="border-t border-slate-200/80 bg-white py-6 mt-auto">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>&copy; {new Date().getFullYear()} HackKro. All rights reserved.</span>
          <span className="text-slate-300">|</span>
          <span className="font-medium text-slate-600">Judge & Evaluator Portal</span>
        </div>
        <div className="flex items-center space-x-6">
          <Link href="/judge/dashboard" className="hover:text-blue-600 transition-colors">
            Dashboard
          </Link>
          <Link href="/judge/events" className="hover:text-blue-600 transition-colors">
            Assigned Events
          </Link>
          <Link href="/judge/submissions" className="hover:text-blue-600 transition-colors">
            Submissions Queue
          </Link>
          <Link href="/judge/history" className="hover:text-blue-600 transition-colors">
            Evaluation History
          </Link>
        </div>
      </div>
    </footer>
  );
}
