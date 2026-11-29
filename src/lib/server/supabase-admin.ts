import "server-only";
import { MEMBERSHIP_STATUSES } from "@/lib/status-normalization";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

/**
 * Server-side Supabase client using the SERVICE ROLE key.
 * Bypasses RLS — never import from client components.
 * Env (Railway → Variables): NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */
export function getAdminClient(): SupabaseClient | null {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const normalizedUrl =
    rawUrl && !rawUrl.includes("your-project.supabase.co")
      ? rawUrl.startsWith("http")
        ? rawUrl.replace(/\/+$/, "")
        : `https://${rawUrl.replace(/\/+$/, "")}`
      : undefined;

  const rawKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const serviceKey = rawKey && !rawKey.includes("xxxx") ? rawKey : undefined;

  if (!normalizedUrl || !serviceKey) {
    if (process.env.NODE_ENV === "development") {
      console.warn("⚠️ Admin Supabase client is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
    }
    return null;
  }
  
  try {
    const client = createClient(normalizedUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    
    if (process.env.NODE_ENV === "development") {
      console.log("✅ Admin Supabase client initialized successfully");
    }
    
    return client;
  } catch (error) {
    console.error("❌ Failed to initialize admin Supabase client:", error);
    return null;
  }
}

export function getSupabaseSetupHint(error: unknown): string | null {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error &&
          typeof error.message === "string"
        ? error.message
        : "";
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";

  if (message.includes("Supabase service role is not configured")) {
    return "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the deployment environment.";
  }
  if (
    ["42P01", "42703", "PGRST204", "PGRST205"].includes(code) ||
    /schema cache|relation .* does not exist|column .* does not exist/i.test(message)
  ) {
    return "Supabase tables or columns are missing or out of date. Run supabase/schema.sql, then apply any unapplied migrations in order: 20261123_email_verification.sql, 20261123_awards_workflow.sql, 20261127_site_management.sql, 20261127_awards_admin_review.sql, 20261127_awards_registration_fee_update.sql, and 20261128_cto_workflow_hardening.sql.";
  }
  return null;
}

/** Verifies a bearer JWT from the request and returns the Supabase user. */
export async function getUserFromRequest(req: Request): Promise<User | null> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;
  const admin = getAdminClient();
  if (!admin) return null;
  try {
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return null;
    return data.user;
  } catch {
    return null;
  }
}

/**
 * True ONLY when the user holds an explicitly APPROVED / ACTIVE membership.
 * Core rule: Merely registering or paying does NOT grant active member benefits.
 */
export async function hasActiveMembership(userId: string): Promise<boolean> {
  const admin = getAdminClient();
  if (!admin) return false;

  try {
    // 1. Check membership_applications for approved / active status
    const { data: appData, error: appError } = await admin
      .from("membership_applications")
      .select("id, status, valid_until")
      .eq("user_id", userId)
      .in("status", ["APPROVED", "ACTIVE_MEMBER", "Active"])
      .limit(1);

    if (!appError && appData && appData.length > 0) {
      const app = appData[0];
      if (!app.valid_until || new Date(app.valid_until) > new Date()) {
        return true;
      }
    }
  } catch {
    return false;
  }

  return false;
}
