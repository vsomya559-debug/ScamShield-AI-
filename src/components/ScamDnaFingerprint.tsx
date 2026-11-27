import { motion } from 'motion/react';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { ScamDna, ThreatClassification } from '../types.ts';

interface ScamDnaFingerprintProps {
  dna: ScamDna;
  classification: ThreatClassification;
  t: TranslationBundle;
}

export function ScamDnaFingerprint({ dna, classification, t }: ScamDnaFingerprintProps) {
  const axes = [
    { key: 'urgencyFear', label: t.dnaUrgency, value: dna.urgencyFear },
    { key: 'impersonation', label: t.dnaImpersonation, value: dna.impersonation },
    { key: 'financialPressure', label: t.dnaFinancial, value: dna.financialPressure },
    { key: 'credentialStealing', label: t.dnaCredential, value: dna.credentialStealing },
    { key: 'rewardBait', label: t.dnaReward, value: dna.rewardBait },
    { key: 'manipulation', label: t.dnaManipulation, value: dna.manipulation },
  ];

  const isSafe = classification === 'Safe';
  const isHighRisk = classification === 'High Risk';

  const strokeColor = isSafe ? '#10b981' : isHighRisk ? '#ef4444' : '#f59e0b';
  const fillColor = isSafe
    ? 'rgba(16, 185, 129, 0.22)'
    : isHighRisk
      ? 'rgba(239, 68, 68, 0.24)'
      : 'rgba(245, 158, 11, 0.22)';
  const meterBarClass = isSafe
    ? 'bg-emerald-500'
    : isHighRisk
      ? 'bg-red-500'
      : 'bg-amber-500';

  // Radar geometry (SVG 320x280)
  const cx = 160;
  const cy = 140;
  const maxRadius = 88;
  const levels = [25, 50, 75, 100];

  const getPoint = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
    const r = (Math.max(6, value) / 100) * maxRadius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const getLabelPoint = (index: number) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
    const r = maxRadius + 24;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const polygonPoints = axes
    .map((axis, idx) => {
      const p = getPoint(idx, axis.value);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0b1324] p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-100">{t.scamDnaHeading}</h3>
        <p className="mt-1 text-xs text-slate-400">{t.scamDnaSubheading}</p>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {/* SVG 6-Axis Radar Chart */}
        <div className="flex justify-center lg:col-span-5">
          <svg
            viewBox="0 0 320 280"
            className="h-64 w-full max-w-[300px]"
            role="img"
            aria-label={t.scamDnaHeading}
          >
            {levels.map((lvl) => {
              const pts = axes
                .map((_, idx) => {
                  const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
                  const r = (lvl / 100) * maxRadius;
                  return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={lvl}
                  points={pts}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.18)"
                  strokeWidth="1"
                />
              );
            })}

            {axes.map((axis, idx) => {
              const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
              const endX = cx + maxRadius * Math.cos(angle);
              const endY = cy + maxRadius * Math.sin(angle);
              const labelPt = getLabelPoint(idx);
              const anchor =
                Math.abs(labelPt.x - cx) < 12
                  ? 'middle'
                  : labelPt.x > cx
                    ? 'start'
                    : 'end';

              return (
                <g key={axis.key}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={endX}
                    y2={endY}
                    stroke="rgba(148, 163, 184, 0.2)"
                    strokeWidth="1"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor={anchor}
                    dominantBaseline="middle"
                    className="fill-slate-300 text-[10px] font-medium"
                  >
                    {axis.label}
                  </text>
                </g>
              );
            })}

            <motion.polygon
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
              points={polygonPoints}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {axes.map((axis, idx) => {
              const pt = getPoint(idx, axis.value);
              return (
                <circle
                  key={`${axis.key}-dot`}
                  cx={pt.x}
                  cy={pt.y}
                  r="4"
                  fill={strokeColor}
                  stroke="#070d19"
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>
        </div>

        {/* Animated Horizontal Meters */}
        <div className="space-y-3.5 lg:col-span-7">
          {axes.map((axis, idx) => {
            const val = Math.max(0, Math.min(100, axis.value));
            const highAxis = val >= 65;
            return (
              <div key={axis.key}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">{axis.label}</span>
                  <span
                    className={`font-mono-tabular font-semibold ${
                      highAxis ? 'text-red-400' : isSafe ? 'text-emerald-400' : 'text-slate-300'
                    }`}
                  >
                    {val}/100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: val / 100 }}
                    transition={{
                      duration: 0.45,
                      delay: idx * 0.04,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ transformOrigin: 'left' }}
                    className={`h-full w-full rounded-full ${
                      highAxis ? 'bg-red-500' : meterBarClass
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
