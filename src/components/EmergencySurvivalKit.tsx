"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, HeartPulse, Phone } from "lucide-react";
import "./siaga-components.css";

type DisasterTab = "gempa" | "tsunami" | "banjir" | "gunung";

const disasterGuides: Record<
  DisasterTab,
  {
    label: string;
    saat: string[];
    jalur: string[];
    aman: string[];
  }
> = {
  gempa: {
    label: "Gempa Bumi",
    saat: [
      "Lindungi kepala, berlindung di bawah meja kuat.",
      "Jauhi kaca, rak tinggi, dan benda yang mudah jatuh.",
      "Tetap di tempat hingga guncangan benar-benar berhenti.",
    ],
    jalur: [
      "Keluar dengan tenang melalui tangga darurat.",
      "Jauhi bangunan, pohon, papan reklame, dan kabel.",
      "Menuju titik kumpul yang telah ditentukan.",
    ],
    aman: [
      "Matikan kompor dan keluar dari gedung rusak.",
      "Bantu keluarga yang membutuhkan tanpa masuk ruangan berbahaya.",
      "Pantau peringatan BMKG dan kabari keluarga.",
    ],
  },
  tsunami: {
    label: "Tsunami",
    saat: [
      "Segera tinggalkan pantai saat gempa kuat atau peringatan diterima.",
      "Jangan menunggu ombak terlihat.",
      "Bawa tas siaga kecil dan keluarga terdekat.",
    ],
    jalur: [
      "Bergerak ke dataran tinggi melalui jalur yang jelas.",
      "Berjalan, hindari kendaraan yang dapat macet.",
      "Ikuti arah papan evakuasi dan petugas.",
    ],
    aman: [
      "Jangan kembali sampai peringatan resmi berakhir.",
      "Hindari jalur air dan daerah yang tergenang.",
      "Kumpul di titik aman dan lakukan kabari selamat.",
    ],
  },
  banjir: {
    label: "Banjir",
    saat: [
      "Matikan aliran listrik jika air mulai masuk.",
      "Pindahkan dokumen dan obat ke tempat lebih tinggi.",
      "Gunakan pelampung saat arus mulai kuat.",
    ],
    jalur: [
      "Hindari jalan yang tergenang dan aliran deras.",
      "Ikuti jalur evakuasi ke titik pengungsian.",
      "Jangan membawa kendaraan melewati genangan dalam.",
    ],
    aman: [
      "Jangan kembali sebelum petugas menyatakan aman.",
      "Gunakan air bersih dan hindari air banjir.",
      "Laporkan kerusakan dan kebutuhan bantuan.",
    ],
  },
  gunung: {
    label: "Gunung Api",
    saat: [
      "Ikuti instruksi status dan perintah evakuasi.",
      "Tutup hidung dengan kain basah dan lindungi mata.",
      "Jauhi sungai yang dapat mengalirkan lahar.",
    ],
    jalur: [
      "Menuju wilayah aman sesuai arah petugas.",
      "Jangan lewat lereng atau lembah saat abu turun.",
      "Bawa kendaraan hanya jika jalur dinyatakan aman.",
    ],
    aman: [
      "Tunggu instruksi resmi sebelum pulang.",
      "Bersihkan abu dengan masker dan siram pakaian terpisah.",
      "Periksa kondisi rumah dan kabari keluarga.",
    ],
  },
};

const checklistItems = [
  "Air minum",
  "Makanan cepat saji",
  "Obat pribadi",
  "Lampu senter",
  "Baterai atau power bank",
  "Masker",
  "Dokumen penting",
  "Pakaian ganti",
  "Alat tulis",
  "Peluit",
];

const emergencyCalls = [
  { number: "112", label: "Darurat Nasional" },
  { number: "115", label: "Basarnas" },
  { number: "117", label: "BNPB" },
  { number: "119", label: "Ambulans Kemenkes" },
];

export default function EmergencySurvivalKit() {
  const [activeDisaster, setActiveDisaster] = useState<DisasterTab>("gempa");
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const guide = disasterGuides[activeDisaster];

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sn-survival-kit");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCheckedItems(parsed.filter((item): item is string => typeof item === "string"));
        }
      }
    } catch {
      setCheckedItems([]);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("sn-survival-kit", JSON.stringify(checkedItems));
    } catch {
      // Checklist tetap dapat digunakan tanpa penyimpanan lokal.
    }
  }, [checkedItems]);

  const progress = useMemo(
    () => Math.round((checkedItems.length / checklistItems.length) * 100),
    [checkedItems],
  );

  function toggleItem(item: string) {
    setCheckedItems((current) =>
      current.includes(item)
        ? current.filter((entry) => entry !== item)
        : [...current, item],
    );
  }

  return (
    <section className="sn-survival-kit" aria-labelledby="survival-kit-title">
      <header className="sn-survival-heading">
        <div>
          <p>Panduan cepat</p>
          <h2 id="survival-kit-title">Tindakan penyelamatan diri</h2>
        </div>
        <HeartPulse aria-hidden="true" size={28} />
      </header>

      <div className="sn-emergency-bar" aria-label="Nomor panggilan darurat">
        {emergencyCalls.map((call) => (
          <a key={call.number} href={`tel:${call.number}`}>
            <Phone aria-hidden="true" size={16} />
            <span>
              <strong>{call.number}</strong>
              <small>{call.label}</small>
            </span>
          </a>
        ))}
      </div>

      <div className="sn-disaster-tabs" role="tablist" aria-label="Jenis bencana">
        {(Object.keys(disasterGuides) as DisasterTab[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeDisaster === key}
            className={activeDisaster === key ? "is-active" : ""}
            onClick={() => setActiveDisaster(key)}
          >
            {disasterGuides[key].label}
          </button>
        ))}
      </div>

      <div className="sn-guide-grid" role="tabpanel">
        <article>
          <p>1</p>
          <h3>Saat Terjadi</h3>
          <ul>
            {guide.saat.map((step) => <li key={step}>{step}</li>)}
          </ul>
        </article>
        <article>
          <p>2</p>
          <h3>Jalur Evakuasi</h3>
          <ul>
            {guide.jalur.map((step) => <li key={step}>{step}</li>)}
          </ul>
        </article>
        <article>
          <p>3</p>
          <h3>Setelah Aman</h3>
          <ul>
            {guide.aman.map((step) => <li key={step}>{step}</li>)}
          </ul>
        </article>
      </div>

      <div className="sn-kit-checklist">
        <header>
          <div>
            <p>Tas siaga</p>
            <h3>Checklist Tas Siaga Bencana</h3>
          </div>
          <strong>{progress}%</strong>
        </header>
        <div
          className="sn-progress"
          role="progressbar"
          aria-label="Kelengkapan tas siaga"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
        <div className="sn-checklist-grid">
          {checklistItems.map((item) => {
            const checked = checkedItems.includes(item);
            return (
              <label key={item} className={checked ? "is-checked" : ""}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleItem(item)}
                />
                <span className="sn-checkbox-mark" aria-hidden="true">
                  {checked ? <Check size={14} /> : null}
                </span>
                {item}
              </label>
            );
          })}
        </div>
      </div>
    </section>
  );
}
