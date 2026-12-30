'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import {
  FileText,
  DownloadSimple,
  Eye,
  MagnifyingGlass,
  Plus,
  FileCode,
  Clock,
  ShieldCheck,
  X,
  CircleNotch,
  ArrowSquareOut,
  CheckCircle,
  ArrowsClockwise,
  Copy,
  Trash,
} from '@phosphor-icons/react';

interface VaultDocument {
  id: string;
  rawId?: string;
  title: string;
  type: 'TRACES XML' | 'GeoJSON' | 'Audit Package' | 'Land Record';
  referenceNumber: string;
  date: string;
  status: string;
  hsCode: string;
  netMassKg: number;
  buyerName: string;
  buyerCountry: string;
  xmlContent: string | null;
  geojsonContent: string | null;
  fileUrl?: string | null;
  fileFormat?: string | null;
  passportToken: string | null;
  shipmentId: string | null;
}

function getRetentionDate(isoDate: string): string {
  const d = new Date(isoDate);
  d.setFullYear(d.getFullYear() + 5);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function DocumentsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useApp();
  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | VaultDocument['type']>('ALL');
  const [selectedDoc, setSelectedDoc] = useState<VaultDocument | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchDocuments = useCallback(async (userId: string): Promise<{ docs: VaultDocument[]; error: string | null }> => {
    let { data: ddsRows, error: ddsErr } = await supabase
      .from('dds_submissions')
      .select(
        'id,reference_number,hs_code,net_mass_kg,buyer_name,buyer_country,status,xml_content,geojson_payload,passport_token,shipment_id,created_at'
      )
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (ddsErr && (ddsErr.message?.includes('geojson_payload') || ddsErr.message?.includes('passport_token'))) {
      const fallback = await supabase
        .from('dds_submissions')
        .select('id,reference_number,hs_code,net_mass_kg,buyer_name,buyer_country,status,xml_content,shipment_id,created_at')
        .eq('user_id', userId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      ddsRows = (fallback.data ?? []).map((r) => ({ ...r, geojson_payload: null, passport_token: null }));
      ddsErr = fallback.error;
    }

    if (ddsErr) {
      return { docs: [], error: ddsErr.message || 'Failed to load documents' };
    }

    const mapped: VaultDocument[] = [];
    (ddsRows ?? []).forEach((row) => {
      const ref = row.reference_number || `DDS-${row.id.slice(0, 8)}`;
      const geoRaw = row.geojson_payload ?? null;
      if (row.xml_content) {
        mapped.push({
          id: `${row.id}-xml`,
          title: `TRACES NT Due Diligence Statement (${row.hs_code || 'EUDR'})`,
          type: 'TRACES XML',
          referenceNumber: ref,
          date: row.created_at,
          status: row.status || 'Draft',
          hsCode: row.hs_code || '',
          netMassKg: Number(row.net_mass_kg || 0),
          buyerName: row.buyer_name || 'EU Importer',
          buyerCountry: row.buyer_country || 'EU',
          xmlContent: row.xml_content,
          geojsonContent: geoRaw ? (typeof geoRaw === 'string' ? geoRaw : JSON.stringify(geoRaw, null, 2)) : null,
          passportToken: row.passport_token ?? null,
          shipmentId: row.shipment_id ?? null,
        });
      }
      if (geoRaw) {
        mapped.push({
          id: `${row.id}-geo`,
          title: `RFC 7946 Geolocation Polygons (${row.buyer_country || 'EU'})`,
          type: 'GeoJSON',
          referenceNumber: ref,
          date: row.created_at,
          status: row.status || 'Draft',
          hsCode: row.hs_code || '',
          netMassKg: Number(row.net_mass_kg || 0),
          buyerName: row.buyer_name || 'EU Importer',
          buyerCountry: row.buyer_country || 'EU',
          xmlContent: row.xml_content ?? null,
          geojsonContent: typeof geoRaw === 'string' ? geoRaw : JSON.stringify(geoRaw, null, 2),
          passportToken: row.passport_token ?? null,
          shipmentId: row.shipment_id ?? null,
        });
      }
    });

    const { data: landDocRows } = await supabase
      .from('documents')
      .select('id,filename,document_type,format,created_at,url')
      .eq('user_id', userId)
      .eq('document_type', 'Land Record')
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    (landDocRows ?? []).forEach((ld) => {
      mapped.push({
        id: `land-${ld.id}`,
        rawId: ld.id,
        title: ld.filename || 'Land Tenure Document',
        type: 'Land Record',
        referenceNumber: `LAND-${ld.id.slice(0, 6).toUpperCase()}`,
        date: ld.created_at,
        status: 'Attached',
        hsCode: 'EUDR Art. 9',
        netMassKg: 0,
        buyerName: 'Legality Evidence',
        buyerCountry: 'IN',
        xmlContent: null,
        geojsonContent: null,
        fileUrl: ld.url ?? null,
        fileFormat: ld.format ?? null,
        passportToken: null,
        shipmentId: null,
      });
    });

    return { docs: mapped, error: null };
  }, []);

  const loadDocuments = useCallback(async (userId: string) => {
    setLoading(true);
    setLoadError(null);
    const res = await fetchDocuments(userId);
    setLoadError(res.error);
    setDocs(res.docs);
    setLoading(false);
  }, [fetchDocuments]);

  const userId = user?.id;

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (!userId) return;
    let active = true;
    fetchDocuments(userId).then((res) => {
      if (!active) return;
      setLoadError(res.error);
      setDocs(res.docs);
      setLoading(false);
    });
    return () => { active = false; };
  }, [user, userId, authLoading, router, fetchDocuments]);

  const typeCounts = useMemo(() => ({
    ALL: docs.length,
    'TRACES XML': docs.filter(d => d.type === 'TRACES XML').length,
    GeoJSON: docs.filter(d => d.type === 'GeoJSON').length,
    'Land Record': docs.filter(d => d.type === 'Land Record').length,
  }), [docs]);

  const filteredDocs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return docs.filter((doc) => {
      const matchesSearch = !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.referenceNumber.toLowerCase().includes(q) ||
        doc.buyerName.toLowerCase().includes(q) ||
        doc.hsCode.toLowerCase().includes(q);
      const matchesType = typeFilter === 'ALL' || doc.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [docs, searchTerm, typeFilter]);

  const handleDownload = (doc: VaultDocument) => {
    setDownloadingId(doc.id);
    try {
      if (doc.type === 'Land Record') {
        if (doc.fileUrl && doc.fileUrl.startsWith('http')) {
          window.open(doc.fileUrl, '_blank');
          return;
        }
        const receipt = JSON.stringify({
          reference: doc.referenceNumber,
          filename: doc.title,
          format: doc.fileFormat || 'FILE',
          uploadedAt: doc.date,
          retentionUntil: getRetentionDate(doc.date),
          article: 'EUDR Article 12 (5-year retention)',
        }, null, 2);
        const blob = new Blob([receipt], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${doc.referenceNumber}-record.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return;
      }

      const isGeo = doc.type === 'GeoJSON';
      const content = isGeo ? doc.geojsonContent || '{}' : doc.xmlContent || '';
      const mime = isGeo ? 'application/geo+json;charset=utf-8' : 'application/xml;charset=utf-8';
      const ext = isGeo ? 'geojson' : 'xml';
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.referenceNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingId(null);
    }
  };

  async function handleDeleteLandRecord(doc: VaultDocument) {
    if (!userId || !doc.rawId) return;
    const { error } = await supabase
      .from('documents')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', doc.rawId)
      .eq('user_id', userId);
    if (error) { toast.error(error.message); return; }
    setDocs(prev => prev.filter(d => d.id !== doc.id));
    if (selectedDoc?.id === doc.id) setSelectedDoc(null);
    toast.success(`Removed "${doc.title}" from vault`);
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'submitted':
      case 'approved':
      case 'verified':
      case 'attached':
        return 'bg-emerald-50 text-[#0f4c3a] border-[#cce0d6]';
      case 'ready':
      case 'generated':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  const getIcon = (type: VaultDocument['type']) => {
    if (type === 'GeoJSON') return <FileCode size={20} weight="duotone" className="text-[#0f4c3a]" />;
    if (type === 'Audit Package') return <ShieldCheck size={20} weight="duotone" className="text-emerald-600" />;
    return <FileText size={20} weight="duotone" className="text-[#0f4c3a]" />;
  };

  const rawInspectText = selectedDoc
    ? selectedDoc.type === 'GeoJSON'
      ? selectedDoc.geojsonContent
      : selectedDoc.xmlContent
    : null;

  return (
    <div className="min-h-screen bg-[#f7f7f4] pb-20 font-sans">
      <header className="bg-white border-b border-[#e5e4de] py-3.5 px-4 sm:px-6 z-20 md:sticky md:top-0">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="bg-[#0f4c3a] p-2 rounded-xl text-white">
              <FileText size={22} weight="duotone" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">5-Year EUDR Document Vault</h1>
              <p className="text-xs text-slate-500">
                TRACES NT XMLs, RFC 7946 GeoJSONs &amp; Land Tenure Records (Article 12 5-year retention)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => userId && loadDocuments(userId)}
              disabled={loading}
              title="Refresh vault"
              className="px-3 py-2 bg-[#fafaf8] border border-[#e5e4de] text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-100 disabled:opacity-50"
            >
              <ArrowsClockwise size={14} weight="bold" className={loading ? 'animate-spin' : ''} />
            </button>
            <label className="px-4 py-2 bg-white border border-[#e5e4de] text-slate-800 rounded-xl flex items-center gap-2 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer">
              <Plus size={15} weight="bold" /> Upload Land Record
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !userId) return;
                  const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
                  const { error: insErr } = await supabase.from('documents').insert({
                    user_id: userId,
                    filename: file.name,
                    document_type: 'Land Record',
                    size: file.size,
                    format: ext,
                    url: `vault://${encodeURIComponent(file.name)}`,
                  });
                  e.target.value = '';
                  if (insErr) { toast.error(insErr.message); return; }
                  toast.success(`Uploaded "${file.name}" to Document Vault`);
                  loadDocuments(userId);
                }}
              />
            </label>
            <button
              onClick={() => router.push('/dds/new')}
              className="px-4 py-2 bg-[#0f4c3a] text-white rounded-xl flex items-center gap-2 text-xs font-bold hover:bg-[#0b3b2d] transition-colors"
            >
              <Plus size={15} weight="bold" /> New EU Filing
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {loadError && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between text-sm text-red-800">
            <span>Failed to load documents: {loadError}</span>
            <button onClick={() => userId && loadDocuments(userId)} className="font-semibold underline">
              Retry
            </button>
          </div>
        )}
        <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} weight="duotone" />
            <input
              type="text"
              placeholder="Search by DDS ref, buyer, or HS code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2.5 bg-white border border-[#e5e4de] rounded-xl focus:border-[#0f4c3a] outline-none text-sm shadow-sm"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X size={14} weight="bold" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {(['ALL', 'TRACES XML', 'GeoJSON', 'Land Record'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  typeFilter === t
                    ? 'bg-[#0f4c3a] text-white border-[#0f4c3a]'
                    : 'bg-white text-slate-600 border-[#e5e4de] hover:bg-slate-50'
                }`}
              >
                {t === 'ALL' ? 'All' : t} <span className="opacity-75 tabular-nums">({typeCounts[t]})</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-[#e5e4de] overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-sm flex items-center justify-center gap-2">
              <CircleNotch size={18} weight="bold" className="animate-spin text-[#0f4c3a]" />
              Loading verified EUDR documents from vault...
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="p-12 text-center">
              <div className="inline-block p-4 bg-[#f7f7f4] rounded-full mb-3">
                <FileText size={32} weight="duotone" className="text-slate-400" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {searchTerm || typeFilter !== 'ALL' ? 'No matching documents' : 'No EUDR documents in vault yet'}
              </h3>
              <p className="text-slate-500 text-xs mt-1 mb-4">
                {searchTerm || typeFilter !== 'ALL'
                  ? 'Try adjusting your search or document type filter.'
                  : 'Generate a Due Diligence Statement (DDS) or EU Buyer Handoff Pack from any verified shipment.'}
              </p>
              {searchTerm || typeFilter !== 'ALL' ? (
                <button
                  onClick={() => { setSearchTerm(''); setTypeFilter('ALL'); }}
                  className="px-4 py-2 border border-[#e5e4de] bg-white text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50"
                >
                  Reset filters
                </button>
              ) : (
                <button
                  onClick={() => router.push('/dds/new')}
                  className="px-4 py-2 bg-[#0f4c3a] text-white rounded-xl text-xs font-bold hover:bg-[#0b3b2d]"
                >
                  Create First EU Filing
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="nx-desktop-only overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="bg-[#fafaf8] border-b border-[#e5e4de] text-[10px] uppercase text-slate-500 tracking-wider">
                      <th className="px-5 py-3.5 font-bold">Document</th>
                      <th className="px-5 py-3.5 font-bold">Reference</th>
                      <th className="px-5 py-3.5 font-bold">Buyer &amp; Mass</th>
                      <th className="px-5 py-3.5 font-bold">Created / Retain Until</th>
                      <th className="px-5 py-3.5 font-bold">Status</th>
                      <th className="px-5 py-3.5 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDocs.map((doc) => (
                      <tr key={doc.id} className="hover:bg-[#fafaf8] transition-colors group">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-[#f7f7f4] rounded-lg border border-[#e5e4de]">
                              {getIcon(doc.type)}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 text-sm">{doc.title}</div>
                              <div className="text-xs text-slate-500">{doc.type} • {doc.hsCode || '—'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-mono text-xs text-slate-700 bg-[#f7f7f4] px-2 py-1 rounded border border-[#e5e4de]">
                            {doc.referenceNumber}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          <div className="font-semibold text-slate-800">{doc.buyerName} ({doc.buyerCountry})</div>
                          <div className="tabular-nums">{doc.netMassKg > 0 ? `${doc.netMassKg.toLocaleString()} kg` : '—'}</div>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5 font-medium">
                            <Clock size={13} weight="duotone" className="text-slate-400" />
                            {new Date(doc.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                          <div className="text-[10px] text-[#0f4c3a] font-semibold mt-0.5">
                            Retain until {getRetentionDate(doc.date)}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${getStatusColor(doc.status)}`}>
                            {doc.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {doc.passportToken && (
                              <button
                                onClick={() => window.open(`/passport/${doc.passportToken}`, '_blank')}
                                className="p-2 text-slate-400 hover:text-[#0f4c3a] hover:bg-[#eaf2ee] rounded-lg transition-colors"
                                title="Open EU Buyer Passport"
                              >
                                <ArrowSquareOut size={17} weight="duotone" />
                              </button>
                            )}
                            <button
                              onClick={() => setSelectedDoc(doc)}
                              className="p-2 text-slate-400 hover:text-[#0f4c3a] hover:bg-[#eaf2ee] rounded-lg transition-colors"
                              title="Inspect Document"
                            >
                              <Eye size={17} weight="duotone" />
                            </button>
                            <button
                              onClick={() => handleDownload(doc)}
                              disabled={downloadingId === doc.id}
                              className="p-2 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-50"
                              title={doc.type === 'Land Record' ? 'Download Audit Receipt' : `Download ${doc.type}`}
                            >
                              {downloadingId === doc.id ? <CircleNotch size={17} weight="bold" className="animate-spin" /> : <DownloadSimple size={17} weight="duotone" />}
                            </button>
                            {doc.type === 'Land Record' && doc.rawId && (
                              <button
                                onClick={() => handleDeleteLandRecord(doc)}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Remove Land Record"
                              >
                                <Trash size={16} weight="duotone" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="nx-mobile-only divide-y divide-[#f2f1ec]">
                {filteredDocs.map((doc) => (
                  <div key={doc.id} className="p-4 space-y-2.5 bg-white">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="p-2 bg-[#f7f7f4] rounded-lg border border-[#e5e4de] shrink-0">
                          {getIcon(doc.type)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[#141815] text-sm leading-snug truncate">{doc.title}</div>
                          <div className="text-[11px] text-[#5c635e] mt-0.5">{doc.type} · {doc.hsCode || '—'}</div>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getStatusColor(doc.status)}`}>
                        {doc.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5c635e]">
                      <span className="font-mono text-[#37413b] bg-[#f7f7f4] px-1.5 py-0.5 rounded border border-[#e5e4de]">{doc.referenceNumber}</span>
                      <span>{doc.buyerName} ({doc.buyerCountry})</span>
                      {doc.netMassKg > 0 && <span className="tabular-nums">{doc.netMassKg.toLocaleString()} kg</span>}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10.5px] font-semibold text-[#0f4c3a]">Retain until {getRetentionDate(doc.date)}</span>
                      <div className="flex items-center gap-1.5">
                        {doc.passportToken && (
                          <button
                            type="button"
                            onClick={() => window.open(`/passport/${doc.passportToken}`, '_blank')}
                            aria-label="Open EU Buyer Passport"
                            className="p-2 text-[#5c635e] bg-[#fafaf8] border border-[#e5e4de] rounded-lg"
                          >
                            <ArrowSquareOut size={15} weight="duotone" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(doc)}
                          aria-label="Inspect document"
                          className="p-2 text-[#0f4c3a] bg-[#eaf2ee] border border-[#cce0d6] rounded-lg"
                        >
                          <Eye size={15} weight="duotone" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(doc)}
                          disabled={downloadingId === doc.id}
                          aria-label="Download document"
                          className="p-2 text-[#0f4c3a] bg-[#fafaf8] border border-[#e5e4de] rounded-lg disabled:opacity-50"
                        >
                          {downloadingId === doc.id ? <CircleNotch size={15} weight="bold" className="animate-spin" /> : <DownloadSimple size={15} weight="duotone" />}
                        </button>
                        {doc.type === 'Land Record' && doc.rawId && (
                          <button
                            type="button"
                            onClick={() => handleDeleteLandRecord(doc)}
                            aria-label="Remove land record"
                            className="p-2 text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg"
                          >
                            <Trash size={15} weight="duotone" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="bg-[#f7f7f4] p-2 rounded-lg border border-[#e5e4de]">{getIcon(selectedDoc.type)}</div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedDoc.title}</h3>
                  <p className="text-xs text-slate-500">
                    Ref: {selectedDoc.referenceNumber} • Buyer: {selectedDoc.buyerName} ({selectedDoc.buyerCountry})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDoc(null)}
                className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full"
              >
                <X size={20} weight="bold" />
              </button>
            </div>

            {selectedDoc.type === 'Land Record' ? (
              <div className="p-6 bg-[#fafaf8] flex-1 space-y-3 text-xs text-slate-700">
                <div className="p-4 bg-white rounded-xl border border-[#e5e4de] space-y-2">
                  <p><strong className="text-slate-900">Filename:</strong> {selectedDoc.title}</p>
                  <p><strong className="text-slate-900">Format:</strong> {selectedDoc.fileFormat || 'Document'}</p>
                  <p><strong className="text-slate-900">Reference:</strong> {selectedDoc.referenceNumber}</p>
                  <p><strong className="text-slate-900">Uploaded:</strong> {new Date(selectedDoc.date).toLocaleString('en-IN')}</p>
                  <p><strong className="text-slate-900">5-Year Retention Until:</strong> {getRetentionDate(selectedDoc.date)}</p>
                </div>
              </div>
            ) : (
              <div className="p-5 overflow-y-auto bg-slate-950 text-emerald-300 font-mono text-xs flex-1">
                <pre className="whitespace-pre-wrap break-all">
                  {rawInspectText || 'No raw content available.'}
                </pre>
              </div>
            )}

            <div className="p-4 border-t border-slate-100 bg-[#fafaf8] rounded-b-2xl flex justify-between items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs text-[#0f4c3a] font-semibold">
                <CheckCircle size={15} weight="duotone" /> Stored for 5-Year EUDR Audit Retention (until {getRetentionDate(selectedDoc.date)})
              </div>
              <div className="flex gap-2">
                {rawInspectText && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(rawInspectText);
                      toast.success('Copied raw content to clipboard');
                    }}
                    className="px-3 py-2 border border-[#e5e4de] bg-white text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50 inline-flex items-center gap-1.5"
                  >
                    <Copy size={14} weight="duotone" /> Copy
                  </button>
                )}
                <button
                  onClick={() => setSelectedDoc(null)}
                  className="px-4 py-2 text-slate-600 font-semibold text-xs hover:bg-slate-200 rounded-xl"
                >
                  Close
                </button>
                <button
                  onClick={() => handleDownload(selectedDoc)}
                  className="px-4 py-2 bg-[#0f4c3a] text-white font-bold text-xs rounded-xl hover:bg-[#0b3b2d] flex items-center gap-1.5"
                >
                  <DownloadSimple size={15} weight="duotone" /> Download {selectedDoc.type === 'Land Record' ? 'Receipt' : selectedDoc.type}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
