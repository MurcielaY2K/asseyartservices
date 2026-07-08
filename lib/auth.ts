import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export function ownerEmail(): string {
  const email = process.env.OWNER_EMAIL;
  if (!email) {
    throw new Error("OWNER_EMAIL is not set");
  }
  return email.trim().toLowerCase();
}

export function isOwnerEmail(email: string | undefined | null): boolean {
  return !!email && email.trim().toLowerCase() === ownerEmail();
}

/**
 * Gate for every console page and server action. Anything short of a
 * session whose email matches OWNER_EMAIL is sent to /login.
 */
export async function requireOwner(): Promise<{ email: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isOwnerEmail(user.email)) {
    redirect("/login");
  }
  return { email: user.email as string };
}
