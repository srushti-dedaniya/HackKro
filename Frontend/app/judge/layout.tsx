"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { JudgeNavbar } from "@/components/judge/layout/JudgeNavbar";
import { JudgeFooter } from "@/components/judge/layout/JudgeFooter";
import { getMe } from "@/lib/participant/api";
import { ParticipantProfile } from "@/types/participant";
import { Loader2 } from "lucide-react";

export default function JudgeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [judgeUser, setJudgeUser] = React.useState<ParticipantProfile | null>(null);

  React.useEffect(() => {
    let isMounted = true;

    async function verifyJudgeAuth() {
      try {
        const user = await getMe();
        if (!isMounted) return;

        if (!user) {
          router.replace("/login");
          return;
        }

        if (user.role === "placement_officer") {
          router.replace("/placement/dashboard");
          return;
        }

        if (user.role === "mentor") {
          router.replace("/mentor/dashboard");
          return;
        }

        if (user.role === "admin") {
          router.replace("/admin/listing-requests");
          return;
        }

        if (user.role !== "judge") {
          router.replace("/participant/dashboard");
          return;
        }

        setJudgeUser(user);
      } catch {
        if (!isMounted) return;
        router.replace("/login");
      } finally {
        if (isMounted) {
          setCheckingAuth(false);
        }
      }
    }

    verifyJudgeAuth();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
            alt="HackKro Logo"
            className="h-10 w-auto animate-pulse"
          />
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            <span>Verifying judge credentials...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!judgeUser) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <JudgeNavbar judge={judgeUser} />
      <main className="flex-1 pb-16">{children}</main>
      <JudgeFooter />
    </div>
  );
}
