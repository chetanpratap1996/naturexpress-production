import fs from 'fs';
import readline from 'readline';
import { createClient } from '@supabase/supabase-js';

// Load .env.local without extra deps
function loadEnvLocal() {
  const path = '.env.local';
  if (!fs.existsSync(path)) return;
  for (const line of fs.readFileSync(path, 'utf-8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, key);
const NDJSON_PATH = process.argv[2] || 'data/wdpa-india/india-pa-dec2026.ndjson';
const MAX_BATCH_BYTES = 750_000; // keep PostgREST payloads well under limits

async function flushBatch(batch, attempt = 0) {
  const { data, error } = await supabase.rpc('upsert_wdpa_batch', { p_rows: batch });
  if (error) {
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      return flushBatch(batch, attempt + 1);
    }
    throw new Error(`Batch failed (${batch.length} rows, first=${batch[0]?.wdpa_id}): ${error.message}`);
  }
  return Number(data || 0);
}

async function main() {
  const rl = readline.createInterface({
    input: fs.createReadStream(NDJSON_PATH, { encoding: 'utf-8' }),
    crlfDelay: Infinity,
  });

  let batch = [];
  let batchBytes = 0;
  let totalSent = 0;
  let totalInserted = 0;
  let failedSingle = 0;

  async function sendBatchSafe(rows) {
    try {
      const n = await flushBatch(rows);
      totalInserted += n;
    } catch (err) {
      if (rows.length > 1) {
        // Bisect to isolate any single huge/problematic polygon
        const mid = Math.floor(rows.length / 2);
        await sendBatchSafe(rows.slice(0, mid));
        await sendBatchSafe(rows.slice(mid));
      } else {
        failedSingle += 1;
        console.warn(`  SKIPPED ${rows[0]?.wdpa_id} (${rows[0]?.name}): ${err.message}`);
      }
    }
  }

  for await (const line of rl) {
    if (!line.trim()) continue;
    const obj = JSON.parse(line);
    const len = line.length;
    if (batch.length > 0 && (batch.length >= 10 || batchBytes + len > MAX_BATCH_BYTES)) {
      await sendBatchSafe(batch);
      totalSent += batch.length;
      if (totalSent % 100 < batch.length) {
        console.log(`Progress: ${totalSent} processed, ${totalInserted} upserted, ${failedSingle} skipped`);
      }
      batch = [];
      batchBytes = 0;
    }
    batch.push(obj);
    batchBytes += len;
  }

  if (batch.length > 0) {
    await sendBatchSafe(batch);
    totalSent += batch.length;
  }

  console.log(`DONE: sent=${totalSent} upserted=${totalInserted} skipped=${failedSingle}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
