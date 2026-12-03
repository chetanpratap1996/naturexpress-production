'use client';

import React, { useEffect, useState } from 'react';
import {
  Pulse,
  CheckCircle,
  Warning,
  Play,
  Broadcast,
  ShieldCheck,
  Database,
} from '@phosphor-icons/react';
import { supabase } from '@/lib/supabase';

interface ShipmentOption {
  id: string;
  shipment_name: string;
  product_type: string;
  compliance_score: number | null;
}

interface CanonicalPlotRow {
  canonical_token: string;
  harvest_season: string;
  commodity: string;
  area_ha: number;
  seasonal_capacity_kg: number;
  claimed_kg: number;
  status: string;
}

interface PipelineResult {
  outcome: string;
  complianceScore: number;
  healedPlotsCount: number;
  reverifiedPlotsCount: number;
  referenceNumber?: string;
  passportUrl?: string;
  auditSealHash?: string;
  stages: Array<{ stage: string; status: string; detail: string }>;
  remediationTasks: Array<{ farmerId: string; farmerName: string; action: string }>;
}

interface WatchtowerResult {
  scannedPlots: number;
  quarantinedPlots: number;
  sweptAt: string;
  alerts: Array<{
    farmerId: string;
    farmerName: string;
    alertType: string;
    detail: string;
  }>;
}

