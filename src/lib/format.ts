export const TIME_ZONE = process.env.APP_TIME_ZONE || "Asia/Jakarta";

const rupiahFormat = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
export const formatRupiah = (value: number) => rupiahFormat.format(value);

/** YYYY-MM-DD in the app's time zone. */
export const toDateString = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);

/** The start of a YYYY-MM-DD day in the app's time zone, for the database. */
export const midnight = (day: string) => `${day} 00:00 ${TIME_ZONE}`;

/** Formats a YYYY-MM-DD calendar date, which has no time zone. */
export const formatDay = (
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) =>
  new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "UTC" }).format(
    new Date(date),
  );

export const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

export function greeting(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TIME_ZONE,
      hour: "2-digit",
    }).format(now),
  );
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}

/** "Hari ini", "Besok", "Dalam 4 hari", from two YYYY-MM-DD dates. */
export function formatRelativeDay(date: string, today: string) {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  const label = new Intl.RelativeTimeFormat("id-ID", {
    numeric: "auto",
  }).format(days, "day");
  return label[0].toUpperCase() + label.slice(1);
}

/** Splits a timestamp into YYYY-MM-DD and HH:MM in the app's time zone. */
export function toLocal(value: string) {
  const [date, time] = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIME_ZONE,
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(new Date(value))
    .split(" ");
  return { date, time };
}

/** "09.00-10.30", from two HH:MM times. */
export const formatTimes = (start: string, end: string) =>
  `${start}-${end}`.replaceAll(":", ".");
