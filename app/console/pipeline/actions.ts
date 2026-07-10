"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { ARTIST_STAGES, CHANNELS } from "@/lib/db/types";
import { createClient } from "@/lib/supabase/server";

export interface ActionState {
  error?: string;
}

function cleanHandle(raw: FormDataEntryValue | null): string | null {
  const value = String(raw ?? "")
    .trim()
    .replace(/^@/, "")
    .slice(0, 80);
  return value || null;
}

const MAX_NAME = 120;
const MAX_NOTE = 2000;

export async function createArtist(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  if (name.length > MAX_NAME) {
    return { error: `Names are limited to ${MAX_NAME} characters.` };
  }
  const stage = String(formData.get("stage") ?? "LEAD");
  const channel = String(formData.get("channel") ?? "");
  if (!(ARTIST_STAGES as readonly string[]).includes(stage)) {
    return { error: "Unknown stage." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artists")
    .insert({
      name,
      ig_handle: cleanHandle(formData.get("ig_handle")),
      tiktok_handle: cleanHandle(formData.get("tiktok_handle")),
      stage,
      channel: (CHANNELS as readonly string[]).includes(channel)
        ? channel
        : null,
    })
    .select("id")
    .single();
  if (error || !data) {
    return { error: `Save failed: ${error?.message ?? "unknown"}` };
  }
  revalidatePath("/console/pipeline");
  redirect(`/console/pipeline/${(data as { id: string }).id}`);
}

export async function updateArtist(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const id = String(formData.get("artist_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  if (name.length > MAX_NAME) {
    return { error: `Names are limited to ${MAX_NAME} characters.` };
  }
  const stage = String(formData.get("stage") ?? "LEAD");
  const channel = String(formData.get("channel") ?? "");
  if (!(ARTIST_STAGES as readonly string[]).includes(stage)) {
    return { error: "Unknown stage." };
  }

  const links = String(formData.get("other_links") ?? "")
    .split(/\n+/)
    .map((l) => l.trim().slice(0, 300))
    .filter(Boolean)
    .slice(0, 20);

  const supabase = await createClient();
  const { error } = await supabase
    .from("artists")
    .update({
      name,
      ig_handle: cleanHandle(formData.get("ig_handle")),
      tiktok_handle: cleanHandle(formData.get("tiktok_handle")),
      other_links: links,
      stage,
      channel: (CHANNELS as readonly string[]).includes(channel)
        ? channel
        : null,
    })
    .eq("id", id);
  if (error) return { error: `Save failed: ${error.message}` };
  revalidatePath("/console/pipeline");
  revalidatePath(`/console/pipeline/${id}`);
  return {};
}

export async function addNote(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const artistId = String(formData.get("artist_id") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return { error: "Write the note first." };
  if (body.length > MAX_NOTE) {
    return { error: `Notes are limited to ${MAX_NOTE} characters.` };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("notes")
    .insert({ artist_id: artistId, body });
  if (error) return { error: `Save failed: ${error.message}` };
  revalidatePath(`/console/pipeline/${artistId}`);
  revalidatePath("/console/pipeline");
  return {};
}
