import type { Metadata } from "next";
import { Seal } from "@/components/Seal";
import { BRAND } from "@/lib/brand.config";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Operator sign-in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6">
      <Seal size={72} className="text-ink" />
      <div className="text-center">
        <h1
          className="text-28 font-extrabold tracking-tight"
          style={{ fontStretch: "125%" }}
        >
          {BRAND.name}
        </h1>
        <p className="eyebrow mt-2 text-graphite">Operator console</p>
      </div>
      <LoginForm />
    </main>
  );
}
