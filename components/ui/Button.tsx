import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const styles: Record<Variant, string> = {
  // Vermilion is budgeted: one primary action per view.
  primary:
    "bg-vermilion text-paper border border-vermilion hover:bg-ink hover:border-ink",
  secondary:
    "bg-transparent text-ink border border-ink hover:bg-ink hover:text-paper",
  ghost:
    "bg-transparent text-graphite border border-hairline hover:border-ink hover:text-ink",
  danger:
    "bg-transparent text-vermilion border border-vermilion hover:bg-vermilion hover:text-paper",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({
  variant = "secondary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`eyebrow-12 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-sm px-4 py-2 transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
