// components/ui/Skeleton.tsx
// Professional skeleton loaders with shimmer effect

import React from 'react';

// ==================== BASE SHIMMER ====================
export function Shimmer({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden bg-gray-200 rounded ${className}`}
      style={{
        backgroundImage: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.5s infinite',
      }}
    />
  );
}

// ==================== DASHBOARD SKELETON ====================
export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 animate-pulse">
      {/* Header */}
      <div className="bg-white border-b-2 border-gray-200 h-20 px-6 flex items-center justify-between">
        <div className="flex items-center gap-10">
          <div className="h-12 w-44 bg-gray-200 rounded-lg"></div>
          <div className="hidden lg:flex gap-8">
            {[80, 90, 70, 85, 75].map((w, i) => (
              <div key={i} className={`h-4 bg-gray-200 rounded`} style={{ width: w }}></div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="h-9 w-24 bg-gray-200 rounded-lg"></div>
          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
          <div className="h-9 w-20 bg-gray-200 rounded-lg"></div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Hero */}
        <div className="mb-10">
          <div className="h-10 w-80 bg-gray-200 rounded-xl mb-3"></div>
          <div className="h-5 w-52 bg-gray-200 rounded-lg"></div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white rounded-2xl p-6 border-2 border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-gray-200 rounded-xl"></div>
                <div className="h-7 w-16 bg-gray-200 rounded-full"></div>
              </div>
              <div className="h-9 w-28 bg-gray-200 rounded-lg mb-2"></div>
              <div className="h-4 w-24 bg-gray-200 rounded mb-3"></div>
              <div className="pt-3 border-t border-gray-100">
                <div className="h-3 w-20 bg-gray-200 rounded mb-1"></div>
                <div className="h-5 w-28 bg-gray-200 rounded"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Action Cards */}
        <div className="mb-10">
          <div className="h-8 w-36 bg-gray-200 rounded-lg mb-6"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white rounded-2xl p-8 border-2 border-gray-100">
                <div className="w-14 h-14 bg-gray-200 rounded-xl mb-4"></div>
                <div className="h-6 w-32 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 w-full bg-gray-200 rounded mb-1"></div>
                <div className="h-4 w-3/4 bg-gray-200 rounded mb-4"></div>
                <div className="h-4 w-28 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border-2 border-gray-100">
            <div className="flex justify-between mb-6">
              <div className="h-6 w-52 bg-gray-200 rounded"></div>
              <div className="h-9 w-28 bg-gray-200 rounded-lg"></div>
            </div>
            <div className="h-72 bg-gray-100 rounded-xl flex items-end gap-4 p-4">
              {[60, 40, 80, 50, 90, 70].map((h, i) => (
                <div key={i} className="flex-1 bg-gray-200 rounded-t-lg" style={{ height: `${h}%` }}></div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 border-2 border-gray-100">
            <div className="h-6 w-36 bg-gray-200 rounded mb-6"></div>
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                  <div>
                    <div className="h-4 w-16 bg-gray-200 rounded mb-1"></div>
                    <div className="h-3 w-24 bg-gray-200 rounded"></div>
                  </div>
                </div>
                <div className="h-7 w-10 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}

// ==================== TABLE SKELETON ====================
export function TableSkeleton({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white rounded-2xl border-2 border-gray-100 overflow-hidden animate-pulse">
      {/* Table Header */}
      <div className="bg-gray-50 border-b border-gray-200 px-4 py-3 flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-4 bg-gray-200 rounded flex-1"></div>
        ))}
      </div>
      {/* Table Rows */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className={`px-4 py-4 flex gap-4 items-center ${rowIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
        >
          {Array.from({ length: cols }).map((_, colIdx) => (
            <div
              key={colIdx}
              className="h-4 bg-gray-200 rounded flex-1"
              style={{ opacity: colIdx === 0 ? 1 : 0.6 }}
            ></div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ==================== SHIPMENT CARD SKELETON ====================
export function ShipmentCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-5 flex-1">
          <div className="w-16 h-16 bg-gray-200 rounded-xl flex-shrink-0"></div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-5 w-48 bg-gray-200 rounded"></div>
              <div className="h-6 w-24 bg-gray-200 rounded-full"></div>
              <div className="h-6 w-16 bg-gray-200 rounded-full"></div>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {[100, 90, 80, 95].map((w, i) => (
                <div key={i} className="h-4 bg-gray-200 rounded" style={{ width: `${w}%` }}></div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 ml-4">
          <div className="text-right">
            <div className="h-5 w-24 bg-gray-200 rounded mb-1"></div>
            <div className="h-3 w-16 bg-gray-200 rounded"></div>
          </div>
          <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    </div>
  );
}

// ==================== SHIPMENT LIST SKELETON ====================
export function ShipmentListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <ShipmentCardSkeleton key={i} />
      ))}
    </div>
  );
}

// ==================== PROFILE SKELETON ====================
export function ProfileSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Logo Section */}
      <div className="bg-white rounded-2xl border-2 border-gray-100 p-8">
        <div className="h-6 w-36 bg-gray-200 rounded mb-6"></div>
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 bg-gray-200 rounded-2xl"></div>
          <div>
            <div className="h-10 w-36 bg-gray-200 rounded-lg mb-2"></div>
            <div className="h-4 w-52 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>

      {/* Form Section */}
      <div className="bg-white rounded-2xl border-2 border-gray-100 p-8">
        <div className="h-6 w-52 bg-gray-200 rounded mb-6"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i}>
              <div className="h-4 w-28 bg-gray-200 rounded mb-2"></div>
              <div className="h-12 w-full bg-gray-200 rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== STAT CARD SKELETON ====================
