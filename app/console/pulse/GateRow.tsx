"use client";

import { useActionState, useState } from "react";
import type { GateTarget } from "@/lib/db/types";
import type { GateStatus } from "@/lib/gates";
import { updateGateTarget, type ActionState } from "./actions";

const initial: ActionState = {};

const DOT: Record<GateStatus, { className: string; label: string }> = {
  TRACKING: { className: "bg-ink", label: "tracking" },
  GATE_HIT: { className: "bg-vermilion", label: "gate hit" },
  BELOW_FLOOR: { className: "bg-graphite", label: "below floor" },
  UNSET: { className: "border border-graphite bg-transparent", label: "unset" },
};

export function GateRow({
  metricKey,
  label,
  current,
  currentDisplay,
  delta,
  target,
  status,
}: {
  metricKey: string;
  label: string;
  current: number;
  currentDisplay: string;
  /** Preformatted difference vs the prior 90-day window, e.g. "+4". */
  delta: string;
  target: GateTarget;
  status: GateStatus;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updateGateTarget, initial);
  const dot = DOT[status];

  const targetCell = (value: number | null) =>
    value === null ? "—" : new Intl.NumberFormat("en-US").format(value);

  return (
    <>
      <tr className="border-b border-hairline font-mono text-14">
        <td className="py-3 pr-3">
          {label}
          {target.flagged ? (
            <span className="eyebrow ml-2 text-graphite">[FLAG]</span>
          ) : null}
        </td>
        <td className="px-3 py-3 font-medium" title={String(current)}>
          {currentDisplay}
          <span className="ml-2 text-12 font-normal text-graphite">
            {delta} / 90d
          </span>
        </td>
        {editing ? (
          <td colSpan={2} className="px-3 py-2">
            <form action={action} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="metric" value={metricKey} />
              <label className="flex items-center gap-1.5">
                <span className="eyebrow text-graphite">Gate</span>
                <input
                  name="scale_gate"
                  defaultValue={target.scale_gate ?? ""}
                  inputMode="numeric"
                  className="w-24 rounded-sm border border-hairline bg-white px-2 py-1.5 font-mono text-14 focus:border-ink focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-1.5">
                <span className="eyebrow text-graphite">Floor</span>
                <input
                  name="kill_floor"
                  defaultValue={target.kill_floor ?? ""}
                  inputMode="numeric"
                  className="w-24 rounded-sm border border-hairline bg-white px-2 py-1.5 font-mono text-14 focus:border-ink focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={pending}
                className="eyebrow cursor-pointer text-ink underline-offset-4 hover:underline disabled:opacity-40"
                onClick={() => {
                  // Collapse after the action round-trips.
                  setTimeout(() => setEditing(false), 400);
                }}
              >
                {pending ? "…" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="eyebrow cursor-pointer text-graphite hover:text-ink"
              >
                Cancel
              </button>
              {state.error ? (
                <span className="w-full font-mono text-12 text-vermilion">
                  {state.error}
                </span>
              ) : null}
            </form>
          </td>
        ) : (
          <>
            <td className="px-3 py-3 text-graphite">
              {targetCell(target.scale_gate)}
            </td>
            <td className="px-3 py-3 text-graphite">
              {targetCell(target.kill_floor)}
            </td>
          </>
        )}
        <td className="py-3 pl-3">
          <span className="flex items-center gap-3">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-sm ${dot.className}`}
              role="img"
              aria-label={dot.label}
              title={dot.label}
            />
            {!editing ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="eyebrow cursor-pointer text-graphite transition-colors duration-150 hover:text-ink"
              >
                Edit
              </button>
            ) : null}
          </span>
        </td>
      </tr>
    </>
  );
}
