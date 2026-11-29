import { useEffect, useState } from 'react';
import { Flower2 } from 'lucide-react';
import { optimizeCloudinaryUrl } from '../services/cloudinaryService';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  width?: number;
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  width = 900,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F1EC] to-[#EAE4DA] text-[#5A645E] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Flower2 className="w-7 h-7 text-[#1F4E3D]/60 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium line-clamp-2 max-w-[160px]">{alt}</span>
      </div>
    );
  }

  const finalSrc = optimizeCloudinaryUrl(src, width);

  return (
    <img
      src={finalSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
