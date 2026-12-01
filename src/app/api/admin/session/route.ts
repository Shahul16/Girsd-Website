import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseServerClientForRequest,
  getActiveAdminByEmail,
} from "@/lib/server/admin-auth";

export async function GET(req: NextRequest) {
  const supabase = await createSupabaseServerClientForRequest(req);
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  
  const adminUser = user.email ? await getActiveAdminByEmail(user.email) : null;
  if (!adminUser) {
    return NextResponse.json({ authenticated: false }, { status: 403 });
  }
  
  return NextResponse.json({ 
    authenticated: true, 
    user: { email: user.email, role: adminUser.role } 
  });
}

