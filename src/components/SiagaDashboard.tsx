"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Compass,
  ExternalLink,
  Megaphone,
  Phone,
  RefreshCw,
  ShieldCheck,
  ThumbsUp,
} from "lucide-react";
import type {
  BmkgFeed,
  BmkgQuake,
  DisasterReport,
  EmergencyShelter,
  SafetyCheckin,
} from "@/lib/types";
import { INDONESIA_PROVINCES } from "@/lib/types";
import IndonesiaSurveyMap from "@/components/IndonesiaSurveyMap";
import CitizenActionModal from "@/components/CitizenActionModal";
import EmergencySurvivalKit from "@/components/EmergencySurvivalKit";

export interface SiagaDashboardProps {
  initialFeed: BmkgFeed;
  initialReports: DisasterReport[];
  initialCheckins: SafetyCheckin[];
  initialShelters: EmergencyShelter[];
}

const DISASTER_LABELS: Record<string, string> = {
  gempa: "Gempa bumi",
  banjir: "Banjir",
  longsor: "Tanah longsor",
  gunung_api: "Gunung api",
  angin_kencang: "Angin kencang",
  kebakaran: "Kebakaran",
};

const SEVERITY_LABELS: Record<string, string> = {
  waspada: "Waspada",
  siaga: "Siaga",
  awas: "Awas",
};

const CHECKIN_LABELS: Record<string, string> = {
  aman: "Aman",
  evakuasi: "Sedang evakuasi",
  butuh_bantuan: "Butuh bantuan",
};

