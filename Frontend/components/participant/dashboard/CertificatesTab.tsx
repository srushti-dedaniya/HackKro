"use client";

import Link from "next/link";
import { Award, Calendar, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Certificate } from "@/types/participant";
import { formatDate } from "@/lib/participant/utils";

interface CertificatesTabProps {
  certificates: Certificate[];
}

export function CertificatesTab({ certificates }: CertificatesTabProps) {
  if (!certificates || certificates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-4 ring-8 ring-emerald-50/50">
          <Award className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-1">No Certificates Yet</h3>
        <p className="text-sm text-slate-500 max-w-md mb-6">
          Participate in national hackathons and complete event milestones to earn verified certificates and digital credentials.
        </p>
        <Button asChild className="font-semibold bg-blue-600 hover:bg-blue-700">
          <Link href="/participant/explore">Explore Active Competitions</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {certificates.map((cert) => (
        <div
          key={cert.id}
          className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs hover:border-emerald-200 hover:shadow-xs transition-all"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <Award className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-slate-900">{cert.title}</h4>
                <Badge variant="success" className="text-[10px] py-0">
                  <ShieldCheck className="h-3 w-3 mr-0.5" /> Verified
                </Badge>
              </div>
              <p className="text-xs font-semibold text-slate-600">{cert.event}</p>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 pt-1">
                <Calendar className="h-3.5 w-3.5" />
                <span>Issued {formatDate(cert.issuedAt)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] font-mono text-slate-400">
              ID: {cert.id.toUpperCase()}
            </span>
            {cert.credentialUrl && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-8 text-xs font-semibold border-slate-200 hover:bg-slate-50"
              >
                <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer">
                  View Credential
                  <ExternalLink className="ml-1.5 h-3 w-3" />
                </a>
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

