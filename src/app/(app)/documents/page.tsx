'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import {
  FileText,
  Download,
  Eye,
  Search,
  Plus,
  FileJson,
  Clock,
  Shield,
  X,
  Loader2,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';

interface VaultDocument {
  id: string;
  title: string;
  type: 'TRACES XML' | 'GeoJSON' | 'Audit Package';
  referenceNumber: string;
  date: string;
  status: string;
  hsCode: string;
  netMassKg: number;
  buyerName: string;
  buyerCountry: string;
  xmlContent: string | null;
  geojsonContent: string | null;
  passportToken: string | null;
  shipmentId: string | null;
}

export default function DocumentsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useApp();
  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedDoc, setSelectedDoc] = useState<VaultDocument | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadDocuments = useCallback(async (userId: string) => {
    setLoading(true);
    try {
      const { data: ddsRows } = await supabase
        .from('dds_submissions')
        .select(
          'id,reference_number,hs_code,net_mass_kg,buyer_name,buyer_country,status,xml_content,geojson_payload,passport_token,shipment_id,created_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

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

      setDocs(mapped);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user?.id) {
      loadDocuments(user.id);
    }
  }, [user, authLoading, router, loadDocuments]);

  const filteredDocs = docs.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.referenceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.buyerName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' || doc.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleDownload = (doc: VaultDocument) => {
    setDownloadingId(doc.id);
    try {
      const isGeo = doc.type === 'GeoJSON';
      const content = isGeo
        ? doc.geojsonContent || '{}'
        : doc.xmlContent || '';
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

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'submitted':
      case 'verified':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'ready':
      case 'generated':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      default:
        return 'bg-amber-100 text-amber-700 border-amber-200';
    }
  };

  const getIcon = (type: VaultDocument['type']) => {
    if (type === 'GeoJSON') return <FileJson size={20} className="text-blue-600" />;
    if (type === 'Audit Package') return <Shield size={20} className="text-emerald-600" />;
    return <FileText size={20} className="text-indigo-600" />;
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans">
      <header className="bg-white border-b border-gray-200 py-4 px-6 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <FileText size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">5-Year EUDR Document Vault</h1>
              <p className="text-xs text-gray-500">
                Live TRACES NT XMLs, RFC 7946 GeoJSONs &amp; Buyer Compliance Passports (Article 12 retention)
              </p>
            </div>
          </div>
          <button
            onClick={() => router.push('/dds/new')}
            className="px-4 py-2 bg-gray-900 text-white rounded-lg flex items-center gap-2 text-sm font-bold hover:bg-black transition-colors"
          >
            <Plus size={16} /> New EU Filing / Buyer Pack
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by DDS ref, buyer, or HS code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm shadow-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            {['ALL', 'Generated', 'Submitted', 'Draft'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  statusFilter === st
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-gray-500 text-sm flex items-center justify-center gap-2">
              <Loader2 size={18} className="animate-spin text-blue-600" />
              Loading verified EUDR documents from vault...
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500 tracking-wider">
                  <th className="px-6 py-4 font-semibold">Document</th>
                  <th className="px-6 py-4 font-semibold">Reference</th>
                  <th className="px-6 py-4 font-semibold">Buyer &amp; Mass</th>
                  <th className="px-6 py-4 font-semibold">Date Created</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                          {getIcon(doc.type)}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 text-sm">{doc.title}</div>
                          <div className="text-xs text-gray-500">{doc.type} • HS {doc.hsCode || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs text-gray-700 bg-gray-100 px-2 py-1 rounded border border-gray-200">
                        {doc.referenceNumber}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-600">
                      <div className="font-semibold text-gray-800">{doc.buyerName} ({doc.buyerCountry})</div>
                      <div>{doc.netMassKg > 0 ? `${doc.netMassKg.toLocaleString()} kg` : '—'}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1.5 text-xs">
                        <Clock size={14} className="text-gray-400" />
                        {new Date(doc.date).toLocaleDateString('en-GB')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusColor(doc.status)}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {doc.passportToken && (
                          <button
                            onClick={() => window.open(`/passport/${doc.passportToken}`, '_blank')}
                            className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Open EU Buyer Passport"
                          >
                            <ExternalLink size={17} />
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedDoc(doc)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Inspect Raw Content"
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          onClick={() => handleDownload(doc)}
                          disabled={downloadingId === doc.id}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                          title={`Download ${doc.type}`}
                        >
                          {downloadingId === doc.id ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {!loading && filteredDocs.length === 0 && (
            <div className="p-12 text-center">
              <div className="inline-block p-4 bg-gray-50 rounded-full mb-3">
                <FileText size={32} className="text-gray-400" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">No EUDR documents in vault yet</h3>
              <p className="text-gray-500 text-sm mt-1 mb-4">
                Generate a Due Diligence Statement (DDS) or EU Buyer Handoff Pack from any verified shipment.
              </p>
              <button
                onClick={() => router.push('/dds/new')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700"
              >
                Create First EU Filing
              </button>
            </div>
          )}
        </div>
      </main>

      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="bg-gray-100 p-2 rounded-lg">{getIcon(selectedDoc.type)}</div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">{selectedDoc.title}</h3>
                  <p className="text-xs text-gray-500">
                    Ref: {selectedDoc.referenceNumber} • Buyer: {selectedDoc.buyerName} ({selectedDoc.buyerCountry})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDoc(null)}
                className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto bg-slate-950 text-emerald-300 font-mono text-xs flex-1">
              <pre className="whitespace-pre-wrap break-all">
                {selectedDoc.type === 'GeoJSON'
                  ? selectedDoc.geojsonContent
                  : selectedDoc.xmlContent}
              </pre>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex justify-between items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                <CheckCircle2 size={15} /> Stored for 5-Year EUDR Audit Retention
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedDoc(null)}
                  className="px-4 py-2 text-gray-600 font-semibold text-sm hover:bg-gray-200 rounded-lg"
                >
                  Close
                </button>
                <button
                  onClick={() => handleDownload(selectedDoc)}
                  className="px-4 py-2 bg-blue-600 text-white font-bold text-sm rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <Download size={16} /> Download {selectedDoc.type}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
