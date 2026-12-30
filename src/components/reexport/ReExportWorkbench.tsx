'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  GitBranch,
  HelpCircle,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
  XCircle,
  CloudUpload,
  Mail,
  Search,
  Wand2,
} from 'lucide-react';
import {
  CURRENT_RULE_VERSION,
  decideCustomsCode,
  type CompanySize,
  type CustomsProcedure,
  type SupplyChainRole,
} from '@/lib/reExportRulesEngine';
import {
  buildBrokerCsv,
  evaluateReExportLedger,
  getRotterdamDemoPreset,
  maskVerificationCode,
  parseSplitsCsv,
  type DownstreamSplit,
  type MasterInboundLot,
} from '@/lib/ddsChainerEngine';
import {
  downloadMasterLedgerPdf,
  downloadSingleSplitHandoffPdf,
} from '@/lib/ddsChainerPdf';

type Locale = 'en' | 'nl' | 'fr';

const COPY: Record<
  Locale,
  {
    routerTab: string;
    ledgerTab: string;
    declared: string;
    allocated: string;
    remaining: string;
    ghostAlert: string;
    brokerCsv: string;
    auditPdf: string;
    importCsv: string;
    demoBroken: string;
    demoClean: string;
  }
> = {
  en: {
    routerTab: '30-Sec Customs Code Router',
    ledgerTab: 'Lot Allocation Ledger & Chain X-Ray',
    declared: 'Declared',
    allocated: 'Allocated',
    remaining: 'Remaining',
    ghostAlert: 'Ghost-Tonnage Over-Allocation Blocked',
    brokerCsv: 'Broker CSV',
    auditPdf: '5-Yr Audit PDF',
    importCsv: 'Import Split CSV',
    demoBroken: 'Rotterdam 222.4t (2 Traps)',
    demoClean: 'Rotterdam 222.4t (Clean)',
  },
  nl: {
    routerTab: '30-Sec Douanecode Router',
    ledgerTab: 'Partij-allocatie & Ketenoverzicht',
    declared: 'Aangegeven',
    allocated: 'Toegewezen',
    remaining: 'Resterend',
    ghostAlert: 'Over-allocatie geblokkeerd',
    brokerCsv: 'Douane CSV',
    auditPdf: '5-Jr Audit PDF',
    importCsv: 'Importeer CSV',
    demoBroken: 'Rotterdam 222,4t (2 fouten)',
    demoClean: 'Rotterdam 222,4t (Schoon)',
  },
  fr: {
    routerTab: 'Routeur Code Douanier 30s',
    ledgerTab: 'Registre d’Allocation & Chaîne',
    declared: 'Déclaré',
    allocated: 'Alloué',
    remaining: 'Restant',
    ghostAlert: 'Sur-allocation bloquée',
    brokerCsv: 'CSV Courtier',
    auditPdf: 'PDF Audit 5 ans',
    importCsv: 'Importer CSV',
    demoBroken: 'Rotterdam 222,4t (2 erreurs)',
    demoClean: 'Rotterdam 222,4t (Propre)',
  },
};

