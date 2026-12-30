'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { INDIA_COMMODITY_CONVERSIONS } from '@/lib/eudrVerificationEngine';
import WhatsAppPresetButton from '@/components/WhatsAppPresetButton';
import { toast } from 'sonner';
import PartnersTabBar from '@/components/PartnersTabBar';
import {
  Plus,
  UsersThree,
  Warehouse,
  Scales,
  LockKey,
  CheckCircle,
  Warning,
  CircleNotch,
  ArrowsClockwise,
} from '@phosphor-icons/react';

interface AggregatorFarmer {
  id: string;
  masked_code: string;
  farmer_name: string;
  phone_private: string | null;
  cultivator_type: string;
  landowner_name: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  land_area_hectares: number;
  satellite_status: string;
}

interface CleanSilo {
  id: string;
  silo_name: string;
  commodity: string;
  processing_stage: string;
  conversion_factor: number;
  total_raw_kg: number;
  total_converted_kg: number;
  allocated_kg: number;
  status: 'open' | 'sealed' | 'contaminated_locked';
  silo_intakes?: { id: string; aggregator_farmer_id: string; raw_weight_kg: number; converted_weight_kg: number; intake_date: string }[];
}

interface Aggregator {
  id: string;
  name: string;
  role: string;
  district: string | null;
  state: string | null;
  blind_id_mode: boolean;
  aggregator_farmers: AggregatorFarmer[];
  clean_silos: CleanSilo[];
}

