import type { Metadata } from "next";
import { Table, THead, TH, TRow, TD } from "@/components/ui/Table";
import { Tag } from "@/components/ui/Tag";
import { requireOwner } from "@/lib/auth";
import type { Payment } from "@/lib/db/types";
import { formatDate, formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { AddPaymentForm } from "./AddPaymentForm";
import { CollectButton } from "./CollectButton";

export const metadata: Metadata = { title: "Money" };

type PaymentRow = Payment & {
  artists: { name: string } | null;
  works: { title: string } | null;
};

function sum(entries: Payment[]): number {
  return entries.reduce((total, p) => total + p.amount_cents, 0);
}

export default async function MoneyPage() {
  await requireOwner();
  const supabase = await createClient();

  const [paymentsRes, artistsRes, worksRes] = await Promise.all([
    supabase
      .from("payments")
      .select("*, artists(name), works(title)")
      .order("created_at", { ascending: false }),
    supabase.from("artists").select("id, name").order("name"),
    supabase
      .from("works")
      .select("id, title")
      .neq("status", "DRAFT")
      .order("issued_at", { ascending: false }),
  ]);

  const payments = (paymentsRes.data ?? []) as PaymentRow[];
  const artists = (artistsRes.data ?? []) as Array<{ id: string; name: string }>;
  const works = (worksRes.data ?? []) as Array<{ id: string; title: string }>;

  // Doctrine: the headline is Collected. Pending is never summed into it.
  const collected = payments.filter((p) => p.status === "COLLECTED");
  const pending = payments.filter((p) => p.status === "PENDING");
  const cutoff30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const collected30 = collected.filter(
    (p) => p.collected_at && p.collected_at >= cutoff30,
  );
  const collectedFloor = collected.filter((p) => p.kind === "FLOOR");
  const collectedUpside = collected.filter((p) => p.kind === "UPSIDE");

  return (
    <div>
      <div className="mb-8">
        <h1
          className="text-28 font-extrabold tracking-tight"
          style={{ fontStretch: "125%" }}
        >
          Money
        </h1>
        <p className="eyebrow mt-1 text-graphite">
          A ledger. It records money; it does not move it.
        </p>
      </div>

      {/* Headline: collected only. */}
      <div className="mb-10 grid grid-cols-2 border-y border-ink lg:grid-cols-4">
        <div className="border-b border-hairline py-5 pr-6 lg:border-b-0">
          <p className="eyebrow text-graphite">Collected · 30 days</p>
          <p className="mt-2 font-mono text-40 font-semibold tracking-tight">
            {formatMoney(sum(collected30))}
          </p>
        </div>
        <div className="border-b border-hairline py-5 pr-6 lg:border-b-0 lg:border-l lg:border-l-hairline lg:pl-6">
          <p className="eyebrow text-graphite">Collected · total</p>
          <p className="mt-2 font-mono text-40 font-semibold tracking-tight">
            {formatMoney(sum(collected))}
          </p>
        </div>
        <div className="py-5 pr-6 lg:border-l lg:border-l-hairline lg:pl-6">
          <p className="eyebrow text-graphite">of which floor</p>
          <p className="mt-2 font-mono text-28 text-ink">
            {formatMoney(sum(collectedFloor))}
          </p>
          <p className="mt-1 font-mono text-12 text-graphite">
            recurring, predictable
          </p>
        </div>
        <div className="py-5 lg:border-l lg:border-l-hairline lg:pl-6">
          <p className="eyebrow text-graphite">of which upside</p>
          <p className="mt-2 font-mono text-28 text-ink">
            {formatMoney(sum(collectedUpside))}
          </p>
          <p className="mt-1 font-mono text-12 text-graphite">variable</p>
        </div>
      </div>

      <div className="mb-10 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="eyebrow text-graphite">Pending</p>
        <p className="font-mono text-20 text-graphite">
          {formatMoney(sum(pending))}
        </p>
        <p className="font-mono text-12 text-graphite italic">
          Pending is not revenue.
        </p>
      </div>

      <AddPaymentForm
        artists={artists.map((a) => ({ id: a.id, label: a.name }))}
        works={works.map((w) => ({ id: w.id, label: `${w.title} · ${w.id}` }))}
      />

      {payments.length === 0 ? (
        <p className="border-t border-hairline py-8 font-mono text-14 text-graphite">
          The ledger is empty.
        </p>
      ) : (
        <Table>
          <THead>
            <TH>Date</TH>
            <TH>Artist</TH>
            <TH>Work</TH>
            <TH>Product</TH>
            <TH>Collected</TH>
            <TH className="text-graphite">Pending</TH>
            <TH>Kind</TH>
            <TH>Due</TH>
            <TH>Note</TH>
            <TH />
          </THead>
          <tbody>
            {payments.map((payment) => (
              <TRow key={payment.id} className="hover:bg-buff/40">
                <TD className="whitespace-nowrap text-graphite">
                  {formatDate(payment.collected_at ?? payment.created_at)}
                </TD>
                <TD>{payment.artists?.name ?? "—"}</TD>
                <TD>{payment.works?.title ?? "—"}</TD>
                <TD>{payment.product}</TD>
                <TD className="whitespace-nowrap font-medium">
                  {payment.status === "COLLECTED"
                    ? formatMoney(payment.amount_cents, payment.currency)
                    : "—"}
                </TD>
                <TD className="whitespace-nowrap text-graphite">
                  {payment.status === "PENDING"
                    ? formatMoney(payment.amount_cents, payment.currency)
                    : "—"}
                </TD>
                <TD>
                  <Tag tone={payment.kind === "FLOOR" ? "ink" : "graphite"}>
                    {payment.kind}
                  </Tag>
                </TD>
                <TD className="whitespace-nowrap text-graphite">
                  {formatDate(payment.due_at)}
                </TD>
                <TD className="max-w-48 truncate text-graphite">
                  {payment.note ?? ""}
                </TD>
                <TD>
                  {payment.status === "PENDING" ? (
                    <CollectButton paymentId={payment.id} />
                  ) : null}
                </TD>
              </TRow>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
