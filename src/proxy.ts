import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const BLOG_HOST = "blogs.punjabskillup.in";
const MAIN_SITE_ORIGIN = "https://punjabskillup.in";
const MAIN_SITE_PATHS = [
  "/about",
  "/account",
  "/auth",
  "/certificates",
  "/contact",
  "/courses",
  "/dashboard",
  "/explore",
  "/free-lectures",
  "/how-it-works",
  "/instructor",
  "/manage",
  "/notes",
  "/privacy",
  "/teach",
  "/terms",
  "/topics",
  "/user-info",
  "/verify",
  "/api",
];

function secureManageResponse(response: NextResponse, isManagePath: boolean) {
  if (isManagePath) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

function belongsToMainSite(pathname: string) {
  return MAIN_SITE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function routeBlogSubdomain(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/robots.txt") {
    return new NextResponse(
      `User-agent: *\nAllow: /\nSitemap: https://${BLOG_HOST}/sitemap.xml\n`,
      { headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }
  if (pathname === "/sitemap.xml") {
    return NextResponse.next();
  }
  if (pathname === "/") {
    return NextResponse.rewrite(new URL("/blog", request.url));
  }
  if (pathname === "/blog" || pathname.startsWith("/blog/")) {
    const cleanPath = pathname === "/blog" ? "/" : pathname.slice("/blog".length);
    return NextResponse.redirect(new URL(`${cleanPath}${search}`, request.url), 308);
  }
  if (pathname.startsWith("/_next/") || pathname === "/opengraph-image") {
    return NextResponse.next();
  }
  if (belongsToMainSite(pathname)) {
    return NextResponse.redirect(new URL(`${pathname}${search}`, MAIN_SITE_ORIGIN), 308);
  }
  if (/^\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.test(pathname)) {
    const slugPath = pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
    return NextResponse.rewrite(new URL(`/blog${slugPath}${search}`, request.url));
  }
  return NextResponse.redirect(new URL(`${pathname}${search}`, MAIN_SITE_ORIGIN), 308);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isManagePath = pathname === "/manage" || pathname.startsWith("/manage/");
  const isPublishedNoteSharePath =
    /^\/notes\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(pathname);
  const requestHost = request.headers.get("host")?.split(":")[0].toLowerCase();

  if (requestHost === BLOG_HOST) return routeBlogSubdomain(request);

  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (configuredSiteUrl) {
    const canonicalSite = new URL(configuredSiteUrl);
    const isPlaceholder = canonicalSite.hostname === "your-domain";
    const isLocal = ["localhost", "127.0.0.1"].includes(canonicalSite.hostname);
    const isLocalRequest = ["localhost", "127.0.0.1", "[::1]"].includes(request.nextUrl.hostname);

    if (!isPlaceholder && !isLocal && !isLocalRequest && requestHost !== BLOG_HOST) {
      canonicalSite.protocol = "https:";
      if (requestHost !== canonicalSite.host) {
        const canonicalUrl = new URL(
          `${request.nextUrl.pathname}${request.nextUrl.search}`,
          canonicalSite.origin,
        );
        return secureManageResponse(NextResponse.redirect(canonicalUrl, 301), isManagePath);
      }
    }
  }

  const isProtectedPath =
    !isPublishedNoteSharePath &&
    (isManagePath ||
      pathname === "/notes" ||
      pathname.startsWith("/notes/") ||
      pathname === "/dashboard" ||
      pathname.startsWith("/dashboard/") ||
      pathname === "/instructor" ||
      pathname.startsWith("/instructor/") ||
      pathname === "/user-info" ||
      pathname.startsWith("/user-info/"));
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    if (!isProtectedPath) return secureManageResponse(NextResponse.next(), isManagePath);
    if (isManagePath) {
      return secureManageResponse(new NextResponse("Not Found", { status: 404 }), isManagePath);
    }
    const setupUrl = new URL("/", request.url);
    setupUrl.searchParams.set("auth", "configuration-required");
    return secureManageResponse(NextResponse.redirect(setupUrl), isManagePath);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user && isManagePath) {
    return secureManageResponse(new NextResponse("Not Found", { status: 404 }), isManagePath);
  }
  if (!user && isProtectedPath) {
    return secureManageResponse(NextResponse.redirect(new URL("/", request.url)), isManagePath);
  }
  if (user && pathname === "/") {
    return secureManageResponse(NextResponse.redirect(new URL("/dashboard", request.url)), isManagePath);
  }
  return secureManageResponse(response, isManagePath);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
