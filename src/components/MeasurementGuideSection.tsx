import { useState } from 'react';
import { ArrowRight, Ruler, Scissors, Table2 } from 'lucide-react';
import {
  MEASUREMENT_GUIDE_CATEGORIES,
  type MeasurementGuideTab,
  type MeasurementPoint,
  type MeasurementUnit,
} from '../data/measurementFaqData';
import type { StitchMode } from '../types/tailergram';
import {
  formatMeasurementRange,
  formatMeasurementValue,
} from '../utils/tailergramLogic';

interface MeasurementGuideSectionProps {
  /** Render inside a standalone homepage section or compact modal body */
  variant?: 'section' | 'modal';
  onStartBooking?: (options?: { stitchMode?: StitchMode }) => void;
  onCloseModal?: () => void;
}

function GarmentBlueprintSvg({
  tab,
  points,
  activePointId,
}: {
  tab: MeasurementGuideTab;
  points: MeasurementPoint[];
  activePointId: string;
}) {
  return (
    <svg
      viewBox="0 0 280 360"
      className="w-full h-full select-none"
      role="img"
      aria-label={
        tab === 'mens_top'
          ? 'Technical line drawing of a bespoke men shirt showing shoulder, chest, waist, sleeve, and length measurement lines'
          : tab === 'womens_top'
            ? 'Technical line drawing of a bespoke women blouse and kameez showing shoulder, bust, waist, sleeve, and length measurement lines'
            : 'Technical line drawing of bespoke tailored trousers showing waist, hip, thigh, outseam, and hem measurement lines'
      }
    >
      {/* Subtle tailor drafting grid */}
      <defs>
        <pattern
          id={`tailor-grid-${tab}`}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 20 0 L 0 0 0 20"
            fill="none"
            stroke="#E4E0D8"
            strokeWidth="0.6"
          />
        </pattern>
      </defs>
      <rect width="280" height="360" fill={`url(#tailor-grid-${tab})`} opacity="0.55" />

      {/* Left ruler ticks along drafting sheet */}
      <g stroke="#B8AFA0" strokeWidth="1" opacity="0.75">
        <line x1="14" y1="24" x2="14" y2="336" />
        {[24, 64, 104, 144, 184, 224, 264, 304, 336].map((y) => (
          <line key={y} x1="14" y1={y} x2="22" y2={y} />
        ))}
        {[44, 84, 124, 164, 204, 244, 284, 320].map((y) => (
          <line key={y} x1="14" y1={y} x2="19" y2={y} />
        ))}
      </g>

      {/* Center vertical plumb line */}
      <line
        x1="140"
        y1="30"
        x2="140"
        y2="332"
        stroke="#D8D1C5"
        strokeWidth="1"
        strokeDasharray="3 4"
      />

      {/* Garment Silhouette Line Art */}
      {tab === 'mens_top' && (
        <g
          fill="#FFFFFF"
          fillOpacity="0.86"
          stroke="#171614"
          strokeWidth="1.65"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {/* Shirt / Kurta body & sleeves */}
          <path d="M 114 58 L 74 78 L 44 236 L 68 242 L 88 134 L 92 296 Q 140 306 188 296 L 192 134 L 212 242 L 236 236 L 206 78 L 166 58 Q 140 74 114 58 Z" />
          {/* Collar details */}
          <path d="M 114 58 L 128 84 L 140 72 L 152 84 L 166 58" fill="none" />
          <path d="M 116 56 Q 140 44 164 56" fill="none" />
          {/* Center placket & buttons */}
          <line x1="140" y1="72" x2="140" y2="298" stroke="#5E5A52" strokeWidth="1" />
          {[104, 138, 172, 206, 240].map((y) => (
            <circle key={y} cx="140" cy={y} r="1.7" fill="#5E5A52" stroke="none" />
          ))}
          {/* Pocket hint */}
          <path d="M 156 122 L 178 122 L 178 144 L 167 150 L 156 144 Z" fill="none" stroke="#8C857A" strokeWidth="1.1" />
        </g>
      )}

      {tab === 'womens_top' && (
        <g
          fill="#FFFFFF"
          fillOpacity="0.86"
          stroke="#171614"
          strokeWidth="1.65"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {/* Sculpted Blouse / Kameez silhouette */}
          <path d="M 112 62 L 84 78 L 58 182 L 80 188 L 96 128 L 100 198 Q 92 248 84 294 Q 140 304 196 294 Q 188 248 180 198 L 184 128 L 200 188 L 222 182 L 196 78 L 168 62 Q 140 94 112 62 Z" />
          {/* Princess seam darts */}
          <path d="M 118 112 Q 112 152 118 194" fill="none" stroke="#8C857A" strokeWidth="1.1" />
          <path d="M 162 112 Q 168 152 162 194" fill="none" stroke="#8C857A" strokeWidth="1.1" />
          {/* Blouse hem seam line */}
          <path d="M 100 198 Q 140 206 180 198" fill="none" stroke="#8C857A" strokeWidth="1.1" strokeDasharray="4 3" />
        </g>
      )}

      {tab === 'bottoms' && (
        <g
          fill="#FFFFFF"
          fillOpacity="0.86"
          stroke="#171614"
          strokeWidth="1.65"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {/* Tailored Trousers silhouette */}
          <path d="M 92 66 L 188 66 L 196 132 L 188 314 L 148 314 L 140 166 L 132 314 L 92 314 L 84 132 Z" />
          {/* Waistband & belt loops */}
          <line x1="91" y1="84" x2="189" y2="84" stroke="#5E5A52" strokeWidth="1.2" />
          <line x1="140" y1="66" x2="140" y2="146" stroke="#5E5A52" strokeWidth="1.1" />
          {/* Tailored front crease lines */}
          <line x1="114" y1="92" x2="112" y2="306" stroke="#9A6B2F" strokeWidth="0.9" strokeDasharray="5 4" opacity="0.55" />
          <line x1="166" y1="92" x2="168" y2="306" stroke="#9A6B2F" strokeWidth="0.9" strokeDasharray="5 4" opacity="0.55" />
        </g>
      )}

      {/* Measurement Guide Lines */}
      {points.map((pt) => {
        const isActive = pt.id === activePointId;
        return (
          <g key={pt.id}>
            <line
              x1={pt.lineStart.x}
              y1={pt.lineStart.y}
              x2={pt.lineEnd.x}
              y2={pt.lineEnd.y}
              stroke={isActive ? '#16423C' : '#9A6B2F'}
              strokeWidth={isActive ? 2.5 : 1.3}
              strokeDasharray={isActive ? 'none' : '4 3'}
              opacity={isActive ? 1 : 0.65}
            />
            <circle
              cx={pt.lineStart.x}
              cy={pt.lineStart.y}
              r={isActive ? 3.5 : 2.2}
              fill={isActive ? '#16423C' : '#9A6B2F'}
            />
            <circle
              cx={pt.lineEnd.x}
              cy={pt.lineEnd.y}
              r={isActive ? 3.5 : 2.2}
              fill={isActive ? '#16423C' : '#9A6B2F'}
            />
          </g>
        );
      })}
    </svg>
  );
}

