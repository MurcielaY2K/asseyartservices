/**
 * Per-character placement for text curved along a circular arc.
 * Used by both the browser Seal (inline SVG) and the PDF Seal
 * (@react-pdf/renderer's Svg has no <textPath>), so both render
 * identically from the same math.
 */
export interface CurvedChar {
  char: string;
  x: number;
  y: number;
  /** degrees, applied around (x, y) */
  rotate: number;
}

export function curvedText(
  text: string,
  cx: number,
  cy: number,
  radius: number,
  position: "top" | "bottom",
  stepDeg: number,
): CurvedChar[] {
  const chars = [...text];
  const total = (chars.length - 1) * stepDeg;
  const centerDeg = position === "top" ? -90 : 90;

  return chars.map((char, i) => {
    // Top text runs clockwise; bottom runs counter-clockwise so glyph
    // tops face outward on both arcs, hallmark-style.
    const offset = (i - (chars.length - 1) / 2) * stepDeg;
    const deg = position === "top" ? centerDeg + offset : centerDeg - offset;
    const rad = (deg * Math.PI) / 180;
    return {
      char,
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
      rotate: position === "top" ? deg + 90 : deg - 90,
    };
  });
}
