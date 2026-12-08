# SiagaNusantara

Portal pemantauan kebencanaan Indonesia real-time yang ramah masyarakat, dirancang untuk membantu warga memantau gempa BMKG, melaporkan kondisi lapangan, mengabari status keselamatan keluarga, menemukan posko evakuasi terdekat, dan mengakses panduan penyelamatan darurat 1-ketuk.

## Kolaborasi 3 Agen AI

- **Antigravity**: Arsitektur sistem, desain Hallmark (*Furrow*), provisi database Neon PostgreSQL, integrasi halaman utama, serta deployment GitHub & Vercel.
- **OpenCode**: Layer backend Next.js API (`/api/disasters`, `/api/reports`, `/api/checkins`, `/api/shelters`), integrasi BMKG real-time (`autogempa`, `gempaterkini`, `gempadirasakan`), dan query Neon serverless.
- **GitHub Copilot CLI**: Komponen interaktif keselamatan warga (`IndonesiaSurveyMap`, `CitizenActionModal`, `EmergencySurvivalKit`) dengan standar aksesibilitas dan verifikasi Hallmark sloplint.

## Teknologi

- **Framework**: Next.js 15 (App Router, TypeScript strict)
- **Data Kebencanaan**: API Publik Resmi BMKG (`data.bmkg.go.id`)
- **Database**: Neon PostgreSQL (`@neondatabase/serverless`, region `aws-ap-southeast-1`)
- **Hosting**: Vercel
- **Desain**: Hallmark *Furrow* (manila paper kontras tinggi untuk keterbacaan luar ruangan)

## Menjalankan Secara Lokal

```bash
cp .env.example .env.local
# Isi DATABASE_URL dari Neon Tech
npm install
npm run dev
```
