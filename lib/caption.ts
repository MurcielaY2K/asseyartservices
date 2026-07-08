import { publicDomain } from "@/lib/brand.config";
import type { Work } from "@/lib/db/types";

/** The caption block, in the house voice. No hashtags baked in. */
export function captionFor(work: Work): string {
  const p = work.payload;
  return [
    `${p.title} (${p.year})`,
    `${p.medium}, ${p.dimensions_cm} cm. Edition ${p.edition}.`,
    `Certified and registered. Anyone can verify this work:`,
    `${publicDomain()}/v/${work.id} · ${work.id}`,
  ].join("\n");
}

/** The bare verification URL, formatted for link-in-bio use. */
export function bioLinkFor(work: Work): string {
  return `https://${publicDomain()}/v/${work.id}`;
}
