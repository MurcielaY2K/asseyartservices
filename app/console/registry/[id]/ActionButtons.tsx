"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import type { Work } from "@/lib/db/types";
import {
  deleteDraft,
  issueCorrection,
  issueWork,
  registerWork,
  type ActionState,
} from "../actions";

const initial: ActionState = {};

function ActionForm({
  action,
  workId,
  label,
  pendingLabel,
  variant,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  workId: string;
  label: string;
  pendingLabel: string;
  variant: "primary" | "secondary" | "ghost" | "danger";
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  return (
    <form action={formAction} className="inline-flex flex-col gap-1">
      <input type="hidden" name="work_id" value={workId} />
      <Button type="submit" variant={variant} disabled={pending}>
        {pending ? pendingLabel : label}
      </Button>
      {state.error ? (
        <p className="max-w-64 font-mono text-12 text-vermilion">{state.error}</p>
      ) : null}
    </form>
  );
}

export function IssueButton({ work }: { work: Work }) {
  return (
    <ActionForm
      action={issueWork}
      workId={work.id}
      label="Issue certificate"
      pendingLabel="Issuing…"
      variant="primary"
    />
  );
}

export function RegisterButton({ work }: { work: Work }) {
  return (
    <ActionForm
      action={registerWork}
      workId={work.id}
      label="Register"
      pendingLabel="Registering…"
      variant="primary"
    />
  );
}

export function IssueCorrectionButton({ work }: { work: Work }) {
  return (
    <ActionForm
      action={issueCorrection}
      workId={work.id}
      label="Issue correction"
      pendingLabel="Creating draft…"
      variant="ghost"
    />
  );
}

export function DeleteDraftButton({ work }: { work: Work }) {
  return (
    <ActionForm
      action={deleteDraft}
      workId={work.id}
      label="Delete draft"
      pendingLabel="Deleting…"
      variant="ghost"
    />
  );
}
