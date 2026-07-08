export const ARTIST_STAGES = [
  "LEAD",
  "CONTACTED",
  "ORDER",
  "ISSUED",
  "REGISTERED",
  "PAYING",
  "LAPSED",
] as const;
export type ArtistStage = (typeof ARTIST_STAGES)[number];

export const CHANNELS = ["IG", "TIKTOK", "REFERRAL", "OTHER"] as const;
export type Channel = (typeof CHANNELS)[number];

export const WORK_STATUSES = ["DRAFT", "ISSUED", "REGISTERED"] as const;
export type WorkStatus = (typeof WORK_STATUSES)[number];

export const PAYMENT_KINDS = ["FLOOR", "UPSIDE"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];

export const PAYMENT_STATUSES = ["PENDING", "COLLECTED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const LOG_KINDS = ["TASK", "DECISION", "FLAG"] as const;
export type LogKind = (typeof LOG_KINDS)[number];

export interface Artist {
  id: string;
  name: string;
  ig_handle: string | null;
  tiktok_handle: string | null;
  other_links: string[];
  stage: ArtistStage;
  channel: Channel | null;
  created_at: string;
}

export interface Note {
  id: string;
  artist_id: string;
  body: string;
  created_at: string;
}

/**
 * The facts bound to a certificate ID. Exactly these seven fields are
 * hashed — see lib/certificate-id.ts for the canonicalization rules.
 */
export interface CertificatePayload {
  artist: string;
  title: string;
  year: number;
  medium: string;
  /** Normalized centimetres at one decimal, e.g. "45.0 × 60.0" */
  dimensions_cm: string;
  edition: string;
  /** ISO date, YYYY-MM-DD */
  date_of_issue: string;
}

export interface WorkExtras {
  /** Inches rendering of the same dimensions, for display only. */
  dimensions_in?: string;
  /** Raw entry, so drafts re-open with what the operator typed. */
  dims_values?: number[];
  dims_unit?: "cm" | "in";
  statement?: string;
  /** Set on a correction draft: the ID this certificate supersedes. */
  corrects?: string;
}

export interface Work {
  id: string;
  draft_id: string;
  artist_id: string;
  payload: CertificatePayload & WorkExtras;
  payload_hash: string | null;
  title: string;
  year: number;
  status: WorkStatus;
  is_public: boolean;
  image_path: string | null;
  superseded_by: string | null;
  issued_at: string | null;
  registered_at: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  artist_id: string | null;
  work_id: string | null;
  product: string;
  amount_cents: number;
  currency: string;
  kind: PaymentKind;
  status: PaymentStatus;
  due_at: string | null;
  collected_at: string | null;
  note: string | null;
  created_at: string;
}

export interface LogEntry {
  id: string;
  kind: LogKind;
  body: string;
  status: "OPEN" | "DONE";
  created_at: string;
  done_at: string | null;
}

export interface GateTarget {
  scale_gate: number | null;
  kill_floor: number | null;
  /** True until the operator edits the seeded proposal. */
  flagged: boolean;
}

export type GateTargets = Record<string, GateTarget>;
