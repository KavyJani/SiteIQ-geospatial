import React, { useState, useRef, useCallback, useContext } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import axios from "axios";
import TopNavbar from "@/components/TopNavbar";
import ScorePanel from "@/components/ScorePanel";
import LayerControl from "@/components/LayerControl";
import HeatmapLayer from "@/components/HeatmapLayer";
import ComparisonModal from "@/components/ComparisonModal";
import ReportExport from "@/components/ReportExport";
import { ThemeContext } from "@/App";

// Fix leaflet default icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TILES = {
  light: { url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", attribution: '&copy; <a href="https://carto.com">CARTO</a>' },
  dark: { url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", attribution: '&copy; <a href="https://carto.com">CARTO</a>' },
};

const CATCHMENT_CONFIGS = [
  { label: "10 min", radius: 2000, color: "#10B981", opacity: 0.08 },
  { label: "20 min", radius: 5000, color: "#3B82F6", opacity: 0.06 },
  { label: "30 min", radius: 10000, color: "#F59E0B", opacity: 0.04 },
];

const GRADE_ICON = {
  high: { color: "#10B981", bg: "bg-emerald-500" },
  moderate: { color: "#F59E0B", bg: "bg-amber-500" },
  low: { color: "#EF4444", bg: "bg-red-500" },
};

function createSiteIcon(grade) {
  const color = GRADE_ICON[grade]?.color || "#3B82F6";
  return L.divIcon({
    html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
    className: "", iconSize: [18, 18], iconAnchor: [9, 9],
  });
}

function createSelectedIcon(grade) {
  const color = GRADE_ICON[grade]?.color || "#3B82F6";
  return L.divIcon({
    html: `<div style="position:relative;width:24px;height:24px;">
      <div style="position:absolute;inset:0;border-radius:50%;background:${color};opacity:0.3;animation:pulse-ring 1.5s ease-out infinite;"></div>
      <div style="position:absolute;inset:3px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 2px 12px rgba(0,0,0,0.5);"></div>
    </div>`,
    className: "", iconSize: [24, 24], iconAnchor: [12, 12],
  });
}

function MapTileLayer({ isDark }) {
  const map = useMap();
  const tile = isDark ? TILES.dark : TILES.light;
  return <TileLayer url={tile.url} attribution={tile.attribution} subdomains="abcd" maxZoom={19} />;
}

function ClickHandler({ onMapClick }) {
  useMapEvents({ click: (e) => onMapClick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FlyToController({ target }) {
  const map = useMap();
  React.useEffect(() => {
    if (target) { map.flyTo([target.lat, target.lng], 15, { duration: 1.5 }); }
  }, [target, map]);
  return null;
}

export default function MapDashboard() {
  const { isDark } = useContext(ThemeContext);
  const [selectedSite, setSelectedSite] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [insights, setInsights] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);
  const [savedSites, setSavedSites] = useState([]);
  const [flyTarget, setFlyTarget] = useState(null);
  const [showComparison, setShowComparison] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [comparisonSites, setComparisonSites] = useState([]);
  const [layers, setLayers] = useState({
    heatmap: false,
    catchment: false,
    savedSites: true,
  });
  const scorePanelRef = useRef(null);

  const handleMapClick = useCallback(async (lat, lng) => {
    setSelectedSite({ lat, lng });
    setAnalysis(null);
    setInsights(null);
    setIsAnalyzing(true);
    try {
      const res = await axios.post(`${API}/analyze`, { lat, lng, radius: 1000 });
      setAnalysis(res.data);
      // Fetch AI insights in background
      setIsLoadingInsights(true);
      const insightsRes = await axios.post(`${API}/insights`, {
        site_id: res.data.id,
        site_data: res.data,
      });
      setInsights(insightsRes.data);
    } catch (e) {
      console.error("Analysis error:", e);
    } finally {
      setIsAnalyzing(false);
      setIsLoadingInsights(false);
    }
  }, []);

  const handleSearch = useCallback((result) => {
    setFlyTarget(result);
    setSelectedSite({ lat: result.lat, lng: result.lng });
  }, []);

  const handleSaveSite = useCallback(async () => {
    if (!analysis) return;
    setSavedSites(prev => {
      const exists = prev.find(s => s.id === analysis.id);
      if (exists) return prev;
      return [analysis, ...prev].slice(0, 10);
    });
    if (analysis && !comparisonSites.find(s => s.id === analysis.id)) {
      setComparisonSites(prev => [...prev, analysis].slice(0, 3));
    }
  }, [analysis, comparisonSites]);

  const toggleLayer = useCallback((key) => {
    setLayers(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const heatmapPoints = analysis?.heatmap_points || [];

  return (
    <div className="relative w-full h-screen overflow-hidden" data-testid="map-dashboard">
      {/* Full-screen Map */}
      <MapContainer
        center={[20, 0]}
        zoom={3}
        style={{ position: "fixed", inset: 0, zIndex: 0, width: "100%", height: "100%" }}
        zoomControl={true}
        attributionControl={true}
      >
        <MapTileLayer isDark={isDark} />
        <ClickHandler onMapClick={handleMapClick} />
        <FlyToController target={flyTarget} />

        {/* Selected site marker */}
        {selectedSite && (
          <Marker
            position={[selectedSite.lat, selectedSite.lng]}
            icon={analysis ? createSelectedIcon(analysis.grade) : createSiteIcon("moderate")}
          >
            <Popup>
              <div className="text-sm font-medium">
                {analysis ? `Score: ${analysis.overall_score}/100` : "Analyzing..."}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Catchment circles */}
        {layers.catchment && selectedSite && CATCHMENT_CONFIGS.map((c, i) => (
          <Circle
            key={i}
            center={[selectedSite.lat, selectedSite.lng]}
            radius={c.radius}
            pathOptions={{ color: c.color, fillColor: c.color, fillOpacity: c.opacity, weight: 1.5, dashArray: "4 4" }}
          />
        ))}

        {/* Saved sites markers */}
        {layers.savedSites && savedSites.map(site => (
          <Marker
            key={site.id}
            position={[site.lat, site.lng]}
            icon={createSiteIcon(site.grade)}
            eventHandlers={{ click: () => { setSelectedSite({ lat: site.lat, lng: site.lng }); setAnalysis(site); } }}
          >
            <Popup><div className="text-xs font-mono">{site.name}<br />Score: {site.overall_score}/100</div></Popup>
          </Marker>
        ))}

        {/* Heatmap overlay */}
        {layers.heatmap && (
          <HeatmapLayer points={heatmapPoints} enabled={layers.heatmap && heatmapPoints.length > 0} />
        )}
      </MapContainer>

      {/* Top Navbar */}
      <TopNavbar onSearch={handleSearch} />

      {/* Layer Control (left) */}
      <LayerControl
        layers={layers}
        onToggle={toggleLayer}
        onOpenComparison={() => setShowComparison(true)}
        comparisonCount={comparisonSites.length}
      />

      {/* Score Panel (right) */}
      <ScorePanel
        ref={scorePanelRef}
        analysis={analysis}
        insights={insights}
        isAnalyzing={isAnalyzing}
        isLoadingInsights={isLoadingInsights}
        selectedSite={selectedSite}
        onSave={handleSaveSite}
        onExport={() => setShowReport(true)}
        catchmentEnabled={layers.catchment}
        onToggleCatchment={() => toggleLayer("catchment")}
      />

      {/* Catchment Legend */}
      {layers.catchment && selectedSite && (
        <div className="fixed bottom-24 right-4 z-40 glass-panel bg-background/90 border border-border/50 rounded-xl p-3 animate-fade-slide">
          <p className="text-xs font-mono text-muted-foreground mb-2 tracking-wider uppercase">Drive Zones</p>
          {CATCHMENT_CONFIGS.map(c => (
            <div key={c.label} className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded-full border-2" style={{ borderColor: c.color }} />
              <span className="text-xs" style={{ color: c.color }}>{c.label} drive</span>
            </div>
          ))}
        </div>
      )}

      {/* Click hint */}
      {!selectedSite && !isAnalyzing && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 glass-panel bg-background/80 border border-border/50 rounded-full px-5 py-2.5 animate-fade-slide">
          <p className="text-sm text-muted-foreground font-medium">Click anywhere on the map to analyze a location</p>
        </div>
      )}

      {/* Analyzing indicator */}
      {isAnalyzing && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 glass-panel bg-background/90 border border-border/50 rounded-full px-5 py-2.5 animate-fade-slide flex items-center gap-3">
          <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-sm font-medium">Analyzing location...</p>
        </div>
      )}

      {/* Modals */}
      {showComparison && (
        <ComparisonModal
          sites={comparisonSites}
          onClose={() => setShowComparison(false)}
          onAddSite={handleSaveSite}
        />
      )}
      {showReport && analysis && (
        <ReportExport
          analysis={analysis}
          insights={insights}
          onClose={() => setShowReport(false)}
        />
      )}
    </div>
  );
}
