import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString: string): string {
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
}

export function getInitials(name: string): string {
  if (!name) return "HK";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getDeadlineInfo(deadlineIso: string): {
  text: string;
  tone: "urgent" | "soon" | "normal" | "passed";
} {
  const now = new Date().getTime();
  const target = new Date(deadlineIso).getTime();
  const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: "Registration closed", tone: "passed" };
  }
  if (diffDays === 0) {
    return { text: "Closes today", tone: "urgent" };
  }
  if (diffDays === 1) {
    return { text: "1 day left", tone: "urgent" };
  }
  if (diffDays <= 3) {
    return { text: `${diffDays} days left`, tone: "soon" };
  }
  return { text: `${diffDays} days left`, tone: "normal" };
}

