import { NextResponse } from "next/server";
import { getSql } from "../../../lib/db";
import type {
  DisasterReport,
  DisasterType,
  SeverityLevel,
} from "../../../lib/types";

export const dynamic = "force-dynamic";

const DISASTER_TYPES: readonly DisasterType[] = [
  "gempa",
  "banjir",
  "longsor",
  "gunung_api",
  "angin_kencang",
  "kebakaran",
];

const SEVERITY_LEVELS: readonly SeverityLevel[] = [
  "waspada",
  "siaga",
  "awas",
];

function isDisasterType(value: string): value is DisasterType {
  return (DISASTER_TYPES as readonly string[]).includes(value);
}

function isSeverityLevel(value: string): value is SeverityLevel {
  return (SEVERITY_LEVELS as readonly string[]).includes(value);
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

function optionalFiniteNumber(
  value: unknown,
  min: number,
  max: number,
): { value: number | null; valid: boolean } {
  if (value === undefined || value === null) {
    return { value: null, valid: true };
  }
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value.trim().replace(",", "."))
        : Number.NaN;
  if (!Number.isFinite(num) || num < min || num > max) {
    return { value: null, valid: false };
  }
  return { value: num, valid: true };
}

function parsePositiveIntegerId(value: unknown): number | null {
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const province = searchParams.get("province")?.trim() || null;
    const typeParam = (
      searchParams.get("type") ?? searchParams.get("disaster_type")
    )?.trim();
    const type = typeParam ? typeParam.toLowerCase() : null;

    if (type !== null && !isDisasterType(type)) {
      return badRequest(
        `Filter type tidak valid. Pilihan: ${DISASTER_TYPES.join(", ")}`,
      );
    }

    const sql = getSql();
    const rows = (await sql`
      SELECT * FROM disaster_reports
      WHERE (${province}::text IS NULL OR province = ${province}::text)
        AND (${type}::text IS NULL OR disaster_type = ${type}::text)
      ORDER BY created_at DESC
      LIMIT 50
    `) as unknown as DisasterReport[];

    return NextResponse.json(rows);
  } catch (error) {
    console.error("[api/reports] GET gagal:", error);
    return NextResponse.json(
      { error: "Gagal mengambil laporan bencana" },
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

  const reporterName =
    typeof body.reporter_name === "string" ? body.reporter_name.trim() : "";
  if (!reporterName) {
    errors.push("reporter_name wajib diisi");
  } else if (reporterName.length > 200) {
    errors.push("reporter_name maksimal 200 karakter");
  }

  const disasterTypeRaw =
    typeof body.disaster_type === "string"
      ? body.disaster_type.trim().toLowerCase()
      : "";
  const disasterType: DisasterType | null = isDisasterType(disasterTypeRaw)
    ? disasterTypeRaw
    : null;
  if (!disasterType) {
    errors.push(`disaster_type harus salah satu dari: ${DISASTER_TYPES.join(", ")}`);
  }

  const severityRaw =
    typeof body.severity === "string"
      ? body.severity.trim().toLowerCase()
      : "";
  const severity: SeverityLevel | null = isSeverityLevel(severityRaw)
    ? severityRaw
    : null;
  if (!severity) {
    errors.push(`severity harus salah satu dari: ${SEVERITY_LEVELS.join(", ")}`);
  }

  const province =
    typeof body.province === "string" ? body.province.trim() : "";
  if (!province) {
    errors.push("province wajib diisi");
  } else if (province.length > 200) {
    errors.push("province maksimal 200 karakter");
  }

  const locationDetail =
    typeof body.location_detail === "string"
      ? body.location_detail.trim()
      : "";
  if (!locationDetail) {
    errors.push("location_detail wajib diisi");
  } else if (locationDetail.length > 1000) {
    errors.push("location_detail maksimal 1000 karakter");
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (!description) {
    errors.push("description wajib diisi");
  } else if (description.length > 5000) {
    errors.push("description maksimal 5000 karakter");
  }

  const latitude = optionalFiniteNumber(body.latitude, -90, 90);
  if (!latitude.valid) {
    errors.push("latitude harus berupa angka antara -90 dan 90");
  }

  const longitude = optionalFiniteNumber(body.longitude, -180, 180);
  if (!longitude.valid) {
    errors.push("longitude harus berupa angka antara -180 dan 180");
  }

  let needsHelp = false;
  if (body.needs_help !== undefined && body.needs_help !== null) {
    if (typeof body.needs_help === "boolean") {
      needsHelp = body.needs_help;
    } else {
      errors.push("needs_help harus berupa boolean");
    }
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
      INSERT INTO disaster_reports (
        reporter_name,
        disaster_type,
        severity,
        province,
        location_detail,
        latitude,
        longitude,
        description,
        needs_help
      ) VALUES (
        ${reporterName},
        ${disasterType},
        ${severity},
        ${province},
        ${locationDetail},
        ${latitude.value},
        ${longitude.value},
        ${description},
        ${needsHelp}
      )
      RETURNING *
    `) as unknown as DisasterReport[];

    const created = rows[0];
    if (!created) {
      return NextResponse.json(
        { error: "Gagal menyimpan laporan bencana" },
        { status: 500 },
      );
    }

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("[api/reports] POST gagal:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan laporan bencana" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request): Promise<NextResponse> {
  const body = await parseJsonBody(request);
  if (!body) {
    return badRequest("Body harus berupa JSON object yang valid");
  }

  const id = parsePositiveIntegerId(body.id);
  if (id === null) {
    return badRequest("id wajib berupa angka bulat positif");
  }

  try {
    const sql = getSql();
    const rows = (await sql`
      UPDATE disaster_reports
      SET verified_count = verified_count + 1
      WHERE id = ${id}
      RETURNING *
    `) as unknown as DisasterReport[];

    const updated = rows[0];
    if (!updated) {
      return NextResponse.json(
        { error: "Laporan tidak ditemukan" },
        { status: 404 },
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[api/reports] PATCH gagal:", error);
    return NextResponse.json(
      { error: "Gagal memverifikasi laporan bencana" },
      { status: 500 },
    );
  }
}
