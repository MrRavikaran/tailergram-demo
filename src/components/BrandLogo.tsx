interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  iconOnly?: boolean;
  className?: string;
}

export function BrandLogo({
  variant = 'dark',
  size = 'md',
  showTagline = false,
  iconOnly = false,
  className = '',
}: BrandLogoProps) {
  const isLight = variant === 'light';

  const markSizeClass =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  const wordmarkClass =
    size === 'sm'
      ? 'text-[21px] sm:text-2xl'
      : size === 'lg'
        ? 'text-3xl'
        : 'text-2xl';

  const taglineClass =
    size === 'sm' ? 'text-[9px]' : 'text-[10px]';

  // Emblem colors
  const emblemBg = isLight ? '#16423C' : '#16423C';
  const emblemOuterStroke = isLight ? '#D9B174' : '#0E2E2A';
  const stitchColor = isLight ? '#E2BC82' : '#D4A96A';
  const monogramColor = '#FAF9F7';
  const needleAccent = isLight ? '#E8C58E' : '#E2BC82';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Bespoke Atelier Crest: Tailored Swatch + Running Stitch + Monogram T + Threaded Needle */}
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${markSizeClass} shrink-0`}
        aria-hidden="true"
      >
        {/* Outer tailored fabric crest */}
        <rect
          x="1.5"
          y="1.5"
          width="41"
          height="41"
          rx="10"
          fill={emblemBg}
          stroke={emblemOuterStroke}
          strokeWidth="1.25"
        />

        {/* Delicate inner running-stitch border */}
        <rect
          x="5.5"
          y="5.5"
          width="33"
          height="33"
          rx="7"
          stroke={stitchColor}
          strokeWidth="1"
          strokeDasharray="2.4 2.4"
          strokeOpacity="0.82"
        />

        {/* Refined serif-inspired T monogram */}
        <path
          d="M12.5 13.5H31.5"
          stroke={monogramColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Subtle serif brackets on crossbar */}
        <path
          d="M12.5 13.5V16.2M31.5 13.5V16.2"
          stroke={monogramColor}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        {/* Stem of T */}
        <path
          d="M22 13.5V31.5"
          stroke={monogramColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Foot serif */}
        <path
          d="M18.2 31.5H25.8"
          stroke={monogramColor}
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Flowing golden bespoke thread weaving gracefully across the stem */}
        <path
          d="M13 27.2C15.5 23.2 19.2 21.8 22.3 23.2C25.4 24.6 28.4 22.8 31.2 18.8"
          stroke={needleAccent}
          strokeWidth="1.65"
          strokeLinecap="round"
        />

        {/* Tailor needle eye sparkle at thread tip */}
        <circle cx="31.4" cy="18.6" r="1.7" fill={needleAccent} />
        <circle cx="13" cy="27.2" r="1.2" fill={stitchColor} />
      </svg>

      {!iconOnly && (
        <span className="flex flex-col leading-none text-left">
          <span
            className={`font-editorial ${wordmarkClass} font-semibold tracking-[-0.02em] ${
              isLight ? 'text-[#FAF9F7]' : 'text-[#171614]'
            }`}
          >
            Tailer<span className={isLight ? 'text-[#E2BC82]' : 'text-[#16423C]'}>gram</span>
          </span>
          {showTagline && (
            <span
              className={`${taglineClass} uppercase tracking-[0.18em] font-medium mt-1 ${
                isLight ? 'text-[#C8DBD5]' : 'text-[#5E5A52]'
              }`}
            >
              Your Style · Our Stitch
            </span>
          )}
        </span>
      )}
    </span>
  );
}
