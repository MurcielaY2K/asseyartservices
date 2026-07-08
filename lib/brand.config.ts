export const BRAND = {
  name: "ASSAY",
  idPrefix: "AY",
  domain: "assay.example", // swap at deploy
  tagline: "Proof, from the first work.",
  colors: {
    paper: "#FAFAF6",
    ink: "#141412",
    vermilion: "#E34234",
    buff: "#EFEAE0",
    graphite: "#6E6B66",
    hairline: "#E4E1DA",
  },
} as const;

export type BrandColor = keyof typeof BRAND.colors;

/**
 * The public origin for verification links. Reads NEXT_PUBLIC_DOMAIN at
 * runtime so a deploy can point at a real domain without a code change;
 * falls back to the brand config domain.
 */
export function publicDomain(): string {
  return process.env.NEXT_PUBLIC_DOMAIN ?? BRAND.domain;
}

export function verifyUrl(id: string): string {
  return `https://${publicDomain()}/v/${id}`;
}
