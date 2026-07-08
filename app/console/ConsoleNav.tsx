"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MODULES = [
  { href: "/console/registry", label: "Registry" },
  { href: "/console/studio", label: "Studio" },
  { href: "/console/pipeline", label: "Pipeline" },
  { href: "/console/money", label: "Money" },
  { href: "/console/pulse", label: "Pulse" },
] as const;

export function ConsoleNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Console modules"
      className="flex min-w-0 items-center gap-4 overflow-x-auto md:flex-col md:items-stretch md:gap-1 md:overflow-visible"
    >
      {MODULES.map(({ href, label }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`eyebrow-12 whitespace-nowrap transition-colors duration-150 md:-mx-2 md:px-2 md:py-1.5 ${
              active ? "font-semibold text-ink" : "text-graphite hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
