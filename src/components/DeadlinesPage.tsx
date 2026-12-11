import React, { useCallback, useEffect, useState } from "react";
import { CalendarPlus, Check, ChevronDown, ChevronRight, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { DeadlineItem, UserProfile } from "../types";
import {
  buildIcsFile,
  diffDaysFromIstToday,
  downloadTextFile,
  formatReadableDate,
  getIstTodayIso,
} from "../utils";
import { CornerCrosshairs } from "./TacticalPrimitives";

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
  const [feedback, setFeedback] = useState<{ type: "success" | "warn"; text: string } | null>(
    null
  );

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
        setDueDate(getIstTodayIso());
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
      {/* Swiss Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[rgba(245,245,242,0.14)]">
        <div>
          <div className="font-tech text-[0.66rem] text-[#F5E027] mb-1">
            02 // DEADLINE GRID
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F2] uppercase leading-none m-0">
            Calendar &amp; Deadlines
          </h1>
          <p className="text-xs sm:text-sm text-[#B8BDC7] mt-2 mb-0">
            Track personal reminders or share class deadlines. Export any entry to{" "}
            <span className="font-mono text-[#CCFF00]">.ics</span> for phone calendar
            alerts.
          </p>
        </div>

        {/* Clean Unboxed Tabular Summary */}
        <div className="flex items-center gap-4 font-tech text-[0.68rem] text-[#7C8494] shrink-0">
          <span>
            ACTIVE{" "}
            <strong className="text-[#F5E027] text-sm">
              {String(activeCount).padStart(2, "0")}
            </strong>
          </span>
          <span aria-hidden="true">/</span>
          <span>
            DONE{" "}
            <strong className="text-[#CCFF00] text-sm">
              {String(completedCount).padStart(2, "0")}
            </strong>
          </span>
        </div>
      </div>

      {/* Collapsible Add Deadline Drawer */}
      <div className="relative bg-[#15171C] border border-[rgba(245,245,242,0.2)]">
        <CornerCrosshairs />
        <button
          type="button"
          onClick={() => setFormOpen((o) => !o)}
          className="w-full flex items-center justify-between px-4 py-3 text-left font-tech text-[0.72rem] text-[#F5F5F2] hover:bg-[#1C1F26] hover:text-[#F5E027] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Plus size={14} className="text-[#F5E027]" />
            <span>Add New Reminder or Deadline</span>
          </span>
          {formOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>

        {formOpen && (
          <form
            onSubmit={handleAddDeadline}
            className="px-4 pb-5 pt-4 border-t border-[rgba(245,245,242,0.1)] space-y-4 reveal-down"
          >
            <div>
              <label
                htmlFor="deadline-title"
                className="block font-tech text-[0.64rem] text-[#7C8494] mb-1.5"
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
                  className="block font-tech text-[0.64rem] text-[#7C8494] mb-1.5"
                >
                  Subject / Tag
                </label>
                <input
                  id="deadline-subject"
                  name="subject"
                  type="text"
                  className="tactical-field font-mono text-xs"
                  placeholder="e.g., BCSPSCL116, Exam, IDT"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="deadline-scope"
                  className="block font-tech text-[0.64rem] text-[#7C8494] mb-1.5"
                >
                  Visibility
                </label>
                <select
                  id="deadline-scope"
                  name="scope"
                  className="tactical-field cursor-pointer"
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
                  className="block font-tech text-[0.64rem] text-[#7C8494] mb-1.5"
                >
                  Due Date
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
                  className="block font-tech text-[0.64rem] text-[#7C8494] mb-1.5"
                >
                  Due Time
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
                className="block font-tech text-[0.64rem] text-[#7C8494] mb-1.5"
              >
                Target Section (for Shared deadlines)
              </label>
              <select
                id="deadline-section"
                name="section"
                className="tactical-field cursor-pointer font-mono text-xs"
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
                className="block font-tech text-[0.64rem] text-[#7C8494] mb-1.5"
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
                className={`font-mono text-xs px-3 py-2 border ${
                  feedback.type === "success"
                    ? "text-[#CCFF00] bg-[#CCFF00]/10 border-[#CCFF00]/40"
                    : "text-[#FF4D00] bg-[#FF4D00]/10 border-[#FF4D00]/40"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              className="btn-tactical btn-tactical-primary w-full py-2.5 px-4"
            >
              Save Deadline
            </button>
          </form>
        )}
      </div>

      {/* Interactive Segmented Filter Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap border border-[rgba(245,245,242,0.16)] bg-[#15171C]"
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
                className={`px-3.5 py-2 font-tech text-[0.68rem] cursor-pointer whitespace-nowrap transition-colors duration-150 border-r border-[rgba(245,245,242,0.08)] last:border-r-0 ${
                  active
                    ? "bg-[#F5E027] text-[#0D0E11] font-bold"
                    : "text-[#B8BDC7] hover:text-[#F5F5F2] hover:bg-[#1C1F26]"
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>

        <span className="font-tech text-[0.64rem] text-[#7C8494]">
          SHOWING {String(filtered.length).padStart(2, "0")} RECORDS
        </span>
      </div>

      {/* Deadline Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#15171C] border border-[rgba(245,245,242,0.12)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="font-tech text-[0.66rem] text-[#00F0FF] mb-1">
              EMPTY QUEUE
            </div>
            <p className="text-sm text-[#B8BDC7] m-0">
              No deadlines match the <strong className="text-[#F5F5F2]">{filterMode}</strong>{" "}
              filter.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="btn-tactical btn-tactical-primary py-2 px-4 shrink-0"
          >
            <Plus size={14} />
            <span>Create Deadline</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((d, idx) => {
            const daysLeft = diffDaysFromIstToday(d.due_date);
            let statusLabel = "";
            let statusColor = "text-[#CCFF00]";
            if (d.completed) {
              statusLabel = "COMPLETED";
              statusColor = "text-[#7C8494]";
            } else if (daysLeft < 0) {
              statusLabel = `OVERDUE ${Math.abs(daysLeft)}D`;
              statusColor = "text-[#FF2E4C]";
            } else if (daysLeft === 0) {
              statusLabel = "DUE TODAY";
              statusColor = "text-[#FF4D00]";
            } else if (daysLeft === 1) {
              statusLabel = "DUE TOMORROW";
              statusColor = "text-[#F5E027]";
            } else {
              statusLabel = `IN ${daysLeft} DAYS`;
              statusColor = "text-[#CCFF00]";
            }

            const scopeLabel =
              d.scope === "personal"
                ? "PERSONAL"
                : `SHARED · SEC ${d.section || "ALL"}`;
            const isOwner = d.user_email === user.email;

            return (
              <article
                key={d.id}
                className={`bracket-card p-4 reveal-down stagger-${Math.min(idx + 1, 4)}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-baseline flex-wrap gap-2.5">
                      <h3
                        className={`font-display text-lg font-bold m-0 ${
                          d.completed
                            ? "line-through text-[#7C8494]"
                            : "text-[#F5F5F2]"
                        }`}
                      >
                        {d.title}
                      </h3>
                      {d.subject && (
                        <span className="font-tech text-[0.66rem] text-[#F5E027]">
                          / {d.subject}
                        </span>
                      )}
                    </div>

                    {/* Clean Unboxed Metadata with Typographic Separators */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-tech text-[0.66rem] text-[#7C8494] mt-1.5">
                      <span className="text-[#B8BDC7]">
                        {formatReadableDate(d.due_date)} · {d.due_time || "09:00"}
                      </span>
                      <span aria-hidden="true">/</span>
                      <span>{scopeLabel}</span>
                      <span aria-hidden="true">/</span>
                      <span>BY {d.author_name || "STUDENT"}</span>
                    </div>

                    {d.notes && (
                      <p className="text-sm text-[#B8BDC7] mt-2.5 mb-0 leading-relaxed">
                        {d.notes}
                      </p>
                    )}
                  </div>

                  <div className={`font-tech text-[0.72rem] font-bold shrink-0 ${statusColor}`}>
                    [{statusLabel}]
                  </div>
                </div>

                {/* Action Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 pt-3 border-t border-[rgba(245,245,242,0.08)]">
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
                    <span>Add to Calendar (.ics)</span>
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
                          <span>Mark Done</span>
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
  );
};
