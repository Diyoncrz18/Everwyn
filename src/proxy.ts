import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { cookieOptions } from "@/lib/supabase/cookie-options";
import { devLogin } from "@/lib/supabase/dev-login";

/** Open to everyone, signed in or not. */
const PUBLIC_PAGES = ["/auth/callback", "/privasi"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Must run right after creating the client: this call refreshes an expired session.
  const { data } = await supabase.auth.getClaims();
  let signedIn = Boolean(data);
  if (!signedIn && devLogin) {
    const { error } = await supabase.auth.signInWithPassword(devLogin);
    if (error) console.error("Login otomatis gagal:", error.message);
    signedIn = !error;
  }
  const { pathname } = request.nextUrl;
  const onLoginPage = pathname === "/login";

  if (PUBLIC_PAGES.includes(pathname) || signedIn !== onLoginPage)
    return response;

  const redirect = NextResponse.redirect(
    new URL(onLoginPage ? "/" : "/login", request.url),
  );
  // Keep refreshed session cookies, otherwise the user is logged out at random.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
