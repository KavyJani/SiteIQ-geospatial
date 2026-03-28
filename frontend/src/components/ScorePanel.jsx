import React, { forwardRef, useState } from "react";
import { ChevronRight, ChevronLeft, Download, Bookmark, Target, CheckCircle, AlertTriangle, Sparkles, MapPin } from "lucide-react";
import ScoreGauge from "@/components/ScoreGauge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const FACTOR_COLORS = {
  positive: "#10B981",
  negative: "#EF4444",
  neutral: "#F59E0B",
};

const GRADE_LABELS = {
  high: { label: "High Potential", color: "#10B981", bg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" },
  moderate: { label: "Moderate", color: "#F59E0B", bg: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30" },
  low: { label: "Low Potential", color: "#EF4444", bg: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30" },
};

const ScorePanel = forwardRef(({
  analysis, insights, isAnalyzing, isLoadingInsights,
  selectedSite, onSave, onExport, catchmentEnabled, onToggleCatchment
}, ref) => {
  const [collapsed, setCollapsed] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => { onSave(); setSaved(true); setTimeout(() => setSaved(false), 2000); };

  if (!selectedSite && !isAnalyzing) {
    return (
      <div className="fixed top-24 right-4 z-40 w-80 animate-slide-right">
        <div className="glass-panel bg-background/90 border border-border/50 rounded-2xl shadow-xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-blue-500" />
            </div>
            <div>
              <h3 className="font-semibold text-sm" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Site Analysis</h3>
              <p className="text-xs text-muted-foreground">Click map to start</p>
            </div>
          </div>
          <div className="space-y-2 text-xs text-muted-foreground">
            {["AI-powered scoring 0–100", "Factor breakdown analysis", "Actionable insights report"].map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                <span>{item}</span>
              </div>
            ))}
          </div>
          <img
            src="https://static.prod-images.emergentagent.com/jobs/222e8c67-1c78-471c-a2b5-69f514b8a032/images/107e170c1fce3e19b53f8fa87105b8bea01209882910ba62bc6d1992c48a930e.png"
            alt="" className="w-full h-20 object-cover rounded-xl mt-4 opacity-40"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-testid="score-panel"
      className={`fixed top-24 right-4 z-40 transition-all duration-300 ${collapsed ? "w-12" : "w-96"} max-h-[calc(100vh-7rem)] flex flex-col animate-slide-right`}
    >
      <div className="glass-panel bg-background/92 border border-border/50 rounded-2xl shadow-xl flex flex-col h-full overflow-hidden">
        {/* Collapse toggle */}
        <button
          data-testid="score-panel-toggle"
          onClick={() => setCollapsed(p => !p)}
          className="absolute -left-4 top-6 w-8 h-8 glass-panel bg-background/90 border border-border/50 rounded-full shadow-lg flex items-center justify-center hover:bg-muted/80 transition-all z-10"
        >
          {collapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {collapsed ? (
          <div className="p-3 flex flex-col items-center gap-3 py-6">
            {analysis && (
              <>
                <div className="w-6 h-6 rounded-full" style={{ background: GRADE_LABELS[analysis.grade]?.color }} />
                <span className="font-mono text-sm font-semibold" style={{ writingMode: "vertical-rl" }}>{analysis.overall_score}</span>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="p-5 pb-4 shrink-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs tracking-widest uppercase font-mono text-muted-foreground">Site Readiness</span>
                <div className="flex gap-1">
                  {analysis && (
                    <>
                      <Button
                        data-testid="catchment-toggle-btn"
                        variant="ghost" size="sm"
                        onClick={onToggleCatchment}
                        className={`h-7 px-2 text-xs ${catchmentEnabled ? "bg-blue-500/15 text-blue-500" : ""}`}
                        title="Toggle drive zones"
                      >
                        <Target className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        data-testid="save-site-btn"
                        variant="ghost" size="sm"
                        onClick={handleSave}
                        className={`h-7 px-2 text-xs ${saved ? "text-emerald-500" : ""}`}
                        title="Save site"
                      >
                        {saved ? <CheckCircle className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      </Button>
                      <Button
                        data-testid="export-report-btn"
                        variant="ghost" size="sm"
                        onClick={onExport}
                        className="h-7 px-2 text-xs"
                        title="Export PDF report"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {isAnalyzing ? (
                <div className="flex flex-col items-center py-6 gap-3">
                  <div className="w-16 h-16 rounded-full border-4 border-muted border-t-blue-500 animate-spin" />
                  <p className="text-sm text-muted-foreground font-medium">Fetching geospatial data...</p>
                  <p className="text-xs text-muted-foreground">Querying OpenStreetMap</p>
                </div>
              ) : analysis ? (
                <div className="flex flex-col items-center pt-2">
                  <ScoreGauge score={analysis.overall_score} grade={analysis.grade} size={130} />
                  <p className="text-xs text-muted-foreground mt-2 truncate max-w-full px-2 text-center">{analysis.name}</p>
                  <p className="text-xs text-muted-foreground/60 font-mono">
                    {analysis.lat.toFixed(4)}, {analysis.lng.toFixed(4)}
                  </p>
                </div>
              ) : null}
            </div>

            {analysis && (
              <>
                <Separator />
                <Tabs defaultValue="breakdown" className="flex flex-col flex-1 overflow-hidden">
                  <TabsList className="mx-4 mt-3 mb-0 h-8 shrink-0">
                    <TabsTrigger data-testid="tab-breakdown" value="breakdown" className="text-xs flex-1">Breakdown</TabsTrigger>
                    <TabsTrigger data-testid="tab-insights" value="insights" className="text-xs flex-1">AI Insights</TabsTrigger>
                    <TabsTrigger data-testid="tab-data" value="data" className="text-xs flex-1">Data</TabsTrigger>
                  </TabsList>

                  {/* Factor Breakdown Tab */}
                  <TabsContent value="breakdown" className="flex-1 overflow-y-auto px-4 pb-4 mt-3 space-y-3">
                    {analysis.factors.map((factor, i) => (
                      <div key={i} data-testid={`factor-${i}`} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ background: FACTOR_COLORS[factor.impact] }} />
                            <span className="text-xs font-medium">{factor.name}</span>
                          </div>
                          <span className="text-xs font-mono font-semibold" style={{ color: FACTOR_COLORS[factor.impact] }}>
                            {factor.score.toFixed(0)}
                          </span>
                        </div>
                        <Progress value={factor.score} className="h-1.5" />
                        <p className="text-xs text-muted-foreground pl-4">{factor.description}</p>
                        <div className="flex justify-between items-center pl-4">
                          <span className="text-xs text-muted-foreground/60">Weight: {(factor.weight * 100).toFixed(0)}%</span>
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${factor.impact === "positive" ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400" : factor.impact === "negative" ? "border-red-500/40 text-red-500" : "border-amber-500/40 text-amber-600"}`}>
                            {factor.impact}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </TabsContent>

                  {/* AI Insights Tab */}
                  <TabsContent value="insights" className="flex-1 overflow-y-auto px-4 pb-4 mt-3">
                    {isLoadingInsights ? (
                      <div className="flex flex-col items-center py-8 gap-3">
                        <div className="w-10 h-10 rounded-full border-2 border-muted border-t-blue-500 animate-spin" />
                        <p className="text-xs text-muted-foreground">Claude is analyzing...</p>
                      </div>
                    ) : insights ? (
                      <div className="space-y-4">
                        {/* Summary */}
                        <div
                          className="relative rounded-xl overflow-hidden p-4"
                          style={{
                            background: "linear-gradient(135deg, hsl(var(--muted)/0.8), hsl(var(--muted)/0.4))",
                            border: "1px solid hsl(var(--border)/0.5)"
                          }}
                        >
                          <div className="absolute inset-0 opacity-10">
                            <img src="https://static.prod-images.emergentagent.com/jobs/222e8c67-1c78-471c-a2b5-69f514b8a032/images/107e170c1fce3e19b53f8fa87105b8bea01209882910ba62bc6d1992c48a930e.png"
                              alt="" className="w-full h-full object-cover" />
                          </div>
                          <div className="relative">
                            <div className="flex items-center gap-2 mb-2">
                              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                              <span className="text-xs tracking-widest uppercase font-mono text-muted-foreground">AI Summary</span>
                            </div>
                            <p className="text-sm leading-relaxed">{insights.summary}</p>
                          </div>
                        </div>

                        {/* Strengths */}
                        {insights.strengths?.length > 0 && (
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Strengths</span>
                            </div>
                            <div className="space-y-1.5">
                              {insights.strengths.map((s, i) => (
                                <div key={i} className="flex items-start gap-2 text-xs">
                                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                                  <span>{s}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Risks */}
                        {insights.risks?.length > 0 && (
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                              <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Risks</span>
                            </div>
                            <div className="space-y-1.5">
                              {insights.risks.map((r, i) => (
                                <div key={i} className="flex items-start gap-2 text-xs">
                                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                  <span>{r}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recommendation */}
                        {insights.recommendation && (
                          <div className="rounded-xl p-3 bg-blue-500/10 border border-blue-500/20">
                            <p className="text-xs font-semibold text-blue-500 mb-1 uppercase tracking-wider">Recommendation</p>
                            <p className="text-xs leading-relaxed">{insights.recommendation}</p>
                          </div>
                        )}

                        {/* Best Use Cases */}
                        {insights.best_use_cases?.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Best Use Cases</p>
                            <div className="flex flex-wrap gap-1.5">
                              {insights.best_use_cases.map((uc, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">{uc}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-8">No insights available</p>
                    )}
                  </TabsContent>

                  {/* Raw Data Tab */}
                  <TabsContent value="data" className="flex-1 overflow-y-auto px-4 pb-4 mt-3">
                    <div className="space-y-3">
                      {[
                        { label: "Points of Interest", value: analysis.poi_count },
                        { label: "Road Segments", value: analysis.road_count },
                        { label: "Transit Points", value: analysis.transport_nodes },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex justify-between items-center py-2 border-b border-border/40">
                          <span className="text-xs text-muted-foreground">{label}</span>
                          <span className="text-sm font-mono font-semibold">{value}</span>
                        </div>
                      ))}
                      {analysis.amenity_types?.length > 0 && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-2">Amenity Types</p>
                          <div className="flex flex-wrap gap-1">
                            {analysis.amenity_types.map((a, i) => (
                              <Badge key={i} variant="outline" className="text-[10px] capitalize">{a}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {analysis.shop_types?.length > 0 && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-2">Shop Types</p>
                          <div className="flex flex-wrap gap-1">
                            {analysis.shop_types.map((s, i) => (
                              <Badge key={i} variant="outline" className="text-[10px] capitalize">{s}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground/60 font-mono pt-2">
                        Source: OpenStreetMap via Overpass API
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

ScorePanel.displayName = "ScorePanel";
export default ScorePanel;
