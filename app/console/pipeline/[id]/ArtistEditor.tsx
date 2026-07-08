"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { ARTIST_STAGES, CHANNELS, type Artist } from "@/lib/db/types";
import { addNote, updateArtist, type ActionState } from "../actions";

const initial: ActionState = {};

export function ArtistEditor({ artist }: { artist: Artist }) {
  const [state, action, pending] = useActionState(updateArtist, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="artist_id" value={artist.id} />
      <Field label="Name" htmlFor="ae-name">
        <Input id="ae-name" name="name" defaultValue={artist.name} required />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="IG handle" htmlFor="ae-ig">
          <Input
            id="ae-ig"
            name="ig_handle"
            defaultValue={artist.ig_handle ?? ""}
          />
        </Field>
        <Field label="TikTok handle" htmlFor="ae-tt">
          <Input
            id="ae-tt"
            name="tiktok_handle"
            defaultValue={artist.tiktok_handle ?? ""}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Stage" htmlFor="ae-stage">
          <Select id="ae-stage" name="stage" defaultValue={artist.stage}>
            {ARTIST_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Channel" htmlFor="ae-channel">
          <Select
            id="ae-channel"
            name="channel"
            defaultValue={artist.channel ?? ""}
          >
            <option value="">—</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field
        label="Other links"
        htmlFor="ae-links"
        hint="One URL per line."
      >
        <Textarea
          id="ae-links"
          name="other_links"
          rows={2}
          defaultValue={(artist.other_links ?? []).join("\n")}
        />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <p aria-live="polite" className="font-mono text-12 text-vermilion">
          {state.error ?? ""}
        </p>
      </div>
    </form>
  );
}

export function NoteForm({ artistId }: { artistId: string }) {
  const [state, action, pending] = useActionState(addNote, initial);
  const [body, setBody] = useState("");

  return (
    <form
      action={(fd) => {
        setBody("");
        action(fd);
      }}
      className="flex flex-col gap-2"
    >
      <input type="hidden" name="artist_id" value={artistId} />
      <label htmlFor="note-body" className="eyebrow text-graphite">
        Add note
      </label>
      <div className="flex gap-2">
        <Input
          id="note-body"
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What happened?"
          required
        />
        <Button type="submit" variant="primary" disabled={pending} className="shrink-0">
          {pending ? "…" : "Log"}
        </Button>
      </div>
      <p aria-live="polite" className="min-h-4 font-mono text-12 text-vermilion">
        {state.error ?? ""}
      </p>
    </form>
  );
}
