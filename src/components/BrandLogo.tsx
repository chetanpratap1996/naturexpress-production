import React from 'react';

interface BrandLogoProps {
  className?: string;
  compact?: boolean;
  brandName?: string;
  brandTagline?: string;
}

export default function BrandLogo({
  className = '',
  compact = false,
  brandName,
  brandTagline,
}: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Botanical Leaf + Shield/Hand Mark in Forest Emerald */}
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill="#0f4c3a" />
        {/* Right primary leaf */}
        <path
          d="M20.5 26C20.5 26 21 15 30 10C30 10 31.5 19.5 23.5 24.5C22.2 25.3 20.5 26 20.5 26Z"
          fill="#34d399"
        />
        <path
          d="M20.5 26C23 21.5 25.8 16.8 29.2 11.5"
          stroke="#0f4c3a"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Left secondary leaf */}
        <path
          d="M19 25.5C19 25.5 18 17.5 10.5 14C10.5 14 9.8 21.5 16.5 24.8C17.5 25.3 19 25.5 19 25.5Z"
          fill="#a7f3d0"
        />
        {/* Ground / cradle arc */}
        <path
          d="M10 28.5C13.5 31 19 31.5 24.5 29.5C27.2 28.5 29.5 27 31 25"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span className="font-[family-name:var(--font-outfit)] text-[18px] font-extrabold tracking-tight text-[#0d1411]">
          {brandName ? (
            brandName
          ) : (
            <>
              Nature<span className="text-[#0f4c3a]">Xpress</span>
            </>
          )}
        </span>
        {!compact && (
          <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#0f4c3a]/85 mt-0.5">
            {brandTagline || 'EUDR Compliance'}
          </span>
        )}
      </span>
    </span>
  );
}
