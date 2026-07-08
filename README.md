# ASSAY

Certification and provenance infrastructure for independent artists. ASSAY is
not a platform artists join — it is a service whose outputs live on the
artist's own surfaces: a museum-grade certificate of authenticity, a permanent
public verification link, and a pack of feed- and story-ready certificate
cards. It certifies facts, never quality.

## What's here

- **Console** (`/console`, auth-gated to a single operator):
  - **Registry** — draft, issue, and register certificates; PDF export.
    Certificate IDs are content-derived (SHA-256 of the canonical facts), so
    the ID recomputes live as facts change and any alteration breaks the match.
  - **Studio** — per-work social asset pack (feed 1080×1350, story 1080×1920
    with scannable QR, data card 1080×1080) plus caption and bio-link blocks.
  - **Pipeline** — DM-native artist tracker with fixed stage vocabulary.
  - **Money** — a ledger, not a processor. The headline is Collected;
    pending is never summed into a headline figure.
  - **Pulse** — scale-gate / kill-floor metrics with inline-editable targets,
    and the operating log (tasks, decisions, flags).
- **Public**: `/` (a verification box and nothing else), `/v/{id}`
  (the verification page; every load logs a hit), `/privacy`, `/terms`.

## Stack

Next.js (App Router) · TypeScript strict · Tailwind CSS 4 (tokens generated
from `lib/brand.config.ts` — renaming the company is a one-file change) ·
Supabase (Postgres, magic-link auth allowlisted to `OWNER_EMAIL`, storage) ·
`@react-pdf/renderer` for the certificate PDF · `next/og` (satori) for the
asset pack · `qrcode` for QR data URLs.

Fonts: Archivo (variable, expanded display cuts) and IBM Plex Mono via
`next/font/google` for the site; static TTF instances in `public/fonts/` are
embedded into the PDF and the PNG assets.

## Setup

1. Create a Supabase project. In **SQL Editor**, run `supabase/schema.sql`
   (tables, RLS, the `artworks` storage bucket, and one seeded demo work).
2. In **Auth → URL configuration**, set the site URL to your deploy origin
   (magic links land on `/auth/confirm`).
3. Copy `.env.example` to `.env.local` and fill in:

   | Variable | Meaning |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key (public reads) |
   | `SUPABASE_SERVICE_ROLE_KEY` | server-side only: storage writes, verify-hit inserts |
   | `OWNER_EMAIL` | the one address allowed into the console |
   | `NEXT_PUBLIC_DOMAIN` | public domain printed on certificates and assets |

4. `npm install && npm run dev`

`npm test` runs the certificate-ID unit tests; `npm run typecheck` runs
strict TypeScript.

## Deploy

Push to Vercel; zero config. Set the five environment variables in the
project settings. `assay.example` in `lib/brand.config.ts` is the fallback
domain — set `NEXT_PUBLIC_DOMAIN` at deploy instead of editing code.

## Operating loop

A referral lands in Instagram DMs → add the artist in **Pipeline** and log the
conversation as notes → draft the work in **Registry** with the artist watching
the ID form from the facts, then issue and register it → open **Studio**,
download the pack, and send it back through the same DM thread with the caption
block → record what they paid in **Money** (pending until it is actually
collected) → watch **Pulse** for the gates and log every decision and flag
where you will see them again.