export default function ReExportWorkbench({ isWorkspace = false }: { isWorkspace?: boolean }) {
  const [locale, setLocale] = useState<Locale>('en');
  const t = COPY[locale];
  const [activeTab, setActiveTab] = useState<'router' | 'ledger'>('ledger');

  // ── 30-Second Customs-Code Router State ────────────────────────────────────
  const [isAnnexI, setIsAnnexI] = useState<boolean | null>(true);
  const [procedure, setProcedure] = useState<CustomsProcedure>('export_outside_eu');
  const [role, setRole] = useState<SupplyChainRole>('downstream_operator_trader');
  const [companySize, setCompanySize] = useState<CompanySize>('medium_large');

  const decision = useMemo(
    () =>
      decideCustomsCode({
        isAnnexICovered: isAnnexI,
        procedure,
        role,
        companySize,
      }),
    [isAnnexI, procedure, role, companySize]
  );

  // ── Lot Allocation Ledger State ────────────────────────────────────────────
  const initialDemo = useMemo(() => getRotterdamDemoPreset(true), []);
  const [master, setMaster] = useState<MasterInboundLot>(initialDemo.master);
  const [splits, setSplits] = useState<DownstreamSplit[]>(initialDemo.splits);
  const [selectedSplitId, setSelectedSplitId] = useState<string | null>(initialDemo.splits[0]?.id ?? null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [splitQuery, setSplitQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ok' | 'warning' | 'blocked'>('all');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [cloudSaving, setCloudSaving] = useState(false);
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const report = useMemo(() => evaluateReExportLedger(master, splits), [master, splits]);

  const handleLoadDemo = (includeErrors: boolean) => {
    const demo = getRotterdamDemoPreset(includeErrors);
    setMaster(demo.master);
    setSplits(demo.splits);
    setSelectedSplitId(demo.splits[0]?.id ?? null);
    setCsvError(null);
  };

  const handleCsvUpload = async (file: File | null) => {
    if (!file) return;
    setCsvError(null);
    try {
      const text = await file.text();
      const parsed = parseSplitsCsv(text, master.companySize);
      if (parsed.length === 0) {
        setCsvError('No valid split rows found. Expected columns: invoice, buyer, destination, kg');
        return;
      }
      setSplits(parsed);
      setSelectedSplitId(parsed[0].id);
    } catch {
      setCsvError('Could not read CSV file.');
    }
  };

  const handleAddSplit = () => {
    const nextIdx = splits.length + 1;
    const next: DownstreamSplit = {
      id: `sp-custom-${Date.now()}`,
      invoiceNo: `INV-RTM-${100 + nextIdx}`,
      buyerName: `New EU Buyer ${nextIdx}`,
      destinationCountry: 'DE',
      procedure: 'intra_eu_sale',
      role: 'downstream_operator_trader',
      companySize: master.companySize,
      allocatedKg: Math.max(1000, Math.min(10000, Math.round(report.remainingKg > 0 ? report.remainingKg : 5000))),
      shipmentDate: new Date().toISOString().slice(0, 10),
    };
    setSplits((prev) => [...prev, next]);
    setSelectedSplitId(next.id);
  };

  const handleReverseSplit = (split: DownstreamSplit) => {
    const rev: DownstreamSplit = {
      ...split,
      id: `rev-${Date.now()}`,
      invoiceNo: `REV-${split.invoiceNo}`,
      reversesSplitId: split.id,
    };
    setSplits((prev) => [...prev, rev]);
    if (selectedSplitId === split.id) setSelectedSplitId(null);
  };

  const handleUpdateSplit = (id: string, patch: Partial<DownstreamSplit>) => {
    setSplits((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleDownloadBrokerCsv = () => {
    const csv = buildBrokerCsv(report);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eudr-broker-sheet-${master.lotCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMasterPdf = async () => {
    setExporting(true);
    try {
      await downloadMasterLedgerPdf(report);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadJsonArchive = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      ruleVersion: CURRENT_RULE_VERSION,
      master: { ...master, verificationNumber: maskVerificationCode(master.verificationNumber) },
      summary: {
        declaredKg: report.declaredKg,
        allocatedKg: report.allocatedKg,
        remainingKg: report.remainingKg,
        massBalanceValid: report.massBalanceValid,
      },
      splits: report.evaluatedSplits.map((ev) => ({
        invoiceNo: ev.split.invoiceNo,
        buyerName: ev.split.buyerName,
        destinationCountry: ev.split.destinationCountry,
        procedure: ev.split.procedure,
        allocatedKg: ev.split.allocatedKg,
        netOutputKg: ev.netOutputKg,
        taricCode: ev.decision.code,
        ruleId: ev.decision.ruleId,
        status: ev.status,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eudr-5yr-archive-${master.lotCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAutoReconcileExcess = () => {
    if (!report.ghostTonnageDetected || splits.length === 0) return;
    const last = report.evaluatedSplits[report.evaluatedSplits.length - 1];
    if (!last) return;
    const capped = Math.max(0, last.split.allocatedKg - report.overAllocatedKg);
    handleUpdateSplit(last.split.id, { allocatedKg: Math.round(capped * 1000) / 1000 });
  };

  const handleCopyBrokerEmail = async () => {
    const lines = [
      `Subject: EUDR Customs Instruction — Lot ${master.lotCode} (${master.hsCode})`,
      '',
      'Dear Customs Broker,',
      '',
      `Please find below the EUDR TARIC document codes and allocation summary for ${report.evaluatedSplits.length} shipment(s) under rule version ${CURRENT_RULE_VERSION}:`,
      '',
      ...report.evaluatedSplits.map(
        (ev) =>
          `• ${ev.split.invoiceNo} | ${ev.split.destinationCountry} | ${ev.split.allocatedKg.toLocaleString()} kg | Code: ${ev.decision.code} | Ref: ${
            ev.decision.referenceRequired === 'NONE'
              ? 'NONE'
              : ev.decision.referenceRequired === 'CONVENTIONAL_99EU'
                ? '99EU9999999999'
                : ev.split.upstreamRefOverride || master.referenceNumber
          }`
      ),
      '',
      'Please verify each code against live EU TARIC measures before lodging.',
      'Generated with NatureXpress Re-Export Desk (https://eudr.naturexpress.in/re-export)',
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      setCsvError('Could not copy broker email template.');
    }
  };

  const handleSaveToSupabase = async () => {
    setCloudSaving(true);
    setCloudMessage(null);
    setCsvError(null);
    try {
      const lotRes = await fetch('/api/re-export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_lot',
          lot: {
            lotCode: `${master.lotCode}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
            commodity: master.commodity,
            hsCode: master.hsCode,
            originCountry: master.originCountry,
            supplierName: master.supplierName,
            referenceNumber: master.referenceNumber,
            verificationNumber: master.verificationNumber,
            declaredKg: master.declaredKg,
            role: master.role,
            companySize: master.companySize,
            entryPort: master.entryPort,
            receivedDate: master.receivedDate,
          },
        }),
      });
      const lotJson = (await lotRes.json()) as { error?: string; lot?: { id: string; lot_code: string } };
      if (!lotRes.ok || !lotJson.lot) {
        setCsvError(lotJson.error || 'Could not save lot to Supabase.');
        return;
      }
      let savedCount = 0;
      for (const ev of report.evaluatedSplits) {
        const spRes = await fetch('/api/re-export', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'allocate_split',
            split: {
              sourceLotId: lotJson.lot.id,
              invoiceNo: ev.split.invoiceNo,
              buyerName: ev.split.buyerName,
              buyerEori: ev.split.buyerEori,
              destinationCountry: ev.split.destinationCountry,
              procedure: ev.split.procedure,
              role: ev.split.role,
              companySize: ev.split.companySize,
              hsCode: master.hsCode,
              allocatedKg: ev.split.allocatedKg,
              conversionFactor: ev.split.conversionFactor ?? 1,
              shipmentDate: ev.split.shipmentDate,
            },
          }),
        });
        if (spRes.ok) savedCount++;
      }
      setCloudMessage(`Saved lot ${lotJson.lot.lot_code} + ${savedCount}/${report.evaluatedSplits.length} atomic split(s) to EU cloud ledger.`);
    } catch {
      setCsvError('Network error saving ledger to Supabase.');
    } finally {
      setCloudSaving(false);
    }
  };

  const kpiIntraEuKg = report.evaluatedSplits
    .filter((e) => e.split.procedure === 'intra_eu_sale')
    .reduce((s, e) => s + e.split.allocatedKg, 0);
  const kpiExportKg = report.evaluatedSplits
    .filter((e) => e.split.procedure === 'export_outside_eu')
    .reduce((s, e) => s + e.split.allocatedKg, 0);
  const kpiWarehouseKg = report.evaluatedSplits
    .filter((e) => e.split.procedure === 'customs_warehouse_transit')
    .reduce((s, e) => s + e.split.allocatedKg, 0);
  const kpiBlocked = report.evaluatedSplits.filter((e) => e.status === 'blocked').length;

  const filteredTableSplits = useMemo(() => {
    const q = splitQuery.trim().toLowerCase();
    return report.evaluatedSplits.filter((ev) => {
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ev.split.invoiceNo.toLowerCase().includes(q) ||
        ev.split.buyerName.toLowerCase().includes(q) ||
        ev.split.destinationCountry.toLowerCase().includes(q) ||
        ev.decision.code.toLowerCase().includes(q)
      );
    });
  }, [report.evaluatedSplits, splitQuery, statusFilter]);

  const selectedEvaluated = useMemo(
    () => report.evaluatedSplits.find((e) => e.split.id === selectedSplitId) ?? null,
    [report.evaluatedSplits, selectedSplitId]
  );

  // SVG Chain X-Ray coordinates
  const visibleGraphSplits = report.evaluatedSplits.slice(0, 12);
  const svgHeight = Math.max(260, visibleGraphSplits.length * 34 + 30);

  return (
    <div className="space-y-6">
      {/* Top Mode Bar + Locale Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#e9e8e2] border border-[#d4d3cb] w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
              activeTab === 'ledger' ? 'bg-[#0d1411] text-white shadow-sm' : 'text-slate-700 hover:text-[#0d1411]'
            }`}
          >
            <GitBranch className="w-4 h-4" />
            {t.ledgerTab}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('router')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
              activeTab === 'router' ? 'bg-[#0d1411] text-white shadow-sm' : 'text-slate-700 hover:text-[#0d1411]'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            {t.routerTab}
          </button>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <span className="text-[11px] font-mono text-slate-500">
            Rules: {CURRENT_RULE_VERSION}
          </span>
          <div className="inline-flex rounded-lg border border-[#d4d3cb] bg-white overflow-hidden text-[11px] font-bold">
            {(['en', 'nl', 'fr'] as const).map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => setLocale(lng)}
                className={`px-2.5 py-1.5 uppercase transition ${
                  locale === lng ? 'bg-[#0f4c3a] text-white' : 'text-slate-600 hover:bg-[#f2f1ec]'
                }`}
              >
                {lng}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── MODE 1: 30-SECOND CUSTOMS-CODE ROUTER ─────────────────────────── */}
      {activeTab === 'router' && (
        <div className="bg-white border border-[#e5e4de] rounded-3xl p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-7">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <h2 className="text-xl font-extrabold font-display text-[#0d1411]">
                Which EUDR Customs Code Applies to This Shipment?
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Answer per lot — one trader can be an Operator on Lot A (`C716`) and Downstream on Lot B (`Y188`/`Y196`). Never guesses when facts are missing.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  1. Is the HS/CN code covered by EUDR Annex I?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Yes', val: true },
                    { label: 'No', val: false },
                    { label: 'Unsure', val: null },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setIsAnnexI(opt.val)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                        isAnnexI === opt.val
                          ? 'bg-[#0d1411] text-white border-[#0d1411]'
                          : 'bg-[#fafaf8] text-slate-700 border-[#d4d3cb] hover:border-[#84b39c]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  2. Customs procedure for this shipment
                </label>
                <select
                  value={procedure}
                  onChange={(e) => setProcedure(e.target.value as CustomsProcedure)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
                >
                  <option value="export_outside_eu">Export / Re-export outside EU (e.g., NL → UK / CH)</option>
                  <option value="intra_eu_sale">Intra-EU sale / movement (e.g., NL → DE / BE)</option>
                  <option value="release_free_circulation">Release for free circulation (Import into EU)</option>
                  <option value="re_import_eu">Re-import back into EU</option>
                  <option value="customs_warehouse_transit">Bonded customs warehouse / transit (not released)</option>
                  <option value="unknown">Unsure / Not confirmed yet</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  3. Your role on THIS specific lot
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as SupplyChainRole)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/30"
                >
                  <option value="downstream_operator_trader">Downstream Operator / Trader (goods already covered by upstream DDS)</option>
                  <option value="first_operator">First Operator (placing on EU market for the first time)</option>
                  <option value="primary_micro_small_eu">Micro/Small Primary Operator (simplified declaration)</option>
                  <option value="transition_period_stock">Transition-period stock (pre-application placement)</option>
                  <option value="unknown">Unsure / Not confirmed yet</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  4. Your legal entity size tier
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Medium / Large', val: 'medium_large' as const },
                    { label: 'Micro / Small', val: 'micro_small' as const },
                    { label: 'Unsure', val: 'unknown' as const },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setCompanySize(opt.val)}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold transition ${
                        companySize === opt.val
                          ? 'bg-[#0d1411] text-white border-[#0d1411]'
                          : 'bg-[#fafaf8] text-slate-700 border-[#d4d3cb] hover:border-[#84b39c]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between">
            <div
              className={`rounded-3xl border p-6 space-y-4 ${
                decision.code === 'CANNOT_DECIDE'
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-[#fafaf8] border-[#d4d3cb] text-[#0d1411]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Deterministic Output · {decision.ruleId}
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Effective {decision.effectiveDate}
                </span>
              </div>

              <div className="flex items-baseline gap-3 flex-wrap">
                <span
                  className={`text-4xl font-extrabold font-mono tracking-tight ${
                    decision.code === 'CANNOT_DECIDE' ? 'text-amber-700' : 'text-[#0f4c3a]'
                  }`}
                >
                  {decision.code}
                </span>
                {decision.conventionalRef && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#0d1411] text-white text-xs font-mono font-bold">
                    Ref: {decision.conventionalRef}
                  </span>
                )}
              </div>

              <h3 className="text-base font-bold">{decision.title}</h3>

              {decision.missingQuestion && (
                <div className="p-3.5 rounded-xl bg-white border border-amber-300 text-sm font-semibold text-amber-900">
                  Next Question: {decision.missingQuestion}
                </div>
              )}

              <p className="text-sm text-slate-700 leading-relaxed">{decision.explanation}</p>

              <div className="pt-3 border-t border-[#e5e4de] space-y-1.5 text-xs text-slate-600">
                <p>
                  <strong>5-Year Record-Keeping:</strong> {decision.recordKeepingNote}
                </p>
                <p>
                  <strong>Reference on Declaration:</strong>{' '}
                  <span className="font-mono font-semibold text-[#0d1411]">{decision.referenceRequired}</span>
                </p>
                <p>
                  <strong>Source:</strong>{' '}
                  <a
                    href={decision.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0f4c3a] font-semibold underline"
                  >
                    {decision.sourceLabel}
                  </a>
                </p>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
              {decision.verificationCaveat}
            </p>
          </div>
        </div>
      )}

      {/* ── MODE 2: LOT ALLOCATION LEDGER & CHAIN X-RAY ───────────────────── */}
      {activeTab === 'ledger' && (
        <div className="space-y-5">
          {/* Master Lot Card + Live Drawdown Meter */}
          <div className="bg-white border border-[#e5e4de] rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e5e4de]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#0f4c3a]" /> Load Demo:
                </span>
                <button
                  type="button"
                  onClick={() => handleLoadDemo(true)}
                  className="px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-800 transition"
                >
                  {t.demoBroken}
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadDemo(false)}
                  className="px-3 py-1.5 rounded-full border border-[#b3d1c2] bg-[#eaf2ee] hover:bg-[#d6e7de] text-xs font-semibold text-[#0f4c3a] transition"
                >
                  {t.demoClean}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isWorkspace && (
                  <button
                    type="button"
                    onClick={handleSaveToSupabase}
                    disabled={cloudSaving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white text-xs font-semibold transition disabled:opacity-60"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    {cloudSaving ? 'Saving…' : 'Save to Cloud'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] hover:bg-[#f2f1ec] text-xs font-semibold text-[#0d1411] transition"
                >
                  <Upload className="w-3.5 h-3.5" /> {t.importCsv}
                </button>
                <button
                  type="button"
                  onClick={handleCopyBrokerEmail}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#d4d3cb] bg-white hover:bg-[#fafaf8] text-xs font-semibold text-[#0d1411] transition"
                >
                  <Mail className="w-3.5 h-3.5" /> {copiedEmail ? 'Email Copied!' : 'Broker Email'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJsonArchive}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#d4d3cb] bg-white hover:bg-[#fafaf8] text-xs font-semibold text-[#0d1411] transition"
                >
                  <Download className="w-3.5 h-3.5" /> JSON
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBrokerCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#d4d3cb] bg-white hover:bg-[#fafaf8] text-xs font-semibold text-[#0d1411] transition"
                >
                  <Download className="w-3.5 h-3.5" /> {t.brokerCsv}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMasterPdf}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0d1411] hover:bg-slate-800 text-white text-xs font-semibold transition"
                >
                  <FileText className="w-3.5 h-3.5" /> {exporting ? 'Building…' : t.auditPdf}
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={(e) => {
                  handleCsvUpload(e.target.files?.[0] || null);
                  e.target.value = '';
                }}
              />
            </div>

            {csvError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {csvError}
              </div>
            )}

            {/* Master Inbound Lot Editable Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <label className="block">
                <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">Lot Code</span>
                <input
                  value={master.lotCode}
                  onChange={(e) => setMaster({ ...master, lotCode: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] font-mono font-bold text-[#0d1411]"
                />
              </label>
              <label className="block">
                <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">Upstream DDS Ref #</span>
                <input
                  value={master.referenceNumber}
                  onChange={(e) => setMaster({ ...master, referenceNumber: e.target.value.toUpperCase() })}
                  className={`mt-1 w-full px-3 py-2 rounded-xl border font-mono font-bold ${
                    report.masterRefValidation.validFormat
                      ? 'border-[#b3d1c2] bg-[#eaf2ee]/40 text-[#0f4c3a]'
                      : 'border-rose-300 bg-rose-50 text-rose-700'
                  }`}
                />
              </label>
              <label className="block">
                <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">Declared Mass (kg)</span>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={master.declaredKg}
                  onChange={(e) => setMaster({ ...master, declaredKg: Number(e.target.value) || 0 })}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] font-mono font-bold tabular-nums text-[#0d1411]"
                />
              </label>
              <label className="block">
                <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">Commodity / HS</span>
                <input
                  value={`${master.commodity} (${master.hsCode})`}
                  onChange={(e) => setMaster({ ...master, commodity: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#d4d3cb] bg-[#fafaf8] font-semibold text-[#0d1411]"
                />
              </label>
              <div className="block">
                <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">Verification Token (Masked)</span>
                <div className="mt-1 px-3 py-2 rounded-xl border border-[#e5e4de] bg-[#f2f1ec] font-mono text-slate-600 flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-[#0f4c3a]" />
                  {maskVerificationCode(master.verificationNumber)}
                </div>
              </div>
            </div>

            {/* Live Mass-Balance Drawdown Bar */}
            <div className="rounded-2xl border border-[#e5e4de] bg-[#fafaf8] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-4 tabular-nums">
                  <span>
                    <span className="text-slate-500">{t.declared}:</span>{' '}
                    <strong className="font-mono text-[#0d1411]">{report.declaredKg.toLocaleString()} kg</strong>
                  </span>
                  <span>
                    <span className="text-slate-500">{t.allocated}:</span>{' '}
                    <strong className={`font-mono ${report.ghostTonnageDetected ? 'text-rose-700' : 'text-[#0f4c3a]'}`}>
                      {report.allocatedKg.toLocaleString()} kg ({report.utilizationPct}%)
                    </strong>
                  </span>
                  <span>
                    <span className="text-slate-500">{t.remaining}:</span>{' '}
                    <strong className={`font-mono ${report.remainingKg < 0 ? 'text-rose-700' : 'text-[#0d1411]'}`}>
                      {report.remainingKg.toLocaleString()} kg
                    </strong>
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    report.ghostTonnageDetected
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-[#eaf2ee] text-[#0f4c3a]'
                  }`}
                >
                  {report.ghostTonnageDetected ? (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5" /> {t.ghostAlert} (+{report.overAllocatedKg.toLocaleString()} kg)
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mass Balance Reconciled
                    </>
                  )}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#e5e4de] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    report.ghostTonnageDetected ? 'bg-rose-600' : 'bg-[#0f4c3a]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, report.utilizationPct))}%` }}
                />
              </div>
            </div>

            {cloudMessage && (
              <div className="p-3 rounded-xl bg-[#eaf2ee] border border-[#b3d1c2] text-[#0f4c3a] text-xs font-semibold">
                {cloudMessage}
              </div>
            )}

            {/* Live KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#e5e4de] bg-[#fafaf8] p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Intra-EU (DE/BE/IT/FR)</span>
                <div className="text-base font-extrabold font-mono text-[#0d1411] mt-0.5 tabular-nums">
                  {(kpiIntraEuKg / 1000).toFixed(1)} t
                </div>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Non-EU Export (Y188/Y196)</span>
                <div className="text-base font-extrabold font-mono text-blue-900 mt-0.5 tabular-nums">
                  {(kpiExportKg / 1000).toFixed(1)} t
                </div>
              </div>
              <div className="rounded-xl border border-[#e5e4de] bg-[#fafaf8] p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Bonded Warehouse</span>
                <div className="text-base font-extrabold font-mono text-[#0d1411] mt-0.5 tabular-nums">
                  {(kpiWarehouseKg / 1000).toFixed(1)} t
                </div>
              </div>
              <div className={`rounded-xl border p-3 ${kpiBlocked > 0 ? 'border-rose-200 bg-rose-50' : 'border-[#b3d1c2] bg-[#eaf2ee]/70'}`}>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${kpiBlocked > 0 ? 'text-rose-700' : 'text-[#0f4c3a]'}`}>
                  Blocked Splits
                </span>
                <div className={`text-base font-extrabold font-mono mt-0.5 tabular-nums ${kpiBlocked > 0 ? 'text-rose-800' : 'text-[#0f4c3a]'}`}>
                  {kpiBlocked} / {report.evaluatedSplits.length}
                </div>
              </div>
            </div>

            {report.hardBlockers.length > 0 && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-800">
                    <XCircle className="w-4 h-4" /> Hard Blockers
                  </p>
                  {report.ghostTonnageDetected && (
                    <button
                      type="button"
                      onClick={handleAutoReconcileExcess}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-bold hover:bg-rose-800 transition"
                    >
                      <Wand2 className="w-3 h-3" /> Auto-Cap Excess (-{report.overAllocatedKg.toLocaleString()} kg)
                    </button>
                  )}
                </div>
                {report.hardBlockers.map((b) => (
                  <p key={b} className="text-xs text-rose-900 font-medium">
                    • {b}
                  </p>
                ))}
              </div>
            )}

            {report.warnings.length > 0 && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>{report.warnings.join(' ')}</div>
              </div>
            )}
          </div>

          {/* Interactive SVG Chain X-Ray + Splits Table */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Chain X-Ray Graph */}
            <div className="xl:col-span-4 bg-white border border-[#e5e4de] rounded-3xl p-5 overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold font-display text-[#0d1411]">
                  Chain X-Ray (Zero-Leak View)
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {report.evaluatedSplits.length} splits
                </span>
              </div>
              <svg viewBox={`0 0 360 ${svgHeight}`} className="w-full h-auto" role="img" aria-label="Lot allocation provenance graph">
                {/* Master node */}
                <rect x="6" y={svgHeight / 2 - 32} width="112" height="64" rx="10" fill="#0d1411" />
                <text x="16" y={svgHeight / 2 - 12} fill="#84b39c" fontSize="8" fontWeight="700">
                  MASTER LOT
                </text>
                <text x="16" y={svgHeight / 2 + 4} fill="#ffffff" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  {master.lotCode.slice(0, 14)}
                </text>
                <text x="16" y={svgHeight / 2 + 20} fill="#d6e7de" fontSize="8.5" fontFamily="monospace">
                  {(report.declaredKg / 1000).toFixed(1)} t
                </text>

                {/* Split edges & nodes */}
                {visibleGraphSplits.map((ev, idx) => {
                  const y = 24 + idx * 34;
                  const stroke =
                    ev.status === 'blocked'
                      ? '#e11d48'
                      : ev.decision.code === 'Y188' || ev.decision.code === 'Y196'
                        ? '#1d4ed8'
                        : '#0f4c3a';
                  const isSelected = selectedSplitId === ev.split.id;
                  return (
                    <g
                      key={ev.split.id}
                      onClick={() => setSelectedSplitId(ev.split.id)}
                      className="cursor-pointer"
                    >
                      <path
                        d={`M 118 ${svgHeight / 2} C 165 ${svgHeight / 2}, 160 ${y}, 198 ${y}`}
                        fill="none"
                        stroke={stroke}
                        strokeOpacity={isSelected ? 1 : 0.45}
                        strokeWidth={isSelected ? 2.5 : 1.4}
                      />
                      <rect
                        x="198"
                        y={y - 12}
                        width="156"
                        height="24"
                        rx="6"
                        fill={isSelected ? '#eaf2ee' : '#fafaf8'}
                        stroke={isSelected ? '#0f4c3a' : '#d4d3cb'}
                        strokeWidth={isSelected ? 1.5 : 1}
                      />
                      <text x="206" y={y + 3} fill="#0d1411" fontSize="8" fontFamily="monospace" fontWeight="700">
                        {ev.split.destinationCountry} · {ev.decision.code.slice(0, 8)}
                      </text>
                      <text x="346" y={y + 3} textAnchor="end" fill="#475569" fontSize="8" fontFamily="monospace">
                        {(ev.split.allocatedKg / 1000).toFixed(1)}t
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Trading-Desk Allocations Table */}
            <div className="xl:col-span-8 bg-white border border-[#e5e4de] rounded-3xl p-5 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-extrabold font-display text-[#0d1411]">
                  Downstream Splits &amp; Re-Exports (Append-Only Ledger)
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={splitQuery}
                      onChange={(e) => setSplitQuery(e.target.value)}
                      placeholder="Filter invoice/buyer/code…"
                      className="pl-7 pr-2.5 py-1 rounded-lg border border-[#d4d3cb] bg-[#fafaf8] text-[11px] w-44 focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/25"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'all' | 'ok' | 'warning' | 'blocked')}
                    className="px-2 py-1 rounded-lg border border-[#d4d3cb] bg-[#fafaf8] text-[11px] font-semibold"
                  >
                    <option value="all">All</option>
                    <option value="ok">OK</option>
                    <option value="warning">Warning</option>
                    <option value="blocked">Blocked</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSplit}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0f4c3a] text-white text-xs font-semibold hover:bg-[#0b3b2d] transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Split
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#e5e4de] text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-2 pr-2">Invoice</th>
                      <th className="py-2 px-2">Buyer / Dest</th>
                      <th className="py-2 px-2">Procedure</th>
                      <th className="py-2 px-2 text-right">Qty (kg)</th>
                      <th className="py-2 px-2 text-right">Yield</th>
                      <th className="py-2 px-2">TARIC Code</th>
                      <th className="py-2 pl-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2f1ec]">
                    {filteredTableSplits.map((ev) => {
                      const isSel = selectedSplitId === ev.split.id;
                      const codeTone =
                        ev.status === 'blocked'
                          ? 'bg-rose-100 text-rose-800 border-rose-200'
                          : ev.decision.code === 'Y188' || ev.decision.code === 'Y196'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-[#eaf2ee] text-[#0f4c3a] border-[#b3d1c2]';
                      return (
                        <tr
                          key={ev.split.id}
                          onClick={() => setSelectedSplitId(ev.split.id)}
                          className={`cursor-pointer transition ${
                            isSel ? 'bg-[#eaf2ee]/50' : 'hover:bg-[#fafaf8]'
                          }`}
                        >
                          <td className="py-2.5 pr-2 font-mono font-bold text-[#0d1411] whitespace-nowrap">
                            {ev.split.invoiceNo}
                          </td>
                          <td className="py-2.5 px-2 min-w-[140px]">
                            <div className="font-semibold text-[#0d1411] truncate max-w-[170px]">
                              {ev.split.buyerName}
                            </div>
                            <span className="text-[10px] font-mono text-slate-500">
                              {ev.split.destinationCountry} · {ev.shareOfMasterPct.toFixed(1)}%
                            </span>
                          </td>
                          <td className="py-2.5 px-2">
                            <select
                              value={ev.split.procedure}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                handleUpdateSplit(ev.split.id, {
                                  procedure: e.target.value as CustomsProcedure,
                                })
                              }
                              className="px-2 py-1 rounded-lg border border-[#d4d3cb] bg-white text-[11px] font-medium"
                            >
                              <option value="intra_eu_sale">Intra-EU</option>
                              <option value="export_outside_eu">Re-Export</option>
                              <option value="re_import_eu">Re-Import</option>
                              <option value="customs_warehouse_transit">Warehouse</option>
                            </select>
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <input
                              type="number"
                              min={0}
                              step={100}
                              value={ev.split.allocatedKg}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                handleUpdateSplit(ev.split.id, {
                                  allocatedKg: Number(e.target.value) || 0,
                                })
                              }
                              className="w-24 px-2 py-1 rounded-lg border border-[#d4d3cb] bg-white text-right font-mono font-semibold tabular-nums"
                            />
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <input
                              type="number"
                              min={0.05}
                              max={1}
                              step={0.05}
                              value={ev.split.conversionFactor ?? 1}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                handleUpdateSplit(ev.split.id, {
                                  conversionFactor: Math.min(1, Math.max(0.05, Number(e.target.value) || 1)),
                                })
                              }
                              title="Conversion yield factor (1.00 = unchanged, 0.80 = green→roasted)"
                              className="w-14 px-1.5 py-1 rounded-lg border border-[#d4d3cb] bg-white text-right font-mono text-[11px]"
                            />
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <span className={`inline-block px-2 py-0.5 rounded-full border font-mono text-[10px] font-bold ${codeTone}`}>
                              {ev.decision.code}
                            </span>
                            {ev.issues.length > 0 && (
                              <p className="text-[10px] text-rose-700 mt-0.5 max-w-[160px] truncate" title={ev.issues.join(' ')}>
                                {ev.issues[0]}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  downloadSingleSplitHandoffPdf(report, ev);
                                }}
                                title="Download zero-leak buyer/broker PDF"
                                className="px-2 py-1 rounded-lg border border-[#d4d3cb] bg-white hover:bg-[#eaf2ee] text-[10px] font-bold text-[#0f4c3a]"
                              >
                                PDF
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReverseSplit(ev.split);
                                }}
                                title="Reverse entry (append-only ledger)"
                                className="p-1 text-slate-400 hover:text-rose-600"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Selected Split Rationale Inspector */}
              {selectedEvaluated && (
                <div className="mt-4 rounded-2xl border border-[#e5e4de] bg-[#fafaf8] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0d1411]">{selectedEvaluated.split.invoiceNo}</span>
                      <span className="font-mono font-bold text-[#0f4c3a]">{selectedEvaluated.decision.ruleId} · {selectedEvaluated.decision.code}</span>
                      <span className="text-[10px] font-mono text-slate-500">v{selectedEvaluated.decision.ruleVersion}</span>
                      <span className="text-[10px] text-slate-500">Net out: {selectedEvaluated.netOutputKg.toLocaleString()} kg</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{selectedEvaluated.decision.explanation}</p>
                    <p className="text-slate-500"><strong>5-Yr Note:</strong> {selectedEvaluated.decision.recordKeepingNote}</p>
                  </div>
                  <a
                    href={selectedEvaluated.decision.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0f4c3a] font-bold underline shrink-0"
                  >
                    Official EC Source →
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!isWorkspace && (
        <div className="rounded-3xl bg-[#0d1411] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#84b39c] mb-1.5">
              For Rotterdam, Amsterdam &amp; Antwerp Traders
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight">
              Need 5-year EU cloud archive, team locks &amp; broker multi-client ledgers?
            </h3>
            <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
              Save unlimited master lots with PostgreSQL row-level locking, encrypted verification tokens, reversing entries, and rule-change alerts across your entire trading desk.
            </p>
          </div>
          <Link
            href="/signup?from=reexport"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0d1411] font-bold text-sm hover:bg-[#eaf2ee] transition shrink-0"
          >
            Start Re-Export Desk <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
