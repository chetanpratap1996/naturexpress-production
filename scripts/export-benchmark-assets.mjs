import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const src = fs.readFileSync(path.join(ROOT, 'lib', 'benchmarkData.ts'), 'utf8');
const match = src.match(/export const BENCHMARK_PROMPTS_50: BenchmarkPrompt\[\] = (\[[\s\S]*?\n\]);/);

if (!match) {
  throw new Error('Could not extract BENCHMARK_PROMPTS_50 from lib/benchmarkData.ts');
}

const prompts = Function(`return ${match[1]}`)();

const jsonPayload = {
  name: 'NatureXpress EUDR 50-Prompt AI Visibility Benchmark Protocol v1.0',
  dateFrozen: '2026-12-30',
  engines: [
    'ChatGPT (Web Search)',
    'Claude (Web Search)',
    'Gemini (Web Search)',
    'Perplexity',
  ],
  runsPerPromptPerEngine: 3,
  totalPlannedResponses: prompts.length * 4 * 3,
  status: 'Protocol frozen — live 600-response run pending',
  prompts,
};

const outDir = path.join(ROOT, 'public', 'research');
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(
  path.join(outDir, 'eudr-50-prompt-benchmark-v1.json'),
  JSON.stringify(jsonPayload, null, 2) + '\n',
  'utf8'
);

const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
const csvLines = [
  'id,cluster,language,target_intent,competitors_checked,prompt',
  ...prompts.map((p) =>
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

fs.writeFileSync(
  path.join(outDir, 'eudr-50-prompt-benchmark-v1.csv'),
  csvLines.join('\n') + '\n',
  'utf8'
);

console.log(`Exported ${prompts.length} prompts to public/research/eudr-50-prompt-benchmark-v1.{json,csv}`);
