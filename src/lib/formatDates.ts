import { BilingualText } from "@/data/storeData";

const TIME_ZONE = "Asia/Kolkata";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function dateText(date: Date, locale: "en-IN" | "hi-IN") {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "2-digit",
    month: locale === "hi-IN" ? "long" : "short",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
}

function istClock(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: TIME_ZONE,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return { hour, minute };
}

function timeText(date: Date): BilingualText {
  const { hour, minute } = istClock(date);
  const h12 = String(hour % 12 === 0 ? 12 : hour % 12).padStart(2, "0");
  const period =
    hour >= 4 && hour < 12 ? "सुबह" : hour >= 12 && hour < 16 ? "दोपहर" : hour >= 16 && hour < 20 ? "शाम" : "रात";
  return {
    en: `${h12}:${minute} ${hour < 12 ? "AM" : "PM"}`,
    hi: `${period} ${h12}:${minute} बजे`,
  };
}

/** "Saturday, 12 Dec 2026 • 09:30 AM" style labels for the last update and the one due a week later. */
export function formatStockUpdate(isoTimestamp: string): {
  lastUpdate: BilingualText;
  nextUpdate: BilingualText;
} {
  const last = new Date(isoTimestamp);
  const next = new Date(last.getTime() + WEEK_MS);
  const time = timeText(last);
  // Exactly midnight means only the date is known (the starting stock report).
  const { hour, minute } = istClock(last);
  const dateOnly = hour === 0 && minute === "00";
  return {
    lastUpdate: {
      en: dateOnly ? dateText(last, "en-IN") : `${dateText(last, "en-IN")} • ${time.en}`,
      hi: dateOnly ? dateText(last, "hi-IN") : `${dateText(last, "hi-IN")} • ${time.hi}`,
    },
    nextUpdate: { en: dateText(next, "en-IN"), hi: dateText(next, "hi-IN") },
  };
}
