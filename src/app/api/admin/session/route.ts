import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClientForRequest } from "@/lib/server/admin-auth";

export async function GET(req: NextRequest) {
  const supabase = await createSupabaseServerClientForRequest(req);
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  
  // Check if user email is in the authorized admin allowlist
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("id, role")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!adminUser) {
    return NextResponse.json({ authenticated: false }, { status: 403 });
  }
  
  return NextResponse.json({ 
    authenticated: true, 
    user: { email: user.email, role: adminUser.role } 
  });
}

