import { useState } from 'react';
import { Scissors } from 'lucide-react';

interface MediaImageProps {
  src?: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function MediaImage({ src, alt, fallbackTitle, className = '' }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#F2F0EC] text-[#5E5A52] p-6 text-center ${className}`}
      >
        <Scissors className="w-7 h-7 text-[#16423C]/70 mb-3" strokeWidth={1.5} />
        <span className="font-editorial text-base text-[#171614]">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
