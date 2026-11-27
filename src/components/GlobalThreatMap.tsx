import { useMemo, useState } from 'react';
import { Globe, MapPin, Search, ShieldAlert } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { GlobalHotspot } from '../types.ts';

interface GlobalThreatMapProps {
  hotspots: GlobalHotspot[];
  t: TranslationBundle;
}

// Accurate equirectangular projection on 1000x500 canvas
function project(lat: number, lng: number) {
  const x = ((lng + 180) / 360) * 1000;
  const y = ((90 - lat) / 180) * 500;
  return { x, y };
}

// Stylized continental SVG paths aligned with equirectangular 1000x500 projection
const CONTINENT_PATHS = [
  // North America
  'M 95 78 L 155 62 L 240 58 L 305 82 L 325 112 L 292 145 L 270 175 L 240 198 L 222 222 L 195 215 L 175 182 L 145 150 L 108 118 Z',
  // Greenland
  'M 332 32 L 385 26 L 415 48 L 392 78 L 348 75 Z',
  // South America
  'M 255 232 L 302 228 L 352 262 L 366 305 L 342 365 L 305 422 L 284 445 L 272 415 L 266 355 L 250 292 Z',
  // Europe
  'M 455 78 L 515 62 L 575 68 L 598 98 L 575 130 L 538 140 L 495 142 L 468 132 L 456 105 Z',
  // UK & Ireland
  'M 442 86 L 456 84 L 458 104 L 444 106 Z',
  // Africa
  'M 462 152 L 525 148 L 585 168 L 616 210 L 605 268 L 578 332 L 548 368 L 520 356 L 502 292 L 478 242 L 452 198 Z',
  // Asia
  'M 588 68 L 695 54 L 835 66 L 912 96 L 892 145 L 855 182 L 812 212 L 775 235 L 725 228 L 688 212 L 642 195 L 602 162 L 585 122 Z',
  // Southeast Asia Islands & Philippines / Indonesia
  'M 785 238 L 835 234 L 855 256 L 820 278 L 775 272 Z',
  'M 832 198 L 848 196 L 852 222 L 834 224 Z',
  // Japan
  'M 878 118 L 898 112 L 902 144 L 882 150 Z',
  // Australia & Oceania
  'M 792 315 L 868 308 L 902 338 L 894 388 L 842 402 L 795 372 Z',
  // New Zealand
  'M 922 392 L 938 386 L 935 422 L 918 424 Z',
];

