'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Download, CheckCircle, ArrowLeft, ExternalLink } from 'lucide-react';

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
  updated_at: string;
}

export default function DDSDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, loading } = useApp();
  const [record, setRecord] = useState<DDSRecord | null>(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  useEffect(() => {
    if (user?.id) load();
  }, [user?.id, id]);

  async function load() {
    setFetching(true); setError(null);
    const { data, error: e } = await supabase
      .from('dds_submissions')
      .select('*')
      .eq('id', id)
      .eq('user_id', user!.id)
      .single();
    if (e) setError('DDS not found');
    else setRecord(data);
    setFetching(false);
  }

  async function markSubmitted() {
    if (!record) return;
    setUpdating(true);
    await supabase.from('dds_submissions')
      .update({ status: 'Submitted', updated_at: new Date().toISOString() })
      .eq('id', id);
    setRecord(r => r ? { ...r, status: 'Submitted' } : r);
    setUpdating(false);
  }

  async function generateAndDownloadXML() {
    if (!record) return;
    setGenerating(true);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<DueDiligenceStatement xmlns="urn:eudr:dds:v1">
  <Reference>${record.reference_number}</Reference>
  <Operator>
    <Country>IN</Country>
  </Operator>
  <Commodity>
    <HSCode>${record.hs_code ?? ''}</HSCode>
    <NetMassKg>${record.net_mass_kg ?? 0}</NetMassKg>
    <InvoiceNumber>${record.invoice_number ?? ''}</InvoiceNumber>
  </Commodity>
  <Buyer>
    <Name>${record.buyer_name}</Name>
    <Address>${record.buyer_address ?? ''}</Address>
  </Buyer>
  <GeneratedAt>${new Date().toISOString()}</GeneratedAt>
</DueDiligenceStatement>`;

    // Save XML to DB
    await supabase.from('dds_submissions')
      .update({ xml_content: xml, updated_at: new Date().toISOString() })
      .eq('id', id);

    // Download
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${record.reference_number}.xml`; a.click();
    URL.revokeObjectURL(url);

    setRecord(r => r ? { ...r, xml_content: xml } : r);
    setGenerating(false);
  }

  const statusCfg: Record<string, string> = {
    Draft:     'bg-gray-100 text-gray-600',
    Pending:   'bg-amber-100 text-amber-700',
    Submitted: 'bg-green-100 text-green-700',
    Approved:  'bg-blue-100 text-blue-700',
  };

  if (loading || fetching) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
    </div>
  );

  if (error || !record) return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
        {error ?? 'DDS not found'} — <button onClick={() => router.push('/dds')} className="underline">Back to list</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/dds')} className="text-gray-500 hover:text-gray-700">
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-base font-bold text-gray-900 font-mono">{record.reference_number}</h1>
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusCfg[record.status] ?? statusCfg.Draft}`}>
              {record.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={generateAndDownloadXML}
              disabled={generating}
              className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              <Download size={14} />
              {generating ? 'Generating…' : 'Download XML'}
            </button>
            {record.status !== 'Submitted' && record.status !== 'Approved' && (
              <button
                onClick={markSubmitted}
                disabled={updating}
                className="flex items-center gap-2 px-3 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800 disabled:opacity-50"
              >
                <CheckCircle size={14} />
                {updating ? 'Updating…' : 'Mark submitted'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">

        {/* Details */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Commodity</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">HS Code</dt><dd className="font-mono font-semibold">{record.hs_code ?? '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Net mass</dt><dd className="font-semibold">{record.net_mass_kg ? `${Number(record.net_mass_kg).toLocaleString()} kg` : '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Invoice</dt><dd className="font-semibold">{record.invoice_number ?? '—'}</dd></div>
            </dl>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Buyer</h2>
            <dl className="space-y-3 text-sm">
              <div><dt className="text-gray-500 mb-0.5">Name</dt><dd className="font-semibold">{record.buyer_name}</dd></div>
              {record.buyer_address && <div><dt className="text-gray-500 mb-0.5">Address</dt><dd className="text-gray-700">{record.buyer_address}</dd></div>}
              <div><dt className="text-gray-500 mb-0.5">Created</dt><dd className="text-gray-600">{new Date(record.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>
            </dl>
          </div>
        </div>

        {/* XML preview */}
        {record.xml_content && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Generated XML</h2>
              <button onClick={generateAndDownloadXML} className="text-xs text-blue-600 hover:underline">Re-download</button>
            </div>
            <pre className="px-5 py-4 text-xs font-mono text-gray-600 bg-gray-50 overflow-x-auto leading-relaxed max-h-48">
              {record.xml_content}
            </pre>
          </div>
        )}

        {/* TRACES NT instructions */}
        <div className="bg-white rounded-xl border border-blue-100 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">How to submit to EU TRACES NT</h3>
          <ol className="space-y-2 text-sm text-gray-600">
            <li className="flex gap-2"><span className="font-bold text-gray-400 w-4">1.</span>Download the XML file using the button above</li>
            <li className="flex gap-2"><span className="font-bold text-gray-400 w-4">2.</span>Log in to EU TRACES NT</li>
            <li className="flex gap-2"><span className="font-bold text-gray-400 w-4">3.</span>Navigate to EUDR → Due Diligence Statements → Import</li>
            <li className="flex gap-2"><span className="font-bold text-gray-400 w-4">4.</span>Upload the XML and submit</li>
            <li className="flex gap-2"><span className="font-bold text-gray-400 w-4">5.</span>Return here and click &quot;Mark submitted&quot;</li>
          </ol>
          <a
            href="https://traces.ec.europa.eu"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-4 text-sm text-blue-600 hover:underline"
          >
            Open EU TRACES NT <ExternalLink size={13} />
          </a>
        </div>

      </main>
    </div>
  );
}
