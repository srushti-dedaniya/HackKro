"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  MessageSquareText,
  Send,
  Link as LinkIcon,
  ExternalLink,
  Loader2,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  listDoubtThreads,
  getTeamMessages,
  sendTeamMessage,
} from "@/lib/mentor/api";
import { DoubtThreadSummary, MentorChatMessage } from "@/types/mentor";
import { toast } from "sonner";

function DoubtInboxContent() {
  const searchParams = useSearchParams();
  const initialTeamId = searchParams.get("teamId") || "";

  const [threads, setThreads] = React.useState<DoubtThreadSummary[]>([]);
  const [selectedTeamId, setSelectedTeamId] = React.useState<string>(initialTeamId);
  const [activeTeamName, setActiveTeamName] = React.useState("");
  const [activeProjectTitle, setActiveProjectTitle] = React.useState("");
  const [messages, setMessages] = React.useState<MentorChatMessage[]>([]);

  const [loadingThreads, setLoadingThreads] = React.useState(true);
  const [loadingMessages, setLoadingMessages] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState("");

  const [content, setContent] = React.useState("");
  const [showResourceFields, setShowResourceFields] = React.useState(false);
  const [resourceTitle, setResourceTitle] = React.useState("");
  const [resourceUrl, setResourceUrl] = React.useState("");

  const loadThreads = React.useCallback(async () => {
    setError("");
    try {
      const list = await listDoubtThreads();
      setThreads(list);
      if (!selectedTeamId && list.length > 0) {
        setSelectedTeamId(list[0].teamId);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load team doubt threads.");
    } finally {
      setLoadingThreads(false);
    }
  }, [selectedTeamId]);

  React.useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  const loadConversation = React.useCallback(async (tid: string) => {
    if (!tid) return;
    setLoadingMessages(true);
    try {
      const data = await getTeamMessages(tid);
      setActiveTeamName(data.teamName);
      setActiveProjectTitle(data.projectTitle);
      setMessages(data.messages);
      // Clear local unread count after opening
      setThreads((prev) =>
        prev.map((t) => (t.teamId === tid ? { ...t, unreadCount: 0 } : t))
      );
    } catch (err: any) {
      toast.error(err?.message || "Unable to open conversation.");
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  React.useEffect(() => {
    if (selectedTeamId) {
      loadConversation(selectedTeamId);
    }
  }, [selectedTeamId, loadConversation]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId || !content.trim()) return;

    setSending(true);
    try {
      const msg = await sendTeamMessage(selectedTeamId, {
        messageType: resourceUrl.trim() ? "resource" : "reply",
        content: content.trim(),
        resourceTitle: resourceTitle.trim() || undefined,
        resourceUrl: resourceUrl.trim() || undefined,
      });
      setMessages((prev) => [...prev, msg]);
      setContent("");
      setResourceTitle("");
      setResourceUrl("");
      setShowResourceFields(false);
      await loadThreads();
      toast.success("Reply sent to team!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  if (loadingThreads) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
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
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Doubt Resolution &amp; Team Chat
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Answer team questions, track unread queries, and share helpful architecture resources.
        </p>
      </div>

      {threads.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <MessageSquareText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Assigned Team Threads</h3>
          <p className="text-xs text-slate-500 mt-1">
            Conversations will appear once teams are assigned to you.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Thread List */}
          <Card className="lg:col-span-4 p-3 border-slate-200/90 space-y-2">
            <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Assigned Teams ({threads.length})
            </p>
            {threads.map((t) => {
              const active = t.teamId === selectedTeamId;
              return (
                <button
                  key={t.teamId}
                  type="button"
                  onClick={() => setSelectedTeamId(t.teamId)}
                  className={`w-full text-left rounded-xl p-3 border transition-colors ${
                    active
                      ? "bg-blue-50/90 border-blue-200"
                      : "bg-white border-transparent hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {t.teamName}
                    </span>
                    {t.unreadCount > 0 && (
                      <span className="rounded-full bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 shrink-0">
                        {t.unreadCount} new
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-blue-700 truncate">
                    {t.projectTitle}
                  </p>
                  <p className="text-xs text-slate-500 truncate mt-1">
                    {t.lastMessage
                      ? `${t.lastMessage.senderName}: ${t.lastMessage.content}`
                      : "No messages yet — start conversation"}
                  </p>
                </button>
              );
            })}
          </Card>

          {/* Right Conversation Thread */}
          <Card className="lg:col-span-8 border-slate-200/90 flex flex-col overflow-hidden">
            {/* Chat Header */}
            <div className="border-b border-slate-200/80 px-4 sm:px-5 py-3.5 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {activeTeamName || "Select a team"}
                </h2>
                <p className="text-xs text-slate-500">{activeProjectTitle}</p>
              </div>
              <Badge variant="outline" className="text-[11px]">
                Scoped Conversation
              </Badge>
            </div>

            {/* Messages Feed */}
            <div className="p-4 sm:p-5 space-y-3 min-h-[320px] max-h-[460px] overflow-y-auto bg-white">
              {loadingMessages ? (
                <div className="flex h-48 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500">
                  No doubts or messages yet. Send a helpful check-in or share a guide!
                </div>
              ) : (
                messages.map((m) => {
                  const isMentor = m.senderRole === "mentor";
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${
                        isMentor ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-xs space-y-1.5 ${
                          isMentor
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-800 border border-slate-200/80"
                        }`}
                      >
                        <div className="flex items-center gap-2 text-[10px] opacity-85 font-semibold">
                          <span>{m.senderName}</span>
                          <span>·</span>
                          <span>
                            {m.messageType === "doubt"
                              ? "Team Doubt"
                              : m.messageType === "resource"
                              ? "Resource Shared"
                              : "Mentor Reply"}
                          </span>
                        </div>
                        <p className="leading-relaxed whitespace-pre-line">{m.content}</p>

                        {m.resourceUrl && (
                          <a
                            href={m.resourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`mt-1.5 flex items-center gap-2 rounded-lg p-2 text-[11px] font-semibold transition-colors ${
                              isMentor
                                ? "bg-blue-700/70 text-white hover:bg-blue-700"
                                : "bg-white text-blue-700 border border-slate-200 hover:bg-blue-50"
                            }`}
                          >
                            <BookOpen className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {m.resourceTitle || m.resourceUrl}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0 ml-auto" />
                          </a>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {new Date(m.createdAt).toLocaleString()}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Reply & Resource Composer */}
            <form
              onSubmit={handleSend}
              className="border-t border-slate-200/80 bg-slate-50/70 p-3 sm:p-4 space-y-2.5"
            >
              {showResourceFields && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    placeholder="Resource title (e.g., Auth Best Practices)"
                    value={resourceTitle}
                    onChange={(e) => setResourceTitle(e.target.value)}
                    className="h-8 text-xs bg-white"
                  />
                  <Input
                    type="url"
                    placeholder="https://docs.example.com/guide"
                    value={resourceUrl}
                    onChange={(e) => setResourceUrl(e.target.value)}
                    className="h-8 text-xs bg-white"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="Write your reply or guidance for the team..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="h-9 text-xs bg-white flex-1"
                  required
                />
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowResourceFields(!showResourceFields)}
                    className="h-9 text-xs"
                  >
                    <LinkIcon className="h-3.5 w-3.5 mr-1" />
                    {showResourceFields ? "Hide Link" : "Attach Link"}
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={sending || !content.trim()}
                    className="h-9"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Send
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function MentorDoubtsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <DoubtInboxContent />
    </React.Suspense>
  );
}
