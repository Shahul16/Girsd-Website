import { NextRequest, NextResponse } from "next/server";
import { signInAdmin } from "@/lib/server/admin-auth";
import { enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/**
 * Authenticates admin user with email/password via Supabase Auth
 * and verifies they are in the authorized admin allowlist.
 */
export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, "admin_login");
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  try {
    const { user } = await signInAdmin(email, password);
    
    const response = NextResponse.json({ ok: true, user: { email: user.email } });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Authentication failed";
    
    if (message.includes("Unauthorized") || message.includes("allowlist")) {
      return NextResponse.json(
        { error: "This email is not authorized for admin access." },
        { status: 403 }
      );
    }
    
    if (message.includes("Invalid login credentials") || message.includes("Email not confirmed")) {
      return NextResponse.json(
        { error: "Invalid email or password. Please try again." },
        { status: 401 }
      );
    }
    
    return NextResponse.json(
      { error: "Authentication failed. Please try again." },
      { status: 500 }
    );
  }
}
