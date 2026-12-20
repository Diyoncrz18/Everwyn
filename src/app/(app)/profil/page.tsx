import { KeyRound } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CARD, DashboardCard } from "@/components/dashboard-card";
import { NameForm, PasswordForm } from "@/components/profile-forms";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { formatDay, toDateString } from "@/lib/format";
import { displayName } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Profil | Everwyn" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full max-w-2xl" />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  const { email = "", user_metadata, created_at, identities } = data.user;
  const name = displayName(user_metadata, email);
  // People who only ever used Google have no password to change.
  const hasPassword = identities?.some(({ provider }) => provider === "email");
  const joined = formatDay(toDateString(new Date(created_at)), {
    dateStyle: "long",
  });

  return (
    <div className="grid max-w-2xl gap-4">
      <h1 className="text-xl font-medium">Profil</h1>
      <Card className={cn(CARD, "gap-6 p-6")}>
        <div className="flex items-center gap-4">
          <UserAvatar name={name} className="size-16 text-xl" />
          <div className="min-w-0 text-muted-foreground">
            <p className="truncate text-base font-medium text-foreground">
              {name}
            </p>
            <p className="truncate">{email}</p>
            <p>Bergabung {joined}</p>
          </div>
        </div>
        <NameForm
          name={user_metadata.display_name ?? user_metadata.full_name ?? ""}
        />
      </Card>
      {hasPassword && (
        <DashboardCard
          title="Ganti password"
          icon={KeyRound}
          contentClassName="p-6"
        >
          <PasswordForm />
        </DashboardCard>
      )}
    </div>
  );
}
