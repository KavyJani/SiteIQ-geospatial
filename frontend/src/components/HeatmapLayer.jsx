import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";

export default function HeatmapLayer({ points, enabled }) {
  const map = useMap();
  const layerRef = useRef(null);

  useEffect(() => {
    if (!enabled) {
      if (layerRef.current) { map.removeLayer(layerRef.current); layerRef.current = null; }
      return;
    }
    if (!points || points.length === 0) return;

    import("leaflet.heat").then(() => {
      if (layerRef.current) { map.removeLayer(layerRef.current); }
      layerRef.current = L.heatLayer(points, {
        radius: 22, blur: 15, maxZoom: 17,
        gradient: { 0.2: "#3B82F6", 0.5: "#10B981", 0.8: "#F59E0B", 1.0: "#EF4444" }
      }).addTo(map);
    }).catch(() => {});

    return () => {
      if (layerRef.current) { map.removeLayer(layerRef.current); layerRef.current = null; }
    };
  }, [map, points, enabled]);

  return null;
}
