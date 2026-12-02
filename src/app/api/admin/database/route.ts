import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/server/admin-auth";
import { getAdminClient, getSupabaseSetupHint } from "@/lib/server/supabase-admin";

export const runtime = "nodejs";

const DATABASE_TABLES = [
  "orders",
  "conference_registrations",
  "certificates",
  "membership_applications",
  "award_nominations",
  "award_registrations",
  "website_enquiries",
  "site_content",
  "abstract_submissions",
  "job_applications",
] as const;

const USER_ACCOUNTS_TABLE = "user_accounts";
const TABLES = [...DATABASE_TABLES, USER_ACCOUNTS_TABLE] as const;

type TableName = (typeof TABLES)[number];
type WorkflowTable = "website_enquiries" | "abstract_submissions" | "job_applications";

const allowedStatuses: Record<WorkflowTable, readonly string[]> = {
  website_enquiries: ["new", "in_progress", "resolved", "spam"],
  abstract_submissions: ["submitted", "in_review", "accepted", "rejected"],
  job_applications: ["submitted", "in_review", "shortlisted", "rejected"],
};

function isWorkflowTable(value: unknown): value is WorkflowTable {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(allowedStatuses, value);
}

export async function GET(req: NextRequest) {
  if (!(await isAdminRequest(req))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const table = req.nextUrl.searchParams.get("table") as TableName | null;
  if (!table || !TABLES.includes(table)) {
    return NextResponse.json({ error: "Choose a supported database table." }, { status: 400 });
  }
  const admin = getAdminClient();
  if (!admin) {
    return NextResponse.json({
      error: "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the deployment environment.",
    }, { status: 503 });
  }

  const isExport = req.nextUrl.searchParams.get("export") === "1";
  const requestedSort = req.nextUrl.searchParams.get("sort");
  const sortColumn =
    requestedSort && /^[A-Za-z_][A-Za-z0-9_]*$/.test(requestedSort)
      ? requestedSort
      : table === "certificates"
        ? "issued_date"
        : table === "site_content"
          ? "updated_at"
          : "created_at";
  const sortAscending = req.nextUrl.searchParams.get("direction") === "asc";
  const requestedPage = Number(req.nextUrl.searchParams.get("page") || 1);
  const pageSize = 50;
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  if (table === USER_ACCOUNTS_TABLE) {
    try {
      const accountPageSize = isExport ? 1000 : pageSize;
      const accountPageCount = isExport ? 100 : 1;
      const records: Record<string, unknown>[] = [];
      let accountTotal = 0;

      for (let accountPage = isExport ? 1 : page; accountPage <= (isExport ? accountPageCount : page); accountPage++) {
        const { data, error } = await admin.auth.admin.listUsers({ page: accountPage, perPage: accountPageSize });
        if (error) {
          console.error("Admin user account query failed:", error);
          return NextResponse.json({ error: "Could not load user accounts." }, { status: 503 });
        }
        accountTotal = data.total;
        records.push(...data.users.map((user) => {
          const metadata = user.user_metadata ?? {};
          return {
            id: user.id,
            full_name:
              (typeof metadata.full_name === "string" && metadata.full_name) ||
              (typeof metadata.name === "string" && metadata.name) ||
              null,
            email: user.email ?? null,
            phone: user.phone ?? null,
            provider: typeof user.app_metadata.provider === "string" ? user.app_metadata.provider : null,
            email_confirmed_at: user.email_confirmed_at ?? null,
            created_at: user.created_at,
            last_sign_in_at: user.last_sign_in_at ?? null,
          };
        }));
        if (!isExport || data.users.length < accountPageSize) break;
      }

      if (isExport) {
        records.sort((left, right) => {
          const leftValue = left[sortColumn];
          const rightValue = right[sortColumn];
          if (leftValue == null && rightValue == null) return 0;
          if (leftValue == null) return sortAscending ? -1 : 1;
          if (rightValue == null) return sortAscending ? 1 : -1;
          const comparison = String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: "base" });
          return sortAscending ? comparison : -comparison;
        });
      }

      return NextResponse.json({
        table,
        records: isExport ? records : records,
        total: accountTotal,
        page,
        pageSize: isExport ? accountTotal : pageSize,
        availableTables: TABLES,
      });
    } catch (error) {
      console.error("Admin user account query failed:", error);
      return NextResponse.json({ error: "Could not load user accounts." }, { status: 503 });
    }
  }

  if (isExport) {
    const batchSize = 1000;
    const records: Record<string, unknown>[] = [];
    let count = 0;

    for (let fromRow = 0; ; fromRow += batchSize) {
      const { data, error, count: batchCount } = await admin
        .from(table)
        .select("*", { count: "exact" })
        .order(sortColumn, { ascending: sortAscending })
        .range(fromRow, fromRow + batchSize - 1);

      if (error) {
        console.error(`Admin database export failed for ${table}:`, error);
        return NextResponse.json({ error: "Could not export database records." }, { status: 503 });
      }
      count = batchCount ?? count;
      records.push(...(data ?? []));
      if (!data?.length || data.length < batchSize) break;
    }

    return NextResponse.json({
      table,
      records,
      total: count,
      page: 1,
      pageSize: records.length,
      availableTables: TABLES,
    });
  }

  const { data, error, count } = await admin
    .from(table)
    .select("*", { count: "exact" })
    .order(sortColumn, { ascending: sortAscending })
    .range(from, to);

  if (error) {
    console.error(`Admin database query failed for ${table}:`, error);
    const setupHint = getSupabaseSetupHint(error);
    return NextResponse.json(
      {
        error: setupHint
          ? `Could not load ${table}: ${setupHint}`
          : `Could not load ${table}. Check the deployment server logs.`,
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    table,
    records: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
    availableTables: TABLES,
  });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminRequest(req))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (typeof body?.id !== "string") {
    return NextResponse.json({ error: "A record id is required." }, { status: 400 });
  }

  const requestedTable: unknown = body.table;
  if (!isWorkflowTable(requestedTable)) {
    return NextResponse.json({ error: "This status update is not supported." }, { status: 400 });
  }
  const table = requestedTable;
  if (typeof body.status !== "string" || !allowedStatuses[table].includes(body.status)) {
    return NextResponse.json({ error: "This status update is not supported." }, { status: 400 });
  }
  const admin = getAdminClient();
  if (!admin) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { error } = await admin
    .from(table)
    .update({ status: body.status, updated_at: new Date().toISOString() })
    .eq("id", body.id);
  if (error) {
    console.error("Could not update enquiry status:", error);
    return NextResponse.json({ error: "Could not update the enquiry." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
