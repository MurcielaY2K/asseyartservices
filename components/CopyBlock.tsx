"use client";

import { useEffect, useRef, useState } from "react";

/** Mono text block with copy-to-clipboard. */
export function CopyBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable: the text is selectable below.
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <p className="eyebrow text-graphite">{label}</p>
        <button
          type="button"
          onClick={copy}
          className="eyebrow cursor-pointer text-ink underline-offset-4 transition-colors duration-150 hover:underline"
          aria-live="polite"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-sm border border-hairline bg-buff px-4 py-3 font-mono text-12 leading-relaxed whitespace-pre-wrap text-ink">
        {text}
      </pre>
    </div>
  );
}
