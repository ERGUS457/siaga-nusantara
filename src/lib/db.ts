import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let cachedSql: NeonQueryFunction<false, false> | undefined;

/**
 * Mengembalikan client Neon PostgreSQL (singleton per proses serverless).
 * Koneksi dibuat malas (lazy) agar import modul tidak gagal saat
 * DATABASE_URL belum tersedia, misalnya saat build.
 */
export function getSql(): NeonQueryFunction<false, false> {
  if (cachedSql) {
    return cachedSql;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL belum diatur. Salin .env.example ke .env.local dan isi dengan koneksi Neon PostgreSQL Anda.",
    );
  }

  cachedSql = neon(connectionString);
  return cachedSql;
}
