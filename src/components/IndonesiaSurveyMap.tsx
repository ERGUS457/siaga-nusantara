"use client";

import { useMemo, useState } from "react";
import { MapPin, X } from "lucide-react";
import type {
  BmkgQuake,
  DisasterReport,
  EmergencyShelter,
} from "@/lib/types";
import "./siaga-components.css";

export type IndonesiaSurveyMapProps = {
  quakes: BmkgQuake[];
  reports: DisasterReport[];
  shelters: EmergencyShelter[];
  selectedQuakeId?: string | null;
  onSelectQuake?: (q: BmkgQuake) => void;
};

type Layer = "all" | "quakes" | "reports" | "shelters";
type SelectedItem =
  | { kind: "quake"; quake: BmkgQuake }
  | { kind: "report"; report: DisasterReport }
  | { kind: "shelter"; shelter: EmergencyShelter };

const WIDTH = 760;
const HEIGHT = 440;

function project(lon: number, lat: number) {
  const x = ((lon - 94) / 48) * WIDTH;
  const y = ((6.5 - lat) / 18) * HEIGHT;
  return { x, y };
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "Waktu belum tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function severityLabel(value: DisasterReport["severity"]) {
  if (value === "awas") return "Awas";
  if (value === "siaga") return "Siaga";
  return "Waspada";
}

function disasterLabel(value: DisasterReport["disaster_type"]) {
  const labels: Record<DisasterReport["disaster_type"], string> = {
    gempa: "Gempa bumi",
    banjir: "Banjir",
    longsor: "Tanah longsor",
    gunung_api: "Gunung api",
    angin_kencang: "Angin kencang",
    kebakaran: "Kebakaran",
  };
  return labels[value];
}

