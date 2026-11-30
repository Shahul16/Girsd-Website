import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/server/admin-auth";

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

  // Check if admin session exists using the proper Supabase client
  const supabase = await createSupabaseServerClient();
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    console.log("Middleware Debug:", {
      path: req.nextUrl.pathname,
      hasError: !!error,
      errorMessage: error?.message,
      hasUser: !!user,
      userEmail: user?.email,
    });

    if (error || !user) {
      const loginUrl = new URL("/admin/login", req.url);
      return NextResponse.redirect(loginUrl);
    }

    // Check if user email is in the authorized admin allowlist
    const { data: adminUser, error: adminError } = await supabase
      .from("admin_users")
      .select("id, role, is_active")
      .eq("email", user.email)
      .eq("is_active", true)
      .maybeSingle();

    if (adminError || !adminUser) {
      console.warn("Unauthorized admin access attempt by:", user.email);
      // Sign out unauthorized user
      await supabase.auth.signOut();
      const loginUrl = new URL("/admin/login", req.url);
      loginUrl.searchParams.set("error", "unauthorized");
      return NextResponse.redirect(loginUrl);
    }

    // Verify the session is still valid by checking for session data
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session) {
      const loginUrl = new URL("/admin/login", req.url);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  } catch (error) {
    console.error("Admin middleware error:", error);
    // On error, redirect to login to prevent silent failures
    const loginUrl = new URL("/admin/login", req.url);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: ["/admin/:path*"],
};