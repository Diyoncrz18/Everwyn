import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/** Where Supabase sends people back after they signed in with Google. */
export async function GET(request: NextRequest) {
  // Missing when they pressed cancel on Google's page.
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect("/");
    console.error("Login Google gagal:", error.message);
  }
  redirect("/login?gagal=google");
}
