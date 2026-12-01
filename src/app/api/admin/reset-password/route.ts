import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClientForRequest } from "@/lib/server/admin-auth";
import { enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/**
 * Updates the password for the currently authenticated user (via recovery token).
 * The user must have a valid recovery session from the password reset email link.
 */
export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, "admin_login");
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const password = String(body?.password ?? "");

  if (!password) {
    return NextResponse.json(
      { error: "Password is required." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters long." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClientForRequest(req);

  try {
    // Update the user's password
    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      if (error.message.includes("session") || error.message.includes("token")) {
        return NextResponse.json(
          { error: "Invalid or expired reset session. Please request a new reset link." },
          { status: 400 }
        );
      }
      throw error;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Password reset failed:", error);
    return NextResponse.json(
      { error: "Failed to reset password. Please try again." },
      { status: 500 }
    );
  }
}