import React, { useEffect, useState } from "react";

const SIGNAL = {
  high: "#10B981",
  moderate: "#F59E0B",
  low: "#EF4444",
};

export default function ScoreGauge({ score, grade, size = 140 }) {
  const [displayScore, setDisplayScore] = useState(0);
  const radius = (size / 2) - 14;
  const circumference = 2 * Math.PI * radius;
  const color = SIGNAL[grade] || "#3B82F6";
  const offset = circumference - (displayScore / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => setDisplayScore(score), 100);
    return () => clearTimeout(timer);
  }, [score]);

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow-sm">
        {/* Background ring */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="hsl(var(--muted))" strokeWidth="10"
        />
        {/* Progress ring */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)" }}
        />
        {/* Glow effect */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth="2" opacity="0.2"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)", filter: "blur(4px)" }}
        />
        {/* Score text */}
        <text x={size / 2} y={size / 2 - 6} textAnchor="middle"
          fill={color} fontSize={size * 0.22} fontWeight="600"
          fontFamily="'JetBrains Mono', monospace">
          {Math.round(displayScore)}
        </text>
        <text x={size / 2} y={size / 2 + 12} textAnchor="middle"
          fill="hsl(var(--muted-foreground))" fontSize={size * 0.09}
          fontFamily="'IBM Plex Sans', sans-serif">
          / 100
        </text>
      </svg>
      <span
        className="text-xs tracking-widest uppercase font-mono px-2 py-0.5 rounded-full"
        style={{ color, background: color + "20", border: `1px solid ${color}40` }}
      >
        {grade} potential
      </span>
    </div>
  );
}
