import type { BmkgFeed, BmkgQuake } from "./types";

const AUTOGEMPA_URL = "https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json";
const GEMPA_TERKINI_URL =
  "https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json";
const GEMPA_DIRASAKAN_URL =
  "https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json";
const SHAKEMAP_BASE_URL = "https://data.bmkg.go.id/DataMKG/TEWS/";

const FETCH_TIMEOUT_MS = 8_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return "";
}

/** Mengubah number / string numerik (termasuk format "5,3") menjadi number. */
function parseFiniteNumber(value: unknown): number {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    return Number.parseFloat(value.trim().replace(",", "."));
  }
  return Number.NaN;
}

interface LatLon {
  lat: number;
  lon: number;
}

/**
 * Mem-parse field Coordinates BMKG ("lat,lon"), misalnya "-8.26,116.69".
 * Jika tidak valid, fallback ke Lintang ("8.26 LS") / Bujur ("116.69 BT").
 */
function parseCoordinates(
  raw: Record<string, unknown>,
): LatLon | null {
  const coordinates = asString(raw.Coordinates);
  if (coordinates) {
    const [latPart = "", lonPart = ""] = coordinates
      .split(",")
      .map((part) => part.trim());
    const lat = parseFiniteNumber(latPart);
    const lon = parseFiniteNumber(lonPart);
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      return { lat, lon };
    }
  }

  const lintang = asString(raw.Lintang);
  const bujur = asString(raw.Bujur);
  if (lintang && bujur) {
    const latValue = parseFiniteNumber(lintang);
    const lonValue = parseFiniteNumber(bujur);
    if (Number.isFinite(latValue) && Number.isFinite(lonValue)) {
      // LS = Lintang Selatan (negatif), LU = Lintang Utara (positif).
      // BB = Bujur Barat (negatif), BT = Bujur Timur (positif).
      const lat = lintang.toUpperCase().includes("LS")
        ? -Math.abs(latValue)
        : Math.abs(latValue);
      const lon = bujur.toUpperCase().includes("BB")
        ? -Math.abs(lonValue)
        : Math.abs(lonValue);
      return { lat, lon };
    }
  }

  return null;
}

/**
 * true hanya jika Potensi menyebut "berpotensi tsunami" dan bukan
 * "tidak berpotensi" (mis. "Tidak berpotensi tsunami" -> false).
 */
function hasTsunamiPotential(potensi: string | undefined): boolean {
  if (!potensi) {
    return false;
  }
  const normalized = potensi.toLowerCase();
  return (
    normalized.includes("berpotensi tsunami") &&
    !normalized.includes("tidak berpotensi")
  );
}

/** ID deterministik dari waktu + koordinat + magnitudo gempa. */
function makeDeterministicId(
  dateTime: string,
  tanggal: string,
  jam: string,
  lat: number,
  lon: number,
  magnitude: number,
): string {
  const stampSource = dateTime || `${tanggal} ${jam}`.trim();
  const slug = stampSource
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = slug || "gempa-bmkg";
  return `${base}_${lat}_${lon}_${magnitude}`;
}

function mapBmkgQuake(raw: unknown): BmkgQuake | null {
  if (!isRecord(raw)) {
    return null;
  }

  const coords = parseCoordinates(raw);
  if (!coords) {
    return null;
  }

  const magnitudeValue = parseFiniteNumber(raw.Magnitude);
  const magnitude = Number.isFinite(magnitudeValue) ? magnitudeValue : 0;

  const tanggal = asString(raw.Tanggal);
  const jam = asString(raw.Jam);
  const dateTime = asString(raw.DateTime);
  const potensi = asString(raw.Potensi) || undefined;
  const dirasakan = asString(raw.Dirasakan) || undefined;
  const shakemap = asString(raw.Shakemap);

  return {
    id: makeDeterministicId(
      dateTime,
      tanggal,
      jam,
      coords.lat,
      coords.lon,
      magnitude,
    ),
    tanggal,
    jam,
    dateTime,
    lat: coords.lat,
    lon: coords.lon,
    lintang: asString(raw.Lintang),
    bujur: asString(raw.Bujur),
    magnitude,
    kedalaman: asString(raw.Kedalaman),
    wilayah: asString(raw.Wilayah),
    ...(potensi ? { potensi } : {}),
    ...(dirasakan ? { dirasakan } : {}),
    ...(shakemap
      ? { shakemapUrl: SHAKEMAP_BASE_URL + shakemap.replace(/^\/+/, "") }
      : {}),
    hasTsunamiPotential: hasTsunamiPotential(potensi),
  };
}

/** Fetch JSON dengan cache Next.js 60 detik dan timeout 8 detik. Tidak pernah throw. */
async function fetchBmkgJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      next: { revalidate: 60 },
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as unknown;
  } catch (error) {
    console.warn(
      `[bmkg] Gagal mengambil ${url}:`,
      error instanceof Error ? error.message : error,
    );
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Payload BMKG berbentuk { Infogempa: { gempa: <object | object[]> } }. */
function getGempaPayload(payload: unknown): unknown {
  if (!isRecord(payload)) {
    return null;
  }
  const infogempa = payload.Infogempa;
  if (!isRecord(infogempa)) {
    return null;
  }
  return infogempa.gempa ?? null;
}

function extractSingleQuake(payload: unknown): unknown {
  const gempa = getGempaPayload(payload);
  if (Array.isArray(gempa)) {
    return gempa[0] ?? null;
  }
  return gempa;
}

function extractQuakeArray(payload: unknown): unknown[] {
  const gempa = getGempaPayload(payload);
  if (Array.isArray(gempa)) {
    return gempa;
  }
  return gempa ? [gempa] : [];
}

function toQuakes(payload: unknown): BmkgQuake[] {
  return extractQuakeArray(payload)
    .map(mapBmkgQuake)
    .filter((quake): quake is BmkgQuake => quake !== null);
}

/**
 * Mengambil feed gempa BMKG real-time (autogempa, gempaterkini,
 * gempadirasakan) secara paralel. Jika semua sumber gagal, mengembalikan
 * feed kosong dengan source "fallback" alih-alih melempar error.
 */
export async function getBmkgFeed(): Promise<BmkgFeed> {
  const [autogempaJson, gempaTerkiniJson, gempaDirasakanJson] =
    await Promise.all([
      fetchBmkgJson(AUTOGEMPA_URL),
      fetchBmkgJson(GEMPA_TERKINI_URL),
      fetchBmkgJson(GEMPA_DIRASAKAN_URL),
    ]);

  const latestFromAutogempa = autogempaJson
    ? mapBmkgQuake(extractSingleQuake(autogempaJson))
    : null;
  const recent = toQuakes(gempaTerkiniJson);
  const felt = toQuakes(gempaDirasakanJson);

  const latest = latestFromAutogempa ?? recent[0] ?? null;
  const hasAnyData = latest !== null || recent.length > 0 || felt.length > 0;

  return {
    latest,
    recent,
    felt,
    fetchedAt: new Date().toISOString(),
    source: hasAnyData ? "bmkg-live" : "fallback",
  };
}
