import { Suspense } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { devLogin } from "@/lib/supabase/dev-login";
import { createClient } from "@/lib/supabase/server";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <SidebarProvider>
      <AppSidebar
        user={
          !devLogin && (
            <Suspense>
              <UserEmail />
            </Suspense>
          )
        }
      />
      <SidebarInset className="min-w-0 border">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between rounded-t-xl border-b bg-background px-2">
          <SidebarTrigger />
          <ThemeToggle />
        </header>
        <div className="mx-auto w-full max-w-7xl p-4">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

async function UserEmail() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.email;
}
