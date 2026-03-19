'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import {
  LayoutDashboard, Package, Users, FileText, Settings,
  TrendingUp, LogOut, Menu, X, ChevronRight, Upload
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard',      label: 'Dashboard',  icon: LayoutDashboard },
  { href: '/shipments/list', label: 'Shipments',  icon: Package },
  { href: '/farmers',        label: 'Farmers',    icon: Users },
  { href: '/dds',            label: 'DDS',         icon: FileText },
  { href: '/suppliers',      label: 'Suppliers',  icon: TrendingUp },
  { href: '/team',           label: 'Team',        icon: Users },
  { href: '/settings',       label: 'Settings',   icon: Settings },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useApp();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === href : pathname.startsWith(href);

  const planColors: Record<string, string> = {
    Free:       'bg-gray-100 text-gray-500',
    Basic:      'bg-blue-100 text-blue-600',
    Pro:        'bg-purple-100 text-purple-600',
    Enterprise: 'bg-amber-100 text-amber-600',
  };

  const NavContent = () => (
    <>
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">🌿</span>
          <div>
            <p className="text-sm font-bold text-gray-900 leading-none">NatureXpress</p>
            <p className="text-xs text-gray-400 mt-0.5">EUDR Platform</p>
          </div>
        </div>
        {/* Company + plan */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-700 truncate">{user.companyName || user.email}</p>
          </div>
          <span className={`flex-shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${planColors[user.plan] ?? planColors.Free}`}>
            {user.plan}
          </span>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <button
              key={item.href}
              onClick={() => { router.push(item.href); setOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-all ${
                active
                  ? 'bg-green-700 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Icon size={17} />
              {item.label}
              {active && <ChevronRight size={13} className="ml-auto opacity-60" />}
            </button>
          );
        })}

        <div className="pt-2 border-t border-gray-100 mt-2">
          <button
            onClick={() => { router.push('/shipments'); setOpen(false); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left text-green-700 hover:bg-green-50 transition-all"
          >
            <Upload size={17} />
            Upload farmers
          </button>
        </div>
      </nav>

      {/* Bottom */}
      <div className="px-3 py-3 border-t border-gray-100">
        {user.plan === 'Free' && (
          <button
            onClick={() => { router.push('/upgrade'); setOpen(false); }}
            className="w-full mb-2 px-3 py-2 rounded-lg bg-green-700 text-white text-xs font-semibold hover:bg-green-800 transition-all"
          >
            ⬆ Upgrade plan
          </button>
        )}
        <button
          onClick={() => { logout(); setOpen(false); }}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-red-500 hover:bg-red-50 hover:text-red-700 transition-all"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col fixed top-0 left-0 h-full w-56 bg-white border-r border-gray-200 z-30">
        <NavContent />
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200 h-14 flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-lg">🌿</span>
          <span className="text-sm font-bold text-gray-900">NatureXpress EUDR</span>
        </div>
        <button onClick={() => setOpen(o => !o)} className="p-2 rounded-lg text-gray-600 hover:bg-gray-100">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black/30" onClick={() => setOpen(false)} />
      )}

      {/* Mobile drawer */}
      <aside className={`lg:hidden fixed top-0 left-0 h-full w-64 bg-white border-r border-gray-200 z-40 flex flex-col transform transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <NavContent />
      </aside>
    </>
  );
}
