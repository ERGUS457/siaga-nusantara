"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Layers, MapPin, RotateCcw, X } from "lucide-react";
import type LType from "leaflet";
import type {
  BmkgQuake,
  DisasterReport,
  EmergencyShelter,
} from "@/lib/types";
import "leaflet/dist/leaflet.css";
import "./siaga-components.css";

export type IndonesiaSurveyMapProps = {
  quakes: BmkgQuake[];
  reports: DisasterReport[];
  shelters: EmergencyShelter[];
  selectedQuakeId?: string | null;
  onSelectQuake?: (q: BmkgQuake) => void;
};

type Layer = "all" | "quakes" | "reports" | "shelters";
type Basemap = "street" | "topo";
type SelectedItem =
  | { kind: "quake"; quake: BmkgQuake }
  | { kind: "report"; report: DisasterReport }
  | { kind: "shelter"; shelter: EmergencyShelter };

const INDONESIA_CENTER: [number, number] = [-2.5, 118.0];
const INDONESIA_ZOOM = 5;

const BASEMAP_TILES: Record<Basemap, { url: string; attribution: string }> = {
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  },
  topo: {
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>, <a href="https://opentopomap.org" target="_blank" rel="noreferrer">OpenTopoMap</a>',
  },
};

function formatDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function IndonesiaSurveyMap({
  quakes,
  reports,
  shelters,
  selectedQuakeId,
  onSelectQuake,
}: IndonesiaSurveyMapProps) {
  const [layer, setLayer] = useState<Layer>("all");
  const [basemap, setBasemap] = useState<Basemap>("street");
  const [manualSelection, setManualSelection] = useState<SelectedItem | null>(
    null
  );
  const [dismissedQuakeId, setDismissedQuakeId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const tileLayerRef = useRef<LType.TileLayer | null>(null);
  const markersGroupRef = useRef<LType.LayerGroup | null>(null);

  const validReports = useMemo(
    () =>
      reports.filter(
        (report) =>
          typeof report.latitude === "number" &&
          typeof report.longitude === "number"
      ),
    [reports]
  );

  const selected = useMemo<SelectedItem | null>(() => {
    if (manualSelection) return manualSelection;
    if (selectedQuakeId && selectedQuakeId !== dismissedQuakeId) {
      const quake = quakes.find((item) => item.id === selectedQuakeId);
      if (quake) return { kind: "quake", quake };
    }
    return null;
  }, [dismissedQuakeId, manualSelection, quakes, selectedQuakeId]);

  const showQuakes = layer === "all" || layer === "quakes";
  const showReports = layer === "all" || layer === "reports";
  const showShelters = layer === "all" || layer === "shelters";

  // Initialize Leaflet map once on client
  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: INDONESIA_CENTER,
        zoom: INDONESIA_ZOOM,
        minZoom: 4,
        maxZoom: 18,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      const tiles = L.tileLayer(BASEMAP_TILES.street.url, {
        attribution: BASEMAP_TILES.street.attribution,
        maxZoom: 18,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);

      mapRef.current = map;
      tileLayerRef.current = tiles;
      markersGroupRef.current = group;
      setMapReady(true);
    }

    void initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        markersGroupRef.current = null;
      }
    };
  }, []);

  // Switch basemap tiles
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(BASEMAP_TILES[basemap].url, {
      attribution: BASEMAP_TILES[basemap].attribution,
      maxZoom: basemap === "topo" ? 17 : 18,
    }).addTo(map);
  }, [basemap, mapReady]);

  // Render markers whenever data/filter/selection changes
  useEffect(() => {
    const L = leafletRef.current;
    const group = markersGroupRef.current;
    if (!mapReady || !L || !group) return;

    group.clearLayers();

    if (showShelters) {
      for (const shelter of shelters) {
        const isSelected =
          selected?.kind === "shelter" && selected.shelter.id === shelter.id;
        const icon = L.divIcon({
          className: "sn-leaflet-pin-wrap",
          html: `<span class="sn-lpin sn-lpin--shelter${isSelected ? " is-selected" : ""}" title="${escapeHtml(shelter.name)}"></span>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        const marker = L.marker([shelter.latitude, shelter.longitude], { icon });
        marker.bindTooltip(`${shelter.name} (${shelter.city})`, {
          direction: "top",
          offset: [0, -10],
        });
        marker.on("click", () => {
          setManualSelection({ kind: "shelter", shelter });
        });
        marker.addTo(group);
      }
    }

    if (showReports) {
      for (const report of validReports) {
        if (report.latitude == null || report.longitude == null) continue;
        const isSelected =
          selected?.kind === "report" && selected.report.id === report.id;
        const icon = L.divIcon({
          className: "sn-leaflet-pin-wrap",
          html: `<span class="sn-lpin sn-lpin--report${isSelected ? " is-selected" : ""}" title="${escapeHtml(report.location_detail)}"></span>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });
        const marker = L.marker([report.latitude, report.longitude], { icon });
        marker.bindTooltip(`${report.disaster_type}: ${report.location_detail}`, {
          direction: "top",
          offset: [0, -10],
        });
        marker.on("click", () => {
          setManualSelection({ kind: "report", report });
        });
        marker.addTo(group);
      }
    }

    if (showQuakes) {
      for (const quake of quakes) {
        const isSelected =
          selected?.kind === "quake" && selected.quake.id === quake.id;
        const size = Math.max(20, Math.min(38, Math.round(quake.magnitude * 5.2)));
        const icon = L.divIcon({
          className: "sn-leaflet-pin-wrap",
          html: `<span class="sn-lpin sn-lpin--quake${isSelected ? " is-selected" : ""}${quake.hasTsunamiPotential ? " is-tsunami" : ""}" style="width:${size}px;height:${size}px">${quake.magnitude.toFixed(1)}</span>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });
        const marker = L.marker([quake.lat, quake.lon], {
          icon,
          zIndexOffset: isSelected ? 1000 : Math.round(quake.magnitude * 50),
        });
        marker.bindTooltip(`M ${quake.magnitude.toFixed(1)} ${quake.wilayah}`, {
          direction: "top",
          offset: [0, -size / 2],
        });
        marker.on("click", () => {
          setDismissedQuakeId(null);
          setManualSelection({ kind: "quake", quake });
          onSelectQuake?.(quake);
        });
        marker.addTo(group);
      }
    }
  }, [
    mapReady,
    onSelectQuake,
    quakes,
    selected,
    shelters,
    showQuakes,
    showReports,
    showShelters,
    validReports,
  ]);

  // Smoothly pan to quake when selected from external table
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !selectedQuakeId) return;
    const quake = quakes.find((q) => q.id === selectedQuakeId);
    if (!quake) return;
    map.flyTo([quake.lat, quake.lon], Math.max(map.getZoom(), 6), {
      duration: 0.75,
    });
  }, [mapReady, quakes, selectedQuakeId]);

  const handleResetView = () => {
    mapRef.current?.flyTo(INDONESIA_CENTER, INDONESIA_ZOOM, { duration: 0.6 });
  };

  return (
    <section
      className="sn-survey-map"
      aria-label="Peta interaktif kebencanaan Indonesia"
    >
      <div className="sn-map-toolbar">
        <div className="sn-map-title">
          <MapPin size={20} aria-hidden="true" />
          <div>
            <p>Peta Kebencanaan Indonesia</p>
            <span>OpenStreetMap asli, zoom &amp; geser bebas</span>
          </div>
        </div>

        <div className="sn-map-filters" role="group" aria-label="Filter lapisan peta">
          {(
            [
              ["all", "Semua"],
              ["quakes", `Gempa (${quakes.length})`],
              ["reports", `Laporan (${validReports.length})`],
              ["shelters", `Posko (${shelters.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`sn-filter${layer === key ? " is-active" : ""}`}
              aria-pressed={layer === key}
              onClick={() => setLayer(key)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className="sn-filter"
            onClick={() =>
              setBasemap((prev) => (prev === "street" ? "topo" : "street"))
            }
            title="Ganti gaya peta"
          >
            <Layers size={14} aria-hidden="true" />
            {basemap === "street" ? "Topografi" : "Peta jalan"}
          </button>
          <button
            type="button"
            className="sn-filter"
            onClick={handleResetView}
            title="Kembali ke seluruh Indonesia"
            aria-label="Reset tampilan peta Indonesia"
          >
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="sn-map-canvas">
        <div
          ref={containerRef}
          className="sn-leaflet-host"
          aria-label="Peta interaktif kepulauan Indonesia"
        />

        {selected && (
          <aside className="sn-survey-card" aria-live="polite">
            <div className="sn-survey-card-head">
              <div>
                <p className="sn-survey-kicker">
                  {selected.kind === "quake"
                    ? "Catatan Gempa BMKG"
                    : selected.kind === "report"
                    ? "Catatan Laporan Warga"
                    : "Catatan Posko Evakuasi"}
                </p>
                <h3>
                  {selected.kind === "quake"
                    ? `M ${selected.quake.magnitude.toFixed(1)} ${selected.quake.wilayah}`
                    : selected.kind === "report"
                    ? selected.report.location_detail
                    : selected.shelter.name}
                </h3>
              </div>
              <button
                type="button"
                className="sn-survey-card-close"
                aria-label="Tutup catatan lokasi"
                onClick={() => {
                  if (selected.kind === "quake") {
                    setDismissedQuakeId(selected.quake.id);
                  }
                  setManualSelection(null);
                }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {selected.kind === "quake" && (
              <dl className="sn-survey-specs">
                <div>
                  <dt>Koordinat</dt>
                  <dd className="sn-mono">
                    {selected.quake.lat.toFixed(2)}, {selected.quake.lon.toFixed(2)}
                  </dd>
                </div>
                <div>
                  <dt>Waktu</dt>
                  <dd className="sn-mono">
                    {selected.quake.tanggal} {selected.quake.jam}
                  </dd>
                </div>
                <div>
                  <dt>Kedalaman</dt>
                  <dd className="sn-mono">{selected.quake.kedalaman}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    {selected.quake.hasTsunamiPotential
                      ? "Waspada potensi tsunami"
                      : selected.quake.potensi || "Tidak berpotensi tsunami"}
                  </dd>
                </div>
              </dl>
            )}

            {selected.kind === "report" && (
              <dl className="sn-survey-specs">
                <div>
                  <dt>Koordinat</dt>
                  <dd className="sn-mono">
                    {selected.report.latitude?.toFixed(3)},{" "}
                    {selected.report.longitude?.toFixed(3)}
                  </dd>
                </div>
                <div>
                  <dt>Waktu</dt>
                  <dd className="sn-mono">
                    {formatDate(selected.report.created_at)}
                  </dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    {selected.report.severity}
                    {selected.report.needs_help ? " (butuh bantuan)" : ""}
                  </dd>
                </div>
                <div>
                  <dt>Keterangan</dt>
                  <dd>{selected.report.description}</dd>
                </div>
              </dl>
            )}

            {selected.kind === "shelter" && (
              <dl className="sn-survey-specs">
                <div>
                  <dt>Koordinat</dt>
                  <dd className="sn-mono">
                    {selected.shelter.latitude.toFixed(3)},{" "}
                    {selected.shelter.longitude.toFixed(3)}
                  </dd>
                </div>
                <div>
                  <dt>Kapasitas</dt>
                  <dd className="sn-mono">{selected.shelter.capacity} jiwa</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{selected.shelter.status}</dd>
                </div>
                <div>
                  <dt>Alamat</dt>
                  <dd>
                    {selected.shelter.address}, {selected.shelter.city}
                  </dd>
                </div>
              </dl>
            )}
          </aside>
        )}
      </div>

      <div className="sn-map-legend">
        <span>
          <i className="sn-legend-dot is-quake" aria-hidden="true" />
          Gempa BMKG
        </span>
        <span>
          <i className="sn-legend-dot is-report" aria-hidden="true" />
          Laporan warga
        </span>
        <span>
          <i className="sn-legend-dot is-shelter" aria-hidden="true" />
          Posko evakuasi
        </span>
      </div>
    </section>
  );
}
