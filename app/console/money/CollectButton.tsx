"use client";

import { useActionState } from "react";
import { markCollected, type ActionState } from "./actions";

const initial: ActionState = {};

export function CollectButton({ paymentId }: { paymentId: string }) {
  const [state, action, pending] = useActionState(markCollected, initial);
  return (
    <form action={action} className="inline-flex flex-col">
      <input type="hidden" name="payment_id" value={paymentId} />
      <button
        type="submit"
        disabled={pending}
        className="eyebrow cursor-pointer whitespace-nowrap text-ink underline-offset-4 transition-colors duration-150 hover:underline disabled:opacity-40"
      >
        {pending ? "…" : "Mark collected"}
      </button>
      {state.error ? (
        <span className="font-mono text-12 text-vermilion">{state.error}</span>
      ) : null}
    </form>
  );
}
