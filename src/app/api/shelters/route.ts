import { NextResponse } from "next/server";
import { getSql } from "../../../lib/db";
import type { EmergencyShelter } from "../../../lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const province = searchParams.get("province")?.trim() || null;
    const q = searchParams.get("q")?.trim() || null;

    const sql = getSql();
    const rows = (await sql`
      SELECT * FROM emergency_shelters
      WHERE (${province}::text IS NULL OR province = ${province}::text)
        AND (${q}::text IS NULL
          OR name ILIKE ('%' || ${q}::text || '%')
          OR city ILIKE ('%' || ${q}::text || '%')
          OR address ILIKE ('%' || ${q}::text || '%'))
      ORDER BY province ASC, name ASC
    `) as unknown as EmergencyShelter[];

    return NextResponse.json(rows);
  } catch (error) {
    console.error("[api/shelters] GET gagal:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data tempat evakuasi" },
      { status: 500 },
    );
  }
}
