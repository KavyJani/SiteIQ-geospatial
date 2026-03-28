import React from "react";
import { X, GitCompare, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import ScoreGauge from "@/components/ScoreGauge";

const GRADE_COLORS = { high: "#10B981", moderate: "#F59E0B", low: "#EF4444" };

function TrendIcon({ score }) {
  if (score >= 70) return <TrendingUp className="w-4 h-4 text-emerald-500" />;
  if (score >= 40) return <Minus className="w-4 h-4 text-amber-500" />;
  return <TrendingDown className="w-4 h-4 text-red-500" />;
}

export default function ComparisonModal({ sites, onClose }) {
  if (sites.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm" onClick={onClose}>
        <div
          className="glass-panel bg-background/95 border border-border/50 rounded-2xl shadow-2xl p-8 max-w-sm mx-4 animate-scale-in"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Site Comparison</h2>
            <Button variant="ghost" size="sm" onClick={onClose}><X className="w-4 h-4" /></Button>
          </div>
          <p className="text-sm text-muted-foreground text-center py-4">
            Save at least one site to compare. Click a location on the map, analyze it, then save it.
          </p>
        </div>
      </div>
    );
  }

  const factorNames = sites[0]?.factors?.map(f => f.name) || [];
  const bestScore = Math.max(...sites.map(s => s.overall_score));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="glass-panel bg-background/95 border border-border/50 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col animate-scale-in"
        onClick={e => e.stopPropagation()}
        data-testid="comparison-modal"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center">
              <GitCompare className="w-4 h-4 text-blue-500" />
            </div>
            <div>
              <h2 className="font-semibold text-base" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Site Comparison</h2>
              <p className="text-xs text-muted-foreground">{sites.length} site{sites.length > 1 ? "s" : ""} compared</p>
            </div>
          </div>
          <Button data-testid="comparison-close-btn" variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="overflow-y-auto p-5">
          {/* Score overview */}
          <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: `repeat(${sites.length}, 1fr)` }}>
            {sites.map((site, i) => (
              <div
                key={site.id}
                data-testid={`comparison-site-${i}`}
                className={`flex flex-col items-center p-4 rounded-xl border ${site.overall_score === bestScore ? "border-blue-500/40 bg-blue-500/5" : "border-border/40 bg-muted/20"}`}
              >
                {site.overall_score === bestScore && sites.length > 1 && (
                  <span className="text-[10px] font-mono uppercase tracking-wider text-blue-500 mb-1">Best Score</span>
                )}
                <ScoreGauge score={site.overall_score} grade={site.grade} size={110} />
                <p className="text-xs font-medium text-center mt-2 truncate w-full text-center">{site.name}</p>
                <p className="text-[10px] font-mono text-muted-foreground">{site.lat.toFixed(4)}, {site.lng.toFixed(4)}</p>
              </div>
            ))}
          </div>

          {/* Factor comparison table */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Factor Breakdown</h3>
            {factorNames.map((name, fi) => {
              const scores = sites.map(s => s.factors?.[fi]?.score || 0);
              const maxScore = Math.max(...scores);
              return (
                <div key={name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{name}</span>
                    <div className="flex gap-3">
                      {scores.map((s, i) => (
                        <span key={i} className="text-xs font-mono" style={{ color: s === maxScore && sites.length > 1 ? "#10B981" : "hsl(var(--muted-foreground))" }}>
                          {s.toFixed(0)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${sites.length}, 1fr)` }}>
                    {scores.map((score, i) => (
                      <Progress key={i} value={score} className="h-1.5" />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary stats */}
          <div className="mt-6 grid gap-4" style={{ gridTemplateColumns: `repeat(${sites.length}, 1fr)` }}>
            {sites.map((site, i) => (
              <div key={i} className="space-y-2">
                <h4 className="text-xs font-semibold truncate">{site.name}</h4>
                {[
                  { label: "POIs", value: site.poi_count },
                  { label: "Roads", value: site.road_count },
                  { label: "Transit", value: site.transport_nodes },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-mono">{value}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
