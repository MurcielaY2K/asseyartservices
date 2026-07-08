/** Public URL for an object in the artworks bucket. Client-safe. */
export function artworkUrl(imagePath: string | null): string | null {
  if (!imagePath) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/artworks/${imagePath}`;
}
