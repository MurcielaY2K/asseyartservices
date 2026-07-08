"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { createPayment, type ActionState } from "./actions";

const initial: ActionState = {};

interface Option {
  id: string;
  label: string;
}

export function AddPaymentForm({
  artists,
  works,
}: {
  artists: Option[];
  works: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createPayment, initial);

  if (!open) {
    return (
      <div className="mb-6">
        <Button variant="primary" onClick={() => setOpen(true)}>
          Add entry
        </Button>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="mb-8 grid gap-4 border border-hairline bg-buff/50 p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Field label="Product" htmlFor="pm-product">
        <Input
          id="pm-product"
          name="product"
          placeholder="Certificate + pack"
          required
          autoFocus
        />
      </Field>
      <Field label="Amount" htmlFor="pm-amount">
        <div className="flex gap-2">
          <Input
            id="pm-amount"
            name="amount"
            inputMode="decimal"
            placeholder="120"
            required
          />
          <Input
            aria-label="Currency"
            name="currency"
            defaultValue="USD"
            className="w-20 shrink-0"
          />
        </div>
      </Field>
      <Field
        label="Kind"
        htmlFor="pm-kind"
        hint="Floor is recurring and predictable; upside is variable."
      >
        <Select id="pm-kind" name="kind" defaultValue="FLOOR">
          <option value="FLOOR">FLOOR</option>
          <option value="UPSIDE">UPSIDE</option>
        </Select>
      </Field>
      <Field label="Status" htmlFor="pm-status">
        <Select id="pm-status" name="status" defaultValue="PENDING">
          <option value="PENDING">PENDING</option>
          <option value="COLLECTED">COLLECTED</option>
        </Select>
      </Field>
      <Field label="Artist" htmlFor="pm-artist">
        <Select id="pm-artist" name="artist_id" defaultValue="">
          <option value="">—</option>
          {artists.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Work (optional)" htmlFor="pm-work">
        <Select id="pm-work" name="work_id" defaultValue="">
          <option value="">—</option>
          {works.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Due date" htmlFor="pm-due">
        <Input id="pm-due" name="due_at" type="date" />
      </Field>
      <Field label="Note" htmlFor="pm-note">
        <Input id="pm-note" name="note" />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-4">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Add to ledger"}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Close
        </Button>
        <p aria-live="polite" className="font-mono text-12 text-vermilion">
          {state.error ?? ""}
        </p>
      </div>
    </form>
  );
}
