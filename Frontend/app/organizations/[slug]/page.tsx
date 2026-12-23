import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  Handshake,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPublicOrganizationBySlug } from "@/lib/week5/api";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

interface PageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const org = await getPublicOrganizationBySlug(params.slug);
  if (!org) {
    return {
      title: "Organization Not Found | HackKro Directory",
      description: "The requested organization could not be found in the HackKro directory.",
    };
  }

  const canonicalUrl = `${SITE_URL}/organizations/${org.slug}`;
  const ogImage =
    org.logoUrl ||
    "https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png";
  const summary = org.description.slice(0, 155);

  return {
    title: `${org.name} (${org.category}) | HackKro Organization Directory`,
    description: summary,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${org.name} — Verified HackKro ${org.category}`,
      description: summary,
      url: canonicalUrl,
      type: "website",
      images: [
        {
          url: ogImage,
          alt: `${org.name} logo`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${org.name} | HackKro`,
      description: summary,
      images: [ogImage],
    },
  };
}

export default async function OrganizationProfilePage({ params }: PageProps) {
  const org = await getPublicOrganizationBySlug(params.slug);
  if (!org) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm" className="text-slate-600 -ml-2">
            <Link href="/organizations" className="inline-flex items-center gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Back to Organization Directory
            </Link>
          </Button>

          <Badge variant="success" className="py-1 px-2.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified &amp; Approved Organization
          </Badge>
        </div>

        <Card className="p-6 sm:p-8 border-slate-200/90 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-slate-100">
            <div className="flex items-start sm:items-center gap-4">
              {org.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={org.logoUrl}
                  alt={`${org.name} official logo`}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border border-slate-200 bg-white p-1.5 object-contain shrink-0"
                />
              ) : (
                <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 font-extrabold text-xl border border-blue-100">
                  {org.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {org.name}
                  </h1>
                  <Badge variant="info">{org.category}</Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-500">
                  {org.location && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {org.location}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Listed {new Date(org.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {org.website && (
              <Button asChild size="sm" className="shrink-0 w-fit">
                <a href={org.website} target="_blank" rel="noopener noreferrer">
                  <Globe className="h-4 w-4 mr-1.5" />
                  Visit Website
                  <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                </a>
              </Button>
            )}
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-blue-600" />
              About {org.name}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {org.description}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                Interested in collaborating with HackKro partners?
              </h3>
              <p className="text-xs text-slate-600">
                Submit an official partnership inquiry or add your own organization to the
                HackKro ecosystem.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button asChild variant="outline" size="sm">
                <Link href="/organizations/submit">List Your Organization</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/partner-with-us" className="flex items-center gap-1.5">
                  <Handshake className="h-3.5 w-3.5" />
                  Partner With Us
                </Link>
              </Button>
            </div>
          </section>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}
