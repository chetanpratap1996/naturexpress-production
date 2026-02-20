'use client';

import { useRouter } from 'next/navigation';

export default function Footer() {
  const router = useRouter();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-300 mt-auto">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand Column */}
          <div className="md:col-span-1">
            <img
              src="/images/naturexpress logo 200-60.png"
              alt="NatureXpress"
              className="h-10 w-auto mb-4 brightness-200"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const next = e.currentTarget.nextElementSibling as HTMLElement;
                if (next) next.classList.remove('hidden');
              }}
            />
            <span className="hidden text-xl font-bold text-white">NatureXpress</span>
            <p className="text-gray-400 text-sm leading-relaxed mt-3">
              India's leading EUDR compliance platform for agricultural exporters. 
              Satellite-verified, regulation-ready.
            </p>
            <div className="mt-4 space-y-1">
              <p className="text-sm text-gray-400">📧 support@eudr.naturexpress.in</p>
              <p className="text-sm text-gray-400">📞 +91 80771 70715</p>
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="text-white font-bold mb-5 text-sm uppercase tracking-wider">
              Product
            </h4>
            <ul className="space-y-3">
              {[
                { label: 'Dashboard', path: '/dashboard' },
                { label: 'Create Shipment', path: '/shipments' },
                { label: 'View Shipments', path: '/shipments/list' },
                { label: 'Pricing', path: '/pricing' },
                { label: 'Profile', path: '/profile' },
              ].map(link => (
                <li key={link.path}>
                  <button
                    onClick={() => router.push(link.path)}
                    className="text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="text-white font-bold mb-5 text-sm uppercase tracking-wider">
              Company
            </h4>
            <ul className="space-y-3">
              {[
                { label: 'About Us', path: '/about' },
                { label: 'Contact Us', path: '/contact' },
                { label: 'Blog', path: '#' },
                { label: 'Careers', path: '#' },
              ].map(link => (
                <li key={link.label}>
                  <button
                    onClick={() => router.push(link.path)}
                    className="text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="text-white font-bold mb-5 text-sm uppercase tracking-wider">
              Legal
            </h4>
            <ul className="space-y-3">
              {[
                { label: 'Terms & Conditions', path: '/terms' },
                { label: 'Privacy Policy', path: '/privacy' },
                { label: 'Refund Policy', path: '/refund' },
                { label: 'Cookie Policy', path: '/privacy#cookies' },
              ].map(link => (
                <li key={link.label}>
                  <button
                    onClick={() => router.push(link.path)}
                    className="text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>

            {/* Compliance Badge */}
            <div className="mt-6 p-3 bg-gray-800 rounded-xl border border-gray-700">
              <div className="text-xs text-green-400 font-semibold mb-1">
                ✓ EUDR Compliant Platform
              </div>
              <div className="text-xs text-gray-500">
                EU Regulation 2023/1115
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-sm text-gray-500">
            © {currentYear} NatureXpress. All rights reserved. | 
            Made in India 🇮🇳 for Global Exporters
          </div>
          <div className="flex items-center gap-6">
            <button
              onClick={() => router.push('/terms')}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              Terms
            </button>
            <button
              onClick={() => router.push('/privacy')}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              Privacy
            </button>
            <button
              onClick={() => router.push('/refund')}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              Refunds
            </button>
            <button
              onClick={() => router.push('/contact')}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              Contact
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
