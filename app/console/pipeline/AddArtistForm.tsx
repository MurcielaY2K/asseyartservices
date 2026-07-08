"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { ARTIST_STAGES, CHANNELS } from "@/lib/db/types";
import { createArtist, type ActionState } from "./actions";

const initial: ActionState = {};

/** Inline, keyboard-fast add row. Opens closed to keep the ledger dense. */
export function AddArtistForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createArtist, initial);

  if (!open) {
    return (
      <div className="mb-6">
        <Button variant="primary" onClick={() => setOpen(true)}>
          Add artist
        </Button>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="mb-8 grid gap-4 border border-hairline bg-buff/50 p-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <Field label="Name" htmlFor="pa-name">
        <Input id="pa-name" name="name" required autoFocus />
      </Field>
      <Field label="IG handle" htmlFor="pa-ig">
        <Input id="pa-ig" name="ig_handle" placeholder="@" />
      </Field>
      <Field label="TikTok handle" htmlFor="pa-tt">
        <Input id="pa-tt" name="tiktok_handle" placeholder="@" />
      </Field>
      <Field label="Stage" htmlFor="pa-stage">
        <Select id="pa-stage" name="stage" defaultValue="LEAD">
          {ARTIST_STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Channel" htmlFor="pa-channel">
        <Select id="pa-channel" name="channel" defaultValue="IG">
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-5">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save artist"}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <p aria-live="polite" className="font-mono text-12 text-vermilion">
          {state.error ?? ""}
        </p>
      </div>
    </form>
  );
}
