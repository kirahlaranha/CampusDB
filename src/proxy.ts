import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return NextResponse.next({ request });

  // Keep session changes even when we send the visitor to the login page.
  const pending: { name: string; value: string; options: CookieOptions }[] = [];
  const cacheHeaders = new Headers();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(changes, headers) {
        for (const change of changes) {
          const { name, value, options } = change;
          if (options.maxAge === 0) request.cookies.delete(name);
          else request.cookies.set(name, value);
          pending.push(change);
        }
        for (const [name, value] of Object.entries(headers)) {
          cacheHeaders.set(name, value);
        }
      },
    },
  });

  const { pathname } = request.nextUrl;
  const isProtected = /^\/(dashboard|admin)(\/|$)/.test(pathname);
  let loginUrl: URL | undefined;

  if (isProtected) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
    }
  } else {
    // Refresh or discard the cookie before the read-only navigation renders.
    // Public pages never use getSession() to authorize access.
    await supabase.auth.getSession();
  }

  const response = loginUrl ? NextResponse.redirect(loginUrl) : NextResponse.next({ request });
  for (const { name, value, options } of pending) response.cookies.set(name, value, options);
  cacheHeaders.forEach((value, name) => response.headers.set(name, value));
  return response;
}

export const config = {
  matcher: ["/portal", "/home", "/login", "/organizations/:path*", "/dashboard/:path*", "/admin/:path*"],
};