export default function AggregatorsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useApp();
  const [aggregators, setAggregators] = useState<Aggregator[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrationNote, setMigrationNote] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [newAgg, setNewAgg] = useState({ name: '', role: 'mandi_aggregator', district: '', state: 'Karnataka', blindIdMode: true });
  const [selectedAggId, setSelectedAggId] = useState<string>('');
  const [newFarmer, setNewFarmer] = useState({
    farmerName: '', phonePrivate: '', cultivatorType: 'owner', landownerName: '',
    village: '', district: '', state: 'Karnataka', lat: '12.4244', lng: '75.7382', areaHa: '2.0',
  });
  const [newSilo, setNewSilo] = useState({ siloName: '', presetId: 'coffee_cherry_green' });
  const [intake, setIntake] = useState({ siloId: '', aggregatorFarmerId: '', rawWeightKg: '', weighbridgeRef: '' });

  const loadData = useCallback(async (_userId: string) => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/aggregators', {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load aggregators');
      if (json.migrationRequired) setMigrationNote(json.warning || 'Run add_aggregators_and_silos.sql in Supabase.');
      setAggregators(json.aggregators ?? []);
      if (json.aggregators?.length && !selectedAggId) {
        setSelectedAggId(json.aggregators[0].id);
      }
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Failed to load aggregators');
    } finally {
      setLoading(false);
    }
  }, [selectedAggId]);

  useEffect(() => {
    if (!authLoading && !user) { router.push('/login'); return; }
    if (user?.id) loadData(user.id);
  }, [user, authLoading, router, loadData]);

  async function postAction(payload: Record<string, unknown>) {
    if (!user?.id) return;
    setBusy(true);
    setActionError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/aggregators', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Operation failed');
      if (payload.action === 'create_aggregator') {
        setNewAgg(p => ({ ...p, name: '', district: '' }));
        toast.success('Aggregator registered');
      } else {
        toast.success('Updated aggregator record');
      }
      await loadData(user.id);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Operation failed');
    } finally {
      setBusy(false);
    }
  }

  const activeAgg = aggregators.find((a) => a.id === selectedAggId) || aggregators[0] || null;

  return (
    <div className="min-h-screen bg-[#f7f7f4] pb-20 font-sans">
      <header className="bg-white border-b border-[#e5e4de] py-3.5 px-4 sm:px-6 md:sticky md:top-0 z-20">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#0f4c3a] p-2 rounded-xl text-white">
              <Warehouse size={22} weight="duotone" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">Aggregators &amp; Silos</h1>
              <p className="text-xs text-slate-500">
                Manage aggregators, segregated lots &amp; conversion factors
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => user?.id && loadData(user.id)}
              disabled={loading}
              title="Refresh aggregators"
              className="p-2 border border-[#e5e4de] bg-[#fafaf8] text-slate-600 rounded-xl hover:bg-slate-100 disabled:opacity-50"
            >
              <ArrowsClockwise size={14} weight="bold" className={loading ? 'animate-spin' : ''} />
            </button>
            <WhatsAppPresetButton
              compact
              preset="field_capture"
              label="WhatsApp Collector Link"
              context={{ companyName: user?.companyName }}
            />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 pt-4">
        <PartnersTabBar />
      </div>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {actionError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3 text-sm text-red-800">
            <div className="flex items-center gap-2.5">
              <Warning size={18} weight="duotone" className="shrink-0" />
              <span>{actionError}</span>
            </div>
            <button onClick={() => setActionError(null)} className="text-xs font-semibold text-red-700 hover:underline">
              Dismiss
            </button>
          </div>
        )}
        {migrationNote && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 flex items-center gap-2">
            <Warning size={17} weight="duotone" />
            <span>Database note: {migrationNote}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-[#f4f3ee] border border-[#e5e4de] rounded-xl p-3.5 text-[#37413b]">
            <span className="font-bold text-[#141815]">Two-lane EU segregation:</span> Keep satellite-verified EU-clean coffee/cocoa physically separated from unverified lots. Any unverified intake automatically locks the silo to prevent contamination.
          </div>
          <div className="bg-[#eaf2ee] border border-[#cce0d6] rounded-xl p-3.5 text-[#0f4c3a]">
            <span className="font-bold">Declaration-in-Excess pools:</span> Link all verified catchment plots contributing to a clean silo so your EU Buyer DDS declares every eligible plot without mass-balance mixing.
          </div>
        </div>

        {/* Register Middleman / Aggregator */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Plus size={16} weight="bold" className="text-[#0f4c3a]" /> Register Middleman / Curing Works / FPO
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input
              placeholder="Aggregator / Curing Works Name"
              value={newAgg.name}
              onChange={(e) => setNewAgg((p) => ({ ...p, name: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
            <select
              value={newAgg.role}
              onChange={(e) => setNewAgg((p) => ({ ...p, role: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="village_collector">Middleman 1: Village Collector</option>
              <option value="mandi_aggregator">Middleman 2: Mandi Aggregator</option>
              <option value="curing_works">Middleman 2: Curing Works / Mill</option>
              <option value="fpo">FPO / Cooperative</option>
            </select>
            <input
              placeholder="District (e.g. Kodagu)"
              value={newAgg.district}
              onChange={(e) => setNewAgg((p) => ({ ...p, district: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={newAgg.blindIdMode}
                onChange={(e) => setNewAgg((p) => ({ ...p, blindIdMode: e.target.checked }))}
              />
              <LockKey size={14} weight="duotone" className="text-emerald-600" /> Blind-ID Privacy
            </label>
              <button
              disabled={busy || !newAgg.name.trim()}
              onClick={() =>
                postAction({
                  action: 'create_aggregator',
                  userId: user?.id,
                  ...newAgg,
                })
              }
              className="px-4 py-2 bg-[#0f4c3a] text-white rounded-xl text-sm font-bold hover:bg-[#0b3b2d] disabled:opacity-50 transition-colors"
            >
              {busy ? 'Saving…' : 'Add Aggregator'}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500 text-sm flex items-center justify-center gap-2">
            <CircleNotch size={18} weight="bold" className="animate-spin text-[#0f4c3a]" /> Loading aggregators &amp; silos…
          </div>
        ) : aggregators.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">
            No aggregators registered yet. Add your first village collector, mandi aggregator, or curing works above.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Aggregator Selector */}
            <div className="flex gap-2 flex-wrap">
              {aggregators.map((agg) => (
                <button
                  key={agg.id}
                  onClick={() => setSelectedAggId(agg.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    activeAgg?.id === agg.id
                      ? 'bg-[#0f4c3a] text-white border-[#0f4c3a]'
                      : 'bg-white text-slate-700 border-[#e5e4de] hover:bg-slate-50'
                  }`}
                >
                  {agg.name} ({agg.aggregator_farmers?.length || 0} plots · {agg.clean_silos?.length || 0} silos)
                </button>
              ))}
            </div>

            {activeAgg && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: Catchment Pool (Map Once, Reuse Forever) */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <UsersThree size={17} weight="duotone" className="text-emerald-600" /> Verified Farmer Catchment Pool
                    </h3>
                    {activeAgg.blind_id_mode && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Blind-ID Active (Phone Masked)
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="Farmer / Cultivator Name"
                      value={newFarmer.farmerName}
                      onChange={(e) => setNewFarmer((p) => ({ ...p, farmerName: e.target.value }))}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                    <select
                      value={newFarmer.cultivatorType}
                      onChange={(e) => setNewFarmer((p) => ({ ...p, cultivatorType: e.target.value }))}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                    >
                      <option value="owner">Landowner</option>
                      <option value="leased">Leased / Tenant</option>
                      <option value="sharecropper">Sharecropper</option>
                      <option value="ancestral">Ancestral (Family RTC)</option>
                    </select>
                    <input
                      placeholder="Latitude (e.g. 12.4244)"
                      value={newFarmer.lat}
                      onChange={(e) => setNewFarmer((p) => ({ ...p, lat: e.target.value }))}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                    <input
                      placeholder="Longitude (e.g. 75.7382)"
                      value={newFarmer.lng}
                      onChange={(e) => setNewFarmer((p) => ({ ...p, lng: e.target.value }))}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                    />
                    <input
                      placeholder="Area (ha)"
                      value={newFarmer.areaHa}
                      onChange={(e) => setNewFarmer((p) => ({ ...p, areaHa: e.target.value }))}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                    <button
                      disabled={busy || !newFarmer.farmerName.trim()}
                      onClick={() =>
                        postAction({
                          action: 'add_farmer_to_pool',
                          aggregatorId: activeAgg.id,
                          ...newFarmer,
                        })
                      }
                      className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
                    >
                      + Map Farmer Once
                    </button>
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                    {(activeAgg.aggregator_farmers ?? []).map((f) => (
                      <div key={f.id} className="p-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-mono font-bold text-blue-700 mr-2">{f.masked_code}</span>
                          <span className="font-semibold text-slate-800">{f.farmer_name}</span>
                          <span className="text-slate-400 ml-2">({f.cultivator_type})</span>
                        </div>
                        <span className="text-slate-600 font-semibold">{Number(f.land_area_hectares).toFixed(2)} ha</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Clean EU Silos & 10-Second Intake */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Scales size={17} weight="duotone" className="text-blue-600" /> Clean EU Silos &amp; 10-Second Lot Intake
                  </h3>

                  {/* Create Silo */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      placeholder="Silo / Bay Name (e.g. EU Bay #1)"
                      value={newSilo.siloName}
                      onChange={(e) => setNewSilo((p) => ({ ...p, siloName: e.target.value }))}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                    <select
                      value={newSilo.presetId}
                      onChange={(e) => setNewSilo((p) => ({ ...p, presetId: e.target.value }))}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                    >
                      {INDIA_COMMODITY_CONVERSIONS.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                    <button
                      disabled={busy || !newSilo.siloName.trim()}
                      onClick={() => {
                        const preset = INDIA_COMMODITY_CONVERSIONS.find((c) => c.id === newSilo.presetId)!;
                        postAction({
                          action: 'create_silo',
                          aggregatorId: activeAgg.id,
                          siloName: newSilo.siloName,
                          commodity: preset.commodity,
                          processingStage: preset.stage,
                          conversionFactor: preset.factor,
                        });
                      }}
                      className="px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
                    >
                      + Open Clean Silo
                    </button>
                  </div>

                  {/* 10-second intake */}
                  {(activeAgg.clean_silos?.length ?? 0) > 0 && (activeAgg.aggregator_farmers?.length ?? 0) > 0 && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <p className="text-[11px] font-bold text-slate-600 uppercase">Log Purchase Into EU Silo</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <select
                          value={intake.siloId}
                          onChange={(e) => setIntake((p) => ({ ...p, siloId: e.target.value }))}
                          className="px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                        >
                          <option value="">Select Silo</option>
                          {activeAgg.clean_silos.map((s) => (
                            <option key={s.id} value={s.id}>{s.silo_name}</option>
                          ))}
                        </select>
                        <select
                          value={intake.aggregatorFarmerId}
                          onChange={(e) => setIntake((p) => ({ ...p, aggregatorFarmerId: e.target.value }))}
                          className="px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                        >
                          <option value="">Select Farmer</option>
                          {activeAgg.aggregator_farmers.map((f) => (
                            <option key={f.id} value={f.id}>{f.masked_code} — {f.farmer_name}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          placeholder="Raw kg"
                          value={intake.rawWeightKg}
                          onChange={(e) => setIntake((p) => ({ ...p, rawWeightKg: e.target.value }))}
                          className="px-2.5 py-2 border border-slate-200 rounded-lg text-xs"
                        />
                        <button
                          disabled={busy || !intake.siloId || !intake.aggregatorFarmerId || !intake.rawWeightKg}
                          onClick={() => postAction({ action: 'log_silo_intake', ...intake })}
                          className="px-3 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-black disabled:opacity-50"
                        >
                          Log Intake
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Silo Cards */}
                  <div className="space-y-2">
                    {(activeAgg.clean_silos ?? []).map((s) => {
                      const remaining = Math.max(0, Number(s.total_converted_kg) - Number(s.allocated_kg));
                      const poolCount = new Set((s.silo_intakes ?? []).map((i) => i.aggregator_farmer_id)).size;
                      return (
                        <div key={s.id} className="p-3 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                          <div>
                            <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                              {s.silo_name}
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                                {s.commodity} · {s.conversion_factor}x
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Raw: {Number(s.total_raw_kg).toLocaleString()} kg → Exportable: {Number(s.total_converted_kg).toLocaleString()} kg ·
                              Remaining: <strong className="text-emerald-700">{remaining.toLocaleString()} kg</strong> ·
                              Excess Pool: <strong>{poolCount} plots</strong>
                            </p>
                          </div>
                          <span className="text-xs font-bold flex items-center gap-1 text-emerald-700">
                            <CheckCircle size={15} weight="duotone" /> {s.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
