/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyBlock } from "@/components/CopyBlock";
import { Tag, workStatusTone } from "@/components/ui/Tag";
import { requireOwner } from "@/lib/auth";
import { bioLinkFor, captionFor } from "@/lib/caption";
import type { Work } from "@/lib/db/types";
import { formatNumber } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Studio" };

const FORMATS = [
  { key: "feed", label: "Feed card", size: "1080 × 1350", ratio: "4 / 5" },
  { key: "story", label: "Story card", size: "1080 × 1920", ratio: "9 / 16" },
  { key: "data", label: "Data card", size: "1080 × 1080", ratio: "1 / 1" },
] as const;

export default async function StudioWorkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId);
  const supabase = await createClient();
  const { data } = await supabase
    .from("works")
    .select("*")
    .eq("id", id)
    .neq("status", "DRAFT")
    .maybeSingle();
  const work = data as Work | null;
  if (!work) notFound();

  const cutoff7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { count: hits7 } = await supabase
    .from("verify_hits")
    .select("id", { count: "exact", head: true })
    .eq("work_id", work.id)
    .gte("ts", cutoff7);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-mono text-20 font-semibold tracking-wide">
            {work.id}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Tag tone={workStatusTone(work.status)}>{work.status}</Tag>
            <span className="font-mono text-12 text-graphite">
              {work.payload.artist} · {work.title}
            </span>
            {work.is_public ? (
              <span className="font-mono text-12 text-graphite">
                · checked {formatNumber(hits7 ?? 0)}× last 7 days
              </span>
            ) : null}
          </p>
        </div>
        <Link
          href={`/console/registry/${work.id}`}
          className="eyebrow-12 inline-flex min-h-11 items-center rounded-sm border border-hairline px-4 py-2 text-graphite transition-colors duration-150 hover:border-ink hover:text-ink"
        >
          Registry record
        </Link>
      </div>

      <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
        {FORMATS.map((format) => (
          <section key={format.key} className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="eyebrow text-graphite">{format.label}</h2>
              <p className="font-mono text-12 text-graphite">{format.size}</p>
            </div>
            <div
              className="border border-hairline bg-white"
              style={{ aspectRatio: format.ratio }}
            >
              <img
                src={`/api/asset/${work.id}?format=${format.key}`}
                alt={`${format.label} preview for ${work.id}`}
                className="h-full w-full"
                loading="lazy"
              />
            </div>
            <a
              href={`/api/asset/${work.id}?format=${format.key}&download=1`}
              className="eyebrow-12 inline-flex min-h-11 items-center justify-center rounded-sm border border-ink px-4 py-2 text-ink transition-colors duration-150 hover:bg-ink hover:text-paper"
            >
              Download {format.key} PNG
            </a>
          </section>
        ))}
      </div>

      <div className="mt-12 grid gap-8 border-t border-hairline pt-8 lg:grid-cols-2">
        <CopyBlock label="Caption" text={captionFor(work)} />
        <CopyBlock label="Bio link" text={bioLinkFor(work)} />
      </div>
    </div>
  );
}
