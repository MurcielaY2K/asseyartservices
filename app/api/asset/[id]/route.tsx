import { ImageResponse } from "next/og";
import { NextResponse, type NextRequest } from "next/server";
import {
  CARD_SIZES,
  DataCard,
  FeedCard,
  StoryCard,
  isCardFormat,
} from "@/components/og/cards";
import { isOwnerEmail } from "@/lib/auth";
import { verifyUrl } from "@/lib/brand.config";
import type { Work } from "@/lib/db/types";
import { ogFonts } from "@/lib/og-fonts";
import { qrDataUrl } from "@/lib/qr";
import { artworkUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * PNG asset pack: /api/asset/{id}?format=feed|story|data
 * Owner-only until a work is registered; public thereafter (the assets
 * carry the same facts as the public verification page).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId);
  const format = request.nextUrl.searchParams.get("format") ?? "feed";
  if (!isCardFormat(format)) {
    return NextResponse.json(
      { error: "format must be feed, story, or data" },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("works")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  const work = data as Work | null;
  if (!work || work.status === "DRAFT") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!work.is_public) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !isOwnerEmail(user.email)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  }

  const imageUrl = artworkUrl(work.image_path);
  const qr =
    format === "story" ? await qrDataUrl(verifyUrl(work.id), 600) : undefined;

  const card =
    format === "feed" ? (
      <FeedCard work={work} imageUrl={imageUrl} />
    ) : format === "story" ? (
      <StoryCard work={work} imageUrl={imageUrl} qrDataUrl={qr} />
    ) : (
      <DataCard work={work} imageUrl={imageUrl} />
    );

  const response = new ImageResponse(card, {
    ...CARD_SIZES[format],
    fonts: await ogFonts(),
  });

  // A registered card is content-derived and effectively immutable, so
  // let the CDN absorb repeat renders (satori is CPU-heavy). Owner-only
  // previews of unregistered work must never be cached shared.
  response.headers.set(
    "Cache-Control",
    work.is_public
      ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
      : "private, no-store",
  );

  if (request.nextUrl.searchParams.get("download") === "1") {
    response.headers.set(
      "Content-Disposition",
      `attachment; filename="${work.id}-${format}.png"`,
    );
  }
  return response;
}
