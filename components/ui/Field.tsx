import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

const inputClass =
  "w-full rounded-sm border border-hairline bg-white px-3 py-2.5 font-mono text-14 text-ink transition-colors duration-150 placeholder:text-graphite/60 focus:border-ink focus:outline-none disabled:bg-buff disabled:text-graphite";

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}

/** Label + control. Every field gets a visible label — no placeholder-only inputs. */
export function Field({ label, htmlFor, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="eyebrow text-graphite">
        {label}
      </label>
      {children}
      {hint ? <p className="font-mono text-12 text-graphite">{hint}</p> : null}
    </div>
  );
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${inputClass} ${className}`} {...props} />;
}

export function Select({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${inputClass} appearance-none ${className}`} {...props}>
      {children}
    </select>
  );
}
