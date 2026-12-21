import { useState } from 'react';
import { Package } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  objectPosition,
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full bg-[#EFECE6] flex flex-col items-center justify-center p-6 text-center text-[#615F59]">
        <Package className="w-6 h-6 stroke-[1.5] mb-2 text-[#8A6D3B]" aria-hidden="true" />
        <span className="text-xs font-medium leading-snug max-w-[18ch]">
          {fallbackLabel ?? alt}
        </span>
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
      style={objectPosition ? { objectPosition } : undefined}
      loading="lazy"
    />
  );
}
