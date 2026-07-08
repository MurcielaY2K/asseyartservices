import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { BRAND } from "@/lib/brand.config";
import { Seal } from "@/components/Seal";
import { ConsoleNav } from "./ConsoleNav";
import { signOut } from "./actions";

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireOwner();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Slim registrar's sidebar; collapses to a top bar on mobile. */}
      <aside className="flex shrink-0 items-center gap-4 border-b border-hairline px-4 py-3 md:w-44 md:flex-col md:items-stretch md:border-r md:border-b-0 md:px-5 md:py-8">
        <Link
          href="/console/registry"
          className="flex items-center gap-3 md:mb-8 md:flex-col md:items-start"
          aria-label={`${BRAND.name} console home`}
        >
          <Seal size={40} className="text-ink" />
          <span
            className="hidden text-14 font-extrabold tracking-tight md:block"
            style={{ fontStretch: "125%" }}
          >
            {BRAND.name}
          </span>
        </Link>
        <ConsoleNav />
        <form action={signOut} className="ml-auto shrink-0 md:mt-auto md:ml-0">
          <button
            type="submit"
            className="eyebrow cursor-pointer whitespace-nowrap text-graphite transition-colors duration-150 hover:text-ink"
          >
            Sign out
          </button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-10">
        {children}
      </main>
    </div>
  );
}
