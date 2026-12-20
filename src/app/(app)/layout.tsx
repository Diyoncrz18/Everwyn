import { cacheLife } from "next/cache";
import { Suspense } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "@/components/user-menu";
import { displayName } from "@/lib/profile";
import { devLogin } from "@/lib/supabase/dev-login";
import { createClient } from "@/lib/supabase/server";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 border print:m-0 print:rounded-none print:border-0 print:shadow-none">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between rounded-t-xl border-b bg-background px-2 print:hidden">
          <SidebarTrigger />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
              <AccountMenu />
            </Suspense>
          </div>
        </header>
        <div className="mx-auto w-full max-w-7xl p-4 print:max-w-none print:p-0">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

async function AccountMenu() {
  "use cache: private";
  cacheLife("pengguna");

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  // Any error counts as no, so the other pages never depend on this.
  const { data: isSuperAdmin } = await supabase.rpc("is_super_admin");

  const { email = "", user_metadata } = data.claims;
  return (
    <UserMenu
      name={displayName(user_metadata, email)}
      email={email}
      isSuperAdmin={isSuperAdmin === true}
      // Auto-login would sign the user straight back in.
      canSignOut={!devLogin}
    />
  );
}
