'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { 
  ArrowRight, 
  CheckCircle, 
  Globe, 
  ShieldCheck, 
  Satellite, 
  FileText,
  TrendingUp,
  LayoutGrid,
  Menu,
  X,
  Leaf,
  Loader2
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const { login, user } = useApp();
  
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [loading, setLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ==========================================
  // 1. SESSION HYDRATION (Critical Fix)
  // ==========================================
  useEffect(() => {
  const checkAuth = async () => {
    const savedUser = localStorage.getItem('naturexpress_session');
    
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        
        // CRITICAL: Hydrate context BEFORE redirecting
        if (!user) {
          await login(userData.email, userData.company);
        }
        
        // Small delay to let context update
        setTimeout(() => {
          router.replace('/dashboard');
        }, 100);
      } catch (error) {
        console.error('Session restore failed:', error);
        localStorage.removeItem('naturexpress_session');
        setIsCheckingSession(false);
      }
    } else {
      setIsCheckingSession(false);
    }
  };
  
  checkAuth();
}, [router]); // Remove 'user' from dependencies to prevent re-runs

  // ==========================================
  // 2. AUTHENTICATION HANDLER
  // ==========================================
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !company) return;
    
    setLoading(true);
    
    try {
      // Simulate enterprise secure handshake
      await new Promise(resolve => setTimeout(resolve, 1200));
      
      // PERSISTENCE: Save session to browser before navigating
      localStorage.setItem('naturexpress_session', JSON.stringify({ email, company }));
      
      login(email, company);
      router.push('/dashboard');
    } catch (error) {
      console.error("Auth Handshake Failed:", error);
      setLoading(false);
    }
  };

  // Prevent "Flash of Unauthenticated Content"
  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="w-10 h-10 text-green-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-green-100 selection:text-green-900 scroll-smooth">
      
      {/* --- NAVIGATION --- */}
      <nav className="fixed top-0 w-full z-50 bg-white/90 backdrop-blur-xl border-b border-slate-100 transition-all">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
            <img 
              src="https://naturexpress.in/wp-content/uploads/2025/07/Untitled-design-12-1.png" 
              alt="NatureXpress Logo" 
              className="h-12 w-auto object-contain hover:opacity-80 transition-opacity"
            />
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-bold text-slate-600">
            <a href="#platform" className="hover:text-green-700 transition-colors">Platform</a>
            <a href="#compliance" className="hover:text-green-700 transition-colors">EUDR Compliance</a>
            <a href="#pricing" className="hover:text-green-700 transition-colors">Enterprise</a>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <button 
              onClick={() => document.getElementById('login-card')?.scrollIntoView({behavior: 'smooth'})}
              className="text-sm font-bold text-slate-900 hover:text-green-700"
            >
              Log In
            </button>
            <button className="bg-slate-900 text-white px-6 py-2.5 rounded-full text-sm font-extrabold hover:bg-green-700 hover:shadow-xl hover:shadow-green-900/20 transition-all transform hover:-translate-y-0.5">
              Book Demo
            </button>
          </div>

          <button className="md:hidden text-slate-900" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-20 left-0 w-full bg-white border-b border-slate-100 p-8 flex flex-col gap-6 shadow-2xl animate-in slide-in-from-top">
            <a href="#platform" className="text-xl font-bold text-slate-800" onClick={() => setMobileMenuOpen(false)}>Platform</a>
            <a href="#compliance" className="text-xl font-bold text-slate-800" onClick={() => setMobileMenuOpen(false)}>Compliance</a>
            <button className="w-full bg-green-600 text-white py-4 rounded-2xl font-extrabold text-lg shadow-lg">Get Started</button>
          </div>
        )}
      </nav>

      {/* --- HERO SECTION --- */}
      <section className="relative pt-32 pb-24 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-[600px] h-[600px] bg-green-50 rounded-full blur-3xl opacity-40 pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10 grid lg:grid-cols-12 gap-16 items-center">
          
          <div className="lg:col-span-7 space-y-8 text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 border border-green-100 text-green-800 text-[10px] font-black uppercase tracking-[0.2em]">
              <Globe size={14} className="text-green-600" />
              EUDR Article 9 & 10 Certified
            </div>
            
            <h1 className="text-5xl lg:text-7xl font-black text-slate-900 leading-[1] tracking-tight">
              The OS for <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-700 via-emerald-600 to-teal-500">
                Sustainable Trade.
              </span>
            </h1>
            
            <p className="text-xl text-slate-500 leading-relaxed max-w-xl font-medium">
              Automated supply chain mapping, real-time satellite verification, and instant EU-compliant Due Diligence Statements.
            </p>
            
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-100 text-xs font-bold text-slate-600 shadow-sm">
                <Satellite size={16} className="text-blue-500" /> Satellite View
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-100 text-xs font-bold text-slate-600 shadow-sm">
                <ShieldCheck size={16} className="text-green-500" /> Risk Analysis
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-100 text-xs font-bold text-slate-600 shadow-sm">
                <FileText size={16} className="text-purple-500" /> DDS Ready
              </div>
            </div>
          </div>

          {/* LOGIN CARD */}
          <div id="login-card" className="lg:col-span-5 relative group">
            <div className="absolute inset-0 bg-green-200/50 rounded-[2.5rem] transform rotate-3 blur-2xl opacity-40 group-hover:rotate-1 transition-transform duration-700"></div>
            <div className="bg-white/80 backdrop-blur-2xl p-10 rounded-[2.5rem] shadow-2xl border border-white relative">
              <div className="mb-10">
                <h3 className="text-3xl font-black text-slate-900 tracking-tight">Access Portal</h3>
                <p className="text-slate-500 font-medium mt-2">Sign in to your compliance suite.</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Business Entity</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Legal Company Name"
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-green-500/10 focus:border-green-500 outline-none transition-all font-bold text-slate-900"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Corporate Email</label>
                  <input 
                    type="email" 
                    required 
                    placeholder="name@company.com"
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-green-500/10 focus:border-green-500 outline-none transition-all font-bold text-slate-900"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-lg hover:bg-green-700 hover:shadow-2xl hover:shadow-green-900/30 transition-all flex items-center justify-center gap-3 group disabled:opacity-70 active:scale-[0.98]"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" size={24} />
                  ) : (
                    <>Launch Dashboard <ArrowRight size={22} className="group-hover:translate-x-1 transition-transform" /></>
                  )}
                </button>
              </form>

              <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-center gap-6 opacity-40">
                <Globe size={18} />
                <ShieldCheck size={18} />
                <Satellite size={18} />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* --- TRUST SECTION --- */}
      <section className="py-12 border-y border-slate-50 bg-slate-50/30">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-8">Infrastructure for Global Commodities</p>
          <div className="flex flex-wrap justify-center items-center gap-16 opacity-40 grayscale contrast-125">
             <div className="text-2xl font-black italic tracking-tighter">AGRO-SYS</div>
             <div className="text-2xl font-serif font-black">EcoSource</div>
             <div className="text-2xl font-mono font-black">V-TRADE</div>
             <div className="text-2xl font-black tracking-widest">PURE-LOGIC</div>
          </div>
        </div>
      </section>

      {/* --- FEATURE GRID --- */}
      <section id="platform" className="py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-10 bg-slate-50 rounded-[2.5rem] border border-slate-100 hover:border-green-200 transition-colors">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-8 shadow-inner">
                <Satellite size={32} />
              </div>
              <h3 className="text-2xl font-black text-slate-900 mb-4 tracking-tight">Orbital Analysis</h3>
              <p className="text-slate-500 font-medium leading-relaxed">
                Sentinel-2 powered monitoring tracks every plot. Verify zero-deforestation back to the Dec 2020 cutoff with audit-proof data.
              </p>
            </div>
            
            <div className="p-10 bg-slate-50 rounded-[2.5rem] border border-slate-100 hover:border-emerald-200 transition-colors">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-8 shadow-inner">
                <LayoutGrid size={32} />
              </div>
              <h3 className="text-2xl font-black text-slate-900 mb-4 tracking-tight">Traceability Map</h3>
              <p className="text-slate-500 font-medium leading-relaxed">
                Connect individual farmers to final shipments. Manage polygons, farmer IDs, and legality documentation in one secure ledger.
              </p>
            </div>

            <div className="p-10 bg-slate-50 rounded-[2.5rem] border border-slate-100 hover:border-purple-200 transition-colors">
              <div className="w-16 h-16 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center mb-8 shadow-inner">
                <FileText size={32} />
              </div>
              <h3 className="text-2xl font-black text-slate-900 mb-4 tracking-tight">Auto-DDS Engine</h3>
              <p className="text-slate-500 font-medium leading-relaxed">
                Generate compliant Due Diligence Statements in minutes. Direct integration with TRACES-NT for seamless export declarations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-white border-t border-slate-100 pt-20 pb-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-12 pb-16 border-b border-slate-50">
            <div className="col-span-2">
              <img src="https://naturexpress.in/wp-content/uploads/2025/07/Untitled-design-12-1.png" alt="NatureXpress" className="h-10 w-auto mb-6" />
              <p className="text-slate-500 font-medium max-w-xs leading-relaxed">
                Enabling frictionless global trade through environmental intelligence. NatureXpress Technologies Pvt Ltd.
              </p>
            </div>
            <div>
              <h4 className="font-black text-slate-900 text-xs uppercase tracking-widest mb-6">Platform</h4>
              <ul className="space-y-4 text-slate-500 text-sm font-bold">
                <li><a href="#" className="hover:text-green-700 transition-colors">Satellite API</a></li>
                <li><a href="#" className="hover:text-green-700 transition-colors">DDS Generator</a></li>
                <li><a href="#" className="hover:text-green-700 transition-colors">Compliance Guide</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-black text-slate-900 text-xs uppercase tracking-widest mb-6">Company</h4>
              <ul className="space-y-4 text-slate-500 text-sm font-bold">
                <li><a href="/privacy" className="hover:text-green-700 transition-colors">Privacy</a></li>
                <li><a href="/terms" className="hover:text-green-700 transition-colors">Terms</a></li>
                <li><a href="mailto:support@naturexpress.in" className="hover:text-green-700 transition-colors">Support</a></li>
              </ul>
            </div>
          </div>
          <div className="pt-10 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-slate-400 text-[10px] font-black tracking-widest uppercase">© 2024 NatureXpress Technologies. All Rights Reserved.</p>
            <div className="flex gap-6 opacity-30">
              <TrendingUp size={20} />
              <Globe size={20} />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}