import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Table, THead, TH, TRow, TD } from "@/components/ui/Table";
import { Tag, workStatusTone } from "@/components/ui/Tag";
import { requireOwner } from "@/lib/auth";
import type { Artist, Note, Payment, Work } from "@/lib/db/types";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { ArtistEditor, NoteForm } from "./ArtistEditor";

export const metadata: Metadata = { title: "Artist" };

export default async function ArtistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;
  const supabase = await createClient();

  const [artistRes, notesRes, worksRes, paymentsRes] = await Promise.all([
    supabase.from("artists").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("notes")
      .select("*")
      .eq("artist_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("works")
      .select("*")
      .eq("artist_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("payments")
      .select("*")
      .eq("artist_id", id)
      .order("created_at", { ascending: false }),
  ]);

  const artist = artistRes.data as Artist | null;
  if (!artist) notFound();
  const notes = (notesRes.data ?? []) as Note[];
  const works = (worksRes.data ?? []) as Work[];
  const payments = (paymentsRes.data ?? []) as Payment[];

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1
            className="text-28 font-extrabold tracking-tight"
            style={{ fontStretch: "125%" }}
          >
            {artist.name}
          </h1>
          <p className="eyebrow mt-1 text-graphite">
            {artist.stage} · {artist.channel ?? "no channel"} · since{" "}
            {formatDate(artist.created_at)}
          </p>
        </div>
        <div className="flex gap-4">
          {artist.ig_handle ? (
            <a
              href={`https://instagram.com/${artist.ig_handle}`}
              target="_blank"
              rel="noreferrer"
              className="eyebrow-12 text-ink underline-offset-4 hover:underline"
            >
              IG ↗
            </a>
          ) : null}
          {artist.tiktok_handle ? (
            <a
              href={`https://tiktok.com/@${artist.tiktok_handle}`}
              target="_blank"
              rel="noreferrer"
              className="eyebrow-12 text-ink underline-offset-4 hover:underline"
            >
              TikTok ↗
            </a>
          ) : null}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[2fr_3fr]">
        <section>
          <h2 className="eyebrow mb-4 border-b border-hairline pb-2 text-graphite">
            Record
          </h2>
          <ArtistEditor artist={artist} />
        </section>

        <div className="flex min-w-0 flex-col gap-10">
          <section>
            <h2 className="eyebrow mb-4 border-b border-hairline pb-2 text-graphite">
              Notes
            </h2>
            <NoteForm artistId={artist.id} />
            {notes.length === 0 ? (
              <p className="py-3 font-mono text-14 text-graphite">
                No notes yet.
              </p>
            ) : (
              <ul>
                {notes.map((note) => (
                  <li
                    key={note.id}
                    className="border-b border-hairline py-3 font-mono text-14"
                  >
                    <p className="text-ink">{note.body}</p>
                    <p className="mt-1 text-12 text-graphite">
                      {formatDateTime(note.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="eyebrow mb-4 border-b border-hairline pb-2 text-graphite">
              Works
            </h2>
            {works.length === 0 ? (
              <p className="py-3 font-mono text-14 text-graphite">
                No works on record.
              </p>
            ) : (
              <Table>
                <THead>
                  <TH>ID</TH>
                  <TH>Title</TH>
                  <TH>Status</TH>
                </THead>
                <tbody>
                  {works.map((work) => (
                    <TRow key={work.id}>
                      <TD className="whitespace-nowrap">
                        <Link
                          href={`/console/registry/${work.id}`}
                          className="text-ink underline-offset-4 hover:underline"
                        >
                          {work.status === "DRAFT" ? "DRAFT" : work.id}
                        </Link>
                      </TD>
                      <TD>{work.title}</TD>
                      <TD>
                        <Tag tone={workStatusTone(work.status)}>
                          {work.status}
                        </Tag>
                      </TD>
                    </TRow>
                  ))}
                </tbody>
              </Table>
            )}
          </section>

          <section>
            <h2 className="eyebrow mb-4 border-b border-hairline pb-2 text-graphite">
              Payments
            </h2>
            {payments.length === 0 ? (
              <p className="py-3 font-mono text-14 text-graphite">
                No ledger entries.{" "}
                <Link
                  href="/console/money"
                  className="text-ink underline underline-offset-4"
                >
                  Open Money
                </Link>
              </p>
            ) : (
              <Table>
                <THead>
                  <TH>Product</TH>
                  <TH>Amount</TH>
                  <TH>Kind</TH>
                  <TH>Status</TH>
                  <TH>Collected</TH>
                </THead>
                <tbody>
                  {payments.map((payment) => (
                    <TRow key={payment.id}>
                      <TD>{payment.product}</TD>
                      <TD
                        className={
                          payment.status === "COLLECTED"
                            ? "text-ink"
                            : "text-graphite"
                        }
                      >
                        {formatMoney(payment.amount_cents, payment.currency)}
                      </TD>
                      <TD className="text-graphite">{payment.kind}</TD>
                      <TD>
                        <Tag
                          tone={
                            payment.status === "COLLECTED" ? "ink" : "graphite"
                          }
                        >
                          {payment.status}
                        </Tag>
                      </TD>
                      <TD className="whitespace-nowrap text-graphite">
                        {formatDate(payment.collected_at)}
                      </TD>
                    </TRow>
                  ))}
                </tbody>
              </Table>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
