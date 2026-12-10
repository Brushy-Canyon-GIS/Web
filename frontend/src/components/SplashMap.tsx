import React, { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

/**
 * Global overview map for the splash page.
 * Draws one clickable pin per entry in `pins`.
 */

// Same global token setup as Map.tsx.
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

/** Light *vector* map to avoid any potential rate-limiting on raster tiles. */
const SPLASH_MAP_STYLE = "mapbox://styles/mapbox/light-v11";

/** Initial view: the whole world, minus most of Antarctica and the far Arctic. */
const WORLD_BOUNDS: mapboxgl.LngLatBoundsLike = [
  [-180, -58],
  [180, 78],
];

/** Hides country/city/ocean labels as in the mockup. */
const HIDE_BASEMAP_LABELS = true;

/** Same red as the photo-panel pin in Map.tsx for now.
 * TODO: update with logic to color pins by data type post-migration.
 */
const PIN_COLOR = "#D1495B";

export interface SplashMapPin {
  /** [longitude, latitude] */
  lngLat: [number, number];
  /** Shown as the hover tooltip and read by screen readers. */
  label: string;
  /** Called when the pin is clicked (or activated with Enter/Space). */
  onClick: () => void;
}

interface SplashMapProps {
  pins: SplashMapPin[];
}

const SplashMap: React.FC<SplashMapProps> = ({ pins }) => {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const map = useRef<mapboxgl.Map | null>(null);

  /**
   * Runs once to create the map (same ref pattern as Map.tsx).
   */
  useEffect(() => {
    if (map.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current!,
      style: SPLASH_MAP_STYLE,
      // Flat world map as in the mockup
      projection: "equirectangular",
      bounds: WORLD_BOUNDS,
      fitBoundsOptions: { padding: 0 },
      renderWorldCopies: false,
      // The splash page may need to scroll, so Mapbox asks for Ctrl+scroll to zoom.
      cooperativeGestures: true,
    });

    map.current.addControl(new mapboxgl.NavigationControl({ showCompass: false }));

    map.current.on("load", () => {
      if (!HIDE_BASEMAP_LABELS || !map.current) return;
      // Hide every text/label layer.
      for (const layer of map.current.getStyle()?.layers ?? []) {
        if (layer.type === "symbol") {
          map.current.setLayoutProperty(layer.id, "visibility", "none");
        }
      }
    });

    // Destroy the map when the component unmounts to avoid leaks as in Map.tsx.
    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  /**
   * Draws the pins. Markers (not GeoJSON) are used because they
   * can be added before the map has finished loading.
   * The default Mapbox marker is the same teardrop shape
   * as the existing photo-panel pin.
   */
  useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance) return;

    const markers = pins.map((pin) => {
      const marker = new mapboxgl.Marker({ color: PIN_COLOR })
        .setLngLat(pin.lngLat)
        .addTo(mapInstance);

      const el = marker.getElement();
      el.style.cursor = "pointer";
      el.title = pin.label;
      el.tabIndex = 0;
      el.setAttribute("role", "link");
      el.setAttribute("aria-label", pin.label);
      el.addEventListener("click", pin.onClick);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pin.onClick();
        }
      });

      return marker;
    });

    return () => markers.forEach((marker) => marker.remove());
  }, [pins]);

  return <div ref={mapContainer} className="splash-map" />;
};

export default SplashMap;
