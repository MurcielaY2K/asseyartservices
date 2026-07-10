import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Certificate,
  type CertificateData,
} from "@/components/certificate/Certificate";
import { DownloadPdfButton } from "@/components/certificate/DownloadPdfButton";
import { Tag, workStatusTone } from "@/components/ui/Tag";
import { requireOwner } from "@/lib/auth";
import { verifyUrl } from "@/lib/brand.config";
import type { Work } from "@/lib/db/types";
import { formatDate, formatNumber } from "@/lib/format";
import { qrDataUrl } from "@/lib/qr";
import { artworkUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { WorkForm } from "../WorkForm";
import {
  DeleteDraftButton,
  IssueButton,
  IssueCorrectionButton,
  RegisterButton,
} from "./ActionButtons";

export const metadata: Metadata = { title: "Certificate" };

type WorkRow = Work & { artists: { name: string } | null };

export default async function WorkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const supabase = await createClient();
  const { data } = await supabase
    .from("works")
    .select("*, artists(name)")
    .eq("id", decodedId)
    .maybeSingle();
  const work = data as WorkRow | null;
  if (!work) notFound();

  const isDraft = work.status === "DRAFT";

  if (isDraft) {
    const { data: artistData } = await supabase
      .from("artists")
      .select("id, name")
      .order("name");
    const artists = (artistData ?? []) as Array<{ id: string; name: string }>;

    return (
      <div>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1
              className="text-28 font-extrabold tracking-tight"
              style={{ fontStretch: "125%" }}
            >
              Draft
            </h1>
            {work.payload.corrects ? (
              <p className="eyebrow mt-1 text-graphite">
                Correction of {work.payload.corrects}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <DeleteDraftButton work={work} />
            <IssueButton work={work} />
          </div>
        </div>
        <WorkForm artists={artists} work={work} />
      </div>
    );
  }

  const cutoff7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [qr, hitsTotalRes, hits7Res] = await Promise.all([
    qrDataUrl(verifyUrl(work.id), 256),
    supabase
      .from("verify_hits")
      .select("id", { count: "exact", head: true })
      .eq("work_id", work.id),
    supabase
      .from("verify_hits")
      .select("id", { count: "exact", head: true })
      .eq("work_id", work.id)
      .gte("ts", cutoff7),
  ]);

  const certData: CertificateData = {
    id: work.id,
    payload: work.payload,
    statement: work.payload.statement,
    dimensionsIn: work.payload.dimensions_in,
    imageUrl: artworkUrl(work.image_path),
    qrDataUrl: qr,
  };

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
              {work.status === "REGISTERED"
                ? `registered ${formatDate(work.registered_at)}`
                : `issued ${formatDate(work.issued_at)}`}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 print-hidden">
          <IssueCorrectionButton work={work} />
          <DownloadPdfButton data={certData} />
          {work.status === "ISSUED" ? <RegisterButton work={work} /> : null}
          {work.status === "REGISTERED" ? (
            <Link
              href={`/v/${work.id}`}
              className="eyebrow-12 inline-flex min-h-11 items-center rounded-sm border border-hairline px-4 py-2 text-graphite transition-colors duration-150 hover:border-ink hover:text-ink"
            >
              Public page ↗
            </Link>
          ) : null}
        </div>
      </div>

      {work.superseded_by ? (
        <p className="print-hidden mb-6 border border-hairline bg-buff px-4 py-3 font-mono text-12 text-graphite">
          SUPERSEDED BY{" "}
          <Link
            href={`/console/registry/${work.superseded_by}`}
            className="text-ink underline underline-offset-4"
          >
            {work.superseded_by}
          </Link>
        </p>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[6fr_5fr]">
        <Certificate data={certData} />
        <div className="print-hidden">
          <h2 className="eyebrow mb-3 text-graphite">Record</h2>
          <dl className="border-t border-hairline font-mono text-14">
            {(
              [
                ["Artist", work.artists?.name ?? "—"],
                ["Status", work.status],
                ["Issued", formatDate(work.issued_at)],
                ["Registered", formatDate(work.registered_at)],
                ["Public", work.is_public ? "Yes" : "No"],
                [
                  "Checks",
                  work.is_public
                    ? `${formatNumber(hits7Res.count ?? 0)} last 7 days · ${formatNumber(hitsTotalRes.count ?? 0)} total`
                    : "—",
                ],
                ["Verify URL", work.is_public ? verifyUrl(work.id) : "— (not registered)"],
              ] as const
            ).map(([label, value]) => (
              <div
                key={label}
                className="flex flex-wrap gap-x-4 gap-y-1 border-b border-hairline py-2.5"
              >
                <dt className="eyebrow w-28 shrink-0 self-center text-graphite">
                  {label}
                </dt>
                <dd className="min-w-0 break-all">{value}</dd>
              </div>
            ))}
          </dl>
          {work.status !== "DRAFT" ? (
            <div className="mt-6">
              <Link
                href={`/console/studio/${work.id}`}
                className="eyebrow-12 inline-flex min-h-11 items-center rounded-sm border border-ink px-4 py-2 text-ink transition-colors duration-150 hover:bg-ink hover:text-paper"
              >
                Open in Studio
              </Link>
            </div>
          ) : null}
          <p className="mt-6 max-w-md font-mono text-12 leading-relaxed text-graphite">
            The facts on this certificate are bound to its ID. A correction is
            a new certificate; the old one is marked superseded when the
            correction is registered.
          </p>
        </div>
      </div>
    </div>
  );
}
