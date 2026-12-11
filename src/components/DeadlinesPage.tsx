import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import type { DeadlineItem, UserProfile } from "../types";
import {
  buildIcsFile,
  diffDaysFromIstToday,
  downloadTextFile,
  formatReadableDate,
  getIstTodayIso,
} from "../utils";
import { TacticalCalendarWidget } from "./TacticalCalendarWidget";

interface DeadlinesPageProps {
  user: UserProfile;
  selectedSection: string;
  sections: string[];
}

type FilterMode = "Upcoming" | "All" | "Personal Only" | "Shared Only";

export const DeadlinesPage: React.FC<DeadlinesPageProps> = ({
  user,
  selectedSection,
  sections,
}) => {
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [filterMode, setFilterMode] = useState<FilterMode>("Upcoming");
  const [selectedCalDate, setSelectedCalDate] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [dueDate, setDueDate] = useState(getIstTodayIso());
  const [dueTime, setDueTime] = useState("09:00");
  const [scope, setScope] = useState<"personal" | "shared">("personal");
  const [targetSection, setTargetSection] = useState(
    selectedSection !== "Auto-detect" ? selectedSection : "All"
  );
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "warn";
    text: string;
  } | null>(null);

  useEffect(() => {
    setTargetSection(selectedSection !== "Auto-detect" ? selectedSection : "All");
  }, [selectedSection]);

  const fetchDeadlines = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        email: user.email,
        section: selectedSection,
      });
      const res = await fetch(`/api/deadlines?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data.deadlines)) {
        setDeadlines(data.deadlines);
      }
    } catch {
      // Ignore transient network errors
    }
  }, [user.email, selectedSection]);

  useEffect(() => {
    void fetchDeadlines();
  }, [fetchDeadlines]);

  const handleAddForDate = (isoDate: string) => {
    setDueDate(isoDate);
    setFormOpen(true);
    setFeedback(null);
  };

  const handleAddDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFeedback({ type: "warn", text: "Please enter a title for the deadline." });
      return;
    }

    try {
      const res = await fetch("/api/deadlines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_email: user.email,
          author_name: user.name,
          title: title.trim(),
          subject: subject.trim(),
          due_date: dueDate,
          due_time: dueTime,
          scope,
          section: targetSection,
          notes: notes.trim(),
        }),
      });
      if (res.ok) {
        setTitle("");
        setSubject("");
        setDueDate(selectedCalDate || getIstTodayIso());
        setDueTime("09:00");
        setNotes("");
        setFeedback({ type: "success", text: "Deadline saved!" });
        await fetchDeadlines();
      }
    } catch {
      setFeedback({ type: "warn", text: "Failed to save deadline." });
    }
  };

  const handleToggleDone = async (item: DeadlineItem) => {
    await fetch(`/api/deadlines/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        completed: !item.completed,
        user_email: user.email,
      }),
    });
    await fetchDeadlines();
  };

  const handleDelete = async (item: DeadlineItem) => {
    const params = new URLSearchParams({ email: user.email });
    await fetch(`/api/deadlines/${item.id}?${params.toString()}`, {
      method: "DELETE",
    });
    await fetchDeadlines();
  };

  const todayIso = getIstTodayIso();
  const activeCount = deadlines.filter((d) => !d.completed).length;
  const completedCount = deadlines.filter((d) => d.completed).length;

  const filtered = deadlines.filter((d) => {
    if (selectedCalDate) {
      if (d.due_date !== selectedCalDate) return false;
      if (filterMode === "Personal Only") return d.scope === "personal";
      if (filterMode === "Shared Only") return d.scope === "shared";
      return true;
    }
    if (filterMode === "Upcoming") {
      return !d.completed && d.due_date >= todayIso;
    }
    if (filterMode === "Personal Only") {
      return d.scope === "personal";
    }
    if (filterMode === "Shared Only") {
      return d.scope === "shared";
    }
    return true;
  });

  const filters: FilterMode[] = ["Upcoming", "All", "Personal Only", "Shared Only"];

  return (
    <div className="flex-1 overflow-y-auto pr-1 pb-8 space-y-5">
      {/* Clean Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--hairline-subtle)]">
        <div>
          <h1 className="font-scifi text-2xl sm:text-[1.75rem] font-semibold text-[var(--ink-primary)] leading-tight m-0">
            Calendar &amp; Deadlines
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1.5 mb-0">
            Select any date to filter or schedule reminders, or export entries as{" "}
            <span className="font-mono text-[var(--ink-primary)]">.ics</span> files for
            phone alarms.
          </p>
        </div>

        {/* Unboxed Tabular Summary */}
        <div className="flex items-center gap-3 text-xs text-[var(--ink-muted)] shrink-0 tabular-data">
          <span>
            Active{" "}
            <strong className="text-[var(--ink-primary)] font-semibold">
              {activeCount}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Completed{" "}
            <strong className="text-[var(--ink-secondary)] font-semibold">
              {completedCount}
            </strong>
          </span>
        </div>
      </div>

      {/* 2-Column Layout: Calendar + Deadlines Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Calendar Widget */}
        <div className="lg:col-span-5 lg:sticky lg:top-0">
          <TacticalCalendarWidget
            deadlines={deadlines}
            selectedDate={selectedCalDate}
            onSelectDate={setSelectedCalDate}
            onAddForDate={handleAddForDate}
          />
        </div>

        {/* Right Column: Add Drawer, Filters & Deadline Cards */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          {/* Collapsible Add Deadline Card */}
          <div className="sleek-panel overflow-hidden">
            <button
              type="button"
              onClick={() => setFormOpen((o) => !o)}
              className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Plus size={15} className="text-[var(--accent-hazard)]" />
                <span>Add new reminder or deadline</span>
              </span>
              {formOpen ? (
                <ChevronDown size={15} className="text-[var(--ink-muted)]" />
              ) : (
                <ChevronRight size={15} className="text-[var(--ink-muted)]" />
              )}
            </button>

            {formOpen && (
              <form
                onSubmit={handleAddDeadline}
                className="px-4 pb-5 pt-4 border-t border-[var(--hairline-subtle)] space-y-4 reveal-down"
              >
                <div>
                  <label
                    htmlFor="deadline-title"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Title *
                  </label>
                  <input
                    id="deadline-title"
                    name="title"
                    type="text"
                    className="tactical-field"
                    placeholder="e.g., C Lab Record Submission / IA-1 Maths"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="deadline-subject"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Subject or tag
                    </label>
                    <input
                      id="deadline-subject"
                      name="subject"
                      type="text"
                      className="tactical-field text-xs"
                      placeholder="e.g., BCSPSCL116, Exam, IDT"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="deadline-scope"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Visibility
                    </label>
                    <select
                      id="deadline-scope"
                      name="scope"
                      className="tactical-field cursor-pointer text-xs"
                      value={scope}
                      onChange={(e) =>
                        setScope(e.target.value === "shared" ? "shared" : "personal")
                      }
                    >
                      <option value="personal">Personal (Only Me)</option>
                      <option value="shared">Shared (Class / Campus)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="deadline-date"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Due date
                    </label>
                    <input
                      id="deadline-date"
                      name="due_date"
                      type="date"
                      className="tactical-field font-mono text-xs tabular-data"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="deadline-time"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Due time
                    </label>
                    <input
                      id="deadline-time"
                      name="due_time"
                      type="time"
                      className="tactical-field font-mono text-xs tabular-data"
                      value={dueTime}
                      onChange={(e) => setDueTime(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="deadline-section"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Target section (for shared deadlines)
                  </label>
                  <select
                    id="deadline-section"
                    name="section"
                    className="tactical-field cursor-pointer text-xs"
                    value={targetSection}
                    onChange={(e) => setTargetSection(e.target.value)}
                  >
                    <option value="All">All Sections</option>
                    {sections.map((sec) => (
                      <option key={sec} value={sec}>
                        Section {sec}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="deadline-notes"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Notes (optional)
                  </label>
                  <textarea
                    id="deadline-notes"
                    name="notes"
                    rows={2}
                    className="tactical-field resize-none"
                    placeholder="Room number, syllabus topics, or instructions..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                {feedback && (
                  <div
                    className={`text-xs px-3 py-2 rounded-lg border ${
                      feedback.type === "success"
                        ? "text-[var(--accent-acid)] bg-[var(--accent-acid)]/10 border-[var(--accent-acid)]/30"
                        : "text-[var(--accent-alert)] bg-[var(--accent-alert)]/10 border-[var(--accent-alert)]/30"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-tactical btn-tactical-primary w-full py-2.5 px-4"
                >
                  Save deadline
                </button>
              </form>
            )}
          </div>

          {/* Sleek Segmented Filter Control */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              className="inline-flex flex-wrap p-1 rounded-lg border border-[var(--hairline-default)] bg-[var(--surface-panel)]"
              role="tablist"
              aria-label="Filter deadlines"
            >
              {filters.map((f) => {
                const active = filterMode === f;
                return (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilterMode(f)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors duration-150 ${
                      active
                        ? "bg-[var(--accent-hazard)] text-[var(--ink-on-accent)]"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-[var(--ink-muted)] tabular-data">
              {filtered.length} {filtered.length === 1 ? "item" : "items"}
            </span>
          </div>

          {/* Active Calendar Date Filter Bar */}
          {selectedCalDate && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--hairline-strong)] flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--ink-secondary)]">
                Showing deadlines for{" "}
                <strong className="text-[var(--ink-primary)] font-medium">
                  {formatReadableDate(selectedCalDate)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedCalDate(null)}
                className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                <X size={13} />
                <span>Clear</span>
              </button>
            </div>
          )}

          {/* Deadline Cards List */}
          {filtered.length === 0 ? (
            <div className="sleek-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-[var(--ink-primary)] mb-1">
                  Nothing scheduled
                </div>
                <p className="text-xs sm:text-sm text-[var(--ink-secondary)] m-0">
                  {selectedCalDate
                    ? `No deadlines scheduled for ${formatReadableDate(selectedCalDate)}.`
                    : `No deadlines match the ${filterMode} filter.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleAddForDate(selectedCalDate || todayIso)}
                className="btn-tactical btn-tactical-primary py-2 px-4 shrink-0"
              >
                <Plus size={14} />
                <span>Create deadline</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((d, idx) => {
                const daysLeft = diffDaysFromIstToday(d.due_date);
                let statusLabel = "";
                let statusColor = "text-[var(--accent-acid)]";
                if (d.completed) {
                  statusLabel = "Completed";
                  statusColor = "text-[var(--ink-muted)]";
                } else if (daysLeft < 0) {
                  statusLabel = `Overdue ${Math.abs(daysLeft)}d`;
                  statusColor = "text-[var(--accent-danger)]";
                } else if (daysLeft === 0) {
                  statusLabel = "Due today";
                  statusColor = "text-[var(--accent-alert)]";
                } else if (daysLeft === 1) {
                  statusLabel = "Tomorrow";
                  statusColor = "text-[var(--accent-hazard)]";
                } else {
                  statusLabel = `In ${daysLeft} days`;
                  statusColor = "text-[var(--accent-acid)]";
                }

                const scopeLabel =
                  d.scope === "personal"
                    ? "Personal"
                    : `Shared · Sec ${d.section || "All"}`;
                const isOwner = d.user_email === user.email;

                return (
                  <article
                    key={d.id}
                    className={`bracket-card p-4 reveal-down stagger-${Math.min(idx + 1, 4)}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex items-baseline flex-wrap gap-2">
                          <h3
                            className={`font-display text-base font-semibold m-0 ${
                              d.completed
                                ? "line-through text-[var(--ink-muted)]"
                                : "text-[var(--ink-primary)]"
                            }`}
                          >
                            {d.title}
                          </h3>
                          {d.subject && (
                            <span className="text-xs text-[var(--ink-muted)]">
                              · {d.subject}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)] mt-1 tabular-data">
                          <span className="text-[var(--ink-secondary)]">
                            {formatReadableDate(d.due_date)} · {d.due_time || "09:00"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{scopeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{d.author_name || "Student"}</span>
                        </div>

                        {d.notes && (
                          <p className="text-sm text-[var(--ink-secondary)] mt-2.5 mb-0 leading-relaxed">
                            {d.notes}
                          </p>
                        )}
                      </div>

                      <div
                        className={`text-xs font-medium shrink-0 tabular-data ${statusColor}`}
                      >
                        {statusLabel}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 pt-3 border-t border-[var(--hairline-subtle)]">
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            buildIcsFile(d),
                            `reminder_${d.id}.ics`,
                            "text/calendar;charset=utf-8"
                          )
                        }
                        className="btn-tactical btn-tactical-secondary py-2 px-3"
                      >
                        <CalendarPlus size={13} />
                        <span>Add to calendar</span>
                      </button>

                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => void handleToggleDone(d)}
                          className="btn-tactical btn-tactical-ghost py-2 px-3"
                        >
                          {d.completed ? (
                            <>
                              <RotateCcw size={13} />
                              <span>Undo</span>
                            </>
                          ) : (
                            <>
                              <Check size={13} />
                              <span>Mark done</span>
                            </>
                          )}
                        </button>
                      )}

                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(d)}
                          className="btn-tactical btn-tactical-danger py-2 px-3"
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
