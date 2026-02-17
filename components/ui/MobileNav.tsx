// components/ui/MobileNav.tsx
// Fully responsive navigation component - use on ALL pages

'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Menu, X, Home, Package, User, Settings, DollarSign, LogOut, ChevronRight } from 'lucide-react';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  active?: boolean;
}

interface MobileNavProps {
  userEmail?: string;
  companyName?: string;
  onLogout?: () => void;
}

export default function MobileNav({ userEmail, companyName, onLogout }: MobileNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const navItems: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: <Home size={20} /> },
    { label: 'Shipments', path: '/shipments/list', icon: <Package size={20} /> },
    { label: 'Profile', path: '/profile', icon: <User size={20} /> },
    { label: 'Settings', path: '/settings', icon: <Settings size={20} /> },
    { label: 'Pricing', path: '/pricing', icon: <DollarSign size={20} /> },
  ];

  const navigate = (path: string) => {
    router.push(path);
    setOpen(false);
  };

  return (
    <>
      {/* DESKTOP HEADER */}
      <header className={`bg-white border-b-2 border-gray-200 sticky top-0 z-50 transition-shadow ${scrolled ? 'shadow-md' : 'shadow-sm'}`}>
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <div className="flex items-center gap-6 md:gap-10">
              <button onClick={() => navigate('/dashboard')} className="flex-shrink-0">
                <img
                  src="/images/naturexpress logo 200-60.png"
                  alt="NatureXpress"
                  className="h-9 md:h-12 w-auto"
                  onError={(e) => {
                    const img = e.currentTarget as HTMLImageElement;
                    img.style.display = 'none';
                    const next = img.nextElementSibling as HTMLElement;
                    if (next) next.classList.remove('hidden');
                  }}
                />
                <span className="hidden text-xl font-bold text-blue-700">NatureXpress</span>
              </button>

              {/* Desktop Nav */}
              <nav className="hidden lg:flex items-center gap-6">
                {navItems.map(item => (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className={`font-medium transition-colors pb-1 text-sm ${
                      pathname === item.path || pathname.startsWith(item.path + '/')
                        ? 'text-blue-700 border-b-2 border-blue-700'
                        : 'text-gray-600 hover:text-blue-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-3">
              {/* User info - desktop only */}
              {companyName && (
                <div className="hidden md:flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-900 leading-tight">{companyName}</div>
                    {userEmail && (
                      <div className="text-xs text-gray-500">{userEmail}</div>
                    )}
                  </div>
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                    {companyName.charAt(0).toUpperCase()}
                  </div>
                </div>
              )}

              {/* Logout - desktop */}
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="hidden md:flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors text-sm"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              )}

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setOpen(!open)}
                className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Toggle menu"
              >
                {open ? <X size={24} className="text-gray-700" /> : <Menu size={24} className="text-gray-700" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {open && (
          <div className="lg:hidden border-t-2 border-gray-100 bg-white">
            <div className="max-w-7xl mx-auto px-4 py-4">
              {/* User Info Mobile */}
              {companyName && (
                <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl mb-4">
                  <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                    {companyName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-bold text-gray-900">{companyName}</div>
                    {userEmail && <div className="text-sm text-gray-600">{userEmail}</div>}
                  </div>
                </div>
              )}

              {/* Nav Items */}
              <nav className="space-y-1 mb-4">
                {navItems.map(item => {
                  const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
                  return (
                    <button
                      key={item.path}
                      onClick={() => navigate(item.path)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {item.icon}
                        {item.label}
                      </div>
                      <ChevronRight size={18} className={isActive ? 'text-blue-200' : 'text-gray-400'} />
                    </button>
                  );
                })}
              </nav>

              {/* Logout */}
              {onLogout && (
                <button
                  onClick={() => { onLogout(); setOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl font-medium transition-colors"
                >
                  <LogOut size={20} />
                  Logout
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
