import { describe, expect, it } from "vitest";
import type { CertificatePayload } from "@/lib/db/types";
import {
  canonicalPayload,
  computeCertificateId,
  dimensionsInInches,
  isValidIdFormat,
  normalizeDimensionsCm,
  normalizeIdInput,
} from "./certificate-id";

const base: CertificatePayload = {
  artist: "Mara Voss",
  title: "Standing Water",
  year: 2025,
  medium: "Oil on linen",
  dimensions_cm: "45.0 × 60.0",
  edition: "Unique",
  date_of_issue: "2026-01-12",
};

describe("canonicalPayload", () => {
  it("sorts keys alphabetically and emits compact JSON", () => {
    expect(canonicalPayload(base)).toBe(
      '{"artist":"Mara Voss","date_of_issue":"2026-01-12",' +
        '"dimensions_cm":"45.0 × 60.0","edition":"Unique",' +
        '"medium":"Oil on linen","title":"Standing Water","year":2025}',
    );
  });

  it("trims strings", () => {
    const padded = { ...base, artist: "  Mara Voss  ", title: "\tStanding Water\n" };
    expect(canonicalPayload(padded)).toBe(canonicalPayload(base));
  });

  it("ignores extra properties not in the payload spec", () => {
    const extra = { ...base, statement: "should not matter" };
    expect(canonicalPayload(extra)).toBe(canonicalPayload(base));
  });
});

describe("computeCertificateId", () => {
  it("is deterministic: same input, same ID", async () => {
    const a = await computeCertificateId(base);
    const b = await computeCertificateId({ ...base });
    expect(a).toBe(b);
  });

  it("matches the documented format", async () => {
    const id = await computeCertificateId(base);
    expect(id).toMatch(/^AY-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
  });

  it("changes when any field changes", async () => {
    const original = await computeCertificateId(base);
    const variants: CertificatePayload[] = [
      { ...base, artist: "Mara Vosse" },
      { ...base, title: "Standing Waters" },
      { ...base, year: 2024 },
      { ...base, medium: "Oil on canvas" },
      { ...base, dimensions_cm: "45.0 × 60.1" },
      { ...base, edition: "1/10" },
      { ...base, date_of_issue: "2026-01-13" },
    ];
    for (const variant of variants) {
      expect(await computeCertificateId(variant)).not.toBe(original);
    }
  });

  it("is insensitive to leading/trailing whitespace in strings", async () => {
    const padded = { ...base, medium: "  Oil on linen " };
    expect(await computeCertificateId(padded)).toBe(
      await computeCertificateId(base),
    );
  });
});

describe("normalizeDimensionsCm", () => {
  it("formats centimetres at one decimal", () => {
    expect(normalizeDimensionsCm([45, 60], "cm")).toBe("45.0 × 60.0");
  });

  it("converts inches to centimetres", () => {
    expect(normalizeDimensionsCm([10, 20], "in")).toBe("25.4 × 50.8");
  });

  it("supports three dimensions", () => {
    expect(normalizeDimensionsCm([45, 60, 2.25], "cm")).toBe(
      "45.0 × 60.0 × 2.3",
    );
  });
});

describe("dimensionsInInches", () => {
  it("converts centimetres to inches at one decimal", () => {
    expect(dimensionsInInches([25.4, 50.8], "cm")).toBe("10.0 × 20.0");
  });
});

describe("isValidIdFormat", () => {
  it("accepts a well-formed ID", () => {
    expect(isValidIdFormat("AY-3F0A-9C21-B7E4-52D9")).toBe(true);
  });

  it("rejects malformed IDs", () => {
    expect(isValidIdFormat("AY-3F0A-9C21-B7E4")).toBe(false);
    expect(isValidIdFormat("XX-3F0A-9C21-B7E4-52D9")).toBe(false);
    expect(isValidIdFormat("AY-3F0A-9C21-B7E4-52DG")).toBe(false);
    expect(isValidIdFormat("ay-3f0a-9c21-b7e4-52d9")).toBe(false);
  });
});

describe("normalizeIdInput", () => {
  it("uppercases and regroups a bare ID", () => {
    expect(normalizeIdInput("ay3f0a9c21b7e452d9")).toBe(
      "AY-3F0A-9C21-B7E4-52D9",
    );
  });

  it("passes through a well-formed ID", () => {
    expect(normalizeIdInput("AY-3F0A-9C21-B7E4-52D9")).toBe(
      "AY-3F0A-9C21-B7E4-52D9",
    );
  });

  it("tolerates stray whitespace", () => {
    expect(normalizeIdInput("  AY-3F0A 9C21-B7E4-52D9 ")).toBe(
      "AY-3F0A-9C21-B7E4-52D9",
    );
  });
});
