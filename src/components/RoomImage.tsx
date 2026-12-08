import { useState } from 'react';
import { Home } from 'lucide-react';

interface RoomImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function RoomImage({ src, alt, className = '', fallbackTitle }: RoomImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-sky-50 via-blue-50 to-sky-100 text-sky-800 p-4 text-center ${className}`}
      >
        <Home className="w-8 h-8 text-sky-500 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-sky-900 line-clamp-2 max-w-[200px]">
          {fallbackTitle || alt}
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
    />
  );
}