export default function IndonesiaSurveyMap({
  quakes,
  reports,
  shelters,
  selectedQuakeId,
  onSelectQuake,
}: IndonesiaSurveyMapProps) {
  const [layer, setLayer] = useState<Layer>("all");
  const [selected, setSelected] = useState<SelectedItem | null>(null);

  const islandPaths = useMemo(
    () => [
      "M112 108 C96 126 78 158 88 188 C98 215 122 236 136 268 C149 296 138 326 154 348 C162 360 180 350 177 328 C171 298 180 260 192 224 C204 188 198 152 184 126 C168 98 130 92 112 108 Z",
      "M188 300 C232 298 278 310 320 316 C362 322 400 338 420 351 C392 362 342 358 303 350 C260 342 216 328 188 300 Z",
      "M300 118 C340 102 390 102 430 112 C462 120 474 142 455 162 C434 184 394 176 360 164 C328 152 304 140 300 118 Z",
      "M474 180 C492 162 518 166 530 188 C540 205 528 224 510 228 C492 230 460 208 474 180 Z",
      "M520 190 C548 178 576 194 586 214 C598 238 584 258 562 250 C544 244 526 224 520 190 Z",
      "M565 300 C584 284 606 286 622 300 C638 314 628 334 606 342 C584 350 558 334 565 300 Z",
      "M612 216 C622 204 640 208 650 222 C662 238 658 258 642 270 C628 282 612 270 610 250 C608 238 604 224 612 216 Z",
      "M642 118 C680 108 718 122 730 148 C742 178 716 208 694 226 C672 244 650 232 638 208 C626 182 628 146 642 118 Z",
    ],
    [],
  );

  function selectQuake(quake: BmkgQuake) {
    setSelected({ kind: "quake", quake });
    onSelectQuake?.(quake);
  }

  return (
    <section className="sn-survey-map" aria-label="Peta survei Indonesia">
      <div className="sn-map-toolbar">
        <div className="sn-map-title">
          <MapPin aria-hidden="true" size={20} />
          <div>
            <p>Peta situasi lapangan</p>
            <span>Data aktif di seluruh kepulauan</span>
          </div>
        </div>
        <div className="sn-map-filters" aria-label="Filter lapisan peta">
          {(
            [
              ["all", "Semua"],
              ["quakes", "Gempa BMKG"],
              ["reports", "Laporan Warga"],
              ["shelters", "Posko Evakuasi"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={layer === value ? "sn-filter is-active" : "sn-filter"}
              aria-pressed={layer === value}
              onClick={() => setLayer(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="sn-map-canvas">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Peta kepulauan Indonesia dengan titik gempa, laporan warga, dan posko"
        >
          <rect className="sn-map-water" x="0" y="0" width={WIDTH} height={HEIGHT} />
          {Array.from({ length: 8 }, (_, index) => (
            <line
              key={`lon-${index}`}
              className="sn-map-grid"
              x1={(index + 1) * 80}
              y1="0"
              x2={(index + 1) * 80}
              y2={HEIGHT}
            />
          ))}
          {Array.from({ length: 5 }, (_, index) => (
            <line
              key={`lat-${index}`}
              className="sn-map-grid"
              x1="0"
              y1={(index + 1) * 70}
              x2={WIDTH}
              y2={(index + 1) * 70}
            />
          ))}
          {[
            "M20 360 C180 300 280 390 420 320 C560 250 650 300 740 220",
            "M20 410 C170 350 300 430 470 360 C590 310 680 350 740 290",
            "M70 80 C180 40 300 90 390 50 C520 0 620 60 730 30",
          ].map((path) => (
            <path key={path} className="sn-map-contour" d={path} />
          ))}

          {islandPaths.map((path) => (
            <path key={path} className="sn-map-island" d={path} />
          ))}

          {(layer === "all" || layer === "quakes") &&
            quakes.map((quake) => {
              const point = project(quake.lon, quake.lat);
              const radius = Math.max(5, Math.min(13, quake.magnitude * 1.7));
              const isSelected =
                selected?.kind === "quake" && selected.quake.id === quake.id
                  ? true
                  : selectedQuakeId === quake.id;
              return (
                <g
                  key={quake.id}
                  className={isSelected ? "sn-map-pin is-selected" : "sn-map-pin"}
                  role="button"
                  tabIndex={0}
                  aria-label={`Gempa ${quake.magnitude} magnitudo di ${quake.wilayah}`}
                  onClick={() => selectQuake(quake)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      selectQuake(quake);
                    }
                  }}
                >
                  <circle
                    className="sn-quake-ring"
                    cx={point.x}
                    cy={point.y}
                    r={radius + 5}
                  />
                  <circle
                    className="sn-quake-pin"
                    cx={point.x}
                    cy={point.y}
                    r={radius}
                  />
                </g>
              );
            })}

          {(layer === "all" || layer === "reports") &&
            reports.map((report) =>
              report.latitude !== null && report.longitude !== null ? (
                <g
                  key={report.id}
                  className="sn-map-pin"
                  role="button"
                  tabIndex={0}
                  aria-label={`Laporan ${disasterLabel(report.disaster_type)} di ${report.location_detail}`}
                  onClick={() => setSelected({ kind: "report", report })}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelected({ kind: "report", report });
                    }
                  }}
                >
                  {(() => {
                    const point = project(report.longitude, report.latitude);
                    return (
                      <>
                        <rect
                          className="sn-report-pin"
                          x={point.x - 7}
                          y={point.y - 7}
                          width="14"
                          height="14"
                          rx="2"
                          transform={`rotate(45 ${point.x} ${point.y})`}
                        />
                        <circle
                          className="sn-report-dot"
                          cx={point.x}
                          cy={point.y}
                          r="2.5"
                        />
                      </>
                    );
                  })()}
                </g>
              ) : null,
            )}

          {(layer === "all" || layer === "shelters") &&
            shelters.map((shelter) => {
              const point = project(shelter.longitude, shelter.latitude);
              return (
                <g
                  key={shelter.id}
                  className="sn-map-pin"
                  role="button"
                  tabIndex={0}
                  aria-label={`Posko ${shelter.name}`}
                  onClick={() => setSelected({ kind: "shelter", shelter })}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelected({ kind: "shelter", shelter });
                    }
                  }}
                >
                  <path
                    className="sn-shelter-pin"
                    d={`M${point.x} ${point.y - 11} L${point.x + 10} ${point.y + 9} L${point.x - 10} ${point.y + 9} Z`}
                  />
                  <circle
                    className="sn-shelter-dot"
                    cx={point.x}
                    cy={point.y + 3}
                    r="2"
                  />
                </g>
              );
            })}
        </svg>

        {selected ? (
          <aside className="sn-survey-card" aria-live="polite">
            <button
              type="button"
              className="sn-survey-card-close"
              aria-label="Tutup catatan survei"
              onClick={() => setSelected(null)}
            >
              <X aria-hidden="true" size={18} />
            </button>

            {selected.kind === "quake" ? (
              <>
                <p className="sn-survey-kind">Gempa BMKG</p>
                <h3>Magnitudo {selected.quake.magnitude}</h3>
                <dl>
                  <div>
                    <dt>Lokasi</dt>
                    <dd>{selected.quake.wilayah}</dd>
                  </div>
                  <div>
                    <dt>Koordinat</dt>
                    <dd className="sn-mono">
                      {selected.quake.lat.toFixed(2)}, {selected.quake.lon.toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt>Waktu</dt>
                    <dd>{formatDate(selected.quake.dateTime)}</dd>
                  </div>
                  <div>
                    <dt>Keadaan</dt>
                    <dd>
                      Kedalaman {selected.quake.kedalaman}
                      {selected.quake.potensi ? ` · ${selected.quake.potensi}` : ""}
                    </dd>
                  </div>
                </dl>
              </>
            ) : null}

            {selected.kind === "report" ? (
              <>
                <p className="sn-survey-kind">Laporan warga</p>
                <h3>{disasterLabel(selected.report.disaster_type)}</h3>
                <dl>
                  <div>
                    <dt>Lokasi</dt>
                    <dd>{selected.report.location_detail}, {selected.report.province}</dd>
                  </div>
                  {selected.report.latitude !== null && selected.report.longitude !== null ? (
                    <div>
                      <dt>Koordinat</dt>
                      <dd className="sn-mono">
                        {selected.report.latitude.toFixed(4)}, {selected.report.longitude.toFixed(4)}
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt>Waktu</dt>
                    <dd>{formatDate(selected.report.created_at)}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{severityLabel(selected.report.severity)} · {selected.report.verified_count} verifikasi</dd>
                  </div>
                </dl>
                <p className="sn-survey-note">{selected.report.description}</p>
              </>
            ) : null}

            {selected.kind === "shelter" ? (
              <>
                <p className="sn-survey-kind">Posko evakuasi</p>
                <h3>{selected.shelter.name}</h3>
                <dl>
                  <div>
                    <dt>Lokasi</dt>
                    <dd>{selected.shelter.address}, {selected.shelter.city}</dd>
                  </div>
                  <div>
                    <dt>Koordinat</dt>
                    <dd className="sn-mono">
                      {selected.shelter.latitude.toFixed(4)}, {selected.shelter.longitude.toFixed(4)}
                    </dd>
                  </div>
                  <div>
                    <dt>Kapasitas</dt>
                    <dd>{selected.shelter.capacity} orang · {selected.shelter.status}</dd>
                  </div>
                  {selected.shelter.phone ? (
                    <div>
                      <dt>Kontak</dt>
                      <dd>{selected.shelter.phone}</dd>
                    </div>
                  ) : null}
                </dl>
              </>
            ) : null}
          </aside>
        ) : null}
      </div>

      <div className="sn-map-legend" aria-label="Legenda peta">
        <span><i className="sn-legend-quake" /> Gempa</span>
        <span><i className="sn-legend-report" /> Laporan warga</span>
        <span><i className="sn-legend-shelter" /> Posko evakuasi</span>
      </div>
    </section>
  );
}
