import type { ChatSession, DeadlineItem } from "./types";

export function formatIstHudClock(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return `${get("day")} ${get("month")} ${get("year")} // ${get("hour")}:${get("minute")} IST`;
}

export function formatIstShortDateTime(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatIstTimestamp(isoStr: string): string {
  if (!isoStr) return "";
  try {
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return "";
    return formatIstShortDateTime(dt);
  } catch {
    return "";
  }
}

export function getIstTodayIso(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function diffDaysFromIstToday(dueDateIso: string): number {
  const todayIso = getIstTodayIso();
  const [ty, tm, td] = todayIso.split("-").map(Number);
  const [dy, dm, dd] = dueDateIso.split("-").map(Number);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const dueUtc = Date.UTC(dy, dm - 1, dd);
  return Math.round((dueUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function formatReadableDate(isoDate: string): string {
  try {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      weekday: "short",
      month: "short",
      day: "2-digit",
      year: "numeric",
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function buildIcsFile(deadline: DeadlineItem): string {
  const [year, month, day] = deadline.due_date.split("-").map(Number);
  const timeParts = (deadline.due_time || "09:00").split(":").map(Number);
  const hh = Number.isFinite(timeParts[0]) ? timeParts[0] : 9;
  const mm = Number.isFinite(timeParts[1]) ? timeParts[1] : 0;

  const pad = (n: number) => String(n).padStart(2, "0");
  const startDt = new Date(Date.UTC(year, month - 1, day, hh, mm, 0));
  const endDt = new Date(startDt.getTime() + 60 * 60 * 1000);

  const fmtLocal = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;

  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;

  const safeTitle = deadline.title.replace(/\n/g, " ").replace(/,/g, "\\,");
  const descParts = [deadline.subject, deadline.notes].filter(Boolean);
  const safeDesc = descParts
    .join(" - ")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BIET Campus Helpdesk//EN",
    "BEGIN:VEVENT",
    `UID:deadline-${deadline.id}@campus-helpdesk`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${fmtLocal(startDt)}`,
    `DTEND:${fmtLocal(endDt)}`,
    `SUMMARY:${safeTitle}`,
    `DESCRIPTION:${safeDesc}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    `DESCRIPTION:Reminder: ${safeTitle}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function formatChatLog(chat: ChatSession): string {
  const lines = [
    "Campus Helpdesk & Study Agent — Chat Log",
    `Topic: ${chat.title}`,
    `Started: ${chat.created_at}`,
    "=".repeat(45),
    "",
  ];
  for (const m of chat.messages) {
    const speaker = m.role === "user" ? "You" : "Campus Agent";
    lines.push(`[${speaker}]\n${m.content}\n`);
  }
  return lines.join("\n");
}

export function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
