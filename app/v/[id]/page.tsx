/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { Seal } from "@/components/Seal";
import { certificateRows } from "@/components/certificate/Certificate";
import { BRAND } from "@/lib/brand.config";
import { idExpectedPattern, isValidIdFormat, normalizeIdInput } from "@/lib/certificate-id";
import type { Work } from "@/lib/db/types";
import { formatDate } from "@/lib/format";
import { artworkUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Verify" };

async function logHit(workId: string | null): Promise<void> {
  try {
    const headerList = await headers();
    const referrer = headerList.get("referer");
    const admin = createAdminClient();
    // Service-role insert; no cookies, no personal data.
    await admin.from("verify_hits").insert({ work_id: workId, referrer });
  } catch {
    // Verification must render even if analytics fail.
  }
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-6 py-16">
        {children}
      </main>
      <footer className="flex items-center justify-center gap-6 border-t border-hairline px-6 py-5">
        <Link href="/" className="eyebrow text-graphite hover:text-ink">
          {BRAND.name}
        </Link>
        <Link href="/privacy" className="eyebrow text-graphite hover:text-ink">
          Privacy
        </Link>
        <Link href="/terms" className="eyebrow text-graphite hover:text-ink">
          Terms
        </Link>
      </footer>
    </div>
  );
}

export default async function VerifyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = normalizeIdInput(decodeURIComponent(rawId));

  if (!isValidIdFormat(id)) {
    await logHit(null);
    return (
      <Shell>
        <Seal size={96} className="text-graphite" />
        <p className="eyebrow-12 mt-10 font-semibold text-graphite">
          Invalid format
        </p>
        <p className="mt-4 text-center font-mono text-14 text-ink">
          {BRAND.name} certificate IDs look like{" "}
          <span className="whitespace-nowrap">{idExpectedPattern()}</span>.
        </p>
        <Link
          href="/"
          className="eyebrow mt-8 text-graphite underline-offset-4 hover:text-ink hover:underline"
        >
          Try another ID
        </Link>
      </Shell>
    );
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("works")
    .select("*")
    .eq("id", id)
    .eq("is_public", true)
    .maybeSingle();
  const work = data as Work | null;
  await logHit(work ? work.id : null);

  if (!work) {
    return (
      <Shell>
        <Seal size={96} className="text-ink" />
        <p className="eyebrow-12 mt-10 font-semibold text-ink">
          Not registered
        </p>
        <p className="mt-4 max-w-sm text-center font-mono text-14 text-ink">
          This ID is well-formed but does not appear in the registry.
        </p>
        <p className="mt-2 font-mono text-12 text-graphite">{id}</p>
        <Link
          href="/"
          className="eyebrow mt-8 text-graphite underline-offset-4 hover:text-ink hover:underline"
        >
          Try another ID
        </Link>
      </Shell>
    );
  }

  const imageUrl = artworkUrl(work.image_path);
  const issueYear = work.payload.date_of_issue.slice(0, 4);

  return (
    <Shell>
      <Seal id={work.id} year={issueYear} size={128} className="text-ink" />
      <p className="mt-10 font-mono text-20 font-bold tracking-[0.08em] text-vermilion uppercase">
        Registered · {formatDate(work.registered_at)}
      </p>
      <h1 className="mt-2 text-center font-mono text-14 tracking-wide text-ink">
        {work.id}
      </h1>

      {work.superseded_by ? (
        <p className="mt-6 w-full border border-hairline bg-buff px-4 py-3 text-center font-mono text-12 text-graphite">
          Superseded by{" "}
          <Link
            href={`/v/${work.superseded_by}`}
            className="text-ink underline underline-offset-4"
          >
            {work.superseded_by}
          </Link>
        </p>
      ) : null}

      {imageUrl ? (
        <div className="mt-10 flex w-full items-center justify-center border border-hairline bg-white p-5">
          <img
            src={imageUrl}
            alt={`${work.payload.title}, ${work.payload.artist}`}
            className="max-h-[420px] max-w-full object-contain"
          />
        </div>
      ) : null}

      <dl className="mt-10 w-full border-t border-hairline">
        {certificateRows(work.payload, work.payload.dimensions_in).map(
          ([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-hairline py-2.5"
            >
              <dt className="eyebrow w-32 shrink-0 text-graphite">{label}</dt>
              <dd
                className={
                  label === "Artist"
                    ? "text-16 font-extrabold tracking-tight text-ink"
                    : "font-mono text-14 text-ink"
                }
                style={label === "Artist" ? { fontStretch: "125%" } : undefined}
              >
                {value}
              </dd>
            </div>
          ),
        )}
      </dl>

      <p className="mt-8 max-w-md text-center font-mono text-12 leading-relaxed text-graphite">
        The details above are cryptographically bound to this ID. If any fact
        were altered, the ID would no longer match.
      </p>
    </Shell>
  );
}
