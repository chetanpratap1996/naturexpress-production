'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';

export default function NewDDSPage() {
  const router = useRouter();
  const { user, loading, addDDSSubmission } = useApp();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    referenceNumber: `DDS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
    hsCode: '0901.11',
    netMassKg: '',
    invoiceNumber: '',
    buyerName: '',
    buyerAddress: '',
    buyerCountry: 'Germany',
  });

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.buyerName.trim()) { setError('Buyer name is required'); return; }
    if (!form.referenceNumber.trim()) { setError('Reference number is required'); return; }
    setSaving(true); setError(null);
    try {
      await addDDSSubmission({
        referenceNumber: form.referenceNumber.trim(),
        status: 'Pending',
        requestData: {
          hsCode: form.hsCode,
          netMassKg: parseFloat(form.netMassKg) || 0,
          invoiceNumber: form.invoiceNumber,
          buyerName: form.buyerName.trim(),
          buyerAddress: form.buyerAddress,
          buyerCountry: form.buyerCountry,
        },
      });
      router.push('/dds');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create DDS');
    } finally {
      setSaving(false);
    }
  }

  const inp = 'w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none';

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" /></div>;
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center gap-3">
          <button onClick={() => router.push('/dds')} className="text-gray-500 hover:text-gray-700 text-sm">← DDS</button>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-bold text-gray-900">New DDS Submission</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Due Diligence Statement details</h2>
            <p className="text-xs text-gray-500 mt-0.5">This will generate an XML file for EU TRACES NT submission</p>
          </div>

          <div className="px-6 py-5 space-y-5">
            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Reference number *</label>
                <input className={`${inp} font-mono`} value={form.referenceNumber} onChange={set('referenceNumber')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Invoice number</label>
                <input className={inp} placeholder="INV-2025-001" value={form.invoiceNumber} onChange={set('invoiceNumber')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">HS Code</label>
                <input className={`${inp} font-mono`} placeholder="0901.11" value={form.hsCode} onChange={set('hsCode')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Net mass (kg)</label>
                <input className={inp} type="number" step="0.01" placeholder="5000" value={form.netMassKg} onChange={set('netMassKg')} />
              </div>
            </div>

            <hr className="border-gray-100" />

            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Buyer name *</label>
              <input className={inp} placeholder="e.g. Rösterei München GmbH" value={form.buyerName} onChange={set('buyerName')} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Buyer address</label>
              <textarea className={`${inp} resize-none`} rows={2} placeholder="Street, City, Country" value={form.buyerAddress} onChange={set('buyerAddress')} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Buyer country</label>
              <select className={inp} value={form.buyerCountry} onChange={set('buyerCountry')}>
                {['Germany','France','Italy','Netherlands','Belgium','Spain','Sweden','Denmark','Austria','Poland'].map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Checklist */}
            <div className="rounded-lg bg-amber-50 border border-amber-100 p-4">
              <p className="text-xs font-semibold text-amber-800 uppercase tracking-wide mb-2">Before submitting, confirm:</p>
              <ul className="space-y-1 text-xs text-amber-700">
                {[
                  'All farm GPS coordinates have been verified',
                  'Satellite deforestation checks are complete',
                  'No deforestation detected after December 31, 2020',
                  'Compliance score is above 80% for all farmers',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span>□</span><span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
            <button type="button" onClick={() => router.push('/dds')} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex items-center gap-2 px-6 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800 disabled:opacity-50">
              {saving ? <><div className="animate-spin h-4 w-4 rounded-full border-2 border-white border-t-transparent" /> Creating…</> : 'Create DDS →'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
