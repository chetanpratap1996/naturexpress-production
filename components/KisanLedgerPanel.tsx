'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  downloadPlotCertificatePDF,
  downloadBankableKisanDossierPDF,
  hectaresToAcres,
  KISAN_LANGUAGES,
  type KisanFarmerProfile,
  type KisanLedgerEntry,
  type KisanLanguage,
} from '@/lib/kisanPassportGenerator';
import { buildWhatsAppDeepLink, WHATSAPP_PRESETS } from '@/lib/whatsappDeepLink';

interface KisanLedgerPanelProps {
  farmerId: string;
}

export default function KisanLedgerPanel({ farmerId }: KisanLedgerPanelProps) {
  const [farmer, setFarmer] = useState<KisanFarmerProfile | null>(null);
  const [entries, setEntries] = useState<KisanLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Entry Form
  const [showAdd, setShowAdd] = useState(false);
  const [entryType, setEntryType] = useState<'harvest' | 'sale'>('sale');
  const [cropName, setCropName] = useState('');
  const [season, setSeason] = useState('2026 Main Crop');
  const [quantityKg, setQuantityKg] = useState('');
  const [rateInr, setRateInr] = useState('');
  const [bonusInr, setBonusInr] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending' | 'partial'>('paid');

  // Bonus & Language quick settings
  const [bonusSetting, setBonusSetting] = useState('0');
  const [tierSetting, setTierSetting] = useState('Standard');
  const [langSetting, setLangSetting] = useState<KisanLanguage>('en');
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setLoading(false);
        return;
      }
      const res = await fetch(`/api/farmers/${encodeURIComponent(farmerId)}/ledger`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to load Kisan ledger');
      } else {
        setFarmer(json.farmer);
        setEntries(json.ledger || []);
        setCropName(json.farmer?.crop_type || 'Coffea arabica');
        setBonusSetting(String(json.farmer?.eudr_bonus_inr_per_kg ?? 0));
        setBonusInr(String(json.farmer?.eudr_bonus_inr_per_kg ?? 0));
        setTierSetting(json.farmer?.eudr_tier || 'Standard');
        setLangSetting((json.farmer?.preferred_language as KisanLanguage) || 'en');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load ledger');
    } finally {
      setLoading(false);
    }
  }, [farmerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totals = useMemo(() => {
    const acres = hectaresToAcres(farmer?.land_area_hectares || 0);
    const harvests = entries.filter((e) => e.entry_type === 'harvest');
    const sales = entries.filter((e) => e.entry_type === 'sale');
    const harvestKg = harvests.reduce((s, e) => s + Number(e.quantity_kg || 0), 0);
    const salesInr = sales.reduce((s, e) => s + Number(e.total_amount_inr || 0), 0);
    const pendingInr = sales
      .filter((e) => e.payment_status !== 'paid')
      .reduce((s, e) => s + Number(e.total_amount_inr || 0), 0);
    return {
      harvestKg,
      soldKg: sales.reduce((s, e) => s + Number(e.quantity_kg || 0), 0),
      salesInr,
      pendingInr,
      yieldPerAcre: acres > 0 ? harvestKg / acres : 0,
    };
  }, [entries, farmer]);

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!quantityKg || Number(quantityKg) <= 0) return;
    setSaving(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch(`/api/farmers/${encodeURIComponent(farmerId)}/ledger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          entry_type: entryType,
          season,
          crop_name: cropName || farmer?.crop_type || 'Plantation Crop',
          quantity_kg: Number(quantityKg),
          rate_inr_per_kg: entryType === 'sale' ? Number(rateInr || 0) : 0,
          bonus_inr_per_kg: entryType === 'sale' ? Number(bonusInr || 0) : 0,
          buyer_name: buyerName || null,
          payment_status: paymentStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not save entry');
      } else {
        setQuantityKg('');
        setRateInr('');
        setBuyerName('');
        setShowAdd(false);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSettings() {
    setSavingSettings(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      await fetch(`/api/farmers/${encodeURIComponent(farmerId)}/ledger`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          preferred_language: langSetting,
          eudr_tier: tierSetting,
          eudr_bonus_inr_per_kg: Number(bonusSetting || 0),
        }),
      });
      setSavedNotice('Farmer tier, bonus & language saved.');
      setTimeout(() => setSavedNotice(null), 3000);
      await loadData();
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleMarkPaid(entryId: string) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;
    await fetch(`/api/farmers/${encodeURIComponent(farmerId)}/ledger`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ entryId, payment_status: 'paid' }),
    });
    setSavedNotice('Marked as Paid.');
    setTimeout(() => setSavedNotice(null), 2500);
    await loadData();
  }

  async function handleDeleteEntry(entryId: string) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;
    await fetch(
      `/api/farmers/${encodeURIComponent(farmerId)}/ledger?entryId=${encodeURIComponent(entryId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      }
    );
    await loadData();
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-[#e5e4de] p-5 text-xs text-slate-500">
        Loading Kisan Digital Passport &amp; Khata…
      </div>
    );
  }

  if (!farmer) return null;

  const kisanUrl =
    typeof window !== 'undefined' && farmer.kisan_passport_token
      ? `${window.location.origin}/kisan/${farmer.kisan_passport_token}`
      : '';
  const waUrl = buildWhatsAppDeepLink({
    phone: farmer.phone,
    text: WHATSAPP_PRESETS.kisan_passport.buildMessage({
      recipientName: farmer.farmer_name,
      passportToken: farmer.kisan_passport_token || '',
    }),
  });

  return (
    <div className="bg-white rounded-2xl border border-[#e5e4de] shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-[#eaf2ee] border-b border-[#cce0d6] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#0f4c3a]">
            Kisan Digital Passport &amp; Farm Khata (Farmer Value Loop)
          </h3>
          <p className="text-xs text-[#0f4c3a]/80 mt-0.5">
            {hectaresToAcres(farmer.land_area_hectares).toFixed(2)} Acres ({Number(farmer.land_area_hectares).toFixed(2)} ha) •
            Harvest: <strong>{totals.harvestKg.toLocaleString('en-IN')} kg</strong>
            {totals.yieldPerAcre > 0 ? ` (${totals.yieldPerAcre.toFixed(1)} kg/ac)` : ''} •
            Sales: <strong>₹{totals.salesInr.toLocaleString('en-IN')}</strong>
            {totals.pendingInr > 0 ? (
              <span className="text-amber-700 font-semibold"> • Pending: ₹{totals.pendingInr.toLocaleString('en-IN')}</span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadPlotCertificatePDF(farmer, langSetting, kisanUrl)}
            className="px-3 py-1.5 bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white text-xs font-bold rounded-lg transition-colors"
          >
            Plot Certificate PDF
          </button>
          <button
            type="button"
            onClick={() => downloadBankableKisanDossierPDF(farmer, entries, kisanUrl)}
            className="px-3 py-1.5 bg-white hover:bg-slate-50 text-[#0f4c3a] border border-[#cce0d6] text-xs font-bold rounded-lg transition-colors"
          >
            Bank / KCC Loan PDF
          </button>
          {kisanUrl && (
            <a
              href={kisanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-[#e5e4de] text-xs font-semibold rounded-lg"
            >
              Open Kisan Card ↗
            </a>
          )}
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
          >
            Send on WhatsApp
          </a>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {savedNotice && (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 font-semibold">
            ✓ {savedNotice}
          </p>
        )}
        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
            {error}
          </p>
        )}

        {/* Farmer Tier, EUDR Bonus & Language Bar */}
        <div className="bg-[#fafaf8] border border-[#e5e4de] rounded-xl p-3 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Preferred Language
            </label>
            <select
              value={langSetting}
              onChange={(e) => setLangSetting(e.target.value as KisanLanguage)}
              className="px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
            >
              {KISAN_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.localTag}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              EUDR Supplier Tier
            </label>
            <select
              value={tierSetting}
              onChange={(e) => setTierSetting(e.target.value)}
              className="px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
            >
              <option value="Standard">Standard</option>
              <option value="Verified">Verified</option>
              <option value="Gold">Gold Verified</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              EUDR Bonus (₹/kg)
            </label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={bonusSetting}
              onChange={(e) => setBonusSetting(e.target.value)}
              className="w-24 px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={savingSettings}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg"
          >
            {savingSettings ? 'Saving…' : 'Save Settings'}
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="ml-auto px-3.5 py-1.5 bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white text-xs font-bold rounded-lg"
          >
            {showAdd ? 'Cancel' : '+ Log Harvest / Sale'}
          </button>
        </div>

        {/* Add Entry Form */}
        {showAdd && (
          <form
            onSubmit={handleAddEntry}
            className="bg-[#f7f7f4] border border-[#e5e4de] rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3"
          >
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Type</label>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as 'harvest' | 'sale')}
                className="w-full px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
              >
                <option value="sale">Sale (Mandi / Exporter)</option>
                <option value="harvest">Harvest Log</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Crop</label>
              <input
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Season</label>
              <input
                type="text"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Quantity (kg)</label>
              <input
                type="number"
                required
                min="1"
                step="0.5"
                value={quantityKg}
                onChange={(e) => setQuantityKg(e.target.value)}
                placeholder="e.g. 500"
                className="w-full px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
              />
            </div>
            {entryType === 'sale' && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Rate (₹/kg)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={rateInr}
                    onChange={(e) => setRateInr(e.target.value)}
                    placeholder="e.g. 240"
                    className="w-full px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">EUDR Bonus (₹/kg)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={bonusInr}
                    onChange={(e) => setBonusInr(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Buyer / FPO</label>
                  <input
                    type="text"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="e.g. Kodagu FPO"
                    className="w-full px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as 'paid' | 'pending' | 'partial')}
                    className="w-full px-2.5 py-1.5 border border-[#e5e4de] rounded-lg text-xs bg-white"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="partial">Partial</option>
                  </select>
                </div>
              </>
            )}
            <div className="col-span-2 sm:col-span-4 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white text-xs font-bold rounded-lg"
              >
                {saving ? 'Saving…' : 'Save to Farmer Khata'}
              </button>
            </div>
          </form>
        )}

        {/* Ledger Table */}
        {entries.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">
            No harvest or sales entries yet. Click <strong>+ Log Harvest / Sale</strong> to build this farmer&apos;s bankable income record.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#e5e4de] text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 pr-3 font-semibold">Type</th>
                  <th className="py-2 pr-3 font-semibold">Crop</th>
                  <th className="py-2 pr-3 font-semibold">Buyer</th>
                  <th className="py-2 pr-3 font-semibold text-right">Qty (kg)</th>
                  <th className="py-2 pr-3 font-semibold text-right">Total (₹)</th>
                  <th className="py-2 pr-3 font-semibold text-right">Status</th>
                  <th className="py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2 pr-3 tabular-nums text-slate-600">
                      {new Date(e.recorded_at).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2 pr-3 uppercase font-bold text-[10px] text-slate-700">
                      {e.entry_type}
                    </td>
                    <td className="py-2 pr-3 font-medium text-slate-900">{e.crop_name}</td>
                    <td className="py-2 pr-3 text-slate-600">{e.buyer_name || '—'}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{Number(e.quantity_kg).toLocaleString('en-IN')}</td>
                    <td className="py-2 pr-3 text-right tabular-nums font-bold">
                      {e.total_amount_inr > 0 ? `₹${Number(e.total_amount_inr).toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="py-2 pr-3 text-right uppercase text-[10px] font-bold">{e.payment_status}</td>
                    <td className="py-2 text-right space-x-2">
                      {e.entry_type === 'sale' && e.payment_status !== 'paid' && (
                        <button
                          type="button"
                          onClick={() => handleMarkPaid(e.id)}
                          className="text-emerald-700 hover:underline text-[11px] font-bold"
                        >
                          Mark Paid
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(e.id)}
                        className="text-rose-600 hover:underline text-[11px] font-semibold"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
