import React, { useRef, useState } from "react";
import { X, Download, FileText, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const GRADE_COLORS = { high: "#10B981", moderate: "#F59E0B", low: "#EF4444" };
const FACTOR_COLORS = { positive: "#10B981", negative: "#EF4444", neutral: "#F59E0B" };

export default function ReportExport({ analysis, insights, onClose }) {
  const [generating, setGenerating] = useState(false);
  const [done, setDone] = useState(false);
  const contentRef = useRef(null);

  const handleExport = async () => {
    setGenerating(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pw = 210;
      let y = 0;

      // Header band
      doc.setFillColor(9, 9, 11);
      doc.rect(0, 0, pw, 40, "F");
      doc.setTextColor(250, 250, 250);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("SiteIQ", 15, 18);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("Site Readiness Report", 15, 26);
      doc.setFontSize(8);
      doc.setTextColor(161, 161, 170);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 15, 34);
      doc.text(`Coordinates: ${analysis.lat.toFixed(4)}, ${analysis.lng.toFixed(4)}`, 120, 34);
      y = 52;

      // Site name & score
      doc.setTextColor(10, 10, 10);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(analysis.name, 15, y);
      y += 8;

      // Score circle (manual)
      const scoreColor = GRADE_COLORS[analysis.grade] || "#3B82F6";
      const [r, g, b] = scoreColor.match(/\w\w/g).map(x => parseInt(x, 16));
      doc.setDrawColor(r, g, b);
      doc.setLineWidth(2);
      doc.circle(170, y + 8, 14);
      doc.setFillColor(r, g, b);
      doc.setTextColor(r, g, b);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(String(Math.round(analysis.overall_score)), 170, y + 11, { align: "center" });
      doc.setFontSize(8);
      doc.text("/100", 170, y + 18, { align: "center" });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`${analysis.grade.toUpperCase()} POTENTIAL`, 170, y + 27, { align: "center" });

      doc.setTextColor(10, 10, 10);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(`POIs: ${analysis.poi_count}   Roads: ${analysis.road_count}   Transit: ${analysis.transport_nodes}`, 15, y + 8);
      y += 32;

      // Divider
      doc.setDrawColor(228, 228, 231);
      doc.setLineWidth(0.3);
      doc.line(15, y, pw - 15, y);
      y += 8;

      // Factor breakdown
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(10, 10, 10);
      doc.text("Factor Analysis", 15, y);
      y += 6;

      for (const f of analysis.factors) {
        const [fr, fg, fb] = (FACTOR_COLORS[f.impact] || "#3B82F6").match(/\w\w/g).map(x => parseInt(x, 16));
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(10, 10, 10);
        doc.text(f.name, 15, y);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(fr, fg, fb);
        doc.text(`${Math.round(f.score)}/100`, pw - 15, y, { align: "right" });

        // Progress bar bg
        doc.setFillColor(228, 228, 231);
        doc.roundedRect(15, y + 2, 140, 3, 1.5, 1.5, "F");
        // Progress bar fill
        doc.setFillColor(fr, fg, fb);
        doc.roundedRect(15, y + 2, (f.score / 100) * 140, 3, 1.5, 1.5, "F");

        doc.setTextColor(130, 130, 130);
        doc.setFontSize(8);
        doc.text(f.description, 15, y + 9);
        y += 16;
      }

      y += 4;
      doc.setDrawColor(228, 228, 231);
      doc.line(15, y, pw - 15, y);
      y += 8;

      // AI Insights section
      if (insights) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(10, 10, 10);
        doc.text("AI Insights", 15, y);
        y += 6;

        if (insights.summary) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(40, 40, 40);
          const lines = doc.splitTextToSize(insights.summary, 175);
          doc.text(lines, 15, y);
          y += lines.length * 4 + 4;
        }

        if (insights.strengths?.length) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(16, 185, 129);
          doc.text("Strengths", 15, y);
          y += 5;
          doc.setFont("helvetica", "normal");
          doc.setTextColor(40, 40, 40);
          for (const s of insights.strengths) {
            doc.text(`• ${s}`, 18, y);
            y += 4.5;
          }
          y += 2;
        }

        if (insights.risks?.length) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(239, 68, 68);
          doc.text("Risks", 15, y);
          y += 5;
          doc.setFont("helvetica", "normal");
          doc.setTextColor(40, 40, 40);
          for (const r of insights.risks) {
            doc.text(`• ${r}`, 18, y);
            y += 4.5;
          }
          y += 2;
        }

        if (insights.recommendation) {
          doc.setFillColor(239, 246, 255);
          doc.roundedRect(15, y, pw - 30, 16, 2, 2, "F");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(37, 99, 235);
          doc.text("RECOMMENDATION", 19, y + 5);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(30, 30, 30);
          const recLines = doc.splitTextToSize(insights.recommendation, 165);
          doc.text(recLines, 19, y + 10);
          y += 22;
        }
      }

      // Footer
      doc.setFillColor(9, 9, 11);
      doc.rect(0, 285, pw, 12, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(161, 161, 170);
      doc.text("SiteIQ — Intelligent Location Analysis  |  Powered by OpenStreetMap & Claude AI", pw / 2, 292, { align: "center" });

      doc.save(`SiteIQ-Report-${analysis.name.replace(/[^a-z0-9]/gi, "_").slice(0, 30)}.pdf`);
      setDone(true);
      setTimeout(onClose, 1500);
    } catch (e) {
      console.error("PDF export error:", e);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="glass-panel bg-background/95 border border-border/50 rounded-2xl shadow-2xl w-full max-w-md animate-scale-in"
        onClick={e => e.stopPropagation()}
        data-testid="report-modal"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center">
              <FileText className="w-4 h-4 text-blue-500" />
            </div>
            <div>
              <h2 className="font-semibold text-base" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Export Report</h2>
              <p className="text-xs text-muted-foreground">PDF format</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>

        {/* Preview */}
        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-muted/40 border border-border/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{analysis.name}</span>
              <span className="text-sm font-mono font-bold" style={{ color: GRADE_COLORS[analysis.grade] }}>
                {analysis.overall_score}/100
              </span>
            </div>
            <div className="space-y-2">
              {analysis.factors.slice(0, 3).map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: FACTOR_COLORS[f.impact] }} />
                  <span className="text-xs flex-1">{f.name}</span>
                  <Progress value={f.score} className="w-16 h-1.5" />
                  <span className="text-xs font-mono w-6 text-right">{Math.round(f.score)}</span>
                </div>
              ))}
              {analysis.factors.length > 3 && (
                <p className="text-xs text-muted-foreground pl-4">+{analysis.factors.length - 3} more factors</p>
              )}
            </div>
            {insights && <p className="text-xs text-muted-foreground border-t border-border/40 pt-2">{insights.summary?.slice(0, 120)}...</p>}
          </div>

          <p className="text-xs text-muted-foreground">
            The PDF will include: score breakdown, AI insights, strengths & risks, and recommendations.
          </p>

          <Button
            data-testid="download-pdf-btn"
            onClick={handleExport}
            disabled={generating || done}
            className="w-full gap-2"
          >
            {done ? (
              <><CheckCircle className="w-4 h-4" /> Report Downloaded!</>
            ) : generating ? (
              <><div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> Generating PDF...</>
            ) : (
              <><Download className="w-4 h-4" /> Download PDF Report</>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
