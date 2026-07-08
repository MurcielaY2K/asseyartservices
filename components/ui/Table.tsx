import type { ReactNode } from "react";

/**
 * The registrar's table: hairline rules, mono data, no cards.
 * Wrap in an overflow container so dense tables scroll at 390px.
 */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse font-mono text-14">
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-hairline">{children}</tr>
    </thead>
  );
}

export function TH({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <th
      scope="col"
      className={`eyebrow px-3 py-2.5 text-left font-medium whitespace-nowrap text-graphite first:pl-0 last:pr-0 ${className}`}
    >
      {children}
    </th>
  );
}

export function TRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <tr
      className={`border-b border-hairline transition-colors duration-150 ${className}`}
    >
      {children}
    </tr>
  );
}

export function TD({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <td className={`px-3 py-3 align-top first:pl-0 last:pr-0 ${className}`}>
      {children}
    </td>
  );
}