function formatShortTime(iso: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function SiagaDashboard({
  initialFeed,
  initialReports,
  initialCheckins,
  initialShelters,
}: SiagaDashboardProps) {
  const [feed, setFeed] = useState<BmkgFeed>(initialFeed);
  const [reports, setReports] = useState<DisasterReport[]>(initialReports);
  const [checkins, setCheckins] = useState<SafetyCheckin[]>(initialCheckins);
  const [shelters] = useState<EmergencyShelter[]>(initialShelters);

  const [quakeTab, setQuakeTab] = useState<"recent" | "felt">("recent");
  const [selectedQuakeId, setSelectedQuakeId] = useState<string | null>(
    initialFeed.latest?.id ?? null
  );
  const [refreshing, setRefreshing] = useState(false);

  const [reportProvince, setReportProvince] = useState("");
  const [checkinQuery, setCheckinQuery] = useState("");
  const [shelterProvince, setShelterProvince] = useState("");
  const [shelterQuery, setShelterQuery] = useState("");
  const [verifyingId, setVerifyingId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"report" | "checkin">("report");

  const activeQuakes = quakeTab === "recent" ? feed.recent : feed.felt;
  const mapQuakes = useMemo(() => {
    const map = new Map<string, BmkgQuake>();
    if (feed.latest) map.set(feed.latest.id, feed.latest);
    for (const q of feed.recent) map.set(q.id, q);
    for (const q of feed.felt) map.set(q.id, q);
    return Array.from(map.values());
  }, [feed]);

  const featuredQuake = useMemo(() => {
    if (selectedQuakeId) {
      const found = mapQuakes.find((q) => q.id === selectedQuakeId);
      if (found) return found;
    }
    return feed.latest ?? feed.recent[0] ?? null;
  }, [selectedQuakeId, mapQuakes, feed]);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [dRes, rRes, cRes] = await Promise.all([
        fetch("/api/disasters", { cache: "no-store" }),
        fetch("/api/reports", { cache: "no-store" }),
        fetch("/api/checkins", { cache: "no-store" }),
      ]);
      if (dRes.ok) {
        const dJson = (await dRes.json()) as BmkgFeed;
        setFeed(dJson);
      }
      if (rRes.ok) {
        const rJson = (await rRes.json()) as DisasterReport[];
        setReports(rJson);
      }
      if (cRes.ok) {
        const cJson = (await cRes.json()) as SafetyCheckin[];
        setCheckins(cJson);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleVerifyReport = async (id: number) => {
    setVerifyingId(id);
    try {
      const res = await fetch("/api/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        const updated = (await res.json()) as DisasterReport;
        setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      }
    } finally {
      setVerifyingId(null);
    }
  };

  const filteredReports = useMemo(() => {
    if (!reportProvince) return reports;
    return reports.filter((r) => r.province === reportProvince);
  }, [reports, reportProvince]);

  const filteredCheckins = useMemo(() => {
    const q = checkinQuery.trim().toLowerCase();
    if (!q) return checkins;
    return checkins.filter(
      (c) =>
        c.person_name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.province.toLowerCase().includes(q)
    );
  }, [checkins, checkinQuery]);

  const filteredShelters = useMemo(() => {
    const q = shelterQuery.trim().toLowerCase();
    return shelters.filter((s) => {
      if (shelterProvince && s.province !== shelterProvince) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q)
      );
    });
  }, [shelters, shelterProvince, shelterQuery]);

  const openAction = (tab: "report" | "checkin") => {
    setModalTab(tab);
    setModalOpen(true);
  };

  return (
    <div className="sn-page">
      <header className="sn-header">
        <div className="container sn-header-inner">
          <a href="#peta" className="sn-brand">
            <span className="sn-brand-mark" aria-hidden="true">
              <Compass size={16} />
            </span>
            SiagaNusantara
          </a>

          <nav className="sn-nav" aria-label="Navigasi utama">
            <a href="#peta">Peta survei</a>
            <a href="#gempa">Data BMKG</a>
            <a href="#warga">Laporan &amp; selamat</a>
            <a href="#posko">Posko evakuasi</a>
            <a href="#panduan">Panduan darurat</a>
          </nav>

          <div className="sn-header-actions">
            <button
              type="button"
              className="btn btn--safe"
              onClick={() => openAction("checkin")}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              Saya selamat
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => openAction("report")}
            >
              <Megaphone size={16} aria-hidden="true" />
              Lapor kejadian
            </button>
          </div>
        </div>
      </header>

      <main className="sn-main">
        <section id="peta" className="sn-hero">
          <div className="container sn-hero-grid">
            <div className="sn-hero-copy">
              <h1>Pantau bencana Indonesia, lindungi keluarga.</h1>
              <p className="sn-hero-lead">
                Data gempa BMKG real-time, laporan warga, status keselamatan
                keluarga, dan posko evakuasi dalam satu papan survei cepat.
              </p>

              <div className="sn-hero-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => openAction("report")}
                >
                  <Megaphone size={16} aria-hidden="true" />
                  Lapor kejadian
                </button>
                <button
                  type="button"
                  className="btn btn--safe"
                  onClick={() => openAction("checkin")}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Kabari saya selamat
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={refreshAll}
                  disabled={refreshing}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  {refreshing ? "Memuat..." : "Muat ulang"}
                </button>
              </div>

              {featuredQuake ? (
                <article
                  className="sn-entry"
                  aria-label="Catatan gempa BMKG terbaru"
                >
                  <div className="sn-entry-head">
                    <span>Gempa terbaru BMKG</span>
                    <span className="sn-mono">
                      {featuredQuake.tanggal} {featuredQuake.jam}
                    </span>
                  </div>
                  <div className="sn-entry-body">
                    <div className="sn-quake-hero-row">
                      <span className="sn-quake-mag">
                        M {featuredQuake.magnitude.toFixed(1)}
                      </span>
                      <span className="sn-quake-loc">
                        {featuredQuake.wilayah}
                      </span>
                    </div>
                    <div className="sn-quake-grid">
                      <div className="sn-quake-cell">
                        <span className="sn-cell-label">Kedalaman</span>
                        <span className="sn-cell-val">
                          {featuredQuake.kedalaman}
                        </span>
                      </div>
                      <div className="sn-quake-cell">
                        <span className="sn-cell-label">Koordinat</span>
                        <span className="sn-cell-val">
                          {featuredQuake.lat.toFixed(2)},{" "}
                          {featuredQuake.lon.toFixed(2)}
                        </span>
                      </div>
                      <div className="sn-quake-cell">
                        <span className="sn-cell-label">Sumber</span>
                        <span className="sn-cell-val">
                          {feed.source === "bmkg-live" ? "BMKG Live" : "Cache"}
                        </span>
                      </div>
                    </div>
                    <div className="sn-quake-foot">
                      <span
                        className={
                          featuredQuake.hasTsunamiPotential
                            ? "sn-chip sn-chip--alert"
                            : "sn-chip sn-chip--safe"
                        }
                      >
                        <Activity size={14} aria-hidden="true" />
                        {featuredQuake.hasTsunamiPotential
                          ? "Berpotensi tsunami, segera evakuasi"
                          : featuredQuake.potensi || "Tidak berpotensi tsunami"}
                      </span>
                      {featuredQuake.shakemapUrl ? (
                        <a
                          href={featuredQuake.shakemapUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn--sm"
                        >
                          Lihat shakemap
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              ) : null}
            </div>

            <div>
              <IndonesiaSurveyMap
                quakes={mapQuakes}
                reports={reports}
                shelters={shelters}
                selectedQuakeId={selectedQuakeId}
                onSelectQuake={(q) => setSelectedQuakeId(q.id)}
              />
            </div>
          </div>
        </section>

        <section id="gempa" className="sn-band sn-band--sheet">
          <div className="container">
            <div className="sn-band-head">
              <div>
                <h2>Catatan gempa bumi BMKG</h2>
                <p>
                  Klik baris gempa untuk menyorot titik episenter pada peta
                  survei di atas.
                </p>
              </div>
              <div className="sn-segmented" role="group" aria-label="Filter gempa BMKG">
                <button
                  type="button"
                  aria-pressed={quakeTab === "recent"}
                  onClick={() => setQuakeTab("recent")}
                >
                  Gempa M 5.0+ ({feed.recent.length})
                </button>
                <button
                  type="button"
                  aria-pressed={quakeTab === "felt"}
                  onClick={() => setQuakeTab("felt")}
                >
                  Gempa dirasakan ({feed.felt.length})
                </button>
              </div>
            </div>

            <div className="sn-table-wrap">
              <table className="sn-table">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Magnitudo</th>
                    <th>Kedalaman</th>
                    <th>Wilayah</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {activeQuakes.map((q) => (
                    <tr
                      key={q.id}
                      data-selected={selectedQuakeId === q.id}
                      onClick={() => setSelectedQuakeId(q.id)}
                    >
                      <td className="sn-mono">
                        {q.tanggal}
                        <br />
                        {q.jam}
                      </td>
                      <td className="sn-mono">M {q.magnitude.toFixed(1)}</td>
                      <td className="sn-mono">{q.kedalaman}</td>
                      <td>
                        <strong>{q.wilayah}</strong>
                        <div className="sn-mono">
                          {q.lintang}, {q.bujur}
                        </div>
                      </td>
                      <td>
                        {q.hasTsunamiPotential ? (
                          <span className="sn-chip sn-chip--alert">
                            Potensi tsunami
                          </span>
                        ) : (
                          <span>{q.dirasakan || q.potensi || "Terpantau BMKG"}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="warga" className="sn-band">
          <div className="container sn-split-grid">
            <div>
              <div className="sn-panel-head">
                <div>
                  <h2>Laporan lapangan warga</h2>
                  <p>Pantauan langsung masyarakat tersimpan di Neon PostgreSQL.</p>
                </div>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => openAction("report")}
                >
                  Tambah laporan
                </button>
              </div>

              <div className="sn-filter-bar">
                <select
                  className="sn-select"
                  aria-label="Filter provinsi laporan warga"
                  value={reportProvince}
                  onChange={(e) => setReportProvince(e.target.value)}
                >
                  <option value="">Semua provinsi</option>
                  {INDONESIA_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {filteredReports.length === 0 ? (
                <div className="sn-empty">
                  Belum ada laporan warga untuk wilayah ini. Jika terjadi
                  bencana di sekitar Anda, gunakan tombol Tambah laporan agar
                  warga lain dapat segera waspada.
                </div>
              ) : (
                <ul className="sn-ruled-list">
                  {filteredReports.map((r) => (
                    <li key={r.id} className="sn-ruled-item">
                      <div className="sn-ruled-top">
                        <span className="sn-ruled-title">
                          {DISASTER_LABELS[r.disaster_type] || r.disaster_type}:{" "}
                          {r.location_detail}, {r.province}
                        </span>
                        <span
                          className={
                            r.severity === "awas" || r.needs_help
                              ? "sn-chip sn-chip--alert"
                              : r.severity === "siaga"
                              ? "sn-chip sn-chip--warn"
                              : "sn-chip"
                          }
                        >
                          {SEVERITY_LABELS[r.severity] || r.severity}
                          {r.needs_help ? ", butuh bantuan" : ""}
                        </span>
                      </div>
                      <p className="sn-ruled-desc">{r.description}</p>
                      <div className="sn-ruled-meta">
                        <span>
                          Pelapor: {r.reporter_name},{" "}
                          <span className="sn-mono">
                            {formatShortTime(r.created_at)}
                          </span>
                        </span>
                        <button
                          type="button"
                          className="btn btn--sm"
                          disabled={verifyingId === r.id}
                          onClick={() => handleVerifyReport(r.id)}
                        >
                          <ThumbsUp size={13} aria-hidden="true" />
                          Konfirmasi ({r.verified_count})
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="sn-panel-head">
                <div>
                  <h2>Status selamat keluarga</h2>
                  <p>Cari kabar keluarga atau tandai diri Anda aman.</p>
                </div>
                <button
                  type="button"
                  className="btn btn--safe btn--sm"
                  onClick={() => openAction("checkin")}
                >
                  Kabari selamat
                </button>
              </div>

              <div className="sn-filter-bar">
                <input
                  type="search"
                  className="sn-input"
                  placeholder="Cari nama atau kota keluarga..."
                  aria-label="Cari status keselamatan keluarga"
                  value={checkinQuery}
                  onChange={(e) => setCheckinQuery(e.target.value)}
                />
              </div>

              {filteredCheckins.length === 0 ? (
                <div className="sn-empty">
                  Belum ada catatan status keselamatan yang cocok. Klik Kabari
                  selamat untuk memberi tahu keluarga bahwa Anda dalam kondisi
                  aman.
                </div>
              ) : (
                <ul className="sn-ruled-list">
                  {filteredCheckins.map((c) => (
                    <li key={c.id} className="sn-ruled-item">
                      <div className="sn-ruled-top">
                        <span className="sn-ruled-title">
                          {c.person_name} ({c.city}, {c.province})
                        </span>
                        <span
                          className={
                            c.status === "aman"
                              ? "sn-chip sn-chip--safe"
                              : c.status === "butuh_bantuan"
                              ? "sn-chip sn-chip--alert"
                              : "sn-chip sn-chip--warn"
                          }
                        >
                          {CHECKIN_LABELS[c.status] || c.status}
                        </span>
                      </div>
                      {c.note ? (
                        <p className="sn-ruled-desc">{c.note}</p>
                      ) : null}
                      <div className="sn-ruled-meta">
                        <span>
                          {c.contact_hint ? `Kontak: ${c.contact_hint}` : "Tanpa catatan kontak"}
                        </span>
                        <span className="sn-mono">
                          {formatShortTime(c.created_at)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <section id="posko" className="sn-band sn-band--sheet">
          <div className="container">
            <div className="sn-band-head">
              <div>
                <h2>Posko &amp; titik evakuasi darurat</h2>
                <p>
                  Lokasi penampungan resmi BPBD dan titik kumpul aman di seluruh
                  Indonesia.
                </p>
              </div>
              <div className="sn-filter-bar">
                <select
                  className="sn-select"
                  aria-label="Filter provinsi posko evakuasi"
                  value={shelterProvince}
                  onChange={(e) => setShelterProvince(e.target.value)}
                >
                  <option value="">Semua provinsi ({shelters.length})</option>
                  {INDONESIA_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <input
                  type="search"
                  className="sn-input"
                  placeholder="Cari nama posko atau kota..."
                  aria-label="Cari posko evakuasi"
                  value={shelterQuery}
                  onChange={(e) => setShelterQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="sn-shelter-grid">
              {filteredShelters.map((s) => (
                <article key={s.id} className="sn-shelter-card">
                  <div className="sn-ruled-top">
                    <h3>{s.name}</h3>
                    <span
                      className={
                        s.status === "aktif"
                          ? "sn-chip sn-chip--safe"
                          : "sn-chip sn-chip--warn"
                      }
                    >
                      {s.status === "aktif" ? "Aktif" : "Siaga"}
                    </span>
                  </div>
                  <p className="sn-ruled-desc">
                    {s.address}, {s.city}, {s.province}
                  </p>
                  <div className="sn-ruled-meta">
                    <span className="sn-mono">Kapasitas {s.capacity} jiwa</span>
                    <span>{s.facilities}</span>
                  </div>
                  <div className="sn-shelter-actions">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${s.latitude},${s.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn--sm"
                    >
                      Buka rute peta
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    {s.phone ? (
                      <a
                        href={`tel:${s.phone.replace(/[^0-9+]/g, "")}`}
                        className="btn btn--safe btn--sm"
                      >
                        <Phone size={13} aria-hidden="true" />
                        {s.phone}
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="panduan" className="sn-band">
          <div className="container">
            <EmergencySurvivalKit />
          </div>
        </section>
      </main>

      <footer className="sn-footer">
        <div className="container sn-footer-inner">
          <div>
            <div className="sn-footer-brand">SiagaNusantara</div>
            <p className="sn-footer-note">
              Layanan informasi kebencanaan untuk masyarakat Indonesia. Data
              gempa bersumber langsung dari BMKG (data.bmkg.go.id), laporan
              warga dan titik evakuasi dikelola di Neon PostgreSQL. Dibangun
              bersama oleh Antigravity, OpenCode, dan GitHub Copilot.
            </p>
          </div>
          <div className="sn-footer-links">
            <a href="tel:112">Darurat 112</a>
            <a href="tel:115">Basarnas 115</a>
            <a href="tel:117">BNPB 117</a>
            <a href="tel:119">Ambulans 119</a>
            <a
              href="https://www.bmkg.go.id"
              target="_blank"
              rel="noreferrer"
            >
              BMKG Resmi
            </a>
          </div>
        </div>
      </footer>

      <CitizenActionModal
        open={modalOpen}
        initialTab={modalTab}
        onClose={() => setModalOpen(false)}
        onSubmitted={() => {
          void refreshAll();
        }}
      />
    </div>
  );
}
