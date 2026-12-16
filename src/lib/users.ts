import type { Database } from "./database.types.ts";
import { formatDay, toDateString } from "./format.ts";
import { displayName } from "./profile.ts";
import { BAD, GOOD } from "./project-status.ts";

type Row = Database["public"]["Functions"]["list_users"]["Returns"][number];
/** The generated type leaves out that these can be empty. */
type Optional = "display_name" | "full_name" | "last_sign_in_at";
type UserRow = Omit<Row, Optional> & { [key in Optional]: string | null };

export type User = Pick<Row, "id" | "email" | "providers" | "status"> & {
  name: string;
  /** The days, ready to show. */
  joined: string;
  lastSignIn: string;
};

export const USER_STATUS: Record<string, { label: string; className: string }> =
  {
    active: { label: "Aktif", className: GOOD },
    unconfirmed: {
      label: "Belum konfirmasi",
      className: "bg-muted text-foreground",
    },
    blocked: { label: "Diblokir", className: BAD },
  };

export function toUser(row: UserRow, today: string): User {
  const { id, email, providers, status, created_at, last_sign_in_at } = row;
  const dayOf = (time: string) => toDateString(new Date(time));
  const show = (day: string) => formatDay(day, { dateStyle: "medium" });
  const lastDay = last_sign_in_at && dayOf(last_sign_in_at);
  return {
    id,
    email,
    name: displayName(row, email),
    providers,
    status,
    joined: show(dayOf(created_at)),
    lastSignIn: !lastDay
      ? "Belum pernah"
      : lastDay === today
        ? "Hari ini"
        : show(lastDay),
  };
}

/** Shown to people who try to sign in to a blocked account. */
export const BLOCKED = "Akun ini diblokir. Hubungi pengelola situs.";

export const matchesUser = (
  { name, email }: Pick<User, "name" | "email">,
  search: string,
) => `${name}\n${email}`.toLowerCase().includes(search.trim().toLowerCase());
