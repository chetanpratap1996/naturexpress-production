import React, { useState, useEffect } from 'react';
import { Sprout, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

interface Props {
  onLogin: (email: string, company: string) => void;
}

const Login: React.FC<Props> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Enterprise standard: Check if user session already exists on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('eudr_auth_session');
    if (savedUser) {
      try {
        const { email: storedEmail, company: storedCompany } = JSON.parse(savedUser);
        onLogin(storedEmail, storedCompany);
      } catch (e) {
        localStorage.removeItem('eudr_auth_session');
      }
    }
  }, [onLogin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // Basic Validation
    if (!email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Create the session object
      const sessionData = { 
        email, 
        company, 
        loginTime: new Date().toISOString() 
      };

      // 2. CRITICAL: Persist to localStorage BEFORE calling the parent login
      // This prevents the data loss during the redirect to /dashboard
      localStorage.setItem('eudr_auth_session', JSON.stringify(sessionData));

      // 3. Trigger parent login logic (which likely handles router.push)
      await onLogin(email, company);
      
    } catch (err) {
      setError('Authentication failed. Please check your connection.');
      localStorage.removeItem('eudr_auth_session');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-gray-100 transition-all">
        <div className="text-center mb-8">
          <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-green-100 relative shadow-sm">
            <Sprout className="text-green-600" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            Nature<span className="text-green-600">Xpress</span>
          </h2>
          <p className="text-gray-500 mt-2 text-sm">EUDR Compliance & Satellite Verification Portal</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg flex items-center gap-2">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Work Email
            </label>
            <input
              type="email"
              required
              disabled={isLoading}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all disabled:bg-gray-50"
              placeholder="export.manager@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Company Entity
            </label>
            <input
              type="text"
              required
              disabled={isLoading}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all disabled:bg-gray-50"
              placeholder="Legal Company Name"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
          
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 active:transform active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-100 disabled:opacity-70"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Verifying...
              </span>
            ) : (
              <>
                Access Dashboard
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100">
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Compliant with EU 2023/1115</h4>
          <div className="flex gap-3 text-xs text-gray-500 flex-wrap">
            <span className="flex items-center gap-1"><CheckCircle2 size={14} className="text-green-500"/> Satellite Verified</span>
            <span className="flex items-center gap-1"><CheckCircle2 size={14} className="text-green-500"/> TRACES Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;