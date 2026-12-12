import type { AppView, PortalRole } from '../types/tailergram';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onOpenPortal: (role: PortalRole) => void;
}

interface SocialProfileLink {
  id: 'whatsapp' | 'youtube' | 'instagram' | 'linkedin';
  label: string;
  href: string;
}

const SOCIAL_LINKS: SocialProfileLink[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    href: 'https://wa.me/919627031550?s=t',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://youtube.com/@runwithravikaran?si=c9uMfVsm7roFPB2M',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/invites/contact/?utm_source=ig_contact_invite&utm_medium=copy_link&utm_content=l3lmsab',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/ravikaran2006',
  },
];

function SocialIcon({ id }: { id: SocialProfileLink['id'] }) {
  switch (id) {
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" />
          <polygon points="10 9.5 15.5 12 10 14.5 10 9.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
  }
}

const LOCATION_ADDRESS = 'D-189, Gali No. 3, Rahul Vihar-I, Ghaziabad';
const LOCATION_EMBED_URL =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3501.758985704402!2d77.40093101051197!3d28.636984683777868!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390cef002ac89fc9%3A0xfb2a9c4c7caa418c!2sD-189%2C%20Gali%20No.%203%2C%20Rahul%20Vihar-I%2C%20Ghaziabad!5e0!3m2!1sen!2sin!4v1797000873286!5m2!1sen!2sin';
const LOCATION_DIRECTIONS_URL =
  'https://www.google.com/maps/search/?api=1&query=28.636984683777868,77.40093101051197';

export function Footer({ onNavigate, onOpenPortal }: FooterProps) {
  return (
    <footer className="bg-[#112A26] text-[#FAF9F7] border-t border-[#224A43] no-print">
      <div className="max-w-[1200px] mx-auto px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <BrandLogo variant="light" size="md" showTagline />
          <p className="text-xs text-[#C8DBD5] mt-4 leading-relaxed max-w-[36ch]">
            Online bespoke tailoring and OTP-verified doorstep pickup &amp; delivery connecting
            modern households with vetted master tailors.
          </p>

          <div className="mt-6" data-testid="footer-social-links">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E2BC82] mb-3">
              Connect With Us
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`footer-social-${item.id}`}
                  aria-label={`Connect on ${item.label}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#2B5A52] bg-[#163631]/70 text-xs font-medium text-[#E6F0ED] hover:border-[#E2BC82] hover:text-[#E2BC82] transition-colors whitespace-nowrap"
                >
                  <SocialIcon id={item.id} />
                  <span>{item.label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E2BC82] mb-4">
            Customer Services
          </p>
          <ul className="space-y-2.5 text-xs text-[#D4E1DD]">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="hover:text-[#FAF9F7] hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Book Doorstep Pickup
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="hover:text-[#FAF9F7] hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                9-Stage Order Tracker
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('blueprint')}
                className="hover:text-[#FAF9F7] hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Business Launch Blueprint
              </button>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E2BC82] mb-4">
            Partner Portals
          </p>
          <ul className="space-y-2.5 text-xs text-[#D4E1DD]">
            <li>
              <button
                type="button"
                onClick={() => onOpenPortal('customer')}
                className="hover:text-[#FAF9F7] hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Customer Dashboard
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPortal('tailor')}
                className="hover:text-[#FAF9F7] hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Master Tailor Panel
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPortal('delivery')}
                className="hover:text-[#FAF9F7] hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Delivery Partner Dispatch
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPortal('admin')}
                className="hover:text-[#FAF9F7] hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Master Admin Console
              </button>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E2BC82] mb-4">
            Service Hubs &amp; Assurance
          </p>
          <p className="text-xs text-[#C8DBD5] leading-relaxed">
            Serving doorstep pickups across Ghaziabad (Rahul Vihar-I), Noida &amp; Delhi NCR. Every garment is
            protected by 7-day complimentary fit alterations and OTP-verified handovers.
          </p>
        </div>
      </div>

      <section
        className="w-full border-t border-[#224A43] bg-[#0D211E]"
        aria-label="Tailergram Live Studio Location"
        data-testid="footer-location-map"
      >
        <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E2BC82]">
              Live Studio Location · Ghaziabad
            </p>
            <h2 className="font-display text-xl sm:text-2xl text-[#FAF9F7] tracking-tight mt-1">
              Visit Tailergram Atelier
            </h2>
            <p className="text-xs sm:text-sm text-[#C8DBD5] mt-1.5 flex items-center gap-2">
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 text-[#E2BC82] shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{LOCATION_ADDRESS}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#B7CBC5] hidden sm:inline">
              Mon–Sun · 10:00 AM – 8:00 PM
            </span>
            <a
              href={LOCATION_DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="footer-location-directions"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E2BC82] text-[#112A26] text-xs font-semibold hover:bg-[#EDD0A1] transition-colors shadow-sm whitespace-nowrap"
            >
              <span>Get Directions on Google Maps</span>
              <svg
                viewBox="0 0 24 24"
                className="w-3.5 h-3.5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
          </div>
        </div>

        <div className="relative w-full h-[320px] sm:h-[380px] lg:h-[420px] border-t border-[#27514A] bg-[#0A1A17]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-[#0D211E]/40 to-transparent z-10"
          />
          <iframe
            src={LOCATION_EMBED_URL}
            title={`Google Map showing ${LOCATION_ADDRESS}`}
            data-testid="footer-google-map-iframe"
            className="w-full h-full border-0 block"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </section>

      <div className="border-t border-dashed border-[#27514A] pt-5 pb-20 sm:py-5 px-6">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#B7CBC5] lg:pr-44">
          <span>© 2026 Tailergram Bespoke Services. All rights reserved.</span>
          <span>Measurements &amp; photos encrypted · OTP-verified doorstep handovers</span>
        </div>
      </div>
    </footer>
  );
}
