"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, LocateFixed, X } from "lucide-react";
import { INDONESIA_PROVINCES } from "@/lib/types";
import "./siaga-components.css";

export type CitizenActionModalProps = {
  open: boolean;
  initialTab: "report" | "checkin";
  onClose: () => void;
  onSubmitted: () => void;
};

type Tab = "report" | "checkin";

export default function CitizenActionModal({
  open,
  initialTab,
  onClose,
  onSubmitted,
}: CitizenActionModalProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setError("");
    setSuccess("");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => closeRef.current?.focus(), 0);
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
    };
  }, [open, initialTab, onClose]);

  if (!open) return null;

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    const form = new FormData(event.currentTarget);
    const payload = {
      reporter_name: String(form.get("reporter_name") || ""),
      disaster_type: String(form.get("disaster_type") || ""),
      severity: String(form.get("severity") || ""),
      province: String(form.get("province") || ""),
      location_detail: String(form.get("location_detail") || ""),
      latitude: form.get("latitude") ? Number(form.get("latitude")) : null,
      longitude: form.get("longitude") ? Number(form.get("longitude")) : null,
      description: String(form.get("description") || ""),
      needs_help: form.get("needs_help") === "on",
    };
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Laporan belum berhasil dikirim.");
      setSuccess("Laporan sudah tercatat. Terima kasih sudah membantu warga lain.");
      event.currentTarget.reset();
      onSubmitted();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi gangguan. Coba lagi sebentar.");
    } finally {
      setLoading(false);
    }
  }

  async function submitCheckin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    const form = new FormData(event.currentTarget);
    const payload = {
      person_name: String(form.get("person_name") || ""),
      city: String(form.get("city") || ""),
      province: String(form.get("province") || ""),
      status: String(form.get("status") || ""),
      note: String(form.get("note") || "") || null,
      contact_hint: String(form.get("contact_hint") || "") || null,
    };
    try {
      const response = await fetch("/api/checkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Kabari belum berhasil dikirim.");
      setSuccess("Kabari selamat sudah tercatat. Semoga semua keluarga Anda baik-baik.");
      event.currentTarget.reset();
      onSubmitted();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi gangguan. Coba lagi sebentar.");
    } finally {
      setLoading(false);
    }
  }

  function takeGps() {
    if (!navigator.geolocation) {
      setError("Ponsel ini belum mendukung lokasi otomatis.");
      return;
    }
    setGpsLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const latitude = document.querySelector<HTMLInputElement>(
          'input[name="latitude"]',
        );
        const longitude = document.querySelector<HTMLInputElement>(
          'input[name="longitude"]',
        );
        if (latitude) latitude.value = coords.latitude.toFixed(6);
        if (longitude) longitude.value = coords.longitude.toFixed(6);
        setGpsLoading(false);
      },
      () => {
        setError("Lokasi belum dapat diambil. Aktifkan izin lokasi lalu coba lagi.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  return (
    <div
      className="sn-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="sn-action-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="citizen-action-title"
      >
        <header className="sn-modal-header">
          <div>
            <p>Aksi warga</p>
            <h2 id="citizen-action-title">
              {tab === "report" ? "Lapor Kejadian" : "Kabari Selamat"}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="sn-icon-button"
            aria-label="Tutup"
            onClick={onClose}
          >
            <X aria-hidden="true" size={20} />
          </button>
        </header>

        <div className="sn-modal-tabs" role="tablist" aria-label="Jenis aksi">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "report"}
            className={tab === "report" ? "is-active" : ""}
            onClick={() => {
              setTab("report");
              setError("");
              setSuccess("");
            }}
          >
            Lapor Kejadian
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "checkin"}
            className={tab === "checkin" ? "is-active" : ""}
            onClick={() => {
              setTab("checkin");
              setError("");
              setSuccess("");
            }}
          >
            Kabari Selamat
          </button>
        </div>

        {error ? <p className="sn-form-message is-error" role="alert">{error}</p> : null}
        {success ? (
          <p className="sn-form-message is-success" role="status">
            <CheckCircle2 aria-hidden="true" size={18} />
            {success}
          </p>
        ) : null}

        {tab === "report" ? (
          <form className="sn-action-form" onSubmit={submitReport}>
            <div className="sn-form-grid">
              <label>
                Nama pelapor
                <input name="reporter_name" required autoComplete="name" />
              </label>
              <label>
                Provinsi
                <select name="province" required defaultValue="">
                  <option value="" disabled>Pilih provinsi</option>
                  {INDONESIA_PROVINCES.map((province) => (
                    <option key={province} value={province}>{province}</option>
                  ))}
                </select>
              </label>
              <label>
                Jenis kejadian
                <select name="disaster_type" required defaultValue="gempa">
                  <option value="gempa">Gempa bumi</option>
                  <option value="banjir">Banjir</option>
                  <option value="longsor">Tanah longsor</option>
                  <option value="gunung_api">Gunung api</option>
                  <option value="angin_kencang">Angin kencang</option>
                  <option value="kebakaran">Kebakaran</option>
                </select>
              </label>
              <label>
                Tingkat keadaan
                <select name="severity" required defaultValue="waspada">
                  <option value="waspada">Waspada</option>
                  <option value="siaga">Siaga</option>
                  <option value="awas">Awas</option>
                </select>
              </label>
              <label className="sn-span-full">
                Lokasi atau desa
                <input name="location_detail" required />
              </label>
              <label>
                Latitude
                <input name="latitude" inputMode="decimal" placeholder="-6.200000" />
              </label>
              <label>
                Longitude
                <input name="longitude" inputMode="decimal" placeholder="106.816666" />
              </label>
            </div>
            <button
              type="button"
              className="sn-gps-button"
              onClick={takeGps}
              disabled={gpsLoading}
            >
              <LocateFixed aria-hidden="true" size={18} />
              {gpsLoading ? "Mengambil lokasi..." : "Ambil Lokasi GPS Saya"}
            </button>
            <label>
              Ceritakan keadaan
              <textarea name="description" required rows={3} />
            </label>
            <label className="sn-checkbox">
              <input type="checkbox" name="needs_help" />
              Saya atau warga di sekitar membutuhkan bantuan
            </label>
            <button type="submit" className="sn-primary-button" disabled={loading}>
              {loading ? "Mengirim laporan..." : "Kirim Laporan"}
            </button>
          </form>
        ) : (
          <form className="sn-action-form" onSubmit={submitCheckin}>
            <div className="sn-form-grid">
              <label>
                Nama
                <input name="person_name" required autoComplete="name" />
              </label>
              <label>
                Kota
                <input name="city" required />
              </label>
              <label>
                Provinsi
                <select name="province" required defaultValue="">
                  <option value="" disabled>Pilih provinsi</option>
                  {INDONESIA_PROVINCES.map((province) => (
                    <option key={province} value={province}>{province}</option>
                  ))}
                </select>
              </label>
              <label>
                Kondisi
                <select name="status" required defaultValue="aman">
                  <option value="aman">Aman</option>
                  <option value="butuh_bantuan">Butuh bantuan</option>
                  <option value="evakuasi">Sedang evakuasi</option>
                </select>
              </label>
              <label className="sn-span-full">
                Pesan singkat
                <input name="note" placeholder="Misalnya, keluarga sudah berkumpul" />
              </label>
              <label className="sn-span-full">
                Kontak keluarga
                <input name="contact_hint" autoComplete="tel" placeholder="Nama atau nomor yang dapat dihubungi" />
              </label>
            </div>
            <button type="submit" className="sn-primary-button" disabled={loading}>
              {loading ? "Mengirim kabari..." : "Kabari Selamat"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