export default function AutonomousControlPage() {
  const [shipments, setShipments] = useState<ShipmentOption[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [autoTraces, setAutoTraces] = useState(false);
  const [runningPipeline, setRunningPipeline] = useState(false);
  const [pipelineRes, setPipelineRes] = useState<PipelineResult | null>(null);

  const [sweeping, setSweeping] = useState(false);
  const [watchtowerRes, setWatchtowerRes] = useState<WatchtowerResult | null>(null);

  const [canonicalPlots, setCanonicalPlots] = useState<CanonicalPlotRow[]>([]);
  const [compilerTarget, setCompilerTarget] = useState<'eu_dpp_jsonld' | 'cbam_scope3_carbon' | 'csddd_human_rights'>('eu_dpp_jsonld');
  const [compiledOutput, setCompiledOutput] = useState<string | null>(null);
  const [compiling, setCompiling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function getToken() {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  }

  async function loadData() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: ships }, token] = await Promise.all([
        supabase
          .from('shipments')
          .select('id, shipment_name, product_type, compliance_score')
          .eq('user_id', user.id)
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(25),
        getToken(),
      ]);

      if (ships && ships.length > 0) {
        setShipments(ships);
        setSelectedId(ships[0].id);
      }

      if (token) {
        const res = await fetch('/api/plots/canonical', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const json = await res.json();
          setCanonicalPlots(json.plots ?? []);
        }
      }
    } catch {
      // Ignore initial load errors
    }
  }

  async function handleRunPipeline() {
    if (!selectedId) return;
    setRunningPipeline(true);
    setErrorMsg(null);
    setPipelineRes(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/autonomous/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ shipmentId: selectedId, autoSubmitTraces: autoTraces }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Pipeline execution failed');
      setPipelineRes(json);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Execution failed');
    } finally {
      setRunningPipeline(false);
    }
  }

  async function handleWatchtowerSweep() {
    setSweeping(true);
    setErrorMsg(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/watchtower/sweep', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ staleHours: 0, limit: 30 }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Sweep failed');
      setWatchtowerRes(json);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sweep failed');
    } finally {
      setSweeping(false);
    }
  }

  async function handleCompileExport() {
    if (!selectedId) return;
    setCompiling(true);
    setErrorMsg(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/compiler/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ shipmentId: selectedId, target: compilerTarget }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Compilation failed');
      setCompiledOutput(JSON.stringify(json.compiled, null, 2));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Compilation failed');
    } finally {
      setCompiling(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Autonomous Compliance Engine
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
            <Pulse size={15} weight="duotone" className="text-emerald-600" />
            System Active
          </div>
        </div>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-4 py-3 rounded-lg">
            {errorMsg}
          </div>
        )}

        {/* Top Grid: Zero-Touch Pipeline & Orbital Watchtower */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Card 1: Zero-Touch Orchestrator */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck size={17} weight="duotone" className="text-indigo-600" />
                Zero-Touch Pipeline
              </div>
              <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Heal · Verify · Seal · File
              </span>
            </div>

            <div className="space-y-3">
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900"
              >
                {shipments.length === 0 ? (
                  <option value="">No shipments available</option>
                ) : (
                  shipments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shipment_name} ({s.product_type})
                    </option>
                  ))
                )}
              </select>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoTraces}
                  onChange={(e) => setAutoTraces(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Auto-submit to TRACES NT if 100% compliant
              </label>

              <button
                onClick={handleRunPipeline}
                disabled={runningPipeline || !selectedId}
                className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 px-4 rounded-lg transition-colors"
              >
                <Play size={16} weight="duotone" />
                {runningPipeline ? 'Executing...' : 'Run Pipeline'}
              </button>
            </div>

            {pipelineRes && (
              <div className="border-t border-slate-100 pt-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Outcome</span>
                  <span
                    className={`px-2 py-0.5 rounded font-medium ${
                      pipelineRes.outcome === 'remediation_required'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {pipelineRes.outcome} ({pipelineRes.complianceScore}%)
                  </span>
                </div>

                <div className="space-y-1.5">
                  {pipelineRes.stages.map((st) => (
                    <div
                      key={st.stage}
                      className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-md border border-slate-100"
                    >
                      <span className="font-medium text-slate-800">{st.stage}</span>
                      <span className="text-slate-600">{st.detail}</span>
                    </div>
                  ))}
                </div>

                {pipelineRes.remediationTasks.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {pipelineRes.remediationTasks.map((t) => (
                      <div key={t.farmerId} className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 p-2 rounded">
                        <Warning size={15} weight="duotone" className="mt-0.5 shrink-0" />
                        <span>
                          <strong>{t.farmerName}:</strong> {t.action}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {pipelineRes.passportUrl && (
                  <a
                    href={pipelineRes.passportUrl}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline pt-1"
                  >
                    <CheckCircle size={15} weight="duotone" />
                    Open Buyer Passport ({pipelineRes.referenceNumber})
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Card 2: 24/7 Orbital Watchtower */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Broadcast size={17} weight="duotone" className="text-emerald-600" />
                Orbital Watchtower
              </div>
              <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Sentinel-1 SAR · WDPA
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
                <span className="text-[11px] text-slate-500 block">Last Sweep Scanned</span>
                <span className="text-lg font-semibold text-slate-900">
                  {watchtowerRes ? watchtowerRes.scannedPlots : '—'}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
                <span className="text-[11px] text-slate-500 block">Auto-Quarantined</span>
                <span className="text-lg font-semibold text-slate-900">
                  {watchtowerRes ? watchtowerRes.quarantinedPlots : '—'}
                </span>
              </div>
            </div>

            <button
              onClick={handleWatchtowerSweep}
              disabled={sweeping}
              className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-medium py-2.5 px-4 rounded-lg transition-colors"
            >
              <Broadcast size={17} weight="duotone" className="text-emerald-600" />
              {sweeping ? 'Scanning Active Plots...' : 'Run Watchtower Sweep'}
            </button>

            {watchtowerRes && watchtowerRes.alerts.length > 0 && (
              <div className="border-t border-slate-100 pt-3 space-y-1.5">
                {watchtowerRes.alerts.map((a) => (
                  <div key={a.farmerId} className="text-xs bg-rose-50 border border-rose-200 text-rose-800 p-2 rounded">
                    <strong>{a.farmerName}</strong> ({a.alertType}): {a.detail}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Canonical Plot Registry Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Database size={17} weight="duotone" className="text-slate-600" />
              Canonical Plot Registry
            </div>
            <span className="text-xs text-slate-500">{canonicalPlots.length} registered</span>
          </div>

          {canonicalPlots.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              No canonical plot tokens claimed yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Plot Token</th>
                    <th className="px-5 py-2.5 font-medium">Commodity</th>
                    <th className="px-5 py-2.5 font-medium">Season</th>
                    <th className="px-5 py-2.5 font-medium">Area (ha)</th>
                    <th className="px-5 py-2.5 font-medium">Claimed / Cap (kg)</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {canonicalPlots.map((row) => (
                    <tr key={`${row.canonical_token}-${row.harvest_season}`} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-mono font-medium text-slate-900">{row.canonical_token}</td>
                      <td className="px-5 py-3 text-slate-700">{row.commodity}</td>
                      <td className="px-5 py-3 text-slate-700">{row.harvest_season}</td>
                      <td className="px-5 py-3 text-slate-700">{Number(row.area_ha).toFixed(2)}</td>
                      <td className="px-5 py-3 text-slate-700">
                        {Number(row.claimed_kg).toLocaleString()} / {Number(row.seasonal_capacity_kg).toLocaleString()}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2 py-0.5 rounded font-medium ${
                            row.status === 'quarantined'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {/* Multi-Regulation Compiler */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold text-slate-900">
              Regulatory Compiler
            </div>
            <div className="flex items-center gap-2">
              <select
                value={compilerTarget}
                onChange={(e) => setCompilerTarget(e.target.value as typeof compilerTarget)}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800"
              >
                <option value="eu_dpp_jsonld">EU Digital Product Passport (JSON-LD)</option>
                <option value="cbam_scope3_carbon">CBAM / Scope 3 Carbon Ledger</option>
                <option value="csddd_human_rights">EU CSDDD Provenance</option>
              </select>
              <button
                onClick={handleCompileExport}
                disabled={compiling || !selectedId}
                className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium px-3 py-1.5 rounded-lg"
              >
                {compiling ? 'Compiling...' : 'Compile'}
              </button>
            </div>
          </div>
          {compiledOutput && (
            <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] font-mono text-slate-800 overflow-x-auto max-h-60">
              {compiledOutput}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
