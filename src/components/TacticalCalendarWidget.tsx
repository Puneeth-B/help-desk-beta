import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import type { DeadlineItem } from "../types";
import { formatReadableDate, getIstTodayIso } from "../utils";

interface TacticalCalendarWidgetProps {
  deadlines: DeadlineItem[];
  selectedDate: string | null;
  onSelectDate: (isoDate: string | null) => void;
  onAddForDate: (isoDate: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  return `${year}-${String(monthZeroBased + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export const TacticalCalendarWidget: React.FC<TacticalCalendarWidgetProps> = ({
  deadlines,
  selectedDate,
  onSelectDate,
  onAddForDate,
}) => {
  const todayIso = getIstTodayIso();
  const [todayYear, todayMonth] = todayIso.split("-").map(Number);

  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth - 1);

  const deadlinesByDate = useMemo(() => {
    const map = new Map<string, DeadlineItem[]>();
    for (const d of deadlines) {
      const list = map.get(d.due_date) || [];
      list.push(d);
      map.set(d.due_date, list);
    }
    return map;
  }, [deadlines]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const prevMonthDays = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

    const cells: {
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }[] = [];

    const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      cells.push({
        iso: toIsoDate(prevYear, prevMonth, d),
        day: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: toIsoDate(viewYear, viewMonth, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
    let nextDay = 1;
    while (cells.length < 42) {
      cells.push({
        iso: toIsoDate(nextYear, nextMonth, nextDay),
        day: nextDay,
        inCurrentMonth: false,
      });
      nextDay++;
    }

    return cells;
  }, [viewYear, viewMonth]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const monthDeadlines = useMemo(
    () => deadlines.filter((d) => d.due_date.startsWith(monthPrefix)),
    [deadlines, monthPrefix]
  );
  const monthActive = monthDeadlines.filter((d) => !d.completed).length;
  const monthOverdue = monthDeadlines.filter(
    (d) => !d.completed && d.due_date < todayIso
  ).length;

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(todayYear);
    setViewMonth(todayMonth - 1);
    onSelectDate(todayIso);
  };

  const handleCellClick = (iso: string, inCurrentMonth: boolean) => {
    if (!inCurrentMonth) {
      const [y, m] = iso.split("-").map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
    }
    onSelectDate(selectedDate === iso ? null : iso);
  };

  const selectedDayItems = selectedDate ? deadlinesByDate.get(selectedDate) || [] : [];

  return (
    <section className="sleek-panel overflow-hidden">
      {/* Calendar Header */}
      <div className="px-4 py-3.5 border-b border-[var(--hairline-subtle)] flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-[var(--ink-primary)] m-0 leading-none">
          {MONTHS[viewMonth]} <span className="text-[var(--ink-muted)] font-normal tabular-data">{viewYear}</span>
        </h2>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={goPrevMonth}
            className="w-7 h-7 rounded-lg flex items-center justify-center border border-[var(--hairline-default)] bg-[var(--surface-inset)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--hairline-strong)] transition-colors cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft size={14} />
          </button>

          <button
            type="button"
            onClick={goToday}
            className="h-7 px-2.5 rounded-lg text-xs font-medium border border-[var(--hairline-default)] bg-[var(--surface-inset)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--hairline-strong)] transition-colors cursor-pointer"
          >
            Today
          </button>

          <button
            type="button"
            onClick={goNextMonth}
            className="w-7 h-7 rounded-lg flex items-center justify-center border border-[var(--hairline-default)] bg-[var(--surface-inset)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--hairline-strong)] transition-colors cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 px-2 pt-2.5 pb-1">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-1 text-center text-[0.7rem] font-medium text-[var(--ink-muted)]"
          >
            {day}
          </div>
        ))}
      </div>

      {/* 6x7 Smooth Date Grid */}
      <div className="grid grid-cols-7 gap-1 px-2 pb-3">
        {calendarCells.map((cell) => {
          const items = deadlinesByDate.get(cell.iso) || [];
          const isToday = cell.iso === todayIso;
          const isSelected = cell.iso === selectedDate;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => handleCellClick(cell.iso, cell.inCurrentMonth)}
              className={`relative h-10 rounded-lg p-1 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors duration-150 select-none ${
                isSelected
                  ? "bg-[var(--accent-hazard)] text-[var(--ink-on-accent)] font-semibold"
                  : isToday
                    ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)] ring-1 ring-inset ring-[var(--accent-signal)]/70 font-semibold"
                    : cell.inCurrentMonth
                      ? "bg-transparent text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]"
                      : "bg-transparent text-[var(--ink-muted)]/40 hover:bg-[var(--surface-elevated)]/50"
              }`}
              title={
                items.length > 0
                  ? `${formatReadableDate(cell.iso)} — ${items.length} deadline(s)`
                  : formatReadableDate(cell.iso)
              }
            >
              <span className="font-mono text-xs leading-none tabular-data">
                {cell.day}
              </span>

              {/* Subtle Status Dots */}
              <div className="flex items-center justify-center gap-0.5 h-1">
                {items.slice(0, 3).map((item) => {
                  let dotColor = "var(--accent-acid)";
                  if (isSelected) {
                    dotColor = "var(--ink-on-accent)";
                  } else if (item.completed) {
                    dotColor = "var(--ink-muted)";
                  } else if (item.due_date < todayIso) {
                    dotColor = "var(--accent-danger)";
                  } else if (item.due_date === todayIso) {
                    dotColor = "var(--accent-alert)";
                  }
                  return (
                    <span
                      key={item.id}
                      className="w-1 h-1 rounded-full block"
                      style={{ backgroundColor: dotColor }}
                    />
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Date Action Strip */}
      <div className="px-4 py-3 border-t border-[var(--hairline-subtle)] bg-[var(--surface-inset)]/60 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[0.68rem] text-[var(--ink-muted)]">
            {selectedDate ? "Selected date" : "Filter by date"}
          </div>
          <div className="text-xs font-medium text-[var(--ink-primary)] truncate tabular-data">
            {selectedDate
              ? `${formatReadableDate(selectedDate)} · ${selectedDayItems.length} ${selectedDayItems.length === 1 ? "item" : "items"}`
              : "Click any day to filter or schedule"}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedDate && (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              className="h-7 px-2 rounded-lg border border-[var(--hairline-default)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:border-[var(--hairline-strong)] text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
              title="Clear date filter"
            >
              <X size={12} />
              <span>All</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onAddForDate(selectedDate || todayIso)}
            className="btn-tactical btn-tactical-primary h-7 px-2.5 text-xs"
          >
            <Plus size={12} />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Quiet Monthly Summary Footer */}
      <div className="px-4 py-2.5 border-t border-[var(--hairline-subtle)] flex items-center justify-between text-xs text-[var(--ink-muted)] tabular-data">
        <span>
          Month <strong className="text-[var(--ink-primary)] font-medium">{monthDeadlines.length}</strong>
        </span>
        <span>
          Active <strong className="text-[var(--accent-acid)] font-medium">{monthActive}</strong>
        </span>
        <span>
          Overdue{" "}
          <strong
            className={
              monthOverdue > 0
                ? "text-[var(--accent-danger)] font-medium"
                : "text-[var(--ink-muted)] font-medium"
            }
          >
            {monthOverdue}
          </strong>
        </span>
      </div>
    </section>
  );
};
