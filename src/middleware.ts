import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose/jwt/verify";
import { getSessionSecret, SESSION_COOKIE_NAME } from "./lib/session-constants";

const PUBLIC_PATHS = ["/login", "/register", "/forgot-password", "/reset-password"];

async function getSessionRole(
  request: NextRequest
): Promise<{ authenticated: boolean; role: string | null }> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return { authenticated: false, role: null };
  try {
    const { payload } = await jwtVerify(token, getSessionSecret(), {
      algorithms: ["HS256"],
    });
    return {
      authenticated: true,
      role: typeof payload.role === "string" ? payload.role : "USER",
    };
  } catch {
    return { authenticated: false, role: null };
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow API health endpoint, PWA assets, Next internals, and static files
  if (
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/api/cron/") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/_vercel/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/favicon.ico" ||
    pathname === "/manifest.json" ||
    pathname === "/sw.js" ||
    pathname === "/offline" ||
    /\.(svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const isPublicAuthPage = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const { authenticated, role } = await getSessionRole(request);

  if (pathname.startsWith("/api/")) {
    if (!authenticated) {
      return NextResponse.json(
        { error: "অননুমোদিত অ্যাক্সেস। অনুগ্রহ করে লগইন করুন।" },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  if (isPublicAuthPage) {
    if (authenticated) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (!authenticated) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (
    (pathname === "/admin" || pathname.startsWith("/admin/")) &&
    role !== "ADMIN"
  ) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
