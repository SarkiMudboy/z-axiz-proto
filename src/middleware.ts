/**
 * Secret gate for the authoring studio and review surfaces (plan Phase 4).
 *
 * There is no user/role system in this phase: `/studio`, `/inbox` and their APIs
 * are protected by a single shared secret (`STUDIO_SECRET`). With no secret
 * configured the studio is closed entirely (404). Otherwise a visitor unlocks
 * once at `/studio/unlock`, which sets an httpOnly cookie the gate checks here.
 */
import { NextResponse, type NextRequest } from "next/server";

const SECRET = process.env.STUDIO_SECRET;
const COOKIE = "studio_auth";

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  // Studio closed: nothing exists until a secret is configured.
  if (!SECRET) {
    return isApi
      ? NextResponse.json({ error: { message: "Not found." } }, { status: 404 })
      : new NextResponse("Not found.", { status: 404 });
  }

  // The unlock page and its API must be reachable without a cookie.
  if (pathname === "/studio/unlock" || pathname === "/api/v1/studio/unlock") {
    return NextResponse.next();
  }

  if (request.cookies.get(COOKIE)?.value === SECRET) return NextResponse.next();

  // Locked: APIs get a flat 404 (no hints); pages bounce to the unlock screen.
  if (isApi) return NextResponse.json({ error: { message: "Not found." } }, { status: 404 });
  const url = request.nextUrl.clone();
  url.pathname = "/studio/unlock";
  url.search = `?next=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/studio/:path*", "/inbox/:path*", "/api/v1/studio/:path*", "/api/v1/review/:path*"],
};
