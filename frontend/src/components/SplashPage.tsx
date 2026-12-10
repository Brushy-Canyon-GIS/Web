import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import SplashMap from "./SplashMap";
import type { SplashMapPin } from "./SplashMap";
import topBanner from "../assets/top_banner.jpg"; // same banner image the Nav bar uses
import { OUTCROP_ANALOG_PATH } from "../constants/routes";
import "./SplashPage.css";

/**
 * PROTOTYPE splash page.
 *
 * Built from client mockup for now.
 * Only the global map is functional now. Everything else in the mockup depends on data
 * that is not migrated yet, or on design answers we are still waiting on,
 * so those parts are labeled as PLACEHOLDERS. The mockup's titles and
 * captions were not copied for now.
 *
 * Search for "PLACEHOLDER" to find every spot that needs updating post-migration.
 */

const API_BASE = `${import.meta.env.VITE_API_URL ?? "http://localhost:8000"}`;

/** Hover/screen-reader text for the pin. This is the site's current name for the dataset per Nav.tsx.
 * TODO: pull this dynamically for each pin (schema changes likely needed)
 */
const PIN_LABEL = "Brushy Canyon Formation";

/**
 * The pin location is taken from live data: the center of
 * the bounding box of the `gis_region_large` layer (the outline of the whole
 * Brushy Canyon study area). That layer is already served by
 * the existing /geologic/{table} endpoint, so no backend change is needed.
 */
const PIN_SOURCE_LAYER = "gis_region_large";

/** The only parts of a GeoJSON FeatureCollection that boundingBoxCenter reads. */
interface FeatureCollectionLike {
  features?: Array<{ geometry?: { coordinates?: unknown } | null }>;
}

/** Center of the bounding box of every coordinate in a FeatureCollection, or null if it has none. */
const boundingBoxCenter = (collection: FeatureCollectionLike): [number, number] | null => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  // GeoJSON nests coordinates differently per geometry type (point, line,
  // polygon, multi-*), so proceed until we reach a [lng, lat] pair.
  const visit = (coords: unknown): void => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === "number" && typeof coords[1] === "number") {
      minX = Math.min(minX, coords[0]);
      maxX = Math.max(maxX, coords[0]);
      minY = Math.min(minY, coords[1]);
      maxY = Math.max(maxY, coords[1]);
      return;
    }
    coords.forEach(visit);
  };

  for (const feature of collection.features ?? []) {
    visit(feature.geometry?.coordinates);
  }

  return Number.isFinite(minX) ? [(minX + maxX) / 2, (minY + maxY) / 2] : null;
};

/** PLACEHOLDER numbers + labels for the mockup's row of headline statistics. */
const STAT_PLACEHOLDERS = [
  { value: "0,000", label: "Placeholder Label 1" },
  { value: "0,000", label: "Placeholder Label 2" },
  { value: "0,000", label: "Placeholder Label 3" },
  { value: "0,000", label: "Placeholder Label 4" },
  { value: "0,000", label: "Placeholder Label 5" },
];

const SplashPage = () => {
  const navigate = useNavigate();
  const [pinCenter, setPinCenter] = useState<[number, number] | null>(null);

  // Look up the pin location once when the page loads.
  useEffect(() => {
    let cancelled = false;

    const loadPinCenter = async () => {
      let center: [number, number] | null = null;
      try {
        const res = await fetch(`${API_BASE}/api/v1/geologic/${PIN_SOURCE_LAYER}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        center = boundingBoxCenter(await res.json());
      } catch (error) {
        console.error(`Could not load ${PIN_SOURCE_LAYER}; no pin will be shown`, error);
      }
      // TODO: add warning if pin cannot appear due to missing geometry
      if (!cancelled) setPinCenter(center);
    };

    void loadPinCenter();
    return () => {
      cancelled = true;
    };
  }, []);

  // Clicking the pin opens the existing interactive map page. useMemo keeps the
  // array stable so SplashMap does not rebuild its markers on every render.
  const pins = useMemo<SplashMapPin[]>(
    () =>
      pinCenter
        ? [{ lngLat: pinCenter, label: PIN_LABEL, onClick: () => navigate(OUTCROP_ANALOG_PATH) }]
        : [],
    [pinCenter, navigate]
  );

  return (
    <main className="splash-page">
      <header className="splash-hero" style={{ backgroundImage: `url(${topBanner})` }}>
        {/* PLACEHOLDER: page title and subtitle */}
        <h1 className="splash-title">Placeholder Title</h1>
        <p className="splash-subtitle">Placeholder subtitle describing the dataset</p>
      </header>

      <div className="splash-content">
        {/* PLACEHOLDER: headline statistics (numbers and labels) */}
        <section className="splash-stats" aria-label="Summary statistics (placeholders)">
          {STAT_PLACEHOLDERS.map(({ value, label }) => (
            <div key={label} className="splash-stat">
              <div className="splash-stat-value">{value}</div>
              <div className="splash-stat-label">{label}</div>
            </div>
          ))}
        </section>

        <div className="splash-columns">
          {/* Left: the global map. Heading and caption are PLACEHOLDERS. */}
          <section className="splash-panel">
            <h2 className="splash-heading">Placeholder Map Title</h2>
            <SplashMap pins={pins} />
            <p className="splash-caption">Placeholder map caption</p>
          </section>

          {/* Right: the mockup's chart. Not buildable yet, so the whole panel is a PLACEHOLDER. */}
          <section className="splash-panel">
            <h2 className="splash-heading">Placeholder Chart Title</h2>
            <div className="splash-chart-placeholder">Chart Placeholder</div>
            <p className="splash-caption">Placeholder chart caption</p>
          </section>
        </div>
      </div>
    </main>
  );
};

export default SplashPage;
