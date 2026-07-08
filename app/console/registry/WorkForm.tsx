"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { Certificate } from "@/components/certificate/Certificate";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { verifyUrl } from "@/lib/brand.config";
import {
  computeCertificateId,
  dimensionsInInches,
  normalizeDimensionsCm,
} from "@/lib/certificate-id";
import type { CertificatePayload, Work } from "@/lib/db/types";
import { todayISO } from "@/lib/format";
import { qrDataUrl } from "@/lib/qr";
import { artworkUrl } from "@/lib/storage";
import { createDraft, updateDraft, type ActionState } from "./actions";

interface ArtistOption {
  id: string;
  name: string;
}

interface WorkFormProps {
  artists: ArtistOption[];
  work?: Work;
}

const initialState: ActionState = {};

/**
 * Two-pane create/edit: form left, live certificate right. The ID
 * recomputes on every keystroke — the facts are the ID.
 */
export function WorkForm({ artists, work }: WorkFormProps) {
  const editing = !!work;
  const [state, action, pending] = useActionState(
    editing ? updateDraft : createDraft,
    initialState,
  );

  const [artistId, setArtistId] = useState(work?.artist_id ?? "");
  const [newArtistName, setNewArtistName] = useState("");
  const [artistName, setArtistName] = useState(work?.payload.artist ?? "");
  const [title, setTitle] = useState(work?.payload.title ?? "");
  const [year, setYear] = useState(
    work ? String(work.payload.year) : String(new Date().getFullYear()),
  );
  const [medium, setMedium] = useState(work?.payload.medium ?? "");
  const [dimsUnit, setDimsUnit] = useState<"cm" | "in">(
    work?.payload.dims_unit ?? "cm",
  );
  const [dimH, setDimH] = useState(String(work?.payload.dims_values?.[0] ?? ""));
  const [dimW, setDimW] = useState(String(work?.payload.dims_values?.[1] ?? ""));
  const [dimD, setDimD] = useState(String(work?.payload.dims_values?.[2] ?? ""));
  const [edition, setEdition] = useState(work?.payload.edition ?? "Unique");
  const [dateOfIssue, setDateOfIssue] = useState(
    work?.payload.date_of_issue ?? todayISO(),
  );
  const [statement, setStatement] = useState(work?.payload.statement ?? "");
  const [imagePreview, setImagePreview] = useState<string | null>(
    artworkUrl(work?.image_path ?? null),
  );

  const [liveId, setLiveId] = useState("AY-····-····-····-····");
  const [qr, setQr] = useState<string | null>(null);

  const dims = useMemo(() => {
    const values = [dimH, dimW, dimD]
      .filter((v) => v.trim() !== "")
      .map(Number);
    return values.length >= 2 && values.every((v) => Number.isFinite(v) && v > 0)
      ? values
      : null;
  }, [dimH, dimW, dimD]);

  const payload: CertificatePayload | null = useMemo(() => {
    const y = Number(year);
    if (
      !artistName.trim() ||
      !title.trim() ||
      !medium.trim() ||
      !edition.trim() ||
      !dims ||
      !Number.isInteger(y) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dateOfIssue)
    ) {
      return null;
    }
    return {
      artist: artistName,
      title,
      year: y,
      medium,
      dimensions_cm: normalizeDimensionsCm(dims, dimsUnit),
      edition,
      date_of_issue: dateOfIssue,
    };
  }, [artistName, title, year, medium, edition, dims, dimsUnit, dateOfIssue]);

  // The education: watch the ID change as the facts change.
  useEffect(() => {
    let cancelled = false;
    if (!payload) {
      setLiveId("AY-····-····-····-····");
      setQr(null);
      return;
    }
    computeCertificateId(payload).then((id) => {
      if (cancelled) return;
      setLiveId(id);
      qrDataUrl(verifyUrl(id), 256).then((url) => {
        if (!cancelled) setQr(url);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [payload]);

  function onImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setImagePreview(
      file ? URL.createObjectURL(file) : artworkUrl(work?.image_path ?? null),
    );
  }

  const previewData = {
    id: liveId,
    payload: payload ?? {
      artist: artistName || "—",
      title: title || "—",
      year: Number(year) || new Date().getFullYear(),
      medium: medium || "—",
      dimensions_cm: dims ? normalizeDimensionsCm(dims, dimsUnit) : "—",
      edition: edition || "—",
      date_of_issue: dateOfIssue,
    },
    statement: statement || undefined,
    dimensionsIn: dims ? dimensionsInInches(dims, dimsUnit) : undefined,
    imageUrl: imagePreview,
    qrDataUrl: qr,
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(320px,5fr)_6fr]">
      <form action={action} className="flex min-w-0 flex-col gap-5">
        {editing ? <input type="hidden" name="work_id" value={work.id} /> : null}
        {work?.payload.corrects ? (
          <input type="hidden" name="corrects" value={work.payload.corrects} />
        ) : null}
        <input type="hidden" name="artist_name" value={artistName} />

        <Field label="Artist" htmlFor="artist_id">
          <Select
            id="artist_id"
            name="artist_id"
            value={artistId}
            onChange={(e) => {
              setArtistId(e.target.value);
              const picked = artists.find((a) => a.id === e.target.value);
              if (picked) setArtistName(picked.name);
            }}
          >
            <option value="">New artist…</option>
            {artists.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </Field>

        {artistId === "" ? (
          <Field
            label="New artist name"
            htmlFor="new_artist_name"
            hint="Creates a Pipeline record at stage ORDER."
          >
            <Input
              id="new_artist_name"
              name="new_artist_name"
              value={newArtistName}
              onChange={(e) => {
                setNewArtistName(e.target.value);
                setArtistName(e.target.value);
              }}
              required
            />
          </Field>
        ) : null}

        <Field label="Title" htmlFor="title">
          <Input
            id="title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Year" htmlFor="year">
            <Input
              id="year"
              name="year"
              inputMode="numeric"
              pattern="\d{4}"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              required
            />
          </Field>
          <Field label="Edition" htmlFor="edition">
            <Input
              id="edition"
              name="edition"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              required
            />
          </Field>
        </div>

        <Field label="Medium" htmlFor="medium">
          <Input
            id="medium"
            name="medium"
            value={medium}
            onChange={(e) => setMedium(e.target.value)}
            required
          />
        </Field>

        <fieldset>
          <legend className="eyebrow mb-1.5 text-graphite">
            Dimensions (H × W × D)
          </legend>
          <div className="flex items-center gap-2">
            <Input
              aria-label={`Height in ${dimsUnit}`}
              name="dim_h"
              inputMode="decimal"
              value={dimH}
              onChange={(e) => setDimH(e.target.value)}
              required
            />
            <span className="font-mono text-14 text-graphite">×</span>
            <Input
              aria-label={`Width in ${dimsUnit}`}
              name="dim_w"
              inputMode="decimal"
              value={dimW}
              onChange={(e) => setDimW(e.target.value)}
              required
            />
            <span className="font-mono text-14 text-graphite">×</span>
            <Input
              aria-label={`Depth in ${dimsUnit} (optional)`}
              name="dim_d"
              inputMode="decimal"
              value={dimD}
              onChange={(e) => setDimD(e.target.value)}
            />
            <input type="hidden" name="dims_unit" value={dimsUnit} />
            <button
              type="button"
              onClick={() => setDimsUnit(dimsUnit === "cm" ? "in" : "cm")}
              className="eyebrow-12 min-h-11 shrink-0 cursor-pointer rounded-sm border border-hairline px-3 text-ink transition-colors duration-150 hover:border-ink"
              aria-label={`Unit: ${dimsUnit}. Switch to ${dimsUnit === "cm" ? "inches" : "centimetres"}.`}
            >
              {dimsUnit}
            </button>
          </div>
          <p className="mt-1.5 font-mono text-12 text-graphite">
            Stored in cm at one decimal; the ID binds the cm values.
          </p>
        </fieldset>

        <Field label="Date of issue" htmlFor="date_of_issue">
          <Input
            id="date_of_issue"
            name="date_of_issue"
            type="date"
            value={dateOfIssue}
            onChange={(e) => setDateOfIssue(e.target.value)}
            required
          />
        </Field>

        <Field
          label="Artist statement line (optional)"
          htmlFor="statement"
          hint={`${160 - statement.length} characters left. Appears after the certification statement; not part of the ID.`}
        >
          <Textarea
            id="statement"
            name="statement"
            rows={2}
            maxLength={160}
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
          />
        </Field>

        <Field label="Artwork image" htmlFor="image">
          <input
            id="image"
            name="image"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={onImageChange}
            className="w-full cursor-pointer rounded-sm border border-hairline bg-white px-3 py-2.5 font-mono text-12 text-graphite file:mr-3 file:cursor-pointer file:border-0 file:bg-buff file:px-3 file:py-1.5 file:font-mono file:text-12 file:text-ink"
          />
        </Field>

        <div className="flex items-center gap-4 border-t border-hairline pt-5">
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Saving…" : editing ? "Save draft" : "Create draft"}
          </Button>
          <p aria-live="polite" className="font-mono text-12 text-vermilion">
            {state.error ?? ""}
          </p>
        </div>
      </form>

      <div className="min-w-0">
        <div className="lg:sticky lg:top-10">
          <p className="eyebrow mb-3 text-graphite">
            Live preview · ID recomputes as facts change
          </p>
          <Certificate data={previewData} />
        </div>
      </div>
    </div>
  );
}
