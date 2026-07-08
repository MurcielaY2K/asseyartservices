import type { Metadata } from "next";
import Link from "next/link";
import { Table, THead, TH, TRow, TD } from "@/components/ui/Table";
import { requireOwner } from "@/lib/auth";
import type { Artist } from "@/lib/db/types";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { AddArtistForm } from "./AddArtistForm";

export const metadata: Metadata = { title: "Pipeline" };

type ArtistRow = Artist & {
  works: Array<{ count: number }>;
  notes: Array<{ created_at: string }>;
};

function stageTone(stage: Artist["stage"]): string {
  if (stage === "PAYING" || stage === "REGISTERED") return "text-ink";
  if (stage === "LAPSED") return "text-graphite line-through";
  return "text-graphite";
}

export default async function PipelinePage() {
  await requireOwner();
  const supabase = await createClient();
  const { data } = await supabase
    .from("artists")
    .select("*, works(count), notes(created_at)")
    .order("created_at", { ascending: false });
  const artists = (data ?? []) as ArtistRow[];

  return (
    <div>
      <div className="mb-8">
        <h1
          className="text-28 font-extrabold tracking-tight"
          style={{ fontStretch: "125%" }}
        >
          Pipeline
        </h1>
        <p className="eyebrow mt-1 text-graphite">
          {artists.length} artist{artists.length === 1 ? "" : "s"} · DM-native
        </p>
      </div>

      <AddArtistForm />

      {artists.length === 0 ? (
        <p className="border-t border-hairline py-8 font-mono text-14 text-graphite">
          No artists tracked yet.
        </p>
      ) : (
        <Table>
          <THead>
            <TH>Name</TH>
            <TH>IG</TH>
            <TH>TikTok</TH>
            <TH>Stage</TH>
            <TH>Channel</TH>
            <TH>Works</TH>
            <TH>Last note</TH>
          </THead>
          <tbody>
            {artists.map((artist) => {
              const lastNote = artist.notes
                .map((n) => n.created_at)
                .sort()
                .at(-1);
              return (
                <TRow key={artist.id} className="hover:bg-buff/40">
                  <TD>
                    <Link
                      href={`/console/pipeline/${artist.id}`}
                      className="font-medium text-ink underline-offset-4 hover:underline"
                    >
                      {artist.name}
                    </Link>
                  </TD>
                  <TD>
                    {artist.ig_handle ? (
                      <a
                        href={`https://instagram.com/${artist.ig_handle}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-ink underline-offset-4 hover:underline"
                      >
                        @{artist.ig_handle}
                      </a>
                    ) : (
                      <span className="text-graphite">—</span>
                    )}
                  </TD>
                  <TD>
                    {artist.tiktok_handle ? (
                      <a
                        href={`https://tiktok.com/@${artist.tiktok_handle}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-ink underline-offset-4 hover:underline"
                      >
                        @{artist.tiktok_handle}
                      </a>
                    ) : (
                      <span className="text-graphite">—</span>
                    )}
                  </TD>
                  <TD>
                    <span className={`eyebrow font-medium ${stageTone(artist.stage)}`}>
                      {artist.stage}
                    </span>
                  </TD>
                  <TD className="text-graphite">{artist.channel ?? "—"}</TD>
                  <TD>{artist.works[0]?.count ?? 0}</TD>
                  <TD className="whitespace-nowrap text-graphite">
                    {lastNote ? formatDate(lastNote) : "—"}
                  </TD>
                </TRow>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
