"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { LOG_KINDS } from "@/lib/db/types";
import type { LogEntry } from "@/lib/db/types";
import { GATE_METRICS, mergedTargets } from "@/lib/gates";
import { createClient } from "@/lib/supabase/server";

export interface ActionState {
  error?: string;
}

export async function updateGateTarget(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const metric = String(formData.get("metric") ?? "");
  if (!GATE_METRICS.some((m) => m.key === metric)) {
    return { error: "Unknown metric." };
  }
  const parse = (name: string): number | null | "invalid" => {
    const raw = String(formData.get(name) ?? "").trim();
    if (!raw) return null;
    const value = Number(raw.replace(/,/g, ""));
    return Number.isFinite(value) && value >= 0 ? value : "invalid";
  };
  const scaleGate = parse("scale_gate");
  const killFloor = parse("kill_floor");
  if (scaleGate === "invalid" || killFloor === "invalid") {
    return { error: "Targets must be non-negative numbers." };
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("settings")
    .select("value")
    .eq("key", "gates")
    .maybeSingle();
  const targets = mergedTargets((data as { value: unknown } | null)?.value);
  targets[metric] = {
    scale_gate: scaleGate,
    kill_floor: killFloor,
    flagged: false, // editing clears the seeded [FLAG]
  };

  const { error } = await supabase
    .from("settings")
    .upsert({ key: "gates", value: targets });
  if (error) return { error: `Save failed: ${error.message}` };
  revalidatePath("/console/pulse");
  return {};
}

export async function addLogEntry(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const kind = String(formData.get("kind") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!(LOG_KINDS as readonly string[]).includes(kind)) {
    return { error: "Kind must be TASK, DECISION, or FLAG." };
  }
  if (!body) return { error: "Write the entry first." };
  if (body.length > 1000) {
    return { error: "Entries are limited to 1000 characters." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("log_entries").insert({ kind, body });
  if (error) return { error: `Save failed: ${error.message}` };
  revalidatePath("/console/pulse");
  return {};
}

/**
 * TASK and DECISION toggle done/open. FLAG is different: a flag is an
 * unresolved fact, closable only by editing the body to record the
 * resolution — closeLogEntry rejects flags whose body is unchanged.
 */
export async function closeLogEntry(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const id = String(formData.get("entry_id") ?? "");
  const newBody = String(formData.get("body") ?? "").trim();

  const supabase = await createClient();
  const { data } = await supabase
    .from("log_entries")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  const entry = data as LogEntry | null;
  if (!entry) return { error: "Entry not found." };

  if (entry.kind === "FLAG") {
    if (!newBody || newBody === entry.body) {
      return {
        error: "A flag closes only by editing its body to record the resolution.",
      };
    }
    if (newBody.length > 1000) {
      return { error: "Entries are limited to 1000 characters." };
    }
    const { error } = await supabase
      .from("log_entries")
      .update({ body: newBody, status: "DONE", done_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return { error: `Update failed: ${error.message}` };
  } else {
    const done = entry.status === "DONE";
    const { error } = await supabase
      .from("log_entries")
      .update({
        status: done ? "OPEN" : "DONE",
        done_at: done ? null : new Date().toISOString(),
      })
      .eq("id", id);
    if (error) return { error: `Update failed: ${error.message}` };
  }
  revalidatePath("/console/pulse");
  return {};
}
