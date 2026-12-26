// Password gate for Velora Icons (/icons). Works in the edge middleware and in route handlers.
// ICONS_HASH = SHA-256 hex of "velora-icons:" + password. The password itself is never stored here.
export const ICONS_HASH = "61917cf92e948a3210a1218f7283592aab994ece5254ceb298217f0c78113e4a"
export const ICONS_COOKIE = "velora_icons"

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

export async function checkIconsPassword(pw: string | undefined | null) {
  if (!pw || pw.length > 200) return false
  const h = await sha256("velora-icons:" + pw.trim().toLowerCase())
  // compare without an early exit
  let diff = h.length ^ ICONS_HASH.length
  for (let i = 0; i < Math.min(h.length, ICONS_HASH.length); i++) diff |= h.charCodeAt(i) ^ ICONS_HASH.charCodeAt(i)
  return diff === 0
}
