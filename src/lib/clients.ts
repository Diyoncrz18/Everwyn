import type { Tables } from "./database.types.ts";

export type Client = Pick<
  Tables<"clients">,
  "id" | "name" | "company" | "email" | "phone" | "notes"
>;

export type ClientOption = Pick<Tables<"clients">, "id" | "name">;

/** Same rule as the database's check on clients.email. */
export const isEmail = (value: string) =>
  value.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

/** Same rule as the database's check on clients.phone. */
export const isPhone = (value: string) =>
  value.length <= 30 &&
  /^\+?[0-9 ()-]+$/.test(value) &&
  /^\d{6,15}$/.test(value.replace(/\D/g, ""));

/** "+62 812-0000-1111" becomes "tel:+6281200001111". */
export const telHref = (phone: string) =>
  `tel:${phone.replace(/[^0-9+]/g, "")}`;

export type ClientStats = { projects: number; active: number; income: number };

/** Income comes from the projects' transactions; spending is left out. */
export function clientStats(
  projects: { id: string; client_id: string | null; status: string }[],
  totals: { project_id: string | null; income: number | null }[],
) {
  const income = new Map(totals.map((row) => [row.project_id, row.income]));
  const stats = new Map<string, ClientStats>();
  for (const project of projects) {
    if (!project.client_id) continue;
    const row = stats.get(project.client_id) ?? {
      projects: 0,
      active: 0,
      income: 0,
    };
    row.projects += 1;
    if (project.status === "active") row.active += 1;
    row.income += income.get(project.id) ?? 0;
    stats.set(project.client_id, row);
  }
  return stats;
}

export function clientSummary(
  clients: Client[],
  stats: Map<string, ClientStats>,
) {
  const summary = {
    clients: clients.length,
    withProjects: 0,
    active: 0,
    projects: 0,
    income: 0,
  };
  for (const client of clients) {
    const row = stats.get(client.id);
    if (!row) continue;
    summary.withProjects += 1;
    summary.active += row.active;
    summary.projects += row.projects;
    summary.income += row.income;
  }
  return summary;
}
