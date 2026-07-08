import type { GateTarget, GateTargets } from "@/lib/db/types";

export const GATE_METRICS = [
  { key: "works_issued_90d", label: "Works issued (90d)" },
  { key: "works_registered_90d", label: "Works registered (90d)" },
  { key: "paying_artists", label: "Paying artists" },
  { key: "verify_hits_90d", label: "Verify-page hits (90d)" },
  { key: "collected_floor_90d", label: "Collected floor revenue (90d)" },
] as const;

export type GateMetricKey = (typeof GATE_METRICS)[number]["key"];

/**
 * Concierge-model proposals. Every seeded row carries [FLAG] until the
 * operator edits it — self-serve-era targets no longer apply. The revenue
 * gate ships unset: it is a decision, not a default.
 */
export const DEFAULT_GATE_TARGETS: GateTargets = {
  works_issued_90d: { scale_gate: 60, kill_floor: 15, flagged: true },
  works_registered_90d: { scale_gate: 45, kill_floor: 10, flagged: true },
  paying_artists: { scale_gate: 30, kill_floor: 10, flagged: true },
  verify_hits_90d: { scale_gate: 1000, kill_floor: 200, flagged: true },
  collected_floor_90d: { scale_gate: null, kill_floor: null, flagged: true },
};

export function mergedTargets(stored: unknown): GateTargets {
  const result: GateTargets = { ...DEFAULT_GATE_TARGETS };
  if (stored && typeof stored === "object") {
    for (const metric of GATE_METRICS) {
      const candidate = (stored as Record<string, unknown>)[metric.key];
      if (candidate && typeof candidate === "object") {
        const t = candidate as Partial<GateTarget>;
        result[metric.key] = {
          scale_gate: typeof t.scale_gate === "number" ? t.scale_gate : null,
          kill_floor: typeof t.kill_floor === "number" ? t.kill_floor : null,
          flagged: t.flagged === true,
        };
      }
    }
  }
  return result;
}

export type GateStatus = "TRACKING" | "GATE_HIT" | "BELOW_FLOOR" | "UNSET";

export function gateStatus(current: number, target: GateTarget): GateStatus {
  if (target.scale_gate === null && target.kill_floor === null) return "UNSET";
  if (target.scale_gate !== null && current >= target.scale_gate) {
    return "GATE_HIT";
  }
  if (target.kill_floor !== null && current < target.kill_floor) {
    return "BELOW_FLOOR";
  }
  return "TRACKING";
}
