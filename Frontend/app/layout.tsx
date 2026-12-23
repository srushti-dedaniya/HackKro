import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { CookieConsentProvider } from "@/components/common/CookieConsentManager";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "HackKro – Participant Dashboard",
  description: "Official HackKro Student & Participant Portal for Hackathons, Teams, and Credentials.",
  icons: {
    icon: "https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen bg-slate-50/70 text-slate-900 antialiased`}>
        <CookieConsentProvider>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </CookieConsentProvider>
      </body>
    </html>
  );
}

