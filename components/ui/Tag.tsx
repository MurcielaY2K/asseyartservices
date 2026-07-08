import type { WorkStatus } from "@/lib/db/types";

/**
 * Status word in the ledger register. DRAFT and anything pending sit in
 * graphite; ISSUED in ink; REGISTERED is one of vermilion's three
 * permitted uses.
 */
export function Tag({
  tone,
  children,
}: {
  tone: "graphite" | "ink" | "vermilion";
  children: React.ReactNode;
}) {
  const color =
    tone === "vermilion"
      ? "text-vermilion"
      : tone === "ink"
        ? "text-ink"
        : "text-graphite";
  return <span className={`eyebrow font-medium ${color}`}>{children}</span>;
}

export function workStatusTone(
  status: WorkStatus,
): "graphite" | "ink" | "vermilion" {
  if (status === "REGISTERED") return "vermilion";
  if (status === "ISSUED") return "ink";
  return "graphite";
}
