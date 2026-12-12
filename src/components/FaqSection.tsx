import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import {
  FAQ_CATEGORY_TABS,
  TAILERGRAM_FAQS,
  type FaqCategoryFilter,
} from '../data/measurementFaqData';
import type { StitchMode } from '../types/tailergram';
import {
  buildWhatsappFaqInquiryUrl,
  filterFaqItems,
} from '../utils/tailergramLogic';

interface FaqSectionProps {
  onStartBooking: (options?: { stitchMode?: StitchMode }) => void;
}

export function FaqSection({ onStartBooking }: FaqSectionProps) {
  const [activeCategory, setActiveCategory] = useState<FaqCategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(TAILERGRAM_FAQS[0]?.id ?? null);

  const filteredFaqs = useMemo(
    () => filterFaqItems(TAILERGRAM_FAQS, activeCategory, searchQuery),
    [activeCategory, searchQuery]
  );

  const whatsappHelpUrl = useMemo(
    () =>
      buildWhatsappFaqInquiryUrl(
        searchQuery.trim() || (activeCategory !== 'All' ? activeCategory : undefined)
      ),
    [activeCategory, searchQuery]
  );

  const handleToggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      data-testid="home-faq-section"
      className="border-t border-[#E4E0D8] bg-[#FAF9F7] py-16 lg:py-20"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Header & Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] font-medium text-[#9A6B2F] mb-2">
              Questions &amp; Answers
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171614]">
              Everything You Need to Know Before Booking
            </h2>
          </div>

          <div className="relative w-full lg:w-80">
            <label htmlFor="faq-search-input" className="sr-only">
              Search frequently asked questions
            </label>
            <Search
              className="w-4 h-4 text-[#5E5A52] pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="faq-search-input"
              data-testid="faq-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search UPI, Ghaziabad, alterations..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[#DCD6CB] hover:border-[#16423C]/60 focus:border-[#16423C] rounded-md text-[#171614] placeholder:text-[#8C857A] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear FAQ search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5E5A52] hover:text-[#171614] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="FAQ categories"
          className="flex items-center gap-1.5 p-1 bg-[#F2F0EC] border border-[#E4E0D8] rounded-lg overflow-x-auto mb-8 w-full lg:w-fit"
        >
          {FAQ_CATEGORY_TABS.map((category) => {
            const isSelected = category === activeCategory;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`faq-category-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                onClick={() => {
                  setActiveCategory(category);
                  const nextList = filterFaqItems(TAILERGRAM_FAQS, category, searchQuery);
                  if (nextList.length > 0 && !nextList.some((item) => item.id === openFaqId)) {
                    setOpenFaqId(nextList[0].id);
                  }
                }}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-white text-[#171614] shadow-sm'
                    : 'text-[#5E5A52] hover:text-[#171614]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* 12-Column Split: Sticky Atelier Contact Card Left + Accordion List Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-4 p-6 rounded-xl bg-white border border-[#E4E0D8] lg:sticky lg:top-24">
            <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[#9A6B2F] mb-2">
              Direct Studio Desk
            </p>
            <h3 className="font-editorial text-xl font-medium text-[#171614] mb-2">
              Still Have a Question About Your Outfit?
            </h3>
            <p className="text-sm text-[#5E5A52] leading-relaxed mb-5">
              Message our Ghaziabad studio directly on WhatsApp for fabric meter estimates,
              bridal timelines, or custom neckline advice before scheduling pickup.
            </p>

            <div className="space-y-2.5 text-xs text-[#5E5A52] py-4 mb-5 border-y border-dashed border-[#E4E0D8]">
              <p className="flex items-start gap-2 text-[#171614]">
                <MapPin className="w-3.5 h-3.5 text-[#16423C] mt-0.5 shrink-0" aria-hidden="true" />
                <span>D-189, Gali No. 3, Rahul Vihar-I, Ghaziabad · 201009</span>
              </p>
              <p>Pickup &amp; Delivery · Ghaziabad, Noida &amp; Delhi NCR</p>
              <p>Cover · Free 7-day alterations · UPI &amp; Cash on Delivery</p>
            </div>

            <div className="flex flex-col gap-2.5">
              <a
                href={whatsappHelpUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="faq-whatsapp-btn"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                Ask Studio on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => onStartBooking({ stitchMode: 'new_clothes' })}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#171614] bg-[#FAF9F7] border border-[#DCD6CB] hover:border-[#16423C] hover:text-[#16423C] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Book Doorstep Pickup
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </aside>

          <div className="lg:col-span-8">
            <div className="flex items-center justify-between gap-3 mb-4 text-xs text-[#5E5A52]">
              <p data-testid="faq-results-count" className="font-medium tabular-nums">
                Showing {filteredFaqs.length}{' '}
                {filteredFaqs.length === 1 ? 'answer' : 'answers'}
                {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
              </p>
              {(activeCategory !== 'All' || searchQuery.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setSearchQuery('');
                    setOpenFaqId(TAILERGRAM_FAQS[0]?.id ?? null);
                  }}
                  className="font-medium text-[#16423C] hover:underline underline-offset-4 cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>

            {filteredFaqs.length > 0 ? (
              <div
                data-testid="faq-accordion-list"
                className="rounded-xl bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]"
              >
                {filteredFaqs.map((item, idx) => {
                  const isOpen = openFaqId === item.id;
                  const panelId = `${item.id}-panel`;
                  const buttonId = `${item.id}-button`;
                  const numLabel = String(idx + 1).padStart(2, '0');

                  return (
                    <div key={item.id} className="px-5 sm:px-6">
                      <h3 className="m-0">
                        <button
                          id={buttonId}
                          type="button"
                          data-testid={`faq-toggle-${item.id}`}
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => handleToggleFaq(item.id)}
                          className="w-full py-5 flex items-start justify-between gap-4 text-left cursor-pointer group"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[#9A6B2F] mb-1">
                              <span className="font-mono tabular-nums">{numLabel}</span>
                              <span aria-hidden="true" className="mx-1.5 text-[#D8D1C5]">
                                ·
                              </span>
                              <span>{item.category}</span>
                            </p>
                            <span className="block text-sm sm:text-base font-semibold text-[#171614] group-hover:text-[#16423C] transition-colors">
                              {item.question}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-[#5E5A52] shrink-0 mt-1 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-[#16423C]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </h3>

                      {isOpen && (
                        <div
                          id={panelId}
                          role="region"
                          aria-labelledby={buttonId}
                          data-testid={`faq-answer-${item.id}`}
                          className="pb-5 pr-2 sm:pr-8"
                        >
                          <p className="text-sm text-[#5E5A52] leading-relaxed mb-3">
                            {item.answer}
                          </p>
                          <p className="text-xs font-medium text-[#16423C]">
                            Note · {item.highlightNote}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                data-testid="faq-empty-state"
                className="p-8 rounded-xl bg-white border border-dashed border-[#D8D1C5] text-center"
              >
                <p className="text-sm font-semibold text-[#171614] mb-1">
                  No FAQs matched &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="text-xs text-[#5E5A52] mb-4">
                  Try another keyword like &ldquo;pickup&rdquo;, &ldquo;UPI&rdquo;, or message our
                  studio directly on WhatsApp.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setSearchQuery('');
                    setOpenFaqId(TAILERGRAM_FAQS[0]?.id ?? null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
                >
                  Show All Questions
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
