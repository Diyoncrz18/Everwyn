"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { BLOCKED } from "@/lib/users";

export type AuthState = { message: string; email: string };

export async function authenticate(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const supabase = await createClient();

  if (formData.get("intent") === "google") {
    if (await googleIsOff())
      return {
        message:
          "Login Google belum diaktifkan. Masuk dengan email dan password.",
        email,
      };
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${(await headers()).get("origin")}/auth/callback`,
      },
    });
    if (error) return { message: error.message, email };
    redirect(data.url);
  }

  if (formData.get("intent") === "signup") {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { message: error.message, email };
    if (!data.session) {
      return { message: "Cek email Anda untuk konfirmasi, lalu masuk.", email };
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return {
        message:
          error.code === "invalid_credentials"
            ? "Email atau password salah."
            : error.code === "user_banned"
              ? BLOCKED
              : error.message,
        email,
      };
    }
  }

  // Pages of the account used before in this tab stay in the browser cache otherwise.
  revalidatePath("/", "layout");
  redirect("/");
}

/** Asked first, because Supabase itself would answer with a page of JSON. */
async function googleIsOff() {
  const settings = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
    { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! } },
  )
    .then((response) => response.json())
    .catch(() => null);
  return settings?.external?.google === false;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/login");
}
