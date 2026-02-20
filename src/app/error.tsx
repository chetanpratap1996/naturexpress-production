'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, RefreshCw, Home, Mail } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex flex-col">
      <header className="bg-white border-b-2 border-gray-200">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center">
          <button onClick={() => router.push('/')}>
            <img src="/images/naturexpress logo 200-60.png" alt="NatureXpress" className="h-12 w-auto"
              onError={(e) => {
                const img = e.currentTarget as HTMLImageElement;
                img.style.display = 'none';
                const next = img.nextElementSibling as HTMLElement;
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
            <div className="text-9xl font-black text-red-100 leading-none select-none">500</div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-white rounded-2xl shadow-xl border-2 border-red-200 p-6">
                <AlertTriangle size={48} className="text-red-500 mx-auto mb-3" />
                <p className="text-gray-700 font-bold text-lg">Something went wrong</p>
              </div>
            </div>
          </div>

          <h1 className="text-4xl font-bold text-gray-900 mb-4">Unexpected Error</h1>
          <p className="text-gray-600 text-lg mb-4 leading-relaxed">
            Something went wrong on our end. Our team has been notified and is working on a fix.
          </p>

          {error.digest && (
            <div className="bg-gray-100 rounded-xl px-4 py-2 inline-block mb-8">
              <code className="text-xs text-gray-500 font-mono">Error ID: {error.digest}</code>
            </div>
          )}

          <div className="flex items-center justify-center gap-4 mb-10 flex-wrap">
            <button onClick={reset}
              className="flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg"
            >
              <RefreshCw size={20} /> Try Again
            </button>
            <button onClick={() => router.push('/dashboard')}
              className="flex items-center gap-2 px-8 py-4 border-2 border-gray-300 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
            >
              <Home size={20} /> Go to Dashboard
            </button>
          </div>

          <div className="bg-orange-50 border-2 border-orange-200 rounded-2xl p-6">
            <p className="text-orange-800 font-semibold mb-2">Still having issues?</p>
            <p className="text-orange-700 text-sm mb-4">Contact our support team and we will help you resolve this quickly.</p>
            <a href="mailto:support@eudr.naturexpress.in"
              className="inline-flex items-center gap-2 px-6 py-3 bg-orange-600 text-white rounded-xl font-semibold hover:bg-orange-700 transition-colors"
            >
              <Mail size={18} /> support@eudr.naturexpress.in
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
