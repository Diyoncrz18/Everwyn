/** Shifts a YYYY-MM-DD date by whole days. */
export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** Shifts a YYYY-MM month by whole months. */
export function addMonths(month: string, count: number) {
  const date = new Date(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}
