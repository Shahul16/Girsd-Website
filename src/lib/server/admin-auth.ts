import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

export const ADMIN_SESSION_COOKIE = "girsd_admin_session";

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
              cookieStore.set(name, value, options)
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
  const supabase = createSupabaseServerClientForRequest(req);
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user) return false;

  // Check if user email is in the authorized admin allowlist
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("id")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  return !!adminUser;
}

export function createSupabaseServerClientForRequest(req: NextRequest) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            req.cookies.set(name, value);
          });
        },
      },
    }
  );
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
  await supabase.auth.signOut();
}

export async function signInAdmin(email: string, password: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) throw error;
  
  // Verify user is an authorized admin
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("id, role")
    .eq("email", email)
    .eq("is_active", true)
    .single();
  
  if (!adminUser) {
    await supabase.auth.signOut();
    throw new Error("Unauthorized: Email not in admin allowlist");
  }
  
  // Update last_login timestamp
  await supabase
    .from("admin_users")
    .update({ last_login: new Date().toISOString() })
    .eq("email", email);
  
  return { user: data.user, admin: adminUser };
}

export async function requestPasswordReset(email: string) {
  const supabase = await createSupabaseServerClient();
  
  // Verify email is in admin allowlist before sending reset
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("id")
    .eq("email", email)
    .eq("is_active", true)
    .single();
  
  if (!adminUser) {
    // Don't reveal if email exists - return success silently for security
    return { success: true };
  }
  
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/admin/reset-password`,
  });
  
  if (error) throw error;
  return { success: true };
}

export async function updatePassword(newPassword: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  
  if (error) throw error;
  return { success: true };
}
