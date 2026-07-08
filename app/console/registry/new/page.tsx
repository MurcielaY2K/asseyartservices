import type { Metadata } from "next";
import { requireOwner } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { WorkForm } from "../WorkForm";

export const metadata: Metadata = { title: "New certificate" };

export default async function NewWorkPage() {
  await requireOwner();
  const supabase = await createClient();
  const { data } = await supabase
    .from("artists")
    .select("id, name")
    .order("name");
  const artists = (data ?? []) as Array<{ id: string; name: string }>;

  return (
    <div>
      <h1
        className="mb-8 text-28 font-extrabold tracking-tight"
        style={{ fontStretch: "125%" }}
      >
        New certificate
      </h1>
      <WorkForm artists={artists} />
    </div>
  );
}
