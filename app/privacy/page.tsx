import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand.config";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <p className="eyebrow text-graphite">{BRAND.name}</p>
      <h1
        className="mt-2 text-28 font-extrabold tracking-tight"
        style={{ fontStretch: "125%" }}
      >
        Privacy
      </h1>
      <div className="mt-8 flex flex-col gap-4 border-t border-hairline pt-8 font-mono text-14 leading-relaxed text-ink">
        <p>
          Verification pages set no cookies and collect no personal data. Each
          verification records the certificate ID checked, a timestamp, and
          the referring page, so that artists can see their certificates being
          used.
        </p>
        <p>
          Certificates display facts the artist asked us to certify: their
          name, the work&apos;s details, and the date of issue. Nothing else
          about an artist is published.
        </p>
        <p>
          Questions: contact the registrar through the channel where the
          certificate was arranged.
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
