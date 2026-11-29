import { NextRequest, NextResponse } from "next/server";
import { requestPasswordReset } from "@/lib/server/admin-auth";
import { enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/**
 * Requests a password reset email for an admin user.
 * Only sends email if the address is in the authorized admin allowlist.
 * Always returns success to prevent email enumeration.
 */
export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, "admin_login");
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();

  if (!email) {
    return NextResponse.json(
      { error: "Email is required." },
      { status: 400 }
    );
  }

  try {
    await requestPasswordReset(email);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Password reset request failed:", error);
    // Always return success to prevent email enumeration
    return NextResponse.json({ ok: true });
  }
}