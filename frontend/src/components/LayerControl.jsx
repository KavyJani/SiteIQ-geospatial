import React, { useState } from "react";
import { Layers, Thermometer, Navigation, Store, Trees, Building2, Users, GitCompare, ChevronDown, ChevronUp } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const LAYERS = [
  { key: "heatmap", label: "Heatmap", icon: Thermometer, color: "#EF4444", description: "POI intensity" },
  { key: "catchment", label: "Drive Zones", icon: Navigation, color: "#3B82F6", description: "10/20/30 min" },
  { key: "savedSites", label: "Saved Sites", icon: Building2, color: "#10B981", description: "Analyzed sites" },
];

const INFO_ITEMS = [
  { icon: Store, label: "Businesses", color: "#F59E0B" },
  { icon: Trees, label: "Green Space", color: "#10B981" },
  { icon: Users, label: "Population", color: "#3B82F6" },
];

export default function LayerControl({ layers, onToggle, onOpenComparison, comparisonCount }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="fixed top-24 left-4 z-40 w-64 animate-slide-left">
      <div className="glass-panel bg-background/90 border border-border/50 rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <button
          onClick={() => setExpanded(p => !p)}
          data-testid="layer-panel-toggle"
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors"
        >
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <Layers className="w-4 h-4 text-blue-500" />
            </div>
            <span className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Layers</span>
          </div>
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </button>

        {expanded && (
          <div className="px-4 pb-4 space-y-4">
            {/* Layer toggles */}
            <div className="space-y-2.5">
              {LAYERS.map(({ key, label, icon: Icon, color, description }) => (
                <div key={key} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: color + "20" }}>
                      <Icon className="w-3.5 h-3.5" style={{ color }} />
                    </div>
                    <div>
                      <p className="text-xs font-medium leading-none">{label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{description}</p>
                    </div>
                  </div>
                  <Switch
                    data-testid={`layer-toggle-${key}`}
                    checked={layers[key]}
                    onCheckedChange={() => onToggle(key)}
                    className="scale-75"
                  />
                </div>
              ))}
            </div>

            {/* Divider */}
            <div className="border-t border-border/40" />

            {/* Data layers info */}
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono mb-2">Data Sources</p>
              <div className="space-y-1.5">
                {INFO_ITEMS.map(({ icon: Icon, label, color }) => (
                  <div key={label} className="flex items-center gap-2">
                    <Icon className="w-3 h-3" style={{ color }} />
                    <span className="text-[11px] text-muted-foreground">{label}</span>
                    <Badge variant="outline" className="text-[9px] ml-auto px-1.5 py-0">OSM</Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Comparison */}
            <div className="border-t border-border/40 pt-3">
              <Button
                data-testid="open-comparison-btn"
                variant="outline"
                size="sm"
                onClick={onOpenComparison}
                className="w-full gap-2 text-xs h-8"
              >
                <GitCompare className="w-3.5 h-3.5" />
                Compare Sites
                {comparisonCount > 0 && (
                  <Badge className="ml-auto text-[10px] px-1.5 py-0 bg-blue-500 text-white">{comparisonCount}</Badge>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
