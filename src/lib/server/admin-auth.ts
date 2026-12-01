import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getAdminClient } from "@/lib/server/supabase-admin";
import type { NextRequest, NextResponse } from "next/server";

export const ADMIN_SESSION_COOKIE = "girsd_admin_session";

function getRequiredAdminClient() {
  const client = getAdminClient();
  if (!client) {
    throw new Error("Supabase service role is not configured.");
  }
  return client;
}

export async function getActiveAdminByEmail(email: string) {
  const { data, error } = await getRequiredAdminClient()
    .from("admin_users")
    .select("id, role")
    .eq("email", email)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * Creates a Supabase server client for server-side operations
 * This is the primary function used throughout the admin authentication system
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options as any)
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  );
}

export async function isAdminRequest(req: NextRequest): Promise<boolean> {
  const supabase = await createSupabaseServerClientForRequest(req);
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user) return false;

  // Check if user email is in the authorized admin allowlist
  if (!user.email) return false;
  return !!(await getActiveAdminByEmail(user.email));
}

/**
 * Creates a Supabase server client specifically for handling incoming requests
 * This is used in middleware and API routes to properly extract cookies from the request
 */
export async function createSupabaseServerClientForRequest(req: NextRequest) {
  const cookieStore = await cookies();
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options as CookieOptions)
          );
        },
      },
    }
  );
  return client;
}

export async function setAdminSession(res: NextResponse, userEmail: string): Promise<void> {
  // The session is managed by Supabase Auth cookies
  // We just need to ensure the user is authenticated
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user || user.email !== userEmail) {
    throw new Error("User not authenticated");
  }
}

export async function clearAdminSession(res: NextResponse): Promise<void> {
  const supabase = await createSupabaseServerClient();
  
  try {
    await supabase.auth.signOut();
  } catch (error) {
    console.error("Failed to clear admin session:", error);
    // Continue even if signOut fails - we want to clear local session too
  }
}

/**
 * Admin sign-in authentication function
 * Validates email/password via Supabase Auth and checks admin allowlist
 */
export async function signInAdmin(email: string, password: string) {
  // Validate environment configuration
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("your-project") || supabaseKey.includes("xxxx")) {
    throw new Error("Supabase is not properly configured. Please contact support.");
  }
  
  const supabase = await createSupabaseServerClient();
  
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      console.error("Supabase auth error:", error.message);
      throw error;
    }
    
    // Verify admin authorization through the server-only service-role client;
    // the allowlist table intentionally has no anon-user RLS policies.
    const adminClient = getRequiredAdminClient();
    const { data: adminUser, error: adminError } = await adminClient
      .from("admin_users")
      .select("id, role")
      .eq("email", email)
      .eq("is_active", true)
      .maybeSingle();
    
    if (adminError) throw adminError;
    if (!adminUser) {
      console.warn("Unauthorized admin login attempt.");
      await supabase.auth.signOut();
      throw new Error("Unauthorized: Email not in admin allowlist");
    }

    // Update last_login timestamp
    try {
      await adminClient
        .from("admin_users")
        .update({ last_login: new Date().toISOString() })
        .eq("email", email);
    } catch (updateError) {
      console.warn("Failed to update last_login timestamp:", updateError);
      // Don't fail the login if we can't update the timestamp
    }
    
    return { user: data.user, admin: adminUser };
  } catch (error) {
    console.error("Admin sign-in error:", error);
    throw error;
  }
}

/**
 * Check if user is admin using the current session
 * This function checks both authentication and authorization
 */
export async function checkAdminAuth(): Promise<{ isAdmin: boolean; user: any | null; error?: string }> {
  const supabase = await createSupabaseServerClient();
  
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return { isAdmin: false, user: null, error: "Not authenticated" };
    }

    if (!user.email || !(await getActiveAdminByEmail(user.email))) {
      return { isAdmin: false, user, error: "Not authorized" };
    }

    return { isAdmin: true, user, error: undefined };
  } catch (error) {
    console.error("Admin auth check error:", error);
    return { isAdmin: false, user: null, error: "Internal server error" };
  }
}

/**
 * Request password reset for admin users
 * Only sends email if the address is in the admin allowlist
 */
export async function requestPasswordReset(email: string) {
  // Validate environment configuration
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("your-project") || supabaseKey.includes("xxxx")) {
    throw new Error("Supabase is not properly configured. Please contact support.");
  }
  
  const supabase = await createSupabaseServerClient();
  
  // Verify email is in admin allowlist before sending reset
  // Don't reveal if email exists - return success silently for security
  if (!(await getActiveAdminByEmail(email))) {
    return { success: true };
  }
  
  try {
    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || "https://www.globalrsd.co.uk"
    ).replace(/\/+$/, "");
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/admin/reset-password`,
    });
    
    if (error) {
      console.error("Password reset email error:", error.message);
      throw error;
    }
    
    return { success: true };
  } catch (error) {
    console.error("Password reset request failed:", error);
    throw error;
  }
}

/**
 * Update password for authenticated user
 */
export async function updatePassword(newPassword: string) {
  // Validate environment configuration
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("your-project") || supabaseKey.includes("xxxx")) {
    throw new Error("Supabase is not properly configured. Please contact support.");
  }
  
  const supabase = await createSupabaseServerClient();
  
  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    
    if (error) {
      console.error("Password update error:", error.message);
      throw error;
    }
    
    return { success: true };
  } catch (error) {
    console.error("Password update failed:", error);
    throw error;
  }
}

