import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50/70 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to HackKro
          </Link>
          <Link
            href="/cookie-policy"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            View Cookie Policy
          </Link>
        </div>

        <Card className="p-6 sm:p-8 border-slate-200/90 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                HackKro Privacy Policy
              </h1>
              <p className="text-xs text-slate-500">
                Effective across Participant, Judge, Placement Officer &amp; Mentor Portals
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
            <section className="space-y-1">
              <h2 className="font-bold text-slate-900">1. Information We Collect</h2>
              <p>
                HackKro collects only the information required to run hackathons, team
                collaborations, judging rubrics, campus placement workflows, and mentoring
                sessions, including your name, email address, institutional or company
                details, and submitted project deliverables.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-slate-900">2. Authentication &amp; Security</h2>
              <p>
                Account passwords are stored using cryptographic hashing (`bcrypt`), and
                active sessions use secure `HttpOnly` authentication cookies scoped strictly
                to your authorized HackKro role.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-slate-900">3. Data Sharing &amp; Access Control</h2>
              <p>
                Role-based access controls ensure Judges only access assigned event
                submissions, Mentors only view assigned teams, and Placement Officers manage
                campus placement records securely.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-slate-900">4. Your Privacy Choices</h2>
              <p>
                You can update your profile details anytime from your portal settings and
                manage optional functional or analytics cookies via the{" "}
                <Link href="/cookie-policy" className="text-blue-600 font-semibold hover:underline">
                  Cookie Policy &amp; Settings
                </Link>
                .
              </p>
            </section>
          </div>
        </Card>
      </div>
    </div>
  );
}
