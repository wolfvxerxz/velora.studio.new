import { NextRequest, NextResponse } from "next/server"

// Velora Icons (/icons) is password protected for the giveaway.
// Only the tester's own files are locked; the site's other /icons assets (client logos, svgs) stay public.
// The cookie holds the password; it is checked against this SHA-256 of "velora-icons:<password>".
// To change the password, replace ICONS_HASH (see lib/icons-gate.ts).
import { ICONS_COOKIE, checkIconsPassword } from "./lib/icons-gate"

const LOCKED = /^\/icons(\/?|\/index\.html|\/app\.js|\/icons\.js|\/style\.css|\/s\/.*)$/

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (!LOCKED.test(pathname)) return NextResponse.next()
  if (await checkIconsPassword(req.cookies.get(ICONS_COOKIE)?.value)) return NextResponse.next()
  // the page itself shows the password form; the icon data and scripts answer 401
  if (pathname === "/icons" || pathname === "/icons/" || pathname === "/icons/index.html") {
    return NextResponse.rewrite(new URL("/icons-gate.html", req.url), { headers: { "Cache-Control": "no-store" } })
  }
  return new NextResponse("Locked", { status: 401, headers: { "Cache-Control": "no-store" } })
}

export const config = { matcher: ["/icons", "/icons/:path*"] }
