import { useState } from 'react';
import { Aperture, Camera, Mic, Video } from 'lucide-react';
import { cn } from '../lib/format';
import type { GearCategory, GearItem } from '../types/rental';

interface GearThumbProps {
  item: GearItem;
  className?: string;
  compact?: boolean;
}

function CategoryIcon({
  category,
  className,
}: {
  category: GearCategory;
  className?: string;
}) {
  switch (category) {
    case 'Cameras':
      return <Camera className={className} />;
    case 'Lenses':
      return <Aperture className={className} />;
    case 'Gimbals & Action':
      return <Video className={className} />;
    case 'Audio & Lighting':
      return <Mic className={className} />;
  }
}

export function GearThumb({ item, className, compact = false }: GearThumbProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = failedUrl === item.imageUrl;

  if (failed) {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-shuu-950 via-shuu-900 to-shuu-600 text-bone select-none',
          className,
        )}
        aria-label={item.name}
      >
        <CategoryIcon
          category={item.category}
          className={compact ? 'h-5 w-5 text-shuu-400' : 'h-10 w-10 text-shuu-400'}
        />
        {!compact && (
          <span className="mt-2 px-3 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-bone/85">
            {item.name}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={item.imageUrl}
      alt={item.name}
      loading="lazy"
      onError={() => setFailedUrl(item.imageUrl)}
      className={cn('block h-full w-full object-cover', className)}
    />
  );
}
