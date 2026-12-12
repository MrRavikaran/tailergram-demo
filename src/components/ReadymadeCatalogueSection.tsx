import { useMemo, useState } from 'react';
import { ArrowRight, Check, MessageCircle, Plus, Search, X } from 'lucide-react';
import type {
  FabricSource,
  GarmentCategory,
  SelectedCostumeItem,
  StitchMode,
} from '../types/tailergram';
import {
  GARMENT_AUDIENCE_TABS,
  type GarmentAudienceFilter,
  buildWhatsappBundleInquiryUrl,
  filterGarmentCategories,
  formatINR,
} from '../utils/tailergramLogic';
import { MediaImage } from './MediaImage';

export interface SelectedCostumeBookingOptions {
  stitchMode: StitchMode;
  categoryId: string;
  fabricSource: FabricSource;
  designStyle: string;
  selectedCostumes?: SelectedCostumeItem[];
}

interface ReadymadeCatalogueSectionProps {
  categories: GarmentCategory[];
  onSelectForStitching: (options: SelectedCostumeBookingOptions) => void;
}

function toTabSlug(tab: GarmentAudienceFilter): string {
  return tab.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function ReadymadeCatalogueSection({
  categories,
  onSelectForStitching,
}: ReadymadeCatalogueSectionProps) {
  const [activeAudience, setActiveAudience] = useState<GarmentAudienceFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFabricMode, setSelectedFabricMode] = useState<FabricSource>('tailergram_fabric');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedBundle, setSelectedBundle] = useState<SelectedCostumeItem[]>([]);

  const audienceCounts = useMemo(() => {
    const counts: Record<GarmentAudienceFilter, number> = {
      All: categories.length,
      'Kids & Family': 0,
      'Groom & Bridal': 0,
      Men: 0,
      Women: 0,
      'Readymade & Fit': 0,
    };
    for (const cat of categories) {
      if (cat.audience in counts) {
        counts[cat.audience] += 1;
      }
    }
    return counts;
  }, [categories]);

  const filteredCategories = useMemo(
    () => filterGarmentCategories(categories, activeAudience, searchQuery),
    [categories, activeAudience, searchQuery]
  );

  const getChosenSize = (cat: GarmentCategory): string => {
    const explicit = selectedSizes[cat.id];
    if (explicit) return explicit;
    if (cat.availableSizes && cat.availableSizes.length > 0) {
      return cat.availableSizes.includes('M')
        ? 'M'
        : cat.availableSizes[Math.min(1, cat.availableSizes.length - 1)];
    }
    return 'Custom Fit';
  };

  const buildCostumeItem = (cat: GarmentCategory): SelectedCostumeItem => {
    const chosenSize = getChosenSize(cat);
    const baseStyle = cat.defaultDesignStyle || cat.summary;
    const sizePrefix =
      chosenSize === 'Custom Fit'
        ? 'Custom Body Fit'
        : `Readymade Costume Size ${chosenSize}`;
    return {
      categoryId: cat.id,
      name: cat.name,
      audience: cat.audience,
      size: chosenSize,
      fabricSource: selectedFabricMode,
      stitchingPrice: cat.stitchingPrice,
      fabricAddonPrice: cat.fabricAddonPrice,
      designStyle: `${sizePrefix} · ${baseStyle}`,
      imageUrl: cat.imageUrl,
    };
  };

  const handleSelectCostume = (cat: GarmentCategory) => {
    const item = buildCostumeItem(cat);
    const stitchMode: StitchMode =
      cat.id === 'sample_replica' ? 'like_old_clothes' : 'new_clothes';

    onSelectForStitching({
      stitchMode,
      categoryId: cat.id,
      fabricSource: item.fabricSource,
      designStyle: item.designStyle,
      selectedCostumes: undefined,
    });
  };

  const handleToggleBundleItem = (cat: GarmentCategory) => {
    setSelectedBundle((prev) => {
      const exists = prev.some((item) => item.categoryId === cat.id);
      if (exists) {
        return prev.filter((item) => item.categoryId !== cat.id);
      }
      return [...prev, buildCostumeItem(cat)];
    });
  };

  const handleRemoveFromBundle = (categoryId: string) => {
    setSelectedBundle((prev) => prev.filter((item) => item.categoryId !== categoryId));
  };

  const bundleSubtotal = useMemo(
    () =>
      selectedBundle.reduce(
        (sum, item) =>
          sum +
          item.stitchingPrice +
          (item.fabricSource === 'tailergram_fabric' ? item.fabricAddonPrice : 0),
        0
      ),
    [selectedBundle]
  );

  const handleProceedWithBundle = () => {
    if (selectedBundle.length === 0) return;
    const primary = selectedBundle[0];
    if (selectedBundle.length === 1) {
      onSelectForStitching({
        stitchMode: primary.categoryId === 'sample_replica' ? 'like_old_clothes' : 'new_clothes',
        categoryId: primary.categoryId,
        fabricSource: primary.fabricSource,
        designStyle: primary.designStyle,
        selectedCostumes: undefined,
      });
      return;
    }

    const combinedStyle = selectedBundle
      .map((item, idx) => `${idx + 1}. ${item.name} (${item.size})`)
      .join(' | ');

    onSelectForStitching({
      stitchMode: 'new_clothes',
      categoryId: primary.categoryId,
      fabricSource: primary.fabricSource,
      designStyle: combinedStyle,
      selectedCostumes: selectedBundle,
    });
  };

  return (
    <div id="readymade-catalogue" data-testid="readymade-catalogue-section">
      {/* Header & Fabric/Pricing Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-dashed border-[#D8D1C5]">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] font-medium text-[#9A6B2F] mb-2">
            Readymade Costumes · Kids Uniforms · Groom &amp; Bridal
          </p>
          <h3 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171614]">
            Browse Every Category &amp; Select Costumes for Stitching
          </h3>
          <p className="text-sm text-[#5E5A52] mt-2 max-w-[60ch] leading-relaxed">
            Pick single or multiple costumes (3–4 outfits together in one pickup) across Kids
            Uniforms, Groom &amp; Bridal wear, Men, Women, and Readymade Fit.
          </p>
        </div>

        {/* Cloth Mode Toggle */}
        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          <span className="text-[11px] uppercase tracking-[0.14em] font-medium text-[#5E5A52]">
            Pricing &amp; Cloth Mode
          </span>
          <div
            role="group"
            aria-label="Choose cloth mode for costume catalogue"
            className="inline-flex flex-wrap sm:flex-nowrap p-1 rounded-md bg-[#F2F0EC] border border-[#E4E0D8]"
          >
            <button
              type="button"
              data-testid="catalogue-mode-readymade"
              aria-pressed={selectedFabricMode === 'tailergram_fabric'}
              onClick={() => setSelectedFabricMode('tailergram_fabric')}
              className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                selectedFabricMode === 'tailergram_fabric'
                  ? 'bg-[#16423C] text-white'
                  : 'text-[#5E5A52] hover:text-[#171614]'
              }`}
            >
              Readymade Costume + Fabric
            </button>
            <button
              type="button"
              data-testid="catalogue-mode-own-cloth"
              aria-pressed={selectedFabricMode === 'customer_fabric'}
              onClick={() => setSelectedFabricMode('customer_fabric')}
              className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                selectedFabricMode === 'customer_fabric'
                  ? 'bg-[#16423C] text-white'
                  : 'text-[#5E5A52] hover:text-[#171614]'
              }`}
            >
              Stitch With My Own Cloth
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs + Search Input */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div
          role="tablist"
          aria-label="Clothing categories"
          className="flex flex-wrap items-center gap-2"
        >
          {GARMENT_AUDIENCE_TABS.map((tab) => {
            const isActive = activeAudience === tab;
            const count = audienceCounts[tab];
            const label = tab === 'All' ? 'All Categories' : tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`catalogue-tab-${toTabSlug(tab)}`}
                onClick={() => setActiveAudience(tab)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#16423C] text-white border-[#16423C]'
                    : 'bg-[#FAF9F7] text-[#171614] border-[#E4E0D8] hover:border-[#16423C]'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-[#E2BC82]' : 'text-[#5E5A52]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <label htmlFor="catalogue-search" className="sr-only">
            Search costumes, uniforms, groom, bridal, or fabrics
          </label>
          <Search
            className="w-4 h-4 text-[#5E5A52] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="catalogue-search"
            data-testid="catalogue-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search uniform, groom, bridal, suit..."
            className="w-full pl-9 pr-9 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md text-[#171614] placeholder:text-[#78736A]"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear catalogue search"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#5E5A52] hover:text-[#171614] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Multi-Costume Selection Tray (Shows when customer picks 1-4+ costumes) */}
      {selectedBundle.length > 0 && (
        <div
          data-testid="selected-costumes-tray"
          className="mb-7 p-4 sm:p-5 rounded-xl bg-[#16423C] text-[#FAF9F7] border border-[#10322D] shadow-[0_18px_36px_-22px_rgba(17,42,38,0.55)]"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                <p
                  data-testid="selected-costumes-count"
                  className="text-xs uppercase tracking-[0.14em] font-semibold text-[#E2BC82]"
                >
                  {selectedBundle.length}{' '}
                  {selectedBundle.length === 1 ? 'Costume' : 'Costumes'} Selected for One Pickup
                </p>
                <span className="font-mono text-xs text-[#D8E5E1] tabular-nums">
                  Est. Subtotal {formatINR(bundleSubtotal)} (+₹90 pickup &amp; delivery)
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedBundle.map((item) => (
                  <span
                    key={item.categoryId}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#10322D] border border-[#3B6F67] text-xs text-[#FAF9F7]"
                  >
                    <span className="font-medium">{item.name}</span>
                    <span className="font-mono text-[11px] text-[#E2BC82]">({item.size})</span>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name} from multi-costume order`}
                      onClick={() => handleRemoveFromBundle(item.categoryId)}
                      className="ml-0.5 text-[#D8E5E1] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedBundle([])}
                className="px-3.5 py-2 text-xs font-medium text-[#D8E5E1] hover:text-white border border-[#3B6F67] rounded-md transition-colors cursor-pointer"
              >
                Clear
              </button>
              <a
                href={buildWhatsappBundleInquiryUrl(selectedBundle, bundleSubtotal)}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="catalogue-whatsapp-bundle-btn"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#FAF9F7] bg-[#10322D] border border-[#3B6F67] hover:border-[#E2BC82] hover:text-[#E2BC82] rounded-md transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Ask on WhatsApp
              </a>
              <button
                type="button"
                data-testid="proceed-multi-costume"
                onClick={handleProceedWithBundle}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#112A26] bg-[#E2BC82] hover:bg-[#ECCB97] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Stitch {selectedBundle.length}{' '}
                {selectedBundle.length === 1 ? 'Costume' : 'Costumes'} Together
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results Count Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5 text-xs text-[#5E5A52]">
        <p data-testid="catalogue-results-count" className="font-medium tabular-nums">
          Showing {filteredCategories.length} of {categories.length} costume{' '}
          {filteredCategories.length === 1 ? 'style' : 'styles'}
          {activeAudience !== 'All' ? ` in ${activeAudience}` : ''}
        </p>
        <p>
          {selectedFabricMode === 'tailergram_fabric'
            ? 'Prices include Tailergram curated fabric + custom stitching · Pickup ₹45 · Delivery ₹45'
            : 'Prices show tailoring charge for your own cloth · Pickup ₹45 · Delivery ₹45'}
        </p>
      </div>

      {/* 3-Column Uniform Garment Grid */}
      {filteredCategories.length > 0 ? (
        <div
          data-testid="catalogue-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filteredCategories.map((cat) => {
            const sizes = cat.availableSizes ?? ['S', 'M', 'L', 'XL', 'Custom Fit'];
            const chosenSize = getChosenSize(cat);
            const isInBundle = selectedBundle.some((item) => item.categoryId === cat.id);
            const displayPrice =
              selectedFabricMode === 'tailergram_fabric'
                ? cat.stitchingPrice + cat.fabricAddonPrice
                : cat.stitchingPrice;

            return (
              <article
                key={cat.id}
                data-testid={`catalogue-card-${cat.id}`}
                className={`group flex flex-col border rounded-xl overflow-hidden bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-20px_rgba(23,22,20,0.22)] ${
                  isInBundle
                    ? 'border-[#16423C] ring-1 ring-[#16423C]'
                    : 'border-[#E4E0D8] hover:border-[#CFC8BC]'
                }`}
              >
                <div className="aspect-[4/3] bg-[#F2F0EC] overflow-hidden">
                  <MediaImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    fallbackTitle={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#5E5A52] mb-1.5">
                      <span className="uppercase tracking-[0.1em] font-semibold text-[#9A6B2F]">
                        {cat.audience}
                      </span>
                      <span className="font-mono tabular-nums">{cat.turnaroundDays} days</span>
                    </div>

                    <h4 className="text-base font-semibold text-[#171614] leading-snug mb-1.5">
                      {cat.name}
                    </h4>

                    {cat.fabricNote && (
                      <p className="text-xs font-medium text-[#16423C] mb-2">{cat.fabricNote}</p>
                    )}

                    <p className="text-xs sm:text-sm text-[#5E5A52] leading-relaxed">
                      {cat.summary}
                    </p>
                  </div>

                  {/* Size / Fit Picker + Price + Dual Action (Add Multi-Order / Instant Select) */}
                  <div className="space-y-4">
                    <div>
                      <span className="block text-[11px] uppercase tracking-[0.1em] font-medium text-[#5E5A52] mb-1.5">
                        Select Size / Fit
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {sizes.map((size) => {
                          const isSelected = chosenSize === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              aria-label={`${cat.name} size ${size}`}
                              aria-pressed={isSelected}
                              onClick={() => {
                                setSelectedSizes((prev) => ({
                                  ...prev,
                                  [cat.id]: size,
                                }));
                                // Keep bundle item's size synced if already added
                                setSelectedBundle((prev) =>
                                  prev.map((item) =>
                                    item.categoryId === cat.id
                                      ? {
                                          ...item,
                                          size,
                                          designStyle: `${
                                            size === 'Custom Fit'
                                              ? 'Custom Body Fit'
                                              : `Readymade Costume Size ${size}`
                                          } · ${cat.defaultDesignStyle || cat.summary}`,
                                        }
                                      : item
                                  )
                                );
                              }}
                              className={`px-2 py-1 text-[11px] font-mono font-medium rounded border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#16423C] text-white border-[#16423C]'
                                  : 'bg-[#FAF9F7] text-[#171614] border-[#E4E0D8] hover:border-[#16423C]'
                              }`}
                            >
                              {size}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-[#E4E0D8] space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-mono text-lg font-semibold text-[#171614] tabular-nums leading-none">
                          {formatINR(displayPrice)}
                        </p>
                        <p className="text-[11px] text-[#5E5A52] tabular-nums text-right">
                          {selectedFabricMode === 'tailergram_fabric'
                            ? `Stitch ${formatINR(cat.stitchingPrice)} + Fabric ${formatINR(cat.fabricAddonPrice)}`
                            : `Stitching only · Fabric +${formatINR(cat.fabricAddonPrice)}`}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid={`toggle-bundle-${cat.id}`}
                          aria-pressed={isInBundle}
                          onClick={() => handleToggleBundleItem(cat)}
                          className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                            isInBundle
                              ? 'bg-[#16423C]/10 text-[#16423C] border-[#16423C]'
                              : 'bg-[#FAF9F7] text-[#171614] border-[#DCD6CB] hover:border-[#16423C] hover:text-[#16423C]'
                          }`}
                        >
                          {isInBundle ? (
                            <>
                              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Added
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Add Costume
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          data-testid={`select-garment-${cat.id}`}
                          onClick={() => handleSelectCostume(cat)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Select Now
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div
          data-testid="catalogue-empty-state"
          className="py-12 px-6 text-center rounded-xl border border-dashed border-[#D8D1C5] bg-[#FAF9F7]"
        >
          <p className="text-base font-medium text-[#171614]">
            No costumes match &ldquo;{searchQuery}&rdquo;
            {activeAudience !== 'All' ? ` in ${activeAudience}` : ''}.
          </p>
          <p className="text-xs text-[#5E5A52] mt-1 mb-5">
            Reset the category filter to browse all {categories.length} Kids Uniforms, Groom &amp;
            Bridal, Men, Women, and Readymade Fit styles.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveAudience('All');
              setSearchQuery('');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
          >
            Show All Categories
          </button>
        </div>
      )}
    </div>
  );
}
