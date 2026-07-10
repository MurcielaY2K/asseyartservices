import type { Metadata } from "next";
import { requireOwner } from "@/lib/auth";
import type { LogEntry } from "@/lib/db/types";
import { formatMoney, formatNumber } from "@/lib/format";
import { GATE_METRICS, gateStatus, mergedTargets } from "@/lib/gates";
import { createClient } from "@/lib/supabase/server";
import { GateRow } from "./GateRow";
import { AddLogForm, LogRow } from "./LogSection";

export const metadata: Metadata = { title: "Pulse" };

/** "+4", "−2", or "±0" against the prior 90-day window. */
function formatDelta(diff: number, prefix = ""): string {
  if (diff === 0) return "±0";
  const magnitude = `${prefix}${formatNumber(Math.abs(diff))}`;
  return diff > 0 ? `+${magnitude}` : `−${magnitude}`;
}

export default async function PulsePage() {
  await requireOwner();
  const supabase = await createClient();
  const cutoff90 = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const cutoff180 = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();
  const cutoff90Date = cutoff90.slice(0, 10);
  const cutoff180Date = cutoff180.slice(0, 10);

  // Current 90-day window plus the window before it: every gate shows
  // momentum, not just a level.
  const [
    issuedRes,
    registeredRes,
    payingRes,
    hitsRes,
    floorRes,
    prevIssuedRes,
    prevRegisteredRes,
    prevPayingRes,
    prevHitsRes,
    prevFloorRes,
    settingsRes,
    logRes,
  ] = await Promise.all([
    supabase
      .from("works")
      .select("id", { count: "exact", head: true })
      .gte("issued_at", cutoff90),
    supabase
      .from("works")
      .select("id", { count: "exact", head: true })
      .gte("registered_at", cutoff90),
    supabase
      .from("payments")
      .select("artist_id")
      .eq("status", "COLLECTED")
      .gte("collected_at", cutoff90Date),
    supabase
      .from("verify_hits")
      .select("id", { count: "exact", head: true })
      .gte("ts", cutoff90),
    supabase
      .from("payments")
      .select("amount_cents")
      .eq("status", "COLLECTED")
      .eq("kind", "FLOOR")
      .gte("collected_at", cutoff90Date),
    supabase
      .from("works")
      .select("id", { count: "exact", head: true })
      .gte("issued_at", cutoff180)
      .lt("issued_at", cutoff90),
    supabase
      .from("works")
      .select("id", { count: "exact", head: true })
      .gte("registered_at", cutoff180)
      .lt("registered_at", cutoff90),
    supabase
      .from("payments")
      .select("artist_id")
      .eq("status", "COLLECTED")
      .gte("collected_at", cutoff180Date)
      .lt("collected_at", cutoff90Date),
    supabase
      .from("verify_hits")
      .select("id", { count: "exact", head: true })
      .gte("ts", cutoff180)
      .lt("ts", cutoff90),
    supabase
      .from("payments")
      .select("amount_cents")
      .eq("status", "COLLECTED")
      .eq("kind", "FLOOR")
      .gte("collected_at", cutoff180Date)
      .lt("collected_at", cutoff90Date),
    supabase.from("settings").select("value").eq("key", "gates").maybeSingle(),
    supabase
      .from("log_entries")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const distinctArtists = (rows: unknown): number =>
    new Set(
      ((rows ?? []) as Array<{ artist_id: string | null }>)
        .map((p) => p.artist_id)
        .filter(Boolean),
    ).size;
  const sumCents = (rows: unknown): number =>
    ((rows ?? []) as Array<{ amount_cents: number }>).reduce(
      (total, p) => total + p.amount_cents,
      0,
    );

  const payingArtists = distinctArtists(payingRes.data);
  const floorCents = sumCents(floorRes.data);

  const currents: Record<
    string,
    { value: number; display: string; delta: string }
  > = {
    works_issued_90d: {
      value: issuedRes.count ?? 0,
      display: formatNumber(issuedRes.count ?? 0),
      delta: formatDelta((issuedRes.count ?? 0) - (prevIssuedRes.count ?? 0)),
    },
    works_registered_90d: {
      value: registeredRes.count ?? 0,
      display: formatNumber(registeredRes.count ?? 0),
      delta: formatDelta(
        (registeredRes.count ?? 0) - (prevRegisteredRes.count ?? 0),
      ),
    },
    paying_artists: {
      value: payingArtists,
      display: formatNumber(payingArtists),
      delta: formatDelta(payingArtists - distinctArtists(prevPayingRes.data)),
    },
    verify_hits_90d: {
      value: hitsRes.count ?? 0,
      display: formatNumber(hitsRes.count ?? 0),
      delta: formatDelta((hitsRes.count ?? 0) - (prevHitsRes.count ?? 0)),
    },
    collected_floor_90d: {
      value: floorCents / 100,
      display: formatMoney(floorCents),
      delta: formatDelta(
        Math.round((floorCents - sumCents(prevFloorRes.data)) / 100),
        "$",
      ),
    },
  };

  const targets = mergedTargets(
    (settingsRes.data as { value: unknown } | null)?.value,
  );
  const log = (logRes.data ?? []) as LogEntry[];
  const open = log.filter((e) => e.status === "OPEN");
  const closed = log.filter((e) => e.status === "DONE");

  return (
    <div>
      <div className="mb-8">
        <h1
          className="text-28 font-extrabold tracking-tight"
          style={{ fontStretch: "125%" }}
        >
          Pulse
        </h1>
        <p className="eyebrow mt-1 text-graphite">
          Gates and the operating log
        </p>
      </div>

      <section>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-hairline">
                <th scope="col" className="eyebrow py-2.5 pr-3 text-left font-medium text-graphite">
                  Metric
                </th>
                <th scope="col" className="eyebrow px-3 py-2.5 text-left font-medium text-graphite">
                  Current
                </th>
                <th scope="col" className="eyebrow px-3 py-2.5 text-left font-medium text-graphite">
                  Scale gate
                </th>
                <th scope="col" className="eyebrow px-3 py-2.5 text-left font-medium text-graphite">
                  Kill floor
                </th>
                <th scope="col" className="eyebrow py-2.5 pl-3 text-left font-medium text-graphite">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {GATE_METRICS.map((metric) => {
                const current = currents[metric.key] ?? {
                  value: 0,
                  display: "0",
                  delta: "±0",
                };
                const target = targets[metric.key] ?? {
                  scale_gate: null,
                  kill_floor: null,
                  flagged: true,
                };
                return (
                  <GateRow
                    key={metric.key}
                    metricKey={metric.key}
                    label={metric.label}
                    current={current.value}
                    currentDisplay={current.display}
                    delta={current.delta}
                    target={target}
                    status={gateStatus(current.value, target)}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 font-mono text-12 text-graphite">
          Ink tracking · vermilion gate hit · graphite below floor. Seeded
          targets carry [FLAG] until edited.
        </p>
      </section>

      <section className="mt-14">
        <h2 className="eyebrow mb-4 border-b border-hairline pb-2 text-graphite">
          The log — tasks, decisions, flags
        </h2>
        <AddLogForm />
        {log.length === 0 ? (
          <p className="py-6 font-mono text-14 text-graphite">
            Nothing logged yet.
          </p>
        ) : (
          <ul className="mt-6">
            {open.map((entry) => (
              <LogRow key={entry.id} entry={entry} />
            ))}
            {closed.map((entry) => (
              <LogRow key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
