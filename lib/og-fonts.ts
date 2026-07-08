import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

export interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 500 | 600 | 800;
  style: "normal";
}

let cached: OgFont[] | null = null;

/** Fonts for satori, loaded once per server as ArrayBuffers. */
export async function ogFonts(): Promise<OgFont[]> {
  if (cached) return cached;
  const dir = path.join(process.cwd(), "public", "fonts");
  const load = async (file: string) => {
    const buf = await readFile(path.join(dir, file));
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  };
  cached = [
    { name: "IBM Plex Mono", data: await load("IBMPlexMono-Regular.ttf"), weight: 400, style: "normal" },
    { name: "IBM Plex Mono", data: await load("IBMPlexMono-Medium.ttf"), weight: 500, style: "normal" },
    { name: "IBM Plex Mono", data: await load("IBMPlexMono-SemiBold.ttf"), weight: 600, style: "normal" },
    { name: "Archivo Expanded", data: await load("ArchivoExpanded-ExtraBold.ttf"), weight: 800, style: "normal" },
  ];
  return cached;
}
