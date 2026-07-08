"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { LOG_KINDS, type LogEntry } from "@/lib/db/types";
import { formatDate } from "@/lib/format";
import { addLogEntry, closeLogEntry, type ActionState } from "./actions";

const initial: ActionState = {};

export function AddLogForm() {
  const [state, action, pending] = useActionState(addLogEntry, initial);
  const [body, setBody] = useState("");

  return (
    <form
      action={(fd) => {
        setBody("");
        action(fd);
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="w-36 shrink-0">
        <Select name="kind" aria-label="Entry kind" defaultValue="TASK">
          {LOG_KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </Select>
      </span>
      <Input
        name="body"
        aria-label="Entry body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="What needs doing, what was decided, or what is unresolved?"
        required
        className="min-w-48 flex-1"
      />
      <Button type="submit" disabled={pending} className="shrink-0">
        {pending ? "…" : "Log it"}
      </Button>
      <p aria-live="polite" className="w-full font-mono text-12 text-vermilion">
        {state.error ?? ""}
      </p>
    </form>
  );
}

function kindTone(kind: LogEntry["kind"]): string {
  if (kind === "FLAG") return "text-vermilion";
  if (kind === "DECISION") return "text-ink";
  return "text-graphite";
}

export function LogRow({ entry }: { entry: LogEntry }) {
  const [state, action, pending] = useActionState(closeLogEntry, initial);
  const [resolving, setResolving] = useState(false);
  const [body, setBody] = useState(entry.body);
  const done = entry.status === "DONE";

  return (
    <li className="border-b border-hairline py-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={`eyebrow w-20 shrink-0 font-medium ${done ? "text-graphite" : kindTone(entry.kind)}`}>
          {entry.kind}
        </span>
        {resolving ? (
          <form action={action} className="flex min-w-0 flex-1 flex-col gap-2">
            <input type="hidden" name="entry_id" value={entry.id} />
            <label htmlFor={`resolve-${entry.id}`} className="eyebrow text-graphite">
              Record the resolution to close this flag
            </label>
            <Input
              id={`resolve-${entry.id}`}
              name="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={pending}
                className="eyebrow cursor-pointer text-ink underline-offset-4 hover:underline disabled:opacity-40"
              >
                {pending ? "…" : "Close flag"}
              </button>
              <button
                type="button"
                onClick={() => setResolving(false)}
                className="eyebrow cursor-pointer text-graphite hover:text-ink"
              >
                Cancel
              </button>
            </div>
            {state.error ? (
              <p className="font-mono text-12 text-vermilion">{state.error}</p>
            ) : null}
          </form>
        ) : (
          <>
            <p
              className={`min-w-0 flex-1 font-mono text-14 ${done ? "text-graphite line-through" : "text-ink"}`}
            >
              {entry.body}
            </p>
            <span className="font-mono text-12 whitespace-nowrap text-graphite">
              {formatDate(entry.created_at)}
            </span>
            {entry.kind === "FLAG" && !done ? (
              <button
                type="button"
                onClick={() => setResolving(true)}
                className="eyebrow cursor-pointer whitespace-nowrap text-graphite transition-colors duration-150 hover:text-ink"
              >
                Resolve…
              </button>
            ) : (
              <form action={action}>
                <input type="hidden" name="entry_id" value={entry.id} />
                <button
                  type="submit"
                  disabled={pending}
                  className="eyebrow cursor-pointer whitespace-nowrap text-graphite transition-colors duration-150 hover:text-ink disabled:opacity-40"
                >
                  {pending ? "…" : done ? "Reopen" : "Done"}
                </button>
              </form>
            )}
          </>
        )}
      </div>
      {!resolving && state.error ? (
        <p className="mt-1 font-mono text-12 text-vermilion">{state.error}</p>
      ) : null}
    </li>
  );
}
