"use client";

import * as React from "react";
import {
  Save,
  Loader2,
  AlertCircle,
  Plus,
  Trash2,
  Compass,
  Clock,
  Link as LinkIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getMentorProfile, updateMentorProfile } from "@/lib/mentor/api";
import { AvailabilitySlot, ParticipantProfile } from "@/types/participant";
import { toast } from "sonner";

export default function MentorProfilePage() {
  const [profile, setProfile] = React.useState<ParticipantProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [designation, setDesignation] = React.useState("");
  const [organization, setOrganization] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [experienceYears, setExperienceYears] = React.useState("0");
  const [expertiseText, setExpertiseText] = React.useState("");
  const [skillsText, setSkillsText] = React.useState("");
  const [availabilityStatus, setAvailabilityStatus] = React.useState<
    "Available" | "Busy" | "Offline"
  >("Available");
  const [slots, setSlots] = React.useState<AvailabilitySlot[]>([]);
  const [github, setGithub] = React.useState("");
  const [linkedin, setLinkedin] = React.useState("");
  const [portfolio, setPortfolio] = React.useState("");

  const [newSlotDay, setNewSlotDay] = React.useState("");
  const [newSlotTime, setNewSlotTime] = React.useState("");

  React.useEffect(() => {
    async function load() {
      try {
        const p = await getMentorProfile();
        setProfile(p);
        setFullName(p.fullName || "");
        setPhone(p.phone || "");
        setDesignation(p.designation || "");
        setOrganization(p.organization || "");
        setBio(p.bio || "");
        setExperienceYears(String(p.experienceYears ?? 0));
        setExpertiseText((p.expertiseAreas || []).join(", "));
        setSkillsText((p.skills || []).join(", "));
        setAvailabilityStatus(p.availabilityStatus || "Available");
        setSlots(p.availabilitySlots || []);
        setGithub(p.links?.github || "");
        setLinkedin(p.links?.linkedin || "");
        setPortfolio(p.links?.portfolio || "");
      } catch (err: any) {
        setError(err?.message || "Failed to load mentor profile.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleAddSlot = () => {
    if (!newSlotDay.trim() || !newSlotTime.trim()) return;
    setSlots((prev) => [
      ...prev,
      { day: newSlotDay.trim(), timeRange: newSlotTime.trim() },
    ]);
    setNewSlotDay("");
    setNewSlotTime("");
  };

  const handleRemoveSlot = (idx: number) => {
    setSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateMentorProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        designation: designation.trim(),
        organization: organization.trim(),
        bio: bio.trim(),
        experienceYears: Number(experienceYears) || 0,
        expertiseAreas: expertiseText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        availabilityStatus,
        availabilitySlots: slots,
        links: {
          github: github.trim(),
          linkedin: linkedin.trim(),
          portfolio: portfolio.trim(),
        },
      });
      setProfile(updated);
      toast.success("Mentor profile & availability saved!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update mentor profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Mentor Profile &amp; Availability
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Keep your expertise areas, technical skills, and mentoring availability up to date.
          </p>
        </div>

        <Badge
          variant={
            availabilityStatus === "Available"
              ? "success"
              : availabilityStatus === "Busy"
              ? "warning"
              : "muted"
          }
          className="w-fit py-1 px-3"
        >
          <Compass className="h-3.5 w-3.5" />
          {availabilityStatus}
        </Badge>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Basic Details */}
        <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Personal &amp; Role Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Full Name</label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Email Address</label>
              <Input value={profile.email} disabled className="h-9 text-sm bg-slate-50" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Designation / Title</label>
              <Input
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Principal Solutions Architect"
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Organization / Company</label>
              <Input
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="CloudScale Labs"
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Phone Number</label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98220 11223"
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Years of Experience</label>
              <Input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Mentor Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your engineering specialization and how you help student teams..."
              className="w-full rounded-lg border border-input bg-white p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </Card>

        {/* Expertise & Skills */}
        <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Areas of Expertise &amp; Skills
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Expertise Areas (comma separated)
              </label>
              <Input
                value={expertiseText}
                onChange={(e) => setExpertiseText(e.target.value)}
                placeholder="Distributed Systems, FinTech APIs, Product Pitching"
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Technical Skills (comma separated)
              </label>
              <Input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="TypeScript, Node.js, AWS, System Design"
                className="h-9 text-sm"
              />
            </div>
          </div>
        </Card>

        {/* Availability Settings */}
        <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Availability Settings</h2>
            </div>

            <select
              value={availabilityStatus}
              onChange={(e) =>
                setAvailabilityStatus(e.target.value as "Available" | "Busy" | "Offline")
              }
              aria-label="Availability status"
              className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-semibold text-slate-800"
            >
              <option value="Available">Available for Mentoring</option>
              <option value="Busy">Busy (Limited Slots)</option>
              <option value="Offline">Offline / On Break</option>
            </select>
          </div>

          <div className="space-y-2">
            {slots.length === 0 ? (
              <p className="text-xs text-slate-500">No weekly mentoring slots configured.</p>
            ) : (
              slots.map((slot, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <span>
                    <strong className="text-slate-900">{slot.day}</strong> ·{" "}
                    <span className="text-slate-600">{slot.timeRange}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded"
                    aria-label="Remove slot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            <Input
              placeholder="Day(s) e.g. Mon & Wed"
              value={newSlotDay}
              onChange={(e) => setNewSlotDay(e.target.value)}
              className="h-9 text-xs"
            />
            <Input
              placeholder="Time e.g. 6:00 PM - 8:00 PM IST"
              value={newSlotTime}
              onChange={(e) => setNewSlotTime(e.target.value)}
              className="h-9 text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddSlot}
              className="h-9"
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Add Slot
            </Button>
          </div>
        </Card>

        {/* Social Links */}
        <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
          <div className="flex items-center gap-2">
            <LinkIcon className="h-4 w-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Profile Links</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">GitHub URL</label>
              <Input
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                placeholder="https://github.com/..."
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">LinkedIn URL</label>
              <Input
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Portfolio / Website</label>
              <Input
                value={portfolio}
                onChange={(e) => setPortfolio(e.target.value)}
                placeholder="https://..."
                className="h-9 text-xs"
              />
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving Profile...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Mentor Profile
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
