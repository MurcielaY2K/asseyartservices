"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { sendMagicLink, type LoginState } from "./actions";

const initial: LoginState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, initial);

  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-4">
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={pending}
        />
      </Field>
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? "Sending…" : "Send sign-in link"}
      </Button>
      <p aria-live="polite" className="min-h-5 font-mono text-12 text-graphite">
        {state.sent
          ? "If that address is the operator, a sign-in link is on its way."
          : (state.error ?? "")}
      </p>
    </form>
  );
}
