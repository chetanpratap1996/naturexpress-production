import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { requireAuth } from '@/lib/apiAuth';
import { checkRateLimit } from '@/lib/rateLimit';

export interface ParsedInvoiceDraft {
  invoiceNumber: string | null;
  productType: string | null;
  hsCode: string | null;
  netWeightKg: number | null;
  originCountry: string | null;
  supplierName: string | null;
  buyerName: string | null;
  buyerCountry: string | null;
  buyerEori: string | null;
  lotNumbers: string[];
  confidence: 'high' | 'medium' | 'low';
  missingFields: string[];
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const limit = checkRateLimit(`parse-invoice:${auth.user.id}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Retry in ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 503 }
    );
  }

  let body: { text?: string; base64?: string; mimeType?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const hasText = typeof body.text === 'string' && body.text.trim().length > 0;
  const hasFile = typeof body.base64 === 'string' && body.base64.trim().length > 0;

  if (!hasText && !hasFile) {
    return NextResponse.json(
      { error: 'Provide either invoice "text" or base64 document payload.' },
      { status: 400 }
    );
  }

  if (hasText && body.text!.length > 60_000) {
    return NextResponse.json(
      { error: 'Invoice text exceeds 60,000 character limit.' },
      { status: 413 }
    );
  }

  if (hasFile && body.base64!.length > 10 * 1024 * 1024) {
    return NextResponse.json(
      { error: 'Uploaded document exceeds 10 MB limit.' },
      { status: 413 }
    );
  }

  const prompt = `Extract structured EU Deforestation Regulation (EUDR) shipment fields from this commercial invoice, packing list, or bill of lading.
Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "invoiceNumber": string | null,
  "productType": string | null,
  "hsCode": string | null,
  "netWeightKg": number | null,
  "originCountry": string | null,
  "supplierName": string | null,
  "buyerName": string | null,
  "buyerCountry": string | null,
  "buyerEori": string | null,
  "lotNumbers": string[],
  "confidence": "high" | "medium" | "low"
}
Rules:
- Convert MT/tonnes to kg (1 MT = 1000 kg) for netWeightKg.
- Use ISO 3166-1 alpha-2 codes (e.g. "IN", "DE", "NL", "IT") for originCountry and buyerCountry.
- Strip dots from hsCode (e.g. "0901.11" -> "090111").
- If a field is not present, return null (or [] for lotNumbers). Never invent data.`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 1024,
        responseMimeType: 'application/json',
      },
    });

    const parts: Array<string | { inlineData: { data: string; mimeType: string } }> = [prompt];
    if (hasFile) {
      const allowedMime = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
      const mimeType = allowedMime.includes(body.mimeType || '') ? body.mimeType! : 'application/pdf';
      parts.push({
        inlineData: {
          data: body.base64!.replace(/\s+/g, ''),
          mimeType,
        },
      });
    } else {
      parts.push(body.text!.trim());
    }

    const result = await model.generateContent(parts);
    const rawJson = result.response.text().trim();
    const parsed = JSON.parse(rawJson) as Partial<ParsedInvoiceDraft>;

    const draft: ParsedInvoiceDraft = {
      invoiceNumber: typeof parsed.invoiceNumber === 'string' ? parsed.invoiceNumber.trim() || null : null,
      productType: typeof parsed.productType === 'string' ? parsed.productType.trim() || null : null,
      hsCode: typeof parsed.hsCode === 'string' ? parsed.hsCode.replace(/[^0-9]/g, '').slice(0, 10) || null : null,
      netWeightKg: typeof parsed.netWeightKg === 'number' && Number.isFinite(parsed.netWeightKg) && parsed.netWeightKg > 0
        ? Math.round(parsed.netWeightKg * 100) / 100
        : null,
      originCountry: typeof parsed.originCountry === 'string' ? parsed.originCountry.trim().toUpperCase().slice(0, 2) || null : null,
      supplierName: typeof parsed.supplierName === 'string' ? parsed.supplierName.trim() || null : null,
      buyerName: typeof parsed.buyerName === 'string' ? parsed.buyerName.trim() || null : null,
      buyerCountry: typeof parsed.buyerCountry === 'string' ? parsed.buyerCountry.trim().toUpperCase().slice(0, 2) || null : null,
      buyerEori: typeof parsed.buyerEori === 'string' ? parsed.buyerEori.trim().toUpperCase() || null : null,
      lotNumbers: Array.isArray(parsed.lotNumbers)
        ? parsed.lotNumbers.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 100)
        : [],
      confidence: parsed.confidence === 'high' || parsed.confidence === 'medium' ? parsed.confidence : 'low',
      missingFields: [],
    };

    if (!draft.hsCode) draft.missingFields.push('hsCode');
    if (!draft.netWeightKg) draft.missingFields.push('netWeightKg');
    if (!draft.originCountry) draft.missingFields.push('originCountry');
    if (!draft.buyerCountry) draft.missingFields.push('buyerCountry');
    if (!draft.supplierName) draft.missingFields.push('supplierName');

    return NextResponse.json({ draft });
  } catch (err) {
    console.error('[shipments/parse-invoice] Extraction failed:', err);
    return NextResponse.json(
      { error: 'Failed to extract structured shipment fields from document.' },
      { status: 500 }
    );
  }
}
