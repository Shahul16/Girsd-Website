import { NextRequest, NextResponse } from "next/server";
import { signInAdmin } from "@/lib/server/admin-auth";
import { enforceRateLimit } from "@/lib/server/rate-limit";
import { cookies } from "next/headers";

export const runtime = "nodejs";

/**
 * Authenticates admin user with email/password via Supabase Auth
 * and verifies they are in the authorized admin allowlist.
 * Returns the authentication response, Supabase handles session cookies automatically.
 */
export async function POST(req: NextRequest) {
  // Rate limiting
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
    const { user, admin } = await signInAdmin(email, password);
    
    console.log("Admin login successful:", {
      email: user.email,
      userId: user.id,
      adminRole: admin.role,
    });
    
    // Get cookies that were set during the session creation
    const cookieHeader = req.headers.get("cookie");
    console.log("Login request had cookies:", cookieHeader ? cookieHeader.substring(0, 100) : "none");

    // The session is now stored in Supabase Auth cookies (HTTP-only)
    // Return success response
    const response = NextResponse.json({ 
      ok: true, 
      message: "Login successful",
      user: { 
        email: user.email,
        id: user.id,
        role: admin.role,
      } 
    });
    
    console.log("Login response sent. Cookies should be set automatically by Supabase.");

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Authentication failed";
    
    console.error("Admin login error:", {
      email,
      errorMessage: message,
      errorStack: error instanceof Error ? error.stack : undefined,
    });
    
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
    
    // Log the full error for debugging
    console.error("Admin login failed with unexpected error:", error);
    
    return NextResponse.json(
      { error: "Authentication failed. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * GET handler for checking current admin status
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = require("@/lib/server/admin-auth").createSupabaseServerClientForRequest(req);
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      return NextResponse.json(
        { 
          authenticated: false,
          message: "Not authenticated",
        },
        { status: 401 }
      );
    }
    
    // Check if user is in admin allowlist
    const { data: adminUser } = await supabase
      .from("admin_users")
      .select("id, role, is_active")
      .eq("email", user.email)
      .eq("is_active", true)
      .single();
    
    if (!adminUser) {
      return NextResponse.json(
        {
          authenticated: true,
          authorized: false,
          message: "User is authenticated but not authorized for admin access",
        },
        { status: 403 }
      );
    }
    
    return NextResponse.json({
      authenticated: true,
      authorized: true,
      user: {
        email: user.email,
        role: adminUser.role,
      },
    });
  } catch (error) {
    console.error("Admin status check error:", error);
    return NextResponse.json(
      { error: "Failed to check admin status" },
      { status: 500 }
    );
  }
}