export function GlobalThreatMap({ hotspots, t }: GlobalThreatMapProps) {
  const [riskFilter, setRiskFilter] = useState<'all' | 'Critical' | 'High'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(hotspots[0]?.id || '');

  const filteredHotspots = useMemo(() => {
    return hotspots.filter((hs) => {
      const matchesFilter = riskFilter === 'all' || hs.riskLevel === riskFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        hs.country.toLowerCase().includes(q) ||
        hs.city.toLowerCase().includes(q) ||
        hs.primaryThreats.some((th) => th.toLowerCase().includes(q));
      return matchesFilter && matchesSearch;
    });
  }, [hotspots, riskFilter, searchQuery]);

  const selectedHotspot =
    hotspots.find((h) => h.id === selectedId) || filteredHotspots[0] || hotspots[0];

  return (
    <section id="global-map" className="rounded-xl border border-slate-800 bg-[#0b1324] p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-blue-400">
            <Globe className="h-4 w-4" />
            <span>{hotspots.length} Active Monitored Hubs</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-100">{t.mapHeading}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">{t.mapSubheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.mapSearchPlaceholder}
              className="w-56 rounded-lg border border-slate-700 bg-slate-900/90 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
            {(['all', 'Critical', 'High'] as const).map((level) => {
              const label =
                level === 'all'
                  ? t.mapFilterAll
                  : level === 'Critical'
                    ? t.mapFilterCritical
                    : t.mapFilterHigh;
              const active = riskFilter === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setRiskFilter(level)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive SVG World Map */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#070d19] p-3 lg:col-span-8">
          <svg
            viewBox="0 0 1000 500"
            className="h-auto w-full select-none"
            role="img"
            aria-label={t.mapHeading}
          >
            {/* Subtle Coordinate Graticule */}
            {[100, 200, 300, 400].map((y) => (
              <line
                key={`lat-${y}`}
                x1="0"
                y1={y}
                x2="1000"
                y2={y}
                stroke="rgba(51, 65, 85, 0.35)"
                strokeDasharray="3 4"
                strokeWidth="0.8"
              />
            ))}
            {[200, 400, 600, 800].map((x) => (
              <line
                key={`lng-${x}`}
                x1={x}
                y1="0"
                x2={x}
                y2="500"
                stroke="rgba(51, 65, 85, 0.35)"
                strokeDasharray="3 4"
                strokeWidth="0.8"
              />
            ))}

            {/* Continental Silhouettes */}
            {CONTINENT_PATHS.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="#162238"
                stroke="#293b5f"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            ))}

            {/* Threat Hotspot Markers */}
            {filteredHotspots.map((hs) => {
              const { x, y } = project(hs.lat, hs.lng);
              const isSelected = selectedHotspot?.id === hs.id;
              const isCritical = hs.riskLevel === 'Critical';
              const markerColor = isCritical
                ? '#ef4444'
                : hs.riskLevel === 'High'
                  ? '#f97316'
                  : '#f59e0b';

              return (
                <g
                  key={hs.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedId(hs.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(hs.id);
                    }
                  }}
                  aria-label={`${hs.city}, ${hs.country} - ${hs.riskLevel}`}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 16 : 11}
                    fill={markerColor}
                    fillOpacity={isSelected ? 0.28 : 0.16}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 6.5 : 4.5}
                    fill={markerColor}
                    stroke="#070d19"
                    strokeWidth="1.5"
                  />
                  {isSelected && (
                    <text
                      x={x}
                      y={y - 14}
                      textAnchor="middle"
                      className="fill-slate-100 text-[11px] font-semibold"
                    >
                      {hs.city}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Map Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 px-2 pt-2.5 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                {t.mapFilterCritical} (85–100)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                {t.mapFilterHigh} (70–84)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Elevated (55–69)
              </span>
            </div>
            <span className="font-mono-tabular">
              {filteredHotspots.length} / {hotspots.length}
            </span>
          </div>
        </div>

        {/* Selected Hotspot Detail Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0f192d] p-5 lg:col-span-4">
          {selectedHotspot ? (
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-400">{selectedHotspot.country}</p>
                  <h3 className="mt-0.5 flex items-center gap-1.5 text-lg font-bold text-slate-100">
                    <MapPin className="h-4 w-4 text-red-400" />
                    {selectedHotspot.city}
                  </h3>
                </div>
                <span
                  className={`font-mono-tabular text-sm font-bold ${
                    selectedHotspot.riskLevel === 'Critical'
                      ? 'text-red-400'
                      : selectedHotspot.riskLevel === 'High'
                        ? 'text-orange-400'
                        : 'text-amber-400'
                  }`}
                >
                  {selectedHotspot.riskScore}/100
                </span>
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-800 pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{t.mapColRisk}</span>
                  <span className="font-semibold text-red-300">{selectedHotspot.riskLevel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{t.mapColCases}</span>
                  <span className="font-mono-tabular font-semibold text-slate-100">
                    {selectedHotspot.reportedCases30d.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="mt-4 border-t border-slate-800 pt-4">
                <p className="text-xs font-semibold text-slate-300">{t.mapColThreats}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {selectedHotspot.primaryThreats.join(' · ')}
                </p>
              </div>

              <div className="mt-4 rounded-lg border border-red-500/25 bg-red-950/20 p-3">
                <div className="flex items-start gap-2 text-xs text-slate-300">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <p>{selectedHotspot.advisory}</p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* High-Density Country & City Risk Table */}
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 bg-slate-900/70 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">{t.mapColCountry}</th>
              <th className="px-4 py-3 font-semibold">{t.mapColCity}</th>
              <th className="px-4 py-3 font-semibold">{t.mapColRisk}</th>
              <th className="px-4 py-3 font-semibold">{t.mapColThreats}</th>
              <th className="px-4 py-3 text-right font-semibold">{t.mapColCases}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filteredHotspots.map((hs) => {
              const active = selectedHotspot?.id === hs.id;
              return (
                <tr
                  key={hs.id}
                  onClick={() => setSelectedId(hs.id)}
                  className={`cursor-pointer transition-colors hover:bg-slate-800/50 ${
                    active ? 'bg-blue-950/35' : ''
                  }`}
                >
                  <td className="px-4 py-2.5 font-medium text-slate-200">{hs.country}</td>
                  <td className="px-4 py-2.5 text-slate-300">{hs.city}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`font-semibold ${
                        hs.riskLevel === 'Critical'
                          ? 'text-red-400'
                          : hs.riskLevel === 'High'
                            ? 'text-orange-400'
                            : 'text-amber-400'
                      }`}
                    >
                      {hs.riskLevel} ({hs.riskScore})
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-400">{hs.primaryThreats.join(', ')}</td>
                  <td className="px-4 py-2.5 text-right font-mono-tabular font-semibold text-slate-200">
                    {hs.reportedCases30d.toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
