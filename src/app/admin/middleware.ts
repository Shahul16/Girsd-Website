import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClientForRequest } from "@/lib/server/admin-auth";

export async function middleware(req: NextRequest) {
  // Skip middleware for API routes (they have their own auth checks)
  if (req.nextUrl.pathname.startsWith("/admin/api")) {
    return NextResponse.next();
  }

  // Skip middleware for login and password reset pages
  if (
    req.nextUrl.pathname === "/admin/login" ||
    req.nextUrl.pathname === "/admin/forgot-password" ||
    req.nextUrl.pathname === "/admin/reset-password"
  ) {
    return NextResponse.next();
  }

  // Check if admin session exists
  const supabase = createSupabaseServerClientForRequest(req);
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user) {
    const loginUrl = new URL("/admin/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  // Check if user email is in the authorized admin allowlist
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("id")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!adminUser) {
    // Sign out unauthorized user
    await supabase.auth.signOut();
    const loginUrl = new URL("/admin/login", req.url);
    loginUrl.searchParams.set("error", "unauthorized");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};