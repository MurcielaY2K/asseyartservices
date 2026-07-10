"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { idExpectedPattern, normalizeIdInput } from "@/lib/certificate-id";

export function VerifyBox() {
  const router = useRouter();
  const [value, setValue] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const id = normalizeIdInput(value);
    if (id) router.push(`/v/${encodeURIComponent(id)}`);
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-2">
      <label htmlFor="certificate-id" className="eyebrow text-graphite">
        Enter a certificate ID
      </label>
      <div className="flex">
        <input
          id="certificate-id"
          name="certificate-id"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={idExpectedPattern()}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus
          className="min-w-0 flex-1 rounded-sm rounded-r-none border border-r-0 border-ink bg-white px-4 py-3 font-mono text-14 tracking-wide text-ink placeholder:text-graphite/50 focus:outline-none"
        />
        <button
          type="submit"
          className="eyebrow-12 shrink-0 cursor-pointer rounded-sm rounded-l-none border border-ink bg-ink px-5 text-paper transition-colors duration-150 hover:bg-vermilion hover:border-vermilion"
        >
          Verify
        </button>
      </div>
    </form>
  );
}
