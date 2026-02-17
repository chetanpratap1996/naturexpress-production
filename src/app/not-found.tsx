// ============================================================
// FILE 1: app/not-found.tsx
// ============================================================

'use client';

import { useRouter } from 'next/navigation';
import { Home, ArrowLeft, Package, FileText, HelpCircle, Search } from 'lucide-react';

export default function NotFoundPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex flex-col">
      <header className="bg-white border-b-2 border-gray-200">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center">
          <button onClick={() => router.push('/')}>
            <img src="/images/naturexpress logo 200-60.png" alt="NatureXpress" className="h-12 w-auto"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const next = e.currentTarget.nextElementSibling as HTMLElement;
                if (next) next.classList.remove('hidden');
              }}
            />
            <span className="hidden text-2xl font-bold text-blue-700">NatureXpress</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="text-center max-w-2xl mx-auto">
          <div className="relative inline-block mb-8">
            <div className="text-[160px] font-black text-blue-100 leading-none select-none">404</div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-white rounded-2xl shadow-xl border-2 border-blue-200 p-6">
                <Search size={48} className="text-blue-600 mx-auto mb-3" />
                <p className="text-gray-700 font-bold text-lg">Page Not Found</p>
              </div>
            </div>
          </div>

          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Oops! This page doesn't exist
          </h1>
          <p className="text-gray-600 text-lg mb-10 leading-relaxed">
            The page you're looking for may have been moved, deleted, or never existed.
          </p>

          <div className="flex items-center justify-center gap-4 mb-12 flex-wrap">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg"
            >
              <Home size={20} /> Go to Dashboard
            </button>
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 px-8 py-4 border-2 border-gray-300 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft size={20} /> Go Back
            </button>
          </div>

          <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm">
            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Popular Pages</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Create Shipment', path: '/shipments', icon: <Package size={18} /> },
                { label: 'My Shipments', path: '/shipments/list', icon: <Package size={18} /> },
                { label: 'Pricing', path: '/pricing', icon: <FileText size={18} /> },
                { label: 'Contact Us', path: '/contact', icon: <HelpCircle size={18} /> },
              ].map(link => (
                <button key={link.path} onClick={() => router.push(link.path)}
                  className="flex flex-col items-center gap-2 p-4 hover:bg-blue-50 rounded-xl transition-colors group border-2 border-gray-100 hover:border-blue-200"
                >
                  <span className="text-gray-500 group-hover:text-blue-600 transition-colors">{link.icon}</span>
                  <span className="text-xs font-semibold text-gray-600 group-hover:text-blue-700">{link.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
