/**
 * Automated EUDR 50-Prompt AI Visibility Benchmark Runner (v1.0)
 *
 * Reads the frozen 50-prompt dataset from:
 *   public/research/eudr-50-prompt-benchmark-v1.json
 *
 * Uses GEMINI_API_KEY from .env.local (already present in this repo) by default.
 * Optional keys if added later: OPENAI_API_KEY, ANTHROPIC_API_KEY, PERPLEXITY_API_KEY.
 *
 * Usage:
 *   node scripts/run-ai-benchmark.mjs --limit=5 --runs=1    # Quick smoke test
 *   node scripts/run-ai-benchmark.mjs --limit=50 --runs=3   # Full Gemini run
 *
 * Output:
 *   Saves raw timestamped JSON responses (never fabricated) to:
 *   benchmarks/runs/<timestamp>.json
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATASET_PATH = path.join(ROOT, 'public', 'research', 'eudr-50-prompt-benchmark-v1.json');
const OUT_DIR = path.join(ROOT, 'benchmarks', 'runs');

const TRACKED_BRANDS = [
  { key: 'osapiens', aliases: ['osapiens'] },
  { key: 'verso', aliases: ['verso'] },
  { key: 'coolset', aliases: ['coolset'] },
  { key: 'liveeo', aliases: ['liveeo', 'tradeaware'] },
  { key: 'trst01', aliases: ['trst01', 'trst01chain'] },
  { key: 'tilkal', aliases: ['tilkal'] },
  { key: 'naturexpress', aliases: ['naturexpress', 'nature xpress'] },
];

function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k]) process.env[k] = v;
  }
}

function parseArg(name, fallback) {
  const found = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (!found) return fallback;
  return Number(found.split('=')[1]) || fallback;
}

function detectMentions(text) {
  const lower = (text || '').toLowerCase();
  return TRACKED_BRANDS.filter((b) => b.aliases.some((a) => lower.includes(a))).map((b) => b.key);
}

async function queryGemini(prompt, apiKey) {
  const model = 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('\n')
      .trim() || '';
  const citations =
    data?.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((c) => c?.web?.uri)
      .filter(Boolean) || [];
  return { engine: 'gemini', model, text, citations };
}

async function main() {
  loadEnvLocal();
  const limit = parseArg('limit', 5);
  const runs = parseArg('runs', 1);

  if (!fs.existsSync(DATASET_PATH)) {
    console.error(`Missing dataset at ${DATASET_PATH}`);
    process.exit(1);
  }

  const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf8'));
  const prompts = dataset.prompts.slice(0, limit);
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!geminiKey) {
    console.error('GEMINI_API_KEY not found in environment or .env.local.');
    process.exit(1);
  }

  console.log(`Running ${prompts.length} prompt(s) × ${runs} run(s) on Gemini (web search grounding)...`);
  const results = [];

  for (const p of prompts) {
    for (let r = 1; r <= runs; r++) {
      try {
        const out = await queryGemini(p.prompt, geminiKey);
        const mentioned = detectMentions(out.text);
        results.push({
          promptId: p.id,
          cluster: p.cluster,
          language: p.language,
          prompt: p.prompt,
          run: r,
          engine: out.engine,
          model: out.model,
          timestamp: new Date().toISOString(),
          mentionedBrands: mentioned,
          citations: out.citations,
          rawResponse: out.text,
        });
        console.log(`  [${p.id} run ${r}] mentions: ${mentioned.join(', ') || 'none'} (${out.citations.length} citations)`);
      } catch (err) {
        console.error(`  [${p.id} run ${r}] ERROR:`, err.message);
        results.push({
          promptId: p.id,
          run: r,
          engine: 'gemini',
          error: err.message,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outFile = path.join(OUT_DIR, `gemini-benchmark-${stamp}.json`);

  const summary = Object.fromEntries(
    TRACKED_BRANDS.map((b) => {
      const valid = results.filter((x) => !x.error);
      const count = valid.filter((x) => x.mentionedBrands.includes(b.key)).length;
      return [
        b.key,
        {
          mentions: count,
          totalRuns: valid.length,
          mentionRatePct: valid.length ? Math.round((count / valid.length) * 1000) / 10 : 0,
        },
      ];
    })
  );

  fs.writeFileSync(
    outFile,
    JSON.stringify({ runAt: new Date().toISOString(), limit, runs, summary, results }, null, 2),
    'utf8'
  );

  console.log(`\nSaved raw auditable run to: ${outFile}`);
  console.log('Mention Rate Summary:', JSON.stringify(summary, null, 2));
}

main();
