import "server-only";
import type { CSSProperties, ReactNode } from "react";
import { BRAND, publicDomain } from "@/lib/brand.config";
import type { Work } from "@/lib/db/types";
import { curvedText } from "@/lib/seal-geometry";
import { shortId } from "@/components/Seal";

/**
 * Satori templates for the social asset pack. Flexbox only (satori
 * constraint); fonts are supplied by the route. House rule everywhere:
 * the artwork renders at native aspect ratio inside a hairline plate —
 * never cropped, never distorted.
 */

const C = BRAND.colors;

export const CARD_SIZES = {
  feed: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
  data: { width: 1080, height: 1080 },
} as const;

export type CardFormat = keyof typeof CARD_SIZES;

export function isCardFormat(value: string): value is CardFormat {
  return value in CARD_SIZES;
}

const mono = (size: number, color: string, weight = 400): CSSProperties => ({
  fontFamily: "IBM Plex Mono",
  fontSize: size,
  color,
  fontWeight: weight,
});

const eyebrow = (size: number, color: string): CSSProperties => ({
  ...mono(size, color, 500),
  textTransform: "uppercase",
  letterSpacing: "0.08em",
});

/** The seal, drawn with border circles and per-character curved text. */
export function SealOG({ id, year, size }: { id: string; year: string; size: number }) {
  const s = size / 120;
  const ring = (r: number, width: number) => (
    <div
      style={{
        position: "absolute",
        left: 60 * s - r * s,
        top: 60 * s - r * s,
        width: r * 2 * s,
        height: r * 2 * s,
        border: `${width}px solid ${C.ink}`,
        borderRadius: "50%",
      }}
    />
  );
  // Wider letter step than the browser SVG seal: satori's glyph boxes
  // crowd at small raster sizes where vector text stays legible.
  const chars = [
    ...curvedText(BRAND.name, 60, 60, 44, "top", 13),
    ...curvedText(year, 60, 60, 44, "bottom", 13),
  ];

  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size }}>
      {ring(58, Math.max(1, Math.round(1.4 * s)))}
      {ring(54, Math.max(1, Math.round(1.4 * s)))}
      {ring(32, 1)}
      {chars.map((c, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: c.x * s - 7 * s,
            top: c.y * s - 7 * s,
            width: 14 * s,
            height: 14 * s,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `rotate(${c.rotate}deg)`,
            ...mono(9 * s, C.ink, 600),
          }}
        >
          {c.char}
        </div>
      ))}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 60 * s - 6 * s,
          width: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...mono(8.5 * s, C.ink, 600),
        }}
      >
        {shortId(id)}
      </div>
    </div>
  );
}

/** Artwork at native aspect ratio inside a hairline-framed plate. */
function Plate({
  imageUrl,
  height,
  padding = 40,
}: {
  imageUrl: string | null;
  height: number;
  padding?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height,
        border: `1px solid ${C.hairline}`,
        backgroundColor: "#ffffff",
        padding,
      }}
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      ) : (
        <div style={{ display: "flex", ...eyebrow(24, C.graphite) }}>
          {BRAND.name} · {BRAND.idPrefix}
        </div>
      )}
    </div>
  );
}

function Root({ format, children }: { format: CardFormat; children: ReactNode }) {
  const { width, height } = CARD_SIZES[format];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width,
        height,
        backgroundColor: C.paper,
        color: C.ink,
      }}
    >
      {children}
    </div>
  );
}

interface CardProps {
  work: Work;
  imageUrl: string | null;
  qrDataUrl?: string;
}

/** Feed card, 1080×1350 (4:5). No QR — the caption carries the link. */
export function FeedCard({ work, imageUrl }: CardProps) {
  const p = work.payload;
  const domain = publicDomain();
  return (
    <Root format="feed">
      <div
        style={{ display: "flex", flexDirection: "column", flex: 1, padding: 64 }}
      >
        <Plate imageUrl={imageUrl} height={780} />
        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <div
            style={{
              fontFamily: "Archivo Expanded",
              fontWeight: 800,
              fontSize: 58,
              letterSpacing: "-0.01em",
            }}
          >
            {p.artist}
          </div>
          <div style={{ display: "flex", marginTop: 18, ...mono(30, C.ink) }}>
            {p.title} · {p.year}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "auto",
            borderTop: `1px solid ${C.hairline}`,
            paddingTop: 36,
          }}
        >
          <SealOG id={work.id} year={p.date_of_issue.slice(0, 4)} size={120} />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", ...mono(26, C.ink, 600) }}>
              {work.id}
            </div>
            <div style={{ display: "flex", ...mono(22, C.graphite) }}>
              {domain}/v/{work.id}
            </div>
          </div>
        </div>
      </div>
    </Root>
  );
}

/** Story card, 1080×1920 (9:16). QR large enough to scan from a screen. */
export function StoryCard({ work, imageUrl, qrDataUrl }: CardProps) {
  const p = work.payload;
  const domain = publicDomain();
  return (
    <Root format="story">
      {/* Top ~220px and bottom ~300px stay clear of critical elements. */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          padding: "240px 72px 320px",
        }}
      >
        <Plate imageUrl={imageUrl} height={800} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 56,
            flex: 1,
          }}
        >
          <div
            style={{
              fontFamily: "Archivo Expanded",
              fontWeight: 800,
              fontSize: 52,
              letterSpacing: "-0.01em",
            }}
          >
            {p.artist}
          </div>
          <div style={{ display: "flex", marginTop: 16, ...mono(28, C.ink) }}>
            {p.title} · {p.year}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "auto",
              borderTop: `1px solid ${C.hairline}`,
              paddingTop: 40,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 20,
                paddingRight: 40,
              }}
            >
              <SealOG id={work.id} year={p.date_of_issue.slice(0, 4)} size={128} />
              <div style={{ display: "flex", ...mono(24, C.graphite) }}>
                {domain}/v/{work.id}
              </div>
            </div>
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt=""
                width={300}
                height={300}
                style={{ width: 300, height: 300 }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </Root>
  );
}

/** Data card, 1080×1080 (1:1): the ledger slide for carousels. */
export function DataCard({ work, imageUrl }: CardProps) {
  const p = work.payload;
  const rows: Array<[string, string]> = [
    ["Artist", p.artist],
    ["Title", p.title],
    ["Year", String(p.year)],
    ["Medium", p.medium],
    ["Dimensions", `${p.dimensions_cm} cm`],
    ["Edition", p.edition],
    ["Certificate", work.id],
  ];
  return (
    <Root format="data">
      <div
        style={{ display: "flex", flexDirection: "column", flex: 1, padding: 56 }}
      >
        <Plate imageUrl={imageUrl} height={430} padding={28} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 32,
            flex: 1,
          }}
        >
          {rows.map(([label, value]) => (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                borderBottom: `1px solid ${C.hairline}`,
                padding: "11px 0",
              }}
            >
              <div style={{ display: "flex", width: 280, ...eyebrow(20, C.graphite) }}>
                {label}
              </div>
              <div style={{ display: "flex", ...mono(24, C.ink, value === work.id ? 600 : 400) }}>
                {value}
              </div>
            </div>
          ))}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "auto",
              paddingTop: 20,
            }}
          >
            <SealOG id={work.id} year={p.date_of_issue.slice(0, 4)} size={96} />
            <div style={{ display: "flex", ...mono(22, C.graphite) }}>
              {publicDomain()}/v/{work.id}
            </div>
          </div>
        </div>
      </div>
    </Root>
  );
}
