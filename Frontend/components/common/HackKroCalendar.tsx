"use client";

import * as React from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  Plus,
  Users,
  CheckCircle2,
  XCircle,
  CalendarX2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MentorSessionItem } from "@/types/mentor";

interface HackKroCalendarProps {
  sessions: MentorSessionItem[];
  onScheduleForDate: (date: Date) => void;
  onEditSession: (session: MentorSessionItem) => void;
  onCompleteSession: (session: MentorSessionItem) => void;
  onCancelSession: (session: MentorSessionItem) => void;
}

function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getEventPillStyle(sess: MentorSessionItem) {
  if (sess.status === "cancelled") {
    return {
      pill: "bg-rose-50/80 text-rose-600 border-rose-200/70 line-through",
      dot: "bg-rose-400",
      label: "Cancelled",
    };
  }
  if (sess.status === "completed") {
    return {
      pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      dot: "bg-emerald-500",
      label: "Completed",
    };
  }
  if (sess.sessionType === "group") {
    return {
      pill: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
      dot: "bg-indigo-500",
      label: "Group Session",
    };
  }
  return {
    pill: "bg-blue-50 text-blue-700 border-blue-200/80",
    dot: "bg-blue-600",
    label: "1:1 Call",
  };
}

export function HackKroCalendar({
  sessions,
  onScheduleForDate,
  onEditSession,
  onCompleteSession,
  onCancelSession,
}: HackKroCalendarProps) {
  const today = React.useMemo(() => new Date(), []);
  const todayKey = React.useMemo(() => getDateKey(today), [today]);

  const [calMonth, setCalMonth] = React.useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = React.useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );

  const sessionsByDate = React.useMemo(() => {
    const map = new Map<string, MentorSessionItem[]>();
    for (const s of sessions) {
      const dt = new Date(s.scheduledAt);
      if (Number.isNaN(dt.getTime())) continue;
      const key = getDateKey(dt);
      const list = map.get(key) || [];
      list.push(s);
      map.set(key, list);
    }
    Array.from(map.values()).forEach((list) => {
      list.sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
    });
    return map;
  }, [sessions]);

  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalVisibleCells = Math.ceil((firstDayOfWeek + daysInMonth) / 7) * 7;

  const gridDays = React.useMemo(() => {
    return Array.from({ length: totalVisibleCells }, (_, idx) => {
      const dayOffset = idx - firstDayOfWeek + 1;
      const date = new Date(year, month, dayOffset);
      return {
        date,
        key: getDateKey(date),
        isCurrentMonth: date.getMonth() === month,
      };
    });
  }, [year, month, firstDayOfWeek, totalVisibleCells]);

  const selectedKey = getDateKey(selectedDate);
  const selectedSessions = sessionsByDate.get(selectedKey) || [];

  const handleJumpToday = () => {
    const now = new Date();
    setCalMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  const handleSelectCell = (cellDate: Date, isCurrentMonth: boolean) => {
    setSelectedDate(cellDate);
    if (!isCurrentMonth) {
      setCalMonth(new Date(cellDate.getFullYear(), cellDate.getMonth(), 1));
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Main Monthly Grid (8 cols on xl, full width on mobile/tablet) */}
      <Card className="xl:col-span-8 p-4 sm:p-5 border-slate-200/90 space-y-4">
        {/* Calendar Top Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <CalendarIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                {calMonth.toLocaleString("en-US", { month: "long", year: "numeric" })}
              </h2>
              <p className="text-[11px] text-slate-500">
                Click any date to inspect sessions or schedule a new check-in
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCalMonth(new Date(year, month - 1, 1))}
              aria-label="Previous month"
              className="h-8 px-2.5"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleJumpToday}
              className="h-8 px-3 text-xs font-semibold"
            >
              Today
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCalMonth(new Date(year, month + 1, 1))}
              aria-label="Next month"
              className="h-8 px-2.5"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Event Type Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-600 pb-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            1:1 Call
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            Group Session
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Cancelled
          </span>
        </div>

        {/* Crisp Gapless 7-Column Grid */}
        <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-200">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-px bg-slate-200">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="bg-slate-50 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Cells */}
          <div className="grid grid-cols-7 gap-px bg-slate-200">
            {gridDays.map((cell) => {
              const dayEvents = sessionsByDate.get(cell.key) || [];
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selectedKey;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => handleSelectCell(cell.date, cell.isCurrentMonth)}
                  className={`group relative flex flex-col justify-between text-left min-w-0 min-h-[62px] sm:min-h-[104px] lg:min-h-[114px] p-1.5 sm:p-2 transition-colors focus:outline-none ${
                    !cell.isCurrentMonth
                      ? "bg-slate-50/75 text-slate-400 hover:bg-slate-100/70"
                      : isSelected
                      ? "bg-blue-50/65 ring-2 ring-inset ring-blue-600"
                      : isToday
                      ? "bg-blue-50/30 hover:bg-blue-50/50"
                      : "bg-white hover:bg-slate-50/90"
                  }`}
                >
                  {/* Top row: Day number + subtle empty/count cue */}
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        isToday
                          ? "bg-blue-600 text-white shadow-2xs"
                          : cell.isCurrentMonth
                          ? "text-slate-800"
                          : "text-slate-400"
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>

                    {dayEvents.length > 0 ? (
                      <span className="hidden sm:inline-flex items-center rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] font-bold text-slate-600">
                        {dayEvents.length}
                      </span>
                    ) : (
                      cell.isCurrentMonth && (
                        <span className="hidden sm:inline-block h-1.5 w-1.5 rounded-full bg-slate-200 group-hover:bg-blue-300 transition-colors" />
                      )
                    )}
                  </div>

                  {/* Mobile Compact Dots (< sm) */}
                  <div className="flex sm:hidden flex-wrap items-center gap-1 pt-1">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const st = getEventPillStyle(ev);
                      return (
                        <span
                          key={ev.id}
                          className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                        />
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <span className="text-[9px] font-bold text-slate-500">+</span>
                    )}
                  </div>

                  {/* Tablet & Desktop Event Pills (sm+) */}
                  <div className="hidden sm:flex flex-col gap-1 w-full min-w-0 mt-1.5">
                    {dayEvents.length === 0 ? (
                      <span className="text-[10px] font-medium text-slate-300 group-hover:text-slate-400 truncate transition-colors">
                        Open
                      </span>
                    ) : (
                      <>
                        {dayEvents.slice(0, 2).map((ev) => {
                          const st = getEventPillStyle(ev);
                          return (
                            <div
                              key={ev.id}
                              className={`flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold min-w-0 w-full ${st.pill}`}
                              title={`${new Date(ev.scheduledAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })} · ${ev.title}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${st.dot}`}
                              />
                              <span className="truncate">
                                {new Date(ev.scheduledAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}{" "}
                                {ev.title}
                              </span>
                            </div>
                          );
                        })}
                        {dayEvents.length > 2 && (
                          <span className="text-[10px] font-bold text-blue-600 pl-1">
                            +{dayEvents.length - 2} more
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Selected Date Agenda Panel (4 cols on xl) */}
      <Card className="xl:col-span-4 p-4 sm:p-5 border-slate-200/90 space-y-4">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              {selectedKey === todayKey ? "Today's Schedule" : "Selected Date"}
            </p>
            <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
              {selectedDate.toLocaleDateString("en-US", {
                weekday: "long",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </h3>
          </div>
          <Badge variant={selectedSessions.length > 0 ? "info" : "muted"}>
            {selectedSessions.length} Session
            {selectedSessions.length === 1 ? "" : "s"}
          </Badge>
        </div>

        {selectedSessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400">
              <CalendarX2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-800">
                No sessions scheduled for this date.
              </p>
              <p className="text-xs text-slate-500">
                This slot is open. Schedule a 1:1 check-in or group clinic for an assigned
                team.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => onScheduleForDate(selectedDate)}
              className="w-full"
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Schedule on This Date
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedSessions.map((sess) => {
              const st = getEventPillStyle(sess);
              return (
                <div
                  key={sess.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 break-words">
                        {sess.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <Badge variant="outline" className="text-[10px]">
                          {st.label}
                        </Badge>
                        <Badge
                          variant={
                            sess.status === "completed"
                              ? "success"
                              : sess.status === "cancelled"
                              ? "destructive"
                              : "info"
                          }
                          className="text-[10px]"
                        >
                          {sess.status}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {sess.description && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {sess.description}
                    </p>
                  )}

                  <div className="space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>
                        {new Date(sess.scheduledAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        ({sess.durationMinutes} mins)
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                      <span className="truncate">
                        {sess.teams.map((t) => t.name).join(", ")}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/70">
                    {sess.status !== "cancelled" && (
                      <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                        <a
                          href={sess.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          Join
                        </a>
                      </Button>
                    )}
                    {sess.status === "upcoming" && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onEditSession(sess)}
                          className="h-7 text-xs"
                        >
                          <Edit3 className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="subtle"
                          size="sm"
                          onClick={() => onCompleteSession(sess)}
                          className="h-7 text-xs"
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" />
                          Complete
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onCancelSession(sess)}
                          className="h-7 text-xs text-red-600 hover:bg-red-50 border-red-200"
                        >
                          <XCircle className="h-3 w-3 mr-1" />
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onScheduleForDate(selectedDate)}
              className="w-full text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Add Another Session on This Date
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
