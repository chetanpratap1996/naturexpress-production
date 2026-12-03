'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

interface KisanMilestoneCardProps {
  shipmentId: string;
  referenceNumber: string;
  buyerCountry: string;
}

interface MilestoneNotification {
  farmerId: string;
  farmerName: string;
  phone: string | null;
  waDeepLink: string;
  cloudSent: boolean;
}

export default function KisanMilestoneCard({
  shipmentId,
  referenceNumber,
  buyerCountry,
}: KisanMilestoneCardProps) {
  const [bonusInr, setBonusInr] = useState('5');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<MilestoneNotification[] | null>(null);

  async function triggerMilestone() {
    setRunning(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setError('Please sign in to notify farmers.');
        return;
      }
      const res = await fetch('/api/farmers/milestone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          shipmentId,
          referenceNumber,
          buyerCountry,
          bonusInrPerKg: Number(bonusInr || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to upgrade farmers');
      } else {
        setResults(json.notifications || []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Milestone error');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="bg-[#eaf2ee] border border-[#cce0d6] rounded-2xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#0f4c3a]">
            Close the Loop: Reward &amp; Notify Verified Farmers
          </h3>
          <p className="text-xs text-[#0f4c3a]/85 mt-0.5">
            Upgrade all deforestation-free farmers in this shipment to <strong>Gold Verified EUDR Supplier</strong>, record their EUDR bonus, and send their export milestone on WhatsApp.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-[#0f4c3a]">
            Bonus (₹/kg):
            <input
              type="number"
              min="0"
              step="0.5"
              value={bonusInr}
              onChange={(e) => setBonusInr(e.target.value)}
              className="ml-1.5 w-16 px-2 py-1 border border-[#cce0d6] rounded-lg text-xs bg-white text-slate-900"
            />
          </label>
          <button
            type="button"
            onClick={triggerMilestone}
            disabled={running}
            className="px-3.5 py-2 bg-[#0f4c3a] hover:bg-[#0b3b2d] disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-colors"
          >
            {running ? 'Upgrading…' : 'Upgrade to Gold & Notify'}
          </button>
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
          {error}
        </p>
      )}

      {results && (
        <div className="bg-white rounded-xl border border-[#cce0d6] p-3 space-y-2">
          <p className="text-xs font-bold text-slate-800">
            {results.length} compliant farmer(s) upgraded to Gold Tier:
          </p>
          {results.length === 0 ? (
            <p className="text-xs text-slate-500">No compliant farmers found in this shipment yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {results.map((r) => (
                <div key={r.farmerId} className="py-2 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-900">
                    {r.farmerName} {r.phone ? `(${r.phone})` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    {r.cloudSent && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        Sent via Cloud API
                      </span>
                    )}
                    <a
                      href={r.waDeepLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg"
                    >
                      Send WhatsApp ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
