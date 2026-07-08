import { type EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { isOwnerEmail } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Magic-link landing: verifies the OTP, then gates on the owner allowlist. */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();

  let authError: string | null = null;
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    authError = error?.message ?? null;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    authError = error?.message ?? null;
  } else {
    authError = "Missing token";
  }

  if (!authError) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user && isOwnerEmail(user.email)) {
      return NextResponse.redirect(new URL("/console/registry", request.url));
    }
    // Signed in but not the operator: drop the session immediately.
    await supabase.auth.signOut();
  }

  return NextResponse.redirect(new URL("/login", request.url));
}
