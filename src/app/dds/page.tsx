'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { FileText, Plus, AlertCircle, ChevronRight, Download } from 'lucide-react';

interface DDSRecord {
  id: string;
  reference_number: string;
  hs_code: string | null;
  net_mass_kg: number | null;
  invoice_number: string | null;
  buyer_name: string;
  buyer_address: string | null;
  xml_content: string | null;
  status: string;
  created_at: string;
}

export default function DDSPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [list, setList] = useState<DDSRecord[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  useEffect(() => {
    if (user?.id) load();
  }, [user?.id]);

  async function load() {
    setFetching(true); setError(null);
    const { data, error: e } = await supabase
      .from('dds_submissions')
      .select('*')
      .eq('user_id', user!.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    if (e) setError(e.message);
    else setList(data ?? []);
    setFetching(false);
  }

  async function deleteRecord(id: string) {
    if (!confirm('Delete this DDS submission?')) return;
    await supabase.from('dds_submissions').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    load();
  }

  function downloadXML(record: DDSRecord) {
    if (!record.xml_content) return;
    const blob = new Blob([record.xml_content], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `${record.reference_number}.xml`; a.click();
    URL.revokeObjectURL(url);
  }

  const statusCfg: Record<string, string> = {
    Draft:     'bg-gray-100 text-gray-600',
    Submitted: 'bg-green-100 text-green-700',
    Approved:  'bg-blue-100 text-blue-700',
    Pending:   'bg-amber-100 text-amber-700',
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
    </div>
  );
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/dashboard')} className="text-gray-500 hover:text-gray-700 text-sm">← Dashboard</button>
            <span className="text-gray-300">/</span>
            <h1 className="text-lg font-bold text-gray-900">DDS Submissions</h1>
          </div>
          <button
            onClick={() => router.push('/dds/new')}
            className="flex items-center gap-2 px-4 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800"
          >
            <Plus size={16} /> New DDS
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-5">

        {/* Info box */}
        <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-blue-900">What is a DDS?</p>
            <p className="text-sm text-blue-700 mt-0.5">
              A Due Diligence Statement is required under EUDR for every regulated commodity shipment entering the EU.
              Submit via EU TRACES NT before the shipment departs.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {error} — <button onClick={load} className="underline">Retry</button>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {fetching ? (
            <div className="p-5 space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />)}
            </div>
          ) : !list.length ? (
            <div className="py-14 text-center">
              <FileText size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-gray-700 mb-1">No DDS submissions yet</p>
              <p className="text-xs text-gray-400 mb-5">Create your first Due Diligence Statement for EU EUDR filing</p>
              <button
                onClick={() => router.push('/dds/new')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800"
              >
                <Plus size={14} /> Create first DDS
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Reference</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Buyer</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">HS Code</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Mass (kg)</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                    <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {list.map(d => (
                    <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-mono font-semibold text-gray-900">{d.reference_number}</p>
                        {d.invoice_number && <p className="text-xs text-gray-400">Invoice: {d.invoice_number}</p>}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-gray-900">{d.buyer_name}</p>
                        {d.buyer_address && <p className="text-xs text-gray-400 truncate max-w-40">{d.buyer_address}</p>}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-gray-600">{d.hs_code ?? '—'}</td>
                      <td className="px-4 py-3.5 text-right text-gray-600">
                        {d.net_mass_kg ? Number(d.net_mass_kg).toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusCfg[d.status] ?? statusCfg.Draft}`}>
                          {d.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-gray-400">
                        {new Date(d.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          {d.xml_content && (
                            <button onClick={() => downloadXML(d)} className="text-blue-600 hover:text-blue-800">
                              <Download size={15} />
                            </button>
                          )}
                          <button onClick={() => router.push(`/dds/${d.id}`)} className="text-gray-400 hover:text-gray-600">
                            <ChevronRight size={15} />
                          </button>
                          {d.status === 'Draft' && (
                            <button onClick={() => deleteRecord(d.id)} className="text-xs text-red-400 hover:text-red-600">
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-900">Submit to EU TRACES NT</p>
            <p className="text-sm text-gray-500 mt-0.5">Download your DDS XML and upload to EU TRACES NT portal</p>
          </div>
          <a
            href="https://traces.ec.europa.eu"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Open TRACES NT ↗
          </a>
        </div>

      </main>
    </div>
  );
}
