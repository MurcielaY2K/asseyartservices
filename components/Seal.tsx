import { BRAND } from "@/lib/brand.config";
import { curvedText } from "@/lib/seal-geometry";

interface SealProps {
  /** Rendered across the center in Plex Mono; omit for the plain mark. */
  id?: string;
  /** Issue year, curved along the bottom arc. */
  year?: number | string;
  size?: number;
  className?: string;
}

/**
 * The ASSAY seal: double circle outline, brand name curved along the top
 * arc, issue year along the bottom, short certificate ID across the center.
 * Inherits color via currentColor — ink by default, vermilion where a
 * registered state warrants it.
 */
export function Seal({ id, year, size = 96, className }: SealProps) {
  const topChars = curvedText(BRAND.name, 60, 60, 45, "top", 9);
  const yearText = year ? String(year) : "";
  const bottomChars = yearText
    ? curvedText(yearText, 60, 60, 45, "bottom", 9)
    : [];
  const centerText = id ? shortId(id) : BRAND.idPrefix;

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={
        id ? `${BRAND.name} seal, certificate ${id}` : `${BRAND.name} seal`
      }
    >
      <circle cx="60" cy="60" r="58" fill="none" stroke="currentColor" />
      <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" />
      <circle
        cx="60"
        cy="60"
        r="33"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.75"
      />
      {topChars.map((c, i) => (
        <text
          key={`t${i}`}
          x={c.x}
          y={c.y}
          transform={`rotate(${c.rotate} ${c.x} ${c.y})`}
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="currentColor"
          style={{ fontFamily: "var(--font-plex-mono), monospace" }}
        >
          {c.char}
        </text>
      ))}
      {bottomChars.map((c, i) => (
        <text
          key={`b${i}`}
          x={c.x}
          y={c.y}
          transform={`rotate(${c.rotate} ${c.x} ${c.y})`}
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="currentColor"
          style={{ fontFamily: "var(--font-plex-mono), monospace" }}
        >
          {c.char}
        </text>
      ))}
      <text
        x="60"
        y="63.5"
        textAnchor="middle"
        fontSize={id ? 9 : 14}
        fontWeight="600"
        fill="currentColor"
        style={{ fontFamily: "var(--font-plex-mono), monospace" }}
        letterSpacing="0.5"
      >
        {centerText}
      </text>
    </svg>
  );
}

/** AY-3F0A-9C21-B7E4-52D9 → 3F0A·52D9: first and last group. */
export function shortId(id: string): string {
  const groups = id.split("-").slice(1);
  if (groups.length < 2) return id;
  return `${groups[0]}·${groups[groups.length - 1]}`;
}
