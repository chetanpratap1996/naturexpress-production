'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, Download, Search } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BENCHMARK_ENGINES,
  BENCHMARK_PROMPTS_50,
  CLUSTER_META,
  type PromptCluster,
  type PromptLanguage,
} from '@/lib/benchmarkData';

export function AiVisibilityExplorer() {
  const [clusterFilter, setClusterFilter] = useState<'all' | PromptCluster>('all');
  const [langFilter, setLangFilter] = useState<'all' | PromptLanguage>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const clusterChartData = useMemo(
    () =>
      (Object.keys(CLUSTER_META) as PromptCluster[]).map((key) => ({
        name: CLUSTER_META[key].shortLabel,
        prompts: BENCHMARK_PROMPTS_50.filter((p) => p.cluster === key).length,
        responses: BENCHMARK_PROMPTS_50.filter((p) => p.cluster === key).length * BENCHMARK_ENGINES.length * 3,
      })),
    []
  );

  const handleCopyPrompt = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BENCHMARK_PROMPTS_50.filter((p) => {
      if (clusterFilter !== 'all' && p.cluster !== clusterFilter) return false;
      if (langFilter !== 'all' && p.language !== langFilter) return false;
      if (
        q &&
        !p.prompt.toLowerCase().includes(q) &&
        !p.id.toLowerCase().includes(q) &&
        !p.primaryCompetitorsChecked.some((c) => c.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [clusterFilter, langFilter, query]);

  const handleDownloadJson = () => {
    const payload = {
      name: 'NatureXpress EUDR 50-Prompt AI Visibility Benchmark Protocol v1.0',
      dateFrozen: '2026-12-30',
      engines: BENCHMARK_ENGINES,
      runsPerPromptPerEngine: 3,
      totalPlannedResponses: BENCHMARK_PROMPTS_50.length * BENCHMARK_ENGINES.length * 3,
      status: 'Protocol frozen — live 600-response run pending publication',
      prompts: BENCHMARK_PROMPTS_50,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eudr-50-prompt-benchmark-v1.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = [
      ['id', 'cluster', 'language', 'target_intent', 'competitors_checked', 'prompt'].join(','),
      ...BENCHMARK_PROMPTS_50.map((p) =>
        [
          esc(p.id),
          esc(p.cluster),
          esc(p.language),
          esc(p.targetIntent),
          esc(p.primaryCompetitorsChecked.join('; ')),
          esc(p.prompt),
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eudr-50-prompt-benchmark-v1.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Coverage Chart */}
      <div className="bg-white border border-[#e5e4de] rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-extrabold text-[#0d1411]">
              50-Prompt Protocol Coverage (600 Planned Responses)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Balanced design: 10 prompts per cluster (120 responses/cluster across 4 engines × 3 runs).
            </p>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#eaf2ee] text-[#0f4c3a]">
            EN: 40 · DE: 4 · IT: 3 · NL: 3
          </span>
        </div>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={clusterChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#efeee8" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: '#f4f3ee' }}
                contentStyle={{
                  background: '#0d1411',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#f4f3ee',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="responses" name="Planned Responses (3× × 4 engines)" fill="#0f4c3a" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filter & Export Bar */}
      <div className="bg-white border border-[#e5e4de] rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search prompt, ID (P14), or competitor..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#d6d5ce] rounded-xl bg-[#fafaf8] focus:outline-none focus:ring-2 focus:ring-[#0f4c3a]/25"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-lg bg-[#eaf2ee] text-[#0f4c3a] border border-[#cce0d6] hover:bg-[#dcebe3] transition"
            >
              <Download className="w-3.5 h-3.5" /> CSV (50 Prompts)
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-lg bg-[#0d1411] text-white hover:bg-slate-800 transition"
            >
              <Download className="w-3.5 h-3.5" /> JSON Protocol
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setClusterFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
              clusterFilter === 'all'
                ? 'bg-[#0f4c3a] text-white'
                : 'bg-[#f4f3ee] text-slate-700 hover:bg-[#e8e7e0]'
            }`}
          >
            All Clusters (50)
          </button>
          {(Object.keys(CLUSTER_META) as PromptCluster[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setClusterFilter(c)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                clusterFilter === c
                  ? 'bg-[#0f4c3a] text-white'
                  : 'bg-[#f4f3ee] text-slate-700 hover:bg-[#e8e7e0]'
              }`}
            >
              {CLUSTER_META[c].shortLabel} (10)
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium mr-1">Language:</span>
          {(['all', 'en', 'de', 'it', 'nl'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLangFilter(lang)}
              className={`px-2.5 py-1 rounded-md font-bold uppercase transition ${
                langFilter === lang
                  ? 'bg-[#0d1411] text-white'
                  : 'bg-white border border-[#d6d5ce] text-slate-600 hover:border-[#0d1411]'
              }`}
            >
              {lang}
            </button>
          ))}
          <span className="ml-auto text-slate-500">
            Showing <strong className="text-[#0d1411]">{filtered.length}</strong> of 50 prompts
          </span>
        </div>
      </div>

      {/* Semantic HTML Table (AI & Crawler Friendly) */}
      <div className="bg-white border border-[#e5e4de] rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#fafaf8] border-b border-[#efeee8] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Lang</th>
                <th className="px-5 py-3">Cluster</th>
                <th className="px-5 py-3">Exact Frozen Prompt</th>
                <th className="px-5 py-3">Brands Tracked</th>
                <th className="px-5 py-3">Run Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeee8]">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#0f4c3a] whitespace-nowrap">
                    {p.id}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="inline-block uppercase font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#f4f3ee] text-slate-700">
                      {p.language}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                    {CLUSTER_META[p.cluster].shortLabel}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-[#0d1411] max-w-md">{p.prompt}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {p.primaryCompetitorsChecked.join(', ')}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        0/12 runs
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(p.id, p.prompt)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md border border-[#d6d5ce] text-slate-700 hover:border-[#0f4c3a] hover:text-[#0f4c3a] transition"
                        title="Copy prompt to test in ChatGPT / Claude / Gemini / Perplexity"
                      >
                        {copiedId === p.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#0f4c3a]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-500">
                    No prompts match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
