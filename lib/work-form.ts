import {
  dimensionsInInches,
  normalizeDimensionsCm,
} from "@/lib/certificate-id";
import type { CertificatePayload } from "@/lib/db/types";

export interface ParsedWorkForm {
  payload: CertificatePayload;
  dimensionsIn: string;
  dimsValues: number[];
  dimsUnit: "cm" | "in";
  statement: string;
  artistId: string;
  newArtistName: string;
}

export type WorkFormResult =
  | { ok: true; value: ParsedWorkForm }
  | { ok: false; error: string };

/** Shared by createDraft and updateDraft. Validates and normalizes. */
export function parseWorkForm(formData: FormData): WorkFormResult {
  const get = (name: string) => String(formData.get(name) ?? "").trim();

  const artistId = get("artist_id");
  const newArtistName = get("new_artist_name");
  const artistName = get("artist_name");
  const title = get("title");
  const yearRaw = get("year");
  const medium = get("medium");
  const edition = get("edition");
  const dateOfIssue = get("date_of_issue");
  const statement = get("statement");
  const dimsUnit = get("dims_unit") === "in" ? "in" : "cm";

  if (!artistId && !newArtistName) {
    return { ok: false, error: "Pick an artist or enter a new name." };
  }
  if (!artistName) return { ok: false, error: "Artist name is required." };
  if (!title) return { ok: false, error: "Title is required." };
  for (const [name, value] of [
    ["Artist", artistName],
    ["Title", title],
    ["Medium", medium],
    ["Edition", edition],
  ] as const) {
    if (value.length > 200) {
      return { ok: false, error: `${name} is limited to 200 characters.` };
    }
  }
  const year = Number(yearRaw);
  if (!Number.isInteger(year) || year < 1000 || year > 9999) {
    return { ok: false, error: "Year must be a four-digit year." };
  }
  if (!medium) return { ok: false, error: "Medium is required." };
  if (!edition) return { ok: false, error: "Edition is required." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfIssue)) {
    return { ok: false, error: "Date of issue must be a date." };
  }
  if (statement.length > 160) {
    return { ok: false, error: "Statement is limited to 160 characters." };
  }

  const dimsValues: number[] = [];
  for (const key of ["dim_h", "dim_w", "dim_d"]) {
    const raw = get(key);
    if (!raw) continue;
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) {
      return { ok: false, error: "Dimensions must be positive numbers." };
    }
    dimsValues.push(value);
  }
  if (dimsValues.length < 2) {
    return { ok: false, error: "Enter at least height and width." };
  }

  const payload: CertificatePayload = {
    artist: artistName,
    title,
    year,
    medium,
    dimensions_cm: normalizeDimensionsCm(dimsValues, dimsUnit),
    edition,
    date_of_issue: dateOfIssue,
  };

  return {
    ok: true,
    value: {
      payload,
      dimensionsIn: dimensionsInInches(dimsValues, dimsUnit),
      dimsValues,
      dimsUnit,
      statement,
      artistId,
      newArtistName,
    },
  };
}
