import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand.config";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <p className="eyebrow text-graphite">{BRAND.name}</p>
      <h1
        className="mt-2 text-28 font-extrabold tracking-tight"
        style={{ fontStretch: "125%" }}
      >
        Terms
      </h1>
      <div className="mt-8 flex flex-col gap-4 border-t border-hairline pt-8 font-mono text-14 leading-relaxed text-ink">
        <p>
          {BRAND.name} certifies facts stated by the artist at the time of
          issue: authorship, title, year, medium, dimensions, and edition. It
          does not certify quality, value, or condition, and it does not
          represent, curate, or endorse any artist or work.
        </p>
        <p>
          A certificate ID is derived from the certified facts. A verification
          page reporting REGISTERED means those facts are on the record as
          issued. A superseded certificate remains on the record with a link
          to its correction.
        </p>
        <p>
          Certificates are issued by referral at the registrar&apos;s
          discretion.
        </p>
      </div>
      <Link
        href="/"
        className="eyebrow mt-10 inline-block text-graphite underline-offset-4 hover:text-ink hover:underline"
      >
        Back to verification
      </Link>
    </main>
  );
}
