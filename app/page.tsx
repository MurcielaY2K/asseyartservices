import Link from "next/link";
import { Seal } from "@/components/Seal";
import { BRAND } from "@/lib/brand.config";
import { VerifyBox } from "@/components/VerifyBox";

/** The front door is a verification box. Nothing else. */
export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-16">
        <Seal size={88} className="text-ink" />
        <div className="text-center">
          <h1
            className="text-40 font-extrabold tracking-tight md:text-64"
            style={{ fontStretch: "125%" }}
          >
            {BRAND.name}
          </h1>
          <p className="mt-4 font-mono text-14 text-ink">
            Certification and provenance for working artists. Issued by
            referral.
          </p>
        </div>
        <VerifyBox />
      </main>
      <footer className="flex items-center justify-center gap-6 border-t border-hairline px-6 py-5">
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
