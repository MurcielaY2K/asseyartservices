import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Best-effort per-instance throttle so a scraper hammering one ID cannot
 * bloat verify_hits (which would skew the Pulse gates). Keyed by
 * client+work; nothing is persisted — the page stores no personal data.
 */
const recent = new Map<string, number>();
const WINDOW_MS = 60_000;
const MAX_KEYS = 5_000;

function throttled(key: string): boolean {
  const now = Date.now();
  const last = recent.get(key);
  if (last !== undefined && now - last < WINDOW_MS) return true;
  if (recent.size >= MAX_KEYS) {
    for (const [k, t] of recent) {
      if (now - t >= WINDOW_MS) recent.delete(k);
    }
    if (recent.size >= MAX_KEYS) recent.clear();
  }
  recent.set(key, now);
  return false;
}

/** Referrer origin only — no paths, no query strings, bounded length. */
function sanitizeReferrer(raw: string | null): string | null {
  if (!raw) return null;
  try {
    return new URL(raw).origin.slice(0, 200);
  } catch {
    return null;
  }
}

export interface VerifyContext {
  client: string;
  referrer: string | null;
}

/**
 * Read the request context during render — request APIs like headers()
 * are not available inside after() callbacks, so capture first, log later.
 */
export async function captureVerifyContext(): Promise<VerifyContext> {
  try {
    const headerList = await headers();
    return {
      client:
        headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown",
      referrer: sanitizeReferrer(headerList.get("referer")),
    };
  } catch {
    return { client: "unknown", referrer: null };
  }
}

export async function logVerifyHit(
  workId: string | null,
  ctx: VerifyContext,
): Promise<void> {
  try {
    if (throttled(`${ctx.client}:${workId ?? "-"}`)) return;
    const admin = createAdminClient();
    // Service-role insert; no cookies, no personal data stored.
    await admin.from("verify_hits").insert({
      work_id: workId,
      referrer: ctx.referrer,
    });
  } catch {
    // Verification must render even if analytics fail.
  }
}