export function MeasurementGuideSection({
  variant = 'section',
  onStartBooking,
  onCloseModal,
}: MeasurementGuideSectionProps) {
  const [activeTab, setActiveTab] = useState<MeasurementGuideTab>('mens_top');
  const [unit, setUnit] = useState<MeasurementUnit>('in');
  const [selectedPointId, setSelectedPointId] = useState<string>('shoulder');
  const [showSizeChart, setShowSizeChart] = useState<boolean>(false);

  const currentCategory =
    MEASUREMENT_GUIDE_CATEGORIES.find((c) => c.id === activeTab) ??
    MEASUREMENT_GUIDE_CATEGORIES[0];

  const activePoint =
    currentCategory.points.find((p) => p.id === selectedPointId) ??
    currentCategory.points[0];

  const handleSelectTab = (tabId: MeasurementGuideTab) => {
    setActiveTab(tabId);
    const nextCat =
      MEASUREMENT_GUIDE_CATEGORIES.find((c) => c.id === tabId) ??
      MEASUREMENT_GUIDE_CATEGORIES[0];
    setSelectedPointId(nextCat.points[0].id);
  };

  const innerContent = (
    <div data-testid="measurement-guide-section">
      {/* Header + Controls */}
      <div
        className={`flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 ${
          variant === 'modal' ? 'pr-8' : ''
        }`}
      >
        <div>
          <p className="text-xs uppercase tracking-[0.16em] font-medium text-[#9A6B2F] mb-2">
            Atelier Fit Reference · Interactive Guide
          </p>
          <h2
            className={`font-editorial font-medium text-[#171614] ${
              variant === 'modal'
                ? 'text-2xl sm:text-3xl'
                : 'text-2xl sm:text-3xl lg:text-4xl'
            }`}
          >
            Visual Measurement Guide
          </h2>
          <p className="text-sm text-[#5E5A52] mt-2 max-w-[54ch] leading-relaxed">
            Tap any numbered tailoring point on the drafting pattern to see exact measuring tape
            placement, master tailor fit tips, and standard Indian size conversions.
          </p>
        </div>

        {/* Unit Switcher (Inches / Centimeters) */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Measurement unit"
            className="inline-flex items-center gap-1 p-1 bg-[#F2F0EC] border border-[#E4E0D8] rounded-lg"
          >
            <button
              type="button"
              data-testid="measurement-unit-in"
              aria-pressed={unit === 'in'}
              onClick={() => setUnit('in')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unit === 'in'
                  ? 'bg-[#16423C] text-white'
                  : 'text-[#5E5A52] hover:text-[#171614]'
              }`}
            >
              Inches (in)
            </button>
            <button
              type="button"
              data-testid="measurement-unit-cm"
              aria-pressed={unit === 'cm'}
              onClick={() => setUnit('cm')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unit === 'cm'
                  ? 'bg-[#16423C] text-white'
                  : 'text-[#5E5A52] hover:text-[#171614]'
              }`}
            >
              Centimeters (cm)
            </button>
          </div>

          <button
            type="button"
            data-testid="measurement-size-chart-toggle"
            aria-expanded={showSizeChart}
            onClick={() => setShowSizeChart((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#16423C] bg-white border border-[#DCD6CB] hover:border-[#16423C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            {showSizeChart ? 'Hide Size Chart' : 'Standard Size Chart'}
          </button>
        </div>
      </div>

      {/* Garment Category Tabs */}
      <div
        role="tablist"
        aria-label="Garment measurement categories"
        className="flex items-center gap-1.5 p-1 bg-[#F2F0EC] border border-[#E4E0D8] rounded-lg overflow-x-auto mb-8 w-full sm:w-fit"
      >
        {MEASUREMENT_GUIDE_CATEGORIES.map((category) => {
          const isSelected = category.id === activeTab;
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-testid={`measurement-tab-${category.id}`}
              onClick={() => handleSelectTab(category.id)}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-white text-[#171614] shadow-sm'
                  : 'text-[#5E5A52] hover:text-[#171614]'
              }`}
            >
              {category.label}
            </button>
          );
        })}
      </div>

      {/* Main Split Grid: Drafting Blueprint Left + Interactive Instructions Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Atelier Blueprint & Interactive Numbered Hotspots */}
        <div
          className={`lg:col-span-5 flex flex-col p-5 sm:p-6 rounded-xl bg-[#FAF9F7] border border-[#E4E0D8] ${
            variant === 'section' ? 'lg:sticky lg:top-24' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-3 text-xs text-[#5E5A52] pb-3 mb-3 border-b border-dashed border-[#D8D1C5]">
            <span className="font-medium text-[#171614]">{currentCategory.label}</span>
            <span className="font-mono tabular-nums text-[#9A6B2F]">
              Unit: {unit === 'in' ? 'Inches' : 'cm'}
            </span>
          </div>

          <div className="relative mx-auto w-full max-w-[290px] aspect-[280/360]">
            <GarmentBlueprintSvg
              tab={currentCategory.id}
              points={currentCategory.points}
              activePointId={activePoint.id}
            />

            {/* Accessible interactive hotspot buttons aligned to SVG viewBox 280x360 */}
            {currentCategory.points.map((pt) => {
              const isSelected = pt.id === activePoint.id;
              const leftPct = `${(pt.hotspotX / 280) * 100}%`;
              const topPct = `${(pt.hotspotY / 360) * 100}%`;
              return (
                <button
                  key={pt.id}
                  type="button"
                  data-testid={`measurement-hotspot-${pt.id}`}
                  aria-label={`Select measurement point ${pt.code}: ${pt.label}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedPointId(pt.id)}
                  style={{ left: leftPct, top: topPct }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-mono text-[11px] font-semibold flex items-center justify-center transition-transform duration-150 cursor-pointer tabular-nums shadow-sm ${
                    isSelected
                      ? 'bg-[#16423C] text-white scale-110 ring-4 ring-[#16423C]/20 z-10'
                      : 'bg-white text-[#171614] border border-[#9A6B2F] hover:bg-[#16423C] hover:text-white hover:border-[#16423C]'
                  }`}
                >
                  {pt.code}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#5E5A52] text-center mt-4">
            {currentCategory.subtitle}
          </p>
        </div>

        {/* Right: Active Measurement Details + 5-Point Quick Selector */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          {/* Active Point Spotlight */}
          <div
            data-testid="measurement-active-detail"
            className="p-6 rounded-xl bg-white border border-[#E4E0D8]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E5A52] mb-2">
              <span>
                Point {activePoint.code} of 0{currentCategory.points.length}
                <span aria-hidden="true" className="mx-1.5 text-[#9A6B2F]">
                  ·
                </span>
                {currentCategory.label}
              </span>
              <span
                data-testid="measurement-active-range"
                className="font-mono font-semibold text-[#16423C] tabular-nums"
              >
                Typical: {formatMeasurementRange(activePoint.minInches, activePoint.maxInches, unit)}
              </span>
            </div>

            <h3 className="font-editorial text-2xl font-medium text-[#171614] mb-3">
              {activePoint.code}. {activePoint.label}
            </h3>

            <p className="text-sm sm:text-[15px] text-[#171614] leading-relaxed mb-5">
              {activePoint.howToMeasure}
            </p>

            <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9A6B2F] mb-1">
                <Scissors className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Master Tailor Fit Tip</span>
              </div>
              <p className="text-xs sm:text-sm text-[#5E5A52] leading-relaxed">
                {activePoint.tailorTip}
              </p>
            </div>
          </div>

          {/* All 5 Measurement Points Quick List */}
          <div>
            <p className="text-xs font-medium text-[#5E5A52] mb-3">
              All Measurement Checkpoints ({unit === 'in' ? 'Inches' : 'Centimeters'})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentCategory.points.map((pt) => {
                const isSelected = pt.id === activePoint.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    data-testid={`measurement-step-btn-${pt.id}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedPointId(pt.id)}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#16423C] bg-[#16423C] text-white'
                        : 'border-[#E4E0D8] bg-[#FAF9F7] text-[#171614] hover:border-[#16423C]/60'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isSelected ? 'text-[#E2BC82]' : 'text-[#9A6B2F]'
                        }`}
                      >
                        {pt.code}
                      </span>
                      <span className="text-sm font-medium truncate">{pt.shortLabel}</span>
                    </span>
                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        isSelected ? 'text-[#FAF9F7]' : 'text-[#5E5A52]'
                      }`}
                    >
                      {formatMeasurementRange(pt.minInches, pt.maxInches, unit)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Standard Indian Size Reference Chart */}
          {showSizeChart && (
            <div
              data-testid="measurement-size-chart"
              className="p-5 rounded-xl bg-[#FAF9F7] border border-[#E4E0D8] overflow-x-auto"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-semibold text-[#171614]">
                  Standard Indian Reference Chart · {currentCategory.label}
                </p>
                <span className="text-[11px] text-[#5E5A52] font-mono tabular-nums">
                  Shown in {unit === 'in' ? 'Inches' : 'Centimeters'}
                </span>
              </div>
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E4E0D8] text-[#5E5A52]">
                    <th className="py-2 pr-4 font-medium">Size</th>
                    <th className="py-2 px-3 font-medium">{currentCategory.primaryColLabel}</th>
                    <th className="py-2 px-3 font-medium">{currentCategory.secondaryColLabel}</th>
                    <th className="py-2 pl-3 font-medium">{currentCategory.tertiaryColLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E0D8] font-mono tabular-nums text-[#171614]">
                  {currentCategory.sizeChart.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2.5 pr-4 font-sans font-semibold text-[#16423C]">
                        {row.size}
                      </td>
                      <td className="py-2.5 px-3">
                        {formatMeasurementValue(row.primaryInches, unit)}
                      </td>
                      <td className="py-2.5 px-3">
                        {formatMeasurementValue(row.secondaryInches, unit)}
                      </td>
                      <td className="py-2.5 pl-3">
                        {formatMeasurementValue(row.tertiaryInches, unit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Bottom Actions */}
          <div className="pt-4 border-t border-dashed border-[#D8D1C5] flex flex-wrap items-center justify-between gap-3">
            {variant === 'modal' && onCloseModal ? (
              <>
                <p className="text-xs text-[#5E5A52] flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5 text-[#16423C] shrink-0" aria-hidden="true" />
                  Enter measurements in inches in Step 3, or choose &ldquo;Stitch Like Old Clothes&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={onCloseModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Return to Measurements
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="measurement-book-new-btn"
                  onClick={() => onStartBooking?.({ stitchMode: 'new_clothes' })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Book With My Measurements
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid="measurement-send-sample-btn"
                  onClick={() => onStartBooking?.({ stitchMode: 'like_old_clothes' })}
                  className="text-xs sm:text-sm font-medium text-[#16423C] hover:text-[#10322D] underline decoration-[#D8D1C5] hover:decoration-[#16423C] underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                >
                  No measuring tape? Send an old garment instead
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (variant === 'modal') {
    return innerContent;
  }

  return (
    <section
      id="measurement-guide"
      className="border-t border-[#E4E0D8] bg-white py-16 lg:py-20"
    >
      <div className="max-w-[1200px] mx-auto px-6">{innerContent}</div>
    </section>
  );
}
