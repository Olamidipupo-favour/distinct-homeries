import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type Role = "owner" | "manager" | "cashier" | "kitchen" | "customer";

const routeRoles: Array<{ pattern: RegExp; roles: Role[] | "public" }> = [
  { pattern: /^\/$/, roles: "public" },
  { pattern: /^\/login$/, roles: "public" },
  { pattern: /^\/signup$/, roles: "public" },
  { pattern: /^\/auth(\/.*)?$/, roles: "public" },
  { pattern: /^\/qr(\/.*)?$/, roles: "public" },
  { pattern: /^\/api\/orders\/place$/, roles: "public" },
  { pattern: /^\/api\/orders\/track$/, roles: "public" },
  { pattern: /^\/api\/orders\/cancel$/, roles: "public" },
  { pattern: /^\/api\/flutterwave$/, roles: "public" },
  { pattern: /^\/design(\/.*)?$/, roles: "public" },
  { pattern: /^\/dashboard(\/.*)?$/, roles: ["owner", "manager", "cashier", "kitchen", "customer"] },
  { pattern: /^\/admin(\/.*)?$/, roles: ["owner", "manager"] },
  { pattern: /^\/kitchen(\/.*)?$/, roles: ["owner", "manager", "kitchen"] },
  { pattern: /^\/pos(\/.*)?$/, roles: ["owner", "manager", "cashier", "kitchen"] },
  { pattern: /^\/inventory(\/.*)?$/, roles: ["owner", "manager"] },
  { pattern: /^\/orders(\/.*)?$/, roles: "public" },
  { pattern: /^\/receipt(\/.*)?$/, roles: "public" },
];

function allowedRoles(pathname: string): Role[] | "public" | null {
  for (const r of routeRoles) if (r.pattern.test(pathname)) return r.roles;
  return null; // unspecified route: require auth by default
}

function homeForRole(role: Role): string {
  switch (role) {
    case "owner":
    case "manager":
    case "cashier":
      return "/dashboard";
    case "kitchen":
      return "/kitchen";
    case "customer":
      return "/dashboard";
  }
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const allowed = allowedRoles(pathname);

  if (allowed === "public") return response;

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  const role = (profile?.role as Role | undefined) ?? "customer";

  if (allowed === null) return response; // unknown route, authed is enough
  if (!allowed.includes(role)) {
    const url = request.nextUrl.clone();
    url.pathname = homeForRole(role);
    url.searchParams.delete("next");
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|workbox-.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
