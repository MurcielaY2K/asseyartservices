import { BRAND } from "@/lib/brand.config";
import type { CertificatePayload } from "@/lib/db/types";

/**
 * Certificate IDs are content-derived: the ID is a fingerprint of the facts
 * on the certificate. Same facts → same ID; change any fact → different ID.
 *
 * Canonicalization rules (any change here changes every ID — never touch
 * after launch):
 *   1. Exactly these keys, nothing else:
 *      artist, date_of_issue, dimensions_cm, edition, medium, title, year
 *   2. Keys sorted alphabetically.
 *   3. All strings trimmed of leading/trailing whitespace.
 *   4. dimensions_cm is the normalized string "H × W" or "H × W × D",
 *      each value in centimetres at exactly one decimal (see
 *      normalizeDimensionsCm below).
 *   5. year is a JSON number; everything else a JSON string.
 *   6. Serialized as compact JSON (no whitespace), UTF-8.
 *
 * id = PREFIX + "-" + first 16 hex chars of SHA-256(payload),
 *      uppercase, grouped in 4s. Example: AY-3F0A-9C21-B7E4-52D9
 */

const PAYLOAD_KEYS = [
  "artist",
  "date_of_issue",
  "dimensions_cm",
  "edition",
  "medium",
  "title",
  "year",
] as const;

export function canonicalPayload(payload: CertificatePayload): string {
  const entries = PAYLOAD_KEYS.map((key) => {
    const raw = payload[key];
    const value = typeof raw === "string" ? raw.trim() : raw;
    return `${JSON.stringify(key)}:${JSON.stringify(value)}`;
  });
  return `{${entries.join(",")}}`;
}

export async function computeCertificateId(
  payload: CertificatePayload,
): Promise<string> {
  const canonical = canonicalPayload(payload);
  const bytes = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(digest).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  const groups = hex.match(/.{4}/g);
  if (!groups) {
    throw new Error("SHA-256 digest produced no bytes");
  }
  return `${BRAND.idPrefix}-${groups.join("-")}`;
}

const CM_PER_INCH = 2.54;

/**
 * Normalize user-entered dimensions to the canonical centimetre string.
 * Values are height × width (× depth), converted to cm if entered in
 * inches, each rounded to exactly one decimal.
 */
export function normalizeDimensionsCm(
  values: number[],
  unit: "cm" | "in",
): string {
  return values
    .map((v) => (unit === "in" ? v * CM_PER_INCH : v))
    .map((v) => v.toFixed(1))
    .join(" × ");
}

/** The display form in inches, derived from the same entered values. */
export function dimensionsInInches(
  values: number[],
  unit: "cm" | "in",
): string {
  return values
    .map((v) => (unit === "cm" ? v / CM_PER_INCH : v))
    .map((v) => v.toFixed(1))
    .join(" × ");
}

const ID_PATTERN = new RegExp(
  `^${BRAND.idPrefix}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$`,
);

export function isValidIdFormat(id: string): boolean {
  return ID_PATTERN.test(id);
}

/** Uppercases and re-inserts separators so "ay3f0a…" verifies too. */
export function normalizeIdInput(input: string): string {
  const bare = input.trim().toUpperCase().replace(/[\s-]+/g, "");
  const prefix = BRAND.idPrefix.toUpperCase();
  if (!bare.startsWith(prefix)) {
    return input.trim().toUpperCase();
  }
  const rest = bare.slice(prefix.length);
  const groups = rest.match(/.{1,4}/g);
  return groups ? `${prefix}-${groups.join("-")}` : bare;
}

export function idExpectedPattern(): string {
  return `${BRAND.idPrefix}-XXXX-XXXX-XXXX-XXXX`;
}
