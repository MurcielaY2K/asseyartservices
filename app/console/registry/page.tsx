import type { Metadata } from "next";
import Link from "next/link";
import { Table, THead, TH, TRow, TD } from "@/components/ui/Table";
import { Tag, workStatusTone } from "@/components/ui/Tag";
import { requireOwner } from "@/lib/auth";
import type { Work } from "@/lib/db/types";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Registry" };

type WorkRow = Work & { artists: { name: string } | null };

export default async function RegistryPage() {
  await requireOwner();
  const supabase = await createClient();
  const { data } = await supabase
    .from("works")
    .select("*, artists(name)")
    .order("created_at", { ascending: false });
  const works = (data ?? []) as WorkRow[];

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-28 font-extrabold tracking-tight" style={{ fontStretch: "125%" }}>
            Registry
          </h1>
          <p className="eyebrow mt-1 text-graphite">
            {works.length} work{works.length === 1 ? "" : "s"} on record
          </p>
        </div>
        <Link
          href="/console/registry/new"
          className="eyebrow-12 inline-flex min-h-11 items-center rounded-sm border border-vermilion bg-vermilion px-4 py-2 text-paper transition-colors duration-150 hover:border-ink hover:bg-ink"
        >
          New certificate
        </Link>
      </div>

      {works.length === 0 ? (
        <p className="border-t border-hairline py-8 font-mono text-14 text-graphite">
          No works yet. Create the first certificate.
        </p>
      ) : (
        <Table>
          <THead>
            <TH>ID</TH>
            <TH>Artist</TH>
            <TH>Title</TH>
            <TH>Year</TH>
            <TH>Status</TH>
            <TH>Issued</TH>
          </THead>
          <tbody>
            {works.map((work) => (
              <TRow key={work.id} className="hover:bg-buff/40">
                <TD className="whitespace-nowrap">
                  <Link
                    href={`/console/registry/${work.id}`}
                    className="font-medium text-ink underline-offset-4 hover:underline"
                  >
                    {work.status === "DRAFT" ? "DRAFT" : work.id}
                  </Link>
                </TD>
                <TD>{work.artists?.name ?? "—"}</TD>
                <TD>{work.title}</TD>
                <TD>{work.year}</TD>
                <TD>
                  <Tag
                    tone={
                      work.superseded_by
                        ? "graphite"
                        : workStatusTone(work.status)
                    }
                  >
                    {work.superseded_by ? "SUPERSEDED" : work.status}
                  </Tag>
                </TD>
                <TD className="whitespace-nowrap text-graphite">
                  {formatDate(work.issued_at)}
                </TD>
              </TRow>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
