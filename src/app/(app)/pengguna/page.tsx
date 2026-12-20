import { Users } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { DashboardCard } from "@/components/dashboard-card";
import { FilterTabs } from "@/components/filter-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { UserList } from "@/components/user-list";
import { toDateString } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { toUser, USER_STATUS } from "@/lib/users";

export const metadata: Metadata = { title: "Pengguna | Everwyn" };

export default function UsersPage({ searchParams }: PageProps<"/pengguna">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      {searchParams.then(({ status }) => (
        <AllUsers status={status} />
      ))}
    </Suspense>
  );
}

async function AllUsers({
  status,
}: Awaited<PageProps<"/pengguna">["searchParams"]>) {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  // shortcut: the API returns at most 1000 rows, add paging before there are more users
  const { data, error } = await supabase.rpc("list_users");
  // The database refuses everyone but the super admin.
  if (error?.code === "42501") notFound();
  if (error) throw new Error(`Gagal memuat pengguna: ${error.message}`);

  const today = toDateString(new Date());
  const users = data.map((row) => toUser(row, today));
  const selected = Object.keys(USER_STATUS).find((key) => key === status);
  const withStatus = (key: string) => users.filter((row) => row.status === key);

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-medium">Pengguna</h1>
      <DashboardCard
        title="Daftar pengguna"
        icon={Users}
        contentClassName="p-0"
      >
        <FilterTabs
          label="Status pengguna"
          items={[
            {
              label: `Semua (${users.length})`,
              href: "/pengguna",
              active: !selected,
            },
            ...Object.entries(USER_STATUS).map(([key, { label }]) => ({
              label: `${label} (${withStatus(key).length})`,
              href: `/pengguna?status=${key}`,
              active: key === selected,
            })),
          ]}
        />
        <UserList
          users={selected ? withStatus(selected) : users}
          ownId={auth.claims.sub}
        />
      </DashboardCard>
    </div>
  );
}
