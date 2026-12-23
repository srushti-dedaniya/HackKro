"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/participant/layout/Navbar";
import { Footer } from "@/components/participant/layout/Footer";
import { getMe } from "@/lib/participant/api";
import { Loader2 } from "lucide-react";

export default function ParticipantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;

    async function verifyAuth() {
      try {
        const user = await getMe();
        if (!isMounted) return;

        if (!user) {
          setIsAuthenticated(false);
          router.replace("/login");
        } else if (user.role === "judge") {
          setIsAuthenticated(false);
          router.replace("/judge/dashboard");
        } else if (user.role === "placement_officer") {
          setIsAuthenticated(false);
          router.replace("/placement/dashboard");
        } else if (user.role === "mentor") {
          setIsAuthenticated(false);
          router.replace("/mentor/dashboard");
        } else if (user.role === "admin") {
          setIsAuthenticated(false);
          router.replace("/admin/listing-requests");
        } else {
          setIsAuthenticated(true);
        }
      } catch {
        if (!isMounted) return;
        setIsAuthenticated(false);
        router.replace("/login");
      } finally {
        if (isMounted) {
          setCheckingAuth(false);
        }
      }
    }

    verifyAuth();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <img
            src="https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png"
            alt="HackKro Logo"
            className="h-10 w-auto animate-pulse"
          />
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            <span>Verifying session...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <Navbar />
      <main className="flex-1 pb-16">{children}</main>
      <Footer />
    </div>
  );
}
