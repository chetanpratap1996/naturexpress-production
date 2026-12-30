import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { requireAuth } from '@/lib/apiAuth';
import { checkRateLimit } from '@/lib/rateLimit';
import { parseIndianLandAreaToHectares } from '@/lib/indiaLandUnits';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BASE64_BYTES = 7_500_000; // ~5.5MB raw image

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const rl = checkRateLimit(`ocr:${auth.user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded for OCR requests. Please retry shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const { imageBase64, mimeType = 'image/jpeg', gpsAreaHa } = (await req.json()) as {
      imageBase64?: string;
      mimeType?: string;
      gpsAreaHa?: number;
    };

    if (!imageBase64) {
      return NextResponse.json({ error: 'imageBase64 is required' }, { status: 400 });
    }
    if (imageBase64.length > MAX_IMAGE_BASE64_BYTES) {
      return NextResponse.json({ error: 'Image payload too large (max ~5MB)' }, { status: 413 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY is not configured' }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are an Indian agricultural & forestry land-record OCR specialist for EUDR compliance.
Extract structured data from this land record (e.g., RTC/Pahani, 7/12 Extract, Khasra/Khatauni, Patta, or Harvest Permit).
Convert local area units to hectares:
- 1 Acre = 0.404686 ha
- 1 Guntha = 0.010117 ha
- 1 Cent = 0.004047 ha
- 1 Bigha (approx) = 0.25 ha

Return ONLY valid JSON with these exact keys:
{
  "documentType": "RTC_Khasra_Khatauni | Land_Lease_Deed | Forest_Harvest_Permit | Other",
  "ownerName": "string or null",
  "surveyNumber": "string or null",
  "village": "string or null",
  "district": "string or null",
  "state": "string or null",
  "rawAreaText": "string or null",
  "normalizedAreaHectares": number or null,
  "confidence": "high | medium | low"
}`;

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const result = await model.generateContent([
      prompt,
      { inlineData: { data: cleanBase64, mimeType } },
    ]);

    const rawText = result.response.text().trim();
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: 'Could not parse structured land record data' }, { status: 422 });
    }

    const extracted = JSON.parse(jsonMatch[0]);
    // Always verify/override LLM unit conversion with deterministic India land-unit math
    const deterministicArea = extracted.rawAreaText
      ? parseIndianLandAreaToHectares(String(extracted.rawAreaText))
      : null;
    if (deterministicArea) {
      extracted.normalizedAreaHectares = deterministicArea.hectares;
      extracted.areaUnitSource = deterministicArea.sourceUnit;
      extracted.requiresPolygon = deterministicArea.requiresPolygon;
      if (deterministicArea.warning) {
        extracted.areaWarning = deterministicArea.warning;
      }
    } else if (typeof extracted.normalizedAreaHectares === 'number' && extracted.normalizedAreaHectares > 0) {
      extracted.requiresPolygon = extracted.normalizedAreaHectares > 4;
    }

    const docHa = Number(extracted.normalizedAreaHectares || 0);
    const gpsHa = Number(gpsAreaHa || 0);
    const areaMismatchFlagged =
      docHa > 0 && gpsHa > 0 ? Math.abs(docHa - gpsHa) / Math.max(docHa, gpsHa) > 0.25 : false;

    return NextResponse.json({
      extracted,
      deterministicUnitVerified: Boolean(deterministicArea),
      gpsAreaHa: gpsHa || null,
      areaMismatchFlagged,
      mismatchReason: areaMismatchFlagged
        ? `Document area (${docHa.toFixed(2)} ha) differs from GPS polygon (${gpsHa.toFixed(2)} ha) by >25%.`
        : null,
    });
  } catch (err) {
    console.error('[api/eudr/ocr-land-record] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'OCR extraction failed' },
      { status: 500 }
    );
  }
}
