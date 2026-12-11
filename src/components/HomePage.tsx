import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  MessageSquare,
  Palette,
  Sparkles,
} from "lucide-react";
import type {
  ActivePage,
  AppMeta,
  ChatSession,
  DeadlineItem,
  UserProfile,
} from "../types";
import { diffDaysFromIstToday, formatReadableDate, getIstTodayIso } from "../utils";

interface HomePageProps {
  user: UserProfile;
  meta: AppMeta;
  selectedSection: string;
  onSelectSection: (section: string) => void;
  chats: ChatSession[];
  onNavigate: (page: ActivePage) => void;
  onQuickAsk: (prompt: string) => void;
  onOpenTheme: () => void;
}

const QUICK_LAUNCH_PROMPTS = [
  {
    id: "q1",
    label: "Batch A1 C Lab schedule",
    prompt: "When and where is Batch A1 C Lab?",
  },
  {
    id: "q2",
    label: "Exam attendance rules",
    prompt: "What is the minimum attendance required for exams?",
  },
  {
    id: "q3",
    label: "Explain C pointers",
    prompt: "Explain pointers in C with a simple beginner example.",
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  user,
  meta,
  selectedSection,
  onSelectSection,
  chats,
  onNavigate,
  onQuickAsk,
  onOpenTheme,
}) => {
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);

  useEffect(() => {
    const params = new URLSearchParams({
      email: user.email,
      section: selectedSection,
    });
    fetch(`/api/deadlines?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.deadlines)) {
          setDeadlines(data.deadlines);
        }
      })
      .catch(() => {});
  }, [user.email, selectedSection]);

  const todayIso = getIstTodayIso();
  const upcomingDeadlines = deadlines.filter(
    (d) => !d.completed && d.due_date >= todayIso
  );
  const savedMessageCount = chats.reduce((acc, c) => acc + c.messages.length, 0);

  const handleAskMySchedule = () => {
    if (selectedSection !== "Auto-detect") {
      onQuickAsk(
        `Show me the complete weekly timetable and faculty list for Section ${selectedSection}.`
      );
    } else {
      onQuickAsk("List the available BIET sections and help me pick mine.");
    }
  };

  return (
    <div className="flex-1 overflow-y-auto pr-1 pb-8 space-y-6">
      {/* Sleek Hero Card */}
      <section className="endfield-hero-frame p-6 sm:p-8 reveal-down">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)] mb-3">
          <span>BIET Student Workspace</span>
          <span>{meta.semester}</span>
        </div>

        <h1 className="font-scifi text-2xl sm:text-[2.1rem] font-semibold text-[var(--ink-primary)] leading-tight m-0 mb-3">
          Welcome back, {user.name}
        </h1>

        <p className="text-sm sm:text-[0.94rem] text-[var(--ink-secondary)] leading-relaxed max-w-2xl m-0 mb-6">
          Your quiet academic hub for{" "}
          <span className="text-[var(--ink-primary)] font-medium">{meta.institute}</span>.
          Ask the AI study tutor, inspect verified section timetables, manage deadlines,
          or check in with campus channels.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("ai")}
            className="btn-tactical btn-tactical-primary py-2.5 px-4"
          >
            <Sparkles size={14} />
            <span>Open AI Agent</span>
            <ArrowRight size={14} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("deadlines")}
            className="btn-tactical btn-tactical-secondary py-2.5 px-4"
          >
            <CalendarClock size={14} />
            <span>Deadlines</span>
          </button>

          <button
            type="button"
            onClick={onOpenTheme}
            className="btn-tactical btn-tactical-ghost py-2.5 px-4"
          >
            <Palette size={14} />
            <span>Customize</span>
          </button>
        </div>
      </section>

      {/* 4-Column Overview Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 reveal-down stagger-1">
        <button
          type="button"
          onClick={() => onNavigate("ai")}
          className="bracket-card p-4 text-left cursor-pointer"
        >
          <div className="text-xs text-[var(--ink-muted)] mb-1.5">Campus topics</div>
          <div className="font-display text-2xl font-semibold text-[var(--ink-primary)] tabular-data">
            {meta.campusTopicCount}
          </div>
          <div className="text-xs text-[var(--ink-secondary)] mt-1">
            Notices &amp; lab guides
          </div>
        </button>

        <button
          type="button"
          onClick={handleAskMySchedule}
          className="bracket-card p-4 text-left cursor-pointer"
        >
          <div className="text-xs text-[var(--ink-muted)] mb-1.5">Timetables</div>
          <div className="font-display text-2xl font-semibold text-[var(--ink-primary)] tabular-data">
            {meta.sectionCount}
          </div>
          <div className="text-xs text-[var(--ink-secondary)] mt-1">
            Sections A through U
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("deadlines")}
          className="bracket-card p-4 text-left cursor-pointer"
        >
          <div className="text-xs text-[var(--ink-muted)] mb-1.5">Active deadlines</div>
          <div className="font-display text-2xl font-semibold text-[var(--accent-hazard)] tabular-data">
            {upcomingDeadlines.length}
          </div>
          <div className="text-xs text-[var(--ink-secondary)] mt-1">
            Personal &amp; shared
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("ai")}
          className="bracket-card p-4 text-left cursor-pointer"
        >
          <div className="text-xs text-[var(--ink-muted)] mb-1.5">Saved messages</div>
          <div className="font-display text-2xl font-semibold text-[var(--ink-primary)] tabular-data">
            {savedMessageCount}
          </div>
          <div className="text-xs text-[var(--ink-secondary)] mt-1">
            Across {chats.length} {chats.length === 1 ? "session" : "sessions"}
          </div>
        </button>
      </section>

      {/* Section Focus Bar */}
      <section className="sleek-panel p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 reveal-down stagger-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[var(--ink-primary)] mb-0.5">
            Active section focus
          </div>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] m-0">
            Select your BIET section to tailor timetable lookups and filter shared class
            deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            aria-label="Select your BIET section"
            value={selectedSection}
            onChange={(e) => onSelectSection(e.target.value)}
            className="tactical-field !w-auto min-w-[155px] text-xs cursor-pointer"
          >
            <option value="Auto-detect">Auto-detect</option>
            {meta.sections.map((sec) => (
              <option key={sec} value={sec}>
                Section {sec}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAskMySchedule}
            className="btn-tactical btn-tactical-secondary py-2 px-3.5"
          >
            <span>Inspect schedule</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </section>

      {/* 3-Column Module Launchpad */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 reveal-down stagger-3">
        {/* Module 1: AI Agent */}
        <div className="bracket-card p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                AI Study Agent
              </span>
              <Sparkles size={15} className="text-[var(--accent-hazard)]" />
            </div>
            <h2 className="font-display text-[1.05rem] font-semibold text-[var(--ink-primary)] m-0 mb-1.5">
              Study &amp; Timetable Tutor
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed m-0 mb-4">
              Voice-enabled assistant grounded in BIET I-Sem timetables, C Lab room
              allocations, and academic rules.
            </p>

            <div className="space-y-1.5">
              {QUICK_LAUNCH_PROMPTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onQuickAsk(item.prompt)}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--surface-inset)] border border-[var(--hairline-subtle)] hover:border-[var(--hairline-strong)] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer group"
                >
                  <span className="text-xs text-[var(--ink-primary)] truncate">
                    {item.label}
                  </span>
                  <ArrowUpRight
                    size={13}
                    className="text-[var(--ink-muted)] group-hover:text-[var(--accent-hazard)] shrink-0 transition-colors"
                  />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("ai")}
            className="btn-tactical btn-tactical-secondary w-full py-2 px-3.5 justify-between"
          >
            <span>Open AI Agent</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Module 2: Deadlines & 7-Day Mini Calendar */}
        <div className="bracket-card p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                Deadlines &amp; Schedules
              </span>
              <CalendarClock size={15} className="text-[var(--accent-signal)]" />
            </div>
            <h2 className="font-display text-[1.05rem] font-semibold text-[var(--ink-primary)] m-0 mb-3">
              Upcoming Reminders
            </h2>

            {/* 7-Day Sleek Mini-Calendar Strip */}
            <div className="grid grid-cols-7 rounded-lg overflow-hidden border border-[var(--hairline-subtle)] bg-[var(--surface-inset)] mb-3.5">
              {Array.from({ length: 7 }).map((_, offset) => {
                const [ty, tm, td] = todayIso.split("-").map(Number);
                const dt = new Date(Date.UTC(ty, tm - 1, td + offset));
                const iso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
                const wk = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][dt.getUTCDay()];
                const count = deadlines.filter(
                  (d) => !d.completed && d.due_date === iso
                ).length;
                const isToday = offset === 0;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => onNavigate("deadlines")}
                    className={`py-2 px-1 flex flex-col items-center gap-1 border-r border-[var(--hairline-subtle)] last:border-r-0 cursor-pointer transition-colors ${
                      isToday
                        ? "bg-[var(--accent-hazard)] text-[var(--ink-on-accent)]"
                        : "hover:bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
                    }`}
                    title={`${formatReadableDate(iso)} (${count} active)`}
                  >
                    <span
                      className={`text-[0.62rem] font-medium ${
                        isToday ? "opacity-80" : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {wk}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-data leading-none">
                      {String(dt.getUTCDate()).padStart(2, "0")}
                    </span>
                    <span
                      className="w-1.5 h-1.5 rounded-full block"
                      style={{
                        backgroundColor:
                          count > 0
                            ? isToday
                              ? "var(--ink-on-accent)"
                              : "var(--accent-acid)"
                            : "transparent",
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {upcomingDeadlines.length === 0 ? (
              <div className="p-3 rounded-lg bg-[var(--surface-inset)] border border-[var(--hairline-subtle)] text-xs text-[var(--ink-muted)] leading-relaxed">
                No upcoming deadlines yet. Open the calendar to schedule labs or exams.
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingDeadlines.slice(0, 2).map((d) => {
                  const days = diffDaysFromIstToday(d.due_date);
                  const badge =
                    days === 0
                      ? "Today"
                      : days === 1
                        ? "Tomorrow"
                        : `In ${days}d`;
                  return (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-lg bg-[var(--surface-inset)] border border-[var(--hairline-subtle)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--ink-primary)] truncate">
                          {d.title}
                        </span>
                        <span className="text-[0.68rem] font-medium text-[var(--accent-hazard)] shrink-0 tabular-data">
                          {badge}
                        </span>
                      </div>
                      <div className="text-[0.7rem] text-[var(--ink-muted)] mt-0.5 tabular-data">
                        {formatReadableDate(d.due_date)} · {d.due_time || "09:00"}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate("deadlines")}
            className="btn-tactical btn-tactical-secondary w-full py-2 px-3.5 justify-between"
          >
            <span>Open calendar &amp; deadlines</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Module 3: Community Chat */}
        <div className="bracket-card p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                Community
              </span>
              <MessageSquare size={15} className="text-[var(--accent-acid)]" />
            </div>
            <h2 className="font-display text-[1.05rem] font-semibold text-[var(--ink-primary)] m-0 mb-1.5">
              Campus Channels
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed m-0 mb-4">
              Peer channels across Physics and Chemistry cycles, study doubts, and exam
              prep.
            </p>

            <div className="space-y-1.5">
              {meta.channels.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onNavigate("community")}
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface-inset)] border border-[var(--hairline-subtle)] hover:border-[var(--hairline-strong)] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer group"
                >
                  <span className="text-xs text-[var(--ink-primary)] truncate">
                    {ch}
                  </span>
                  <ArrowUpRight
                    size={13}
                    className="text-[var(--ink-muted)] group-hover:text-[var(--accent-signal)] shrink-0 transition-colors"
                  />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("community")}
            className="btn-tactical btn-tactical-secondary w-full py-2 px-3.5 justify-between"
          >
            <span>Open community</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </section>
    </div>
  );
};
