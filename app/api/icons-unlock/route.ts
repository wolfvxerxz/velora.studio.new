import { NextRequest, NextResponse } from "next/server"
import { ICONS_COOKIE, checkIconsPassword } from "@/lib/icons-gate"

// The /icons password form posts here. Right password: remember it for 30 days and open the tester.
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null)
  const pw = String(form?.get("password") ?? "").trim().toLowerCase()
  const ok = await checkIconsPassword(pw)
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600)) // slow down guessing
    return NextResponse.redirect(new URL("/icons?wrong=1", req.url), 303)
  }
  const res = NextResponse.redirect(new URL("/icons", req.url), 303)
  res.cookies.set(ICONS_COOKIE, pw, { httpOnly: true, secure: req.nextUrl.protocol === "https:", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 })
  return res
}
