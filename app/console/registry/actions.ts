"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { computeCertificateId } from "@/lib/certificate-id";
import type { Work } from "@/lib/db/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { parseWorkForm } from "@/lib/work-form";

export interface ActionState {
  error?: string;
}

async function resolveArtistId(
  artistId: string,
  newArtistName: string,
): Promise<string> {
  if (artistId) return artistId;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("artists")
    .insert({ name: newArtistName, stage: "ORDER" })
    .select("id")
    .single();
  if (error || !data) {
    throw new Error("Could not create the artist record.");
  }
  return (data as { id: string }).id;
}

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

async function uploadArtwork(
  workKey: string,
  file: File,
): Promise<string | null> {
  if (!file.size) return null;
  // Extension comes from the validated MIME type, never the filename.
  const ext = IMAGE_TYPES[file.type];
  if (!ext) {
    throw new Error("Artwork images must be JPEG, PNG, or WebP.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Artwork images are limited to 10 MB.");
  }
  const path = `${workKey}/${Date.now()}.${ext}`;
  const admin = createAdminClient();
  const { error } = await admin.storage
    .from("artworks")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });
  if (error) {
    throw new Error(`Image upload failed: ${error.message}`);
  }
  return path;
}

export async function createDraft(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const parsed = parseWorkForm(formData);
  if (!parsed.ok) return { error: parsed.error };
  const { payload, dimensionsIn, dimsValues, dimsUnit, statement } =
    parsed.value;

  const draftId = `DRAFT-${randomUUID()}`;
  let artistId: string;
  let imagePath: string | null = null;
  try {
    artistId = await resolveArtistId(
      parsed.value.artistId,
      parsed.value.newArtistName,
    );
    const file = formData.get("image");
    if (file instanceof File) {
      imagePath = await uploadArtwork(draftId, file);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Save failed." };
  }

  const corrects = String(formData.get("corrects") ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.from("works").insert({
    id: draftId,
    artist_id: artistId,
    payload: {
      ...payload,
      dimensions_in: dimensionsIn,
      dims_values: dimsValues,
      dims_unit: dimsUnit,
      ...(statement ? { statement } : {}),
      ...(corrects ? { corrects } : {}),
    },
    title: payload.title,
    year: payload.year,
    status: "DRAFT",
    image_path: imagePath,
  });
  if (error) {
    return { error: `Save failed: ${error.message}` };
  }
  revalidatePath("/console/registry");
  redirect(`/console/registry/${draftId}`);
}

export async function updateDraft(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const workId = String(formData.get("work_id") ?? "");
  const parsed = parseWorkForm(formData);
  if (!parsed.ok) return { error: parsed.error };
  const { payload, dimensionsIn, dimsValues, dimsUnit, statement } =
    parsed.value;

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("works")
    .select("*")
    .eq("id", workId)
    .single();
  const work = existing as Work | null;
  if (!work) return { error: "Draft not found." };
  if (work.status !== "DRAFT") {
    return {
      error:
        "This certificate is issued; its facts are bound to the ID. Issue a correction instead.",
    };
  }

  let artistId: string;
  let imagePath = work.image_path;
  try {
    artistId = await resolveArtistId(
      parsed.value.artistId,
      parsed.value.newArtistName,
    );
    const file = formData.get("image");
    if (file instanceof File && file.size > 0) {
      imagePath = await uploadArtwork(workId, file);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Save failed." };
  }

  const corrects = work.payload.corrects;
  const { error } = await supabase
    .from("works")
    .update({
      artist_id: artistId,
      payload: {
        ...payload,
        dimensions_in: dimensionsIn,
        dims_values: dimsValues,
        dims_unit: dimsUnit,
        ...(statement ? { statement } : {}),
        ...(corrects ? { corrects } : {}),
      },
      title: payload.title,
      year: payload.year,
      image_path: imagePath,
    })
    .eq("id", workId);
  if (error) {
    return { error: `Save failed: ${error.message}` };
  }
  revalidatePath("/console/registry");
  revalidatePath(`/console/registry/${workId}`);
  return {};
}

/** Locks the payload into a content-derived ID and stamps issued_at. */
export async function issueWork(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const workId = String(formData.get("work_id") ?? "");
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("works")
    .select("*")
    .eq("id", workId)
    .single();
  const work = existing as Work | null;
  if (!work) return { error: "Draft not found." };
  if (work.status !== "DRAFT") return { error: "Already issued." };

  const certId = await computeCertificateId(work.payload);
  const { data: clash } = await supabase
    .from("works")
    .select("id")
    .eq("id", certId)
    .maybeSingle();
  if (clash) {
    return { error: `These exact facts are already certified as ${certId}.` };
  }

  const { error } = await supabase
    .from("works")
    .update({
      id: certId,
      payload_hash: certId.split("-").slice(1).join("").toLowerCase(),
      status: "ISSUED",
      issued_at: new Date().toISOString(),
    })
    .eq("id", workId);
  if (error) {
    return { error: `Issue failed: ${error.message}` };
  }

  // Storage objects keep their draft-keyed path; the DB row is the record.
  revalidatePath("/console/registry");
  redirect(`/console/registry/${certId}`);
}

/** Puts the certificate on the public record: /v/{id} goes live. */
export async function registerWork(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const workId = String(formData.get("work_id") ?? "");
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("works")
    .select("*")
    .eq("id", workId)
    .single();
  const work = existing as Work | null;
  if (!work) return { error: "Work not found." };
  if (work.status !== "ISSUED") {
    return { error: "Only an issued certificate can be registered." };
  }

  const { error } = await supabase
    .from("works")
    .update({
      status: "REGISTERED",
      is_public: true,
      registered_at: new Date().toISOString(),
    })
    .eq("id", workId);
  if (error) {
    return { error: `Register failed: ${error.message}` };
  }

  // A registered correction supersedes the certificate it corrects.
  const corrects = work.payload.corrects;
  if (corrects) {
    await supabase
      .from("works")
      .update({ superseded_by: workId })
      .eq("id", corrects);
    revalidatePath(`/console/registry/${corrects}`);
  }

  revalidatePath("/console/registry");
  revalidatePath(`/console/registry/${workId}`);
  return {};
}

/**
 * Corrections: a registered certificate's facts are immutable, so a fix is
 * a new draft cloned from the old payload. When the new certificate is
 * registered, the old one is marked superseded.
 */
export async function issueCorrection(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const workId = String(formData.get("work_id") ?? "");
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("works")
    .select("*")
    .eq("id", workId)
    .single();
  const work = existing as Work | null;
  if (!work) return { error: "Work not found." };
  if (work.status === "DRAFT") return { error: "Drafts can be edited directly." };

  const draftId = `DRAFT-${randomUUID()}`;
  const { error } = await supabase.from("works").insert({
    id: draftId,
    artist_id: work.artist_id,
    payload: { ...work.payload, corrects: work.id },
    title: work.title,
    year: work.year,
    status: "DRAFT",
    image_path: work.image_path,
  });
  if (error) {
    return { error: `Could not create the correction: ${error.message}` };
  }
  revalidatePath("/console/registry");
  redirect(`/console/registry/${draftId}`);
}

export async function deleteDraft(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireOwner();
  const workId = String(formData.get("work_id") ?? "");
  if (!workId.startsWith("DRAFT-")) {
    return { error: "Only drafts can be deleted." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("works")
    .delete()
    .eq("id", workId)
    .eq("status", "DRAFT");
  if (error) {
    return { error: `Delete failed: ${error.message}` };
  }
  revalidatePath("/console/registry");
  redirect("/console/registry");
}
