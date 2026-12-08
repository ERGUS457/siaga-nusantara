export interface BmkgQuake {
  id: string;
  tanggal: string;
  jam: string;
  dateTime: string;
  lat: number;
  lon: number;
  lintang: string;
  bujur: string;
  magnitude: number;
  kedalaman: string;
  wilayah: string;
  potensi?: string;
  dirasakan?: string;
  shakemapUrl?: string;
  hasTsunamiPotential: boolean;
}

export interface BmkgFeed {
  latest: BmkgQuake | null;
  recent: BmkgQuake[];
  felt: BmkgQuake[];
  fetchedAt: string;
  source: "bmkg-live" | "fallback";
}

export type DisasterType =
  | "gempa"
  | "banjir"
  | "longsor"
  | "gunung_api"
  | "angin_kencang"
  | "kebakaran";

export type SeverityLevel = "waspada" | "siaga" | "awas";

export interface DisasterReport {
  id: number;
  reporter_name: string;
  disaster_type: DisasterType;
  severity: SeverityLevel;
  province: string;
  location_detail: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
  needs_help: boolean;
  verified_count: number;
  created_at: string;
}

export type CheckinStatus = "aman" | "butuh_bantuan" | "evakuasi";

export interface SafetyCheckin {
  id: number;
  person_name: string;
  city: string;
  province: string;
  status: CheckinStatus;
  note: string | null;
  contact_hint: string | null;
  created_at: string;
}

export interface EmergencyShelter {
  id: number;
  name: string;
  province: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  capacity: number;
  status: "aktif" | "siaga" | "penuh";
  phone: string | null;
  facilities: string | null;
}

export const INDONESIA_PROVINCES = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Sumatera Selatan",
  "Bengkulu",
  "Lampung",
  "DKI Jakarta",
  "Jawa Barat",
  "Banten",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Sulawesi Tengah",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Gorontalo",
  "Sulawesi Barat",
  "Maluku",
  "Maluku Utara",
  "Papua",
  "Papua Barat",
] as const;
