/* eslint-disable @next/next/no-img-element */
import { BRAND, publicDomain } from "@/lib/brand.config";
import type { CertificatePayload } from "@/lib/db/types";
import { formatDate } from "@/lib/format";
import { Seal } from "@/components/Seal";

export interface CertificateData {
  id: string;
  payload: CertificatePayload;
  statement?: string | undefined;
  dimensionsIn?: string | undefined;
  imageUrl?: string | null | undefined;
  qrDataUrl?: string | null | undefined;
}

export const CERTIFICATE_STATEMENT =
  "This document certifies that the work described above is an authentic, original work by the artist named, created in the year stated.";

export function certificateRows(
  payload: CertificatePayload,
  dimensionsIn?: string,
): Array<[string, string]> {
  return [
    ["Artist", payload.artist],
    ["Title", payload.title],
    ["Year", String(payload.year)],
    ["Medium", payload.medium],
    [
      "Dimensions",
      `${payload.dimensions_cm} cm${dimensionsIn ? ` · ${dimensionsIn} in` : ""}`,
    ],
    ["Edition", payload.edition],
    ["Date of issue", formatDate(payload.date_of_issue)],
  ];
}

/**
 * The on-screen certificate. A4 proportions; prints identically via the
 * print styles in globals.css. The PDF twin lives in CertificatePDF.tsx —
 * keep the two layouts in step.
 */
export function Certificate({ data }: { data: CertificateData }) {
  const { id, payload, statement, dimensionsIn, imageUrl, qrDataUrl } = data;
  const issueYear = payload.date_of_issue.slice(0, 4);
  const domain = publicDomain();

  return (
    <div
      className="print-certificate mx-auto flex w-full max-w-[640px] flex-col border border-hairline bg-white shadow-plate"
      style={{ aspectRatio: "210 / 297" }}
    >
      <div className="flex flex-1 flex-col p-[6%] pb-[5%]">
        {/* Header band */}
        <div className="flex items-start justify-between gap-4 border-b border-ink pb-3">
          <p className="eyebrow-12 font-medium text-ink">
            Certificate of Authenticity
          </p>
          <p
            className="text-14 font-extrabold tracking-tight text-ink"
            style={{ fontStretch: "125%" }}
          >
            {BRAND.name}
          </p>
        </div>

        {/* Artwork plate — never cropped, never distorted */}
        <div className="mt-5 flex min-h-40 flex-1 items-center justify-center border border-hairline bg-paper p-4">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`${payload.title}, ${payload.artist}`}
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <p className="eyebrow text-graphite">No image on file</p>
          )}
        </div>

        {/* Data table */}
        <div className="mt-5">
          {certificateRows(payload, dimensionsIn).map(([label, value]) => (
            <div
              key={label}
              className="flex items-baseline gap-4 border-b border-hairline py-1.5 first:border-t"
            >
              <p className="eyebrow w-[30%] shrink-0 text-graphite">{label}</p>
              {label === "Artist" ? (
                <p
                  className="text-20 font-extrabold tracking-tight text-ink"
                  style={{ fontStretch: "125%" }}
                >
                  {value}
                </p>
              ) : (
                <p className="font-mono text-12 text-ink">{value}</p>
              )}
            </div>
          ))}
        </div>

        {/* Statement */}
        <p className="mt-4 font-mono text-12 leading-relaxed text-ink">
          {CERTIFICATE_STATEMENT}
          {statement ? ` ${statement}` : ""}
        </p>

        {/* Signature lines */}
        <div className="mt-auto grid grid-cols-2 gap-8 pt-6">
          {["Artist signature", "Registrar"].map((who) => (
            <div key={who}>
              <div className="h-8 border-b border-ink" />
              <div className="mt-1 flex justify-between">
                <p className="eyebrow text-graphite">{who}</p>
                <p className="eyebrow text-graphite">Date</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer band */}
        <div className="mt-5 border-t border-ink pt-4">
          <div className="flex items-center justify-between gap-4">
            <Seal id={id} year={issueYear} size={64} className="shrink-0 text-ink" />
            <p className="font-mono text-14 font-semibold tracking-wide text-ink">
              {id}
            </p>
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code linking to ${domain}/v/${id}`}
                className="h-16 w-16 shrink-0"
              />
            ) : (
              <div className="h-16 w-16 shrink-0" aria-hidden />
            )}
          </div>
          <p className="mt-2 text-center font-mono text-[9px] tracking-wide text-graphite">
            Verify this certificate at {domain}/v/{id}
          </p>
        </div>
      </div>
    </div>
  );
}
