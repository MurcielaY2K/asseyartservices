"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { PAYMENT_KINDS } from "@/lib/db/types";
import { todayISO } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export interface ActionState {
  error?: string;
}

export async function createPayment(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const product = String(formData.get("product") ?? "").trim();
  if (!product) return { error: "Product is required." };
  if (product.length > 200) {
    return { error: "Product is limited to 200 characters." };
  }

  const amountRaw = String(formData.get("amount") ?? "").trim();
  const amount = Number(amountRaw);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
    return { error: "Amount must be a positive number (up to 10,000,000)." };
  }
  const kind = String(formData.get("kind") ?? "");
  if (!(PAYMENT_KINDS as readonly string[]).includes(kind)) {
    return { error: "Kind must be FLOOR or UPSIDE." };
  }
  const status =
    String(formData.get("status") ?? "PENDING") === "COLLECTED"
      ? "COLLECTED"
      : "PENDING";
  const artistId = String(formData.get("artist_id") ?? "");
  const workId = String(formData.get("work_id") ?? "");
  const dueAt = String(formData.get("due_at") ?? "");
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, 500);
  const currency = String(formData.get("currency") ?? "USD")
    .trim()
    .toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    return { error: "Currency must be a three-letter code, e.g. USD." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("payments").insert({
    artist_id: artistId || null,
    work_id: workId || null,
    product,
    amount_cents: Math.round(amount * 100),
    currency,
    kind,
    status,
    due_at: dueAt || null,
    collected_at: status === "COLLECTED" ? todayISO() : null,
    note: note || null,
  });
  if (error) return { error: `Save failed: ${error.message}` };
  revalidatePath("/console/money");
  return {};
}

/** Stamps collected_at; the entry joins the headline from that date. */
export async function markCollected(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const id = String(formData.get("payment_id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("payments")
    .update({ status: "COLLECTED", collected_at: todayISO() })
    .eq("id", id)
    .eq("status", "PENDING");
  if (error) return { error: `Update failed: ${error.message}` };
  revalidatePath("/console/money");
  return {};
}
