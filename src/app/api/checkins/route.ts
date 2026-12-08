import { NextResponse } from "next/server";
import { getSql } from "../../../lib/db";
import type { CheckinStatus, SafetyCheckin } from "../../../lib/types";

export const dynamic = "force-dynamic";

const CHECKIN_STATUSES: readonly CheckinStatus[] = [
  "aman",
  "butuh_bantuan",
  "evakuasi",
];

function isCheckinStatus(value: string): value is CheckinStatus {
  return (CHECKIN_STATUSES as readonly string[]).includes(value);
}

function badRequest(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}

async function parseJsonBody(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return null;
    }
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** String opsional: undefined/null/string kosong -> null (valid); tipe lain -> tidak valid. */
function optionalString(
  value: unknown,
): { value: string | null; valid: boolean } {
  if (value === undefined || value === null) {
    return { value: null, valid: true };
  }
  if (typeof value !== "string") {
    return { value: null, valid: false };
  }
  const trimmed = value.trim();
  return { value: trimmed === "" ? null : trimmed, valid: true };
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const province = searchParams.get("province")?.trim() || null;
    const q = searchParams.get("q")?.trim() || null;

    const sql = getSql();
    const rows = (await sql`
      SELECT * FROM safety_checkins
      WHERE (${province}::text IS NULL OR province = ${province}::text)
        AND (${q}::text IS NULL
          OR person_name ILIKE ('%' || ${q}::text || '%')
          OR city ILIKE ('%' || ${q}::text || '%'))
      ORDER BY created_at DESC
      LIMIT 50
    `) as unknown as SafetyCheckin[];

    return NextResponse.json(rows);
  } catch (error) {
    console.error("[api/checkins] GET gagal:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data check-in" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const body = await parseJsonBody(request);
  if (!body) {
    return badRequest("Body harus berupa JSON object yang valid");
  }

  const errors: string[] = [];

  const personName =
    typeof body.person_name === "string" ? body.person_name.trim() : "";
  if (!personName) {
    errors.push("person_name wajib diisi");
  } else if (personName.length > 200) {
    errors.push("person_name maksimal 200 karakter");
  }

  const city = typeof body.city === "string" ? body.city.trim() : "";
  if (!city) {
    errors.push("city wajib diisi");
  } else if (city.length > 200) {
    errors.push("city maksimal 200 karakter");
  }

  const province =
    typeof body.province === "string" ? body.province.trim() : "";
  if (!province) {
    errors.push("province wajib diisi");
  } else if (province.length > 200) {
    errors.push("province maksimal 200 karakter");
  }

  const statusRaw =
    typeof body.status === "string" ? body.status.trim().toLowerCase() : "";
  const status: CheckinStatus | null = isCheckinStatus(statusRaw)
    ? statusRaw
    : null;
  if (!status) {
    errors.push(`status harus salah satu dari: ${CHECKIN_STATUSES.join(", ")}`);
  }

  const note = optionalString(body.note);
  if (!note.valid) {
    errors.push("note harus berupa string");
  } else if (note.value !== null && note.value.length > 1000) {
    errors.push("note maksimal 1000 karakter");
  }

  const contactHint = optionalString(body.contact_hint);
  if (!contactHint.valid) {
    errors.push("contact_hint harus berupa string");
  } else if (contactHint.value !== null && contactHint.value.length > 200) {
    errors.push("contact_hint maksimal 200 karakter");
  }

  if (errors.length > 0) {
    return NextResponse.json(
      { error: errors.join("; "), errors },
      { status: 400 },
    );
  }

  try {
    const sql = getSql();
    const rows = (await sql`
      INSERT INTO safety_checkins (
        person_name,
        city,
        province,
        status,
        note,
        contact_hint
      ) VALUES (
        ${personName},
        ${city},
        ${province},
        ${status},
        ${note.value},
        ${contactHint.value}
      )
      RETURNING *
    `) as unknown as SafetyCheckin[];

    const created = rows[0];
    if (!created) {
      return NextResponse.json(
        { error: "Gagal menyimpan check-in" },
        { status: 500 },
      );
    }

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("[api/checkins] POST gagal:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan check-in" },
      { status: 500 },
    );
  }
}
