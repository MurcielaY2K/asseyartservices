import type { Metadata } from "next";
import Link from "next/link";
import { Table, THead, TH, TRow, TD } from "@/components/ui/Table";
import { Tag, workStatusTone } from "@/components/ui/Tag";
import { requireOwner } from "@/lib/auth";
import type { Work } from "@/lib/db/types";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Studio" };

type WorkRow = Work & { artists: { name: string } | null };

export default async function StudioPage() {
  await requireOwner();
  const supabase = await createClient();
  const { data } = await supabase
    .from("works")
    .select("*, artists(name)")
    .neq("status", "DRAFT")
    .order("issued_at", { ascending: false });
  const works = (data ?? []) as WorkRow[];

  return (
    <div>
      <div className="mb-8">
        <h1
          className="text-28 font-extrabold tracking-tight"
          style={{ fontStretch: "125%" }}
        >
          Studio
        </h1>
        <p className="eyebrow mt-1 text-graphite">
          Social asset packs for issued work
        </p>
      </div>

      {works.length === 0 ? (
        <p className="border-t border-hairline py-8 font-mono text-14 text-graphite">
          Nothing issued yet. Assets become available once a certificate is
          issued in the Registry.
        </p>
      ) : (
        <Table>
          <THead>
            <TH>ID</TH>
            <TH>Artist</TH>
            <TH>Title</TH>
            <TH>Status</TH>
            <TH>Issued</TH>
            <TH>Pack</TH>
          </THead>
          <tbody>
            {works.map((work) => (
              <TRow key={work.id} className="hover:bg-buff/40">
                <TD className="whitespace-nowrap">{work.id}</TD>
                <TD>{work.artists?.name ?? "—"}</TD>
                <TD>{work.title}</TD>
                <TD>
                  <Tag tone={workStatusTone(work.status)}>{work.status}</Tag>
                </TD>
                <TD className="whitespace-nowrap text-graphite">
                  {formatDate(work.issued_at)}
                </TD>
                <TD>
                  <Link
                    href={`/console/studio/${work.id}`}
                    className="font-medium text-ink underline-offset-4 hover:underline"
                  >
                    Open
                  </Link>
                </TD>
              </TRow>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
