// components/ui/LazyImage.tsx
'use client';

import { useState, useRef, useEffect } from 'react';

interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackText?: string;
  fallbackClassName?: string;
  width?: number;
  height?: number;
}

export function LazyImage({
  src,
  alt,
  className = '',
  fallbackText,
  fallbackClassName = '',
  width,
  height,
}: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(false);
  const imgRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!imgRef.current) return;

    const currentRef = imgRef.current;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setInView(true);
          observer.unobserve(currentRef);
        }
      },
      { rootMargin: '100px' }
    );

    observer.observe(currentRef);

    return () => {
      observer.unobserve(currentRef);
      observer.disconnect();
    };
  }, []);

  if (error && fallbackText) {
    return (
      <div
        className={`flex items-center justify-center bg-blue-600 text-white font-bold ${fallbackClassName}`}
        style={{ width, height }}
      >
        {fallbackText.charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <div
      ref={imgRef}
      className="relative overflow-hidden"
      style={{
        width: width ? `${width}px` : undefined,
        height: height ? `${height}px` : undefined,
      }}
    >
      {!loaded && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse rounded" />
      )}

      {inView && (
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          className={`${className} ${
            loaded ? 'opacity-100' : 'opacity-0'
          } transition-opacity duration-300`}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          loading="lazy"
          decoding="async"
        />
      )}
    </div>
  );
}