export function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="w-14 h-14 bg-gray-200 rounded-xl"></div>
        <div className="h-7 w-16 bg-gray-200 rounded-full"></div>
      </div>
      <div className="h-8 w-32 bg-gray-200 rounded mb-2"></div>
      <div className="h-4 w-24 bg-gray-200 rounded"></div>
    </div>
  );
}

// ==================== UPLOAD PROGRESS ====================
export function UploadProgressBar({
  progress,
  label,
  sublabel,
}: {
  progress: number;
  label: string;
  sublabel?: string;
}) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-gray-700">{label}</span>
        <span className="text-sm font-bold text-blue-600">{Math.round(progress)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300 ease-out"
          style={{
            width: `${progress}%`,
            backgroundImage: 'linear-gradient(90deg, #1d4ed8, #3b82f6)',
          }}
        />
      </div>
      {sublabel && (
        <p className="text-xs text-gray-500 mt-1">{sublabel}</p>
      )}
    </div>
  );
}

// ==================== INLINE SPINNER ====================
export function Spinner({ size = 'md', color = 'blue' }: { size?: 'sm' | 'md' | 'lg'; color?: 'blue' | 'white' | 'gray' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' };
  const colors = {
    blue: 'border-blue-600',
    white: 'border-white',
    gray: 'border-gray-600',
  };

  return (
    <div
      className={`animate-spin rounded-full border-2 border-t-transparent ${sizes[size]} ${colors[color]}`}
    />
  );
}

// ==================== FULL PAGE LOADER ====================
export function PageLoader({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="relative w-20 h-20 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full border-4 border-blue-100"></div>
          <div className="absolute inset-0 rounded-full border-4 border-t-blue-600 animate-spin"></div>
          <div className="absolute inset-3 rounded-full bg-blue-50 flex items-center justify-center">
            <div className="w-4 h-4 bg-blue-600 rounded-full animate-pulse"></div>
          </div>
        </div>
        <p className="text-gray-600 font-semibold text-lg">{message}</p>
        <p className="text-gray-400 text-sm mt-1">Please wait a moment...</p>
      </div>
    </div>
  );
}
