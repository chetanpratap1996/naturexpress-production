import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { getSupabaseAdmin } from '@/lib/apiAuth';
import { autoHealGeometry, parseGeoJSONText, parseKMLText } from '@/lib/geojsonUtils';
import { getSentinelToken, verifySinglePlot } from '@/lib/satelliteVerifyCore';

export const dynamic = 'force-dynamic';

function verifyMetaSignature(rawBody: string, signatureHeader: string | null, appSecret: string): boolean {
  if (!signatureHeader?.startsWith('sha256=')) return false;
  const providedHex = signatureHeader.slice(7).trim();
  const expectedHex = createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex');
  if (providedHex.length !== expectedHex.length) return false;
  return timingSafeEqual(Buffer.from(providedHex, 'hex'), Buffer.from(expectedHex, 'hex'));
}

/**
 * WhatsApp Cloud API Webhook Verification (GET)
 */
export async function GET(req: NextRequest) {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (!verifyToken) {
    return NextResponse.json({ error: 'Webhook verify token not configured' }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === verifyToken) {
    return new NextResponse(challenge || '', { status: 200 });
  }
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

async function sendWhatsAppReply(to: string, bodyText: string) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) return false;

  try {
    await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: bodyText },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return true;
  } catch {
    return false;
  }
}

async function findFarmerByPhone(sender: string) {
  const digits = (sender || '').replace(/\D/g, '');
  const last10 = digits.slice(-10);
  if (last10.length < 10) return null;
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from('shipment_farmers')
      .select('id, user_id, farmer_name, phone, village, land_area_hectares, crop_type, satellite_status, eudr_tier, eudr_bonus_inr_per_kg, kisan_passport_token')
      .ilike('phone', `%${last10}`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    return data || null;
  } catch {
    return null;
  }
}

/**
 * WhatsApp-Native Farmer & Aggregator Ingestion Bot (POST)
 * Accepts:
 *  - WhatsApp Cloud API webhook payloads (location pin, text KML/GeoJSON, or custom test payload)
 *  - Direct JSON test payloads `{ from, shipmentId?, location?: { lat, lng }, geojsonText?, kmlText? }`
 */
export async function POST(req: NextRequest) {
  try {
    const appSecret = process.env.WHATSAPP_APP_SECRET;
    if (!appSecret) {
      return NextResponse.json({ error: 'WHATSAPP_APP_SECRET is not configured' }, { status: 503 });
    }

    const rawBody = await req.text();
    const signature = req.headers.get('x-hub-signature-256');
    if (!verifyMetaSignature(rawBody, signature, appSecret)) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    interface WhatsAppWebhookPayload {
      entry?: Array<{
        changes?: Array<{
          value?: {
            messages?: Array<{
              from?: string;
              location?: { latitude?: number; longitude?: number };
              text?: { body?: string };
            }>;
          };
        }>;
      }>;
      from?: string;
      location?: { lat?: number; lng?: number };
      areaHa?: number;
      geojsonText?: string;
      kmlText?: string;
      audioBase64?: string;
      audioMimeType?: string;
      imageBase64?: string;
      mimeType?: string;
      userId?: string;
    }

    let payload: WhatsAppWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as WhatsAppWebhookPayload;
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    // Support both Meta WhatsApp Cloud API format and direct structured webhook testing
    const entryMsg = payload?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    const sender = entryMsg?.from || payload.from || 'unknown';

    let lat: number | null = entryMsg?.location?.latitude ?? payload?.location?.lat ?? null;
    let lng: number | null = entryMsg?.location?.longitude ?? payload?.location?.lng ?? null;
    let areaHa = Number(payload?.areaHa || 1.0);
    let healedFixes: string[] = [];

    const rawText: string =
      entryMsg?.text?.body || payload?.geojsonText || payload?.kmlText || '';

    if (rawText.includes('<kml') || rawText.includes('<Placemark')) {
      const parsed = parseKMLText(rawText);
      if (parsed.length > 0) {
        const healed = autoHealGeometry(parsed[0].geometry);
        lat = healed.centroid.lat;
        lng = healed.centroid.lng;
        areaHa = healed.areaHa || parsed[0].areaHa;
        healedFixes = healed.fixesApplied;
      }
    } else if (rawText.trim().startsWith('{')) {
      try {
        const parsed = parseGeoJSONText(rawText);
        if (parsed.length > 0) {
          const healed = autoHealGeometry(parsed[0].geometry);
          lat = healed.centroid.lat;
          lng = healed.centroid.lng;
          areaHa = healed.areaHa || parsed[0].areaHa;
          healedFixes = healed.fixesApplied;
        }
      } catch {
        // Not valid GeoJSON
      }
    }

    if (lat === null || lng === null || isNaN(lat) || isNaN(lng)) {
      const cmd = rawText.trim().toUpperCase();
      if (['CARD', 'PASS', 'PASSPORT', 'KHATA', 'LOAN'].includes(cmd)) {
        const farmer = await findFarmerByPhone(sender);
        if (farmer && farmer.kisan_passport_token) {
          const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://eudr.naturexpress.in';
          const acres = (Number(farmer.land_area_hectares || 0) * 2.47105).toFixed(2);
          const cardMsg = [
            `Namaste ${farmer.farmer_name},`,
            `Plot: ${farmer.village || 'India'} • ${acres} Acres • Tier: ${farmer.eudr_tier || 'Standard'}`,
            `Status: ${(farmer.satellite_status || 'pending').toUpperCase()}`,
            `Open your Kisan Passport, Khata & Bank/KCC Loan PDF here:\n${baseUrl}/kisan/${farmer.kisan_passport_token}`,
          ].join('\n\n');
          await sendWhatsAppReply(sender, cardMsg);
          return NextResponse.json({
            received: true,
            from: sender,
            action: 'kisan_card_sent',
            reply: cardMsg,
          });
        }
      }

      // Support Vernacular Voice-Note Field AI (Kannada, Malayalam, Tamil, Hindi, Bahasa, French, Spanish, English)
      if (typeof payload?.audioBase64 === 'string' && process.env.GEMINI_API_KEY) {
        try {
          const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
          const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
          const cleanAudioB64 = payload.audioBase64.replace(/^data:[^;]+;base64,/, '');
          const audioRes = await model.generateContent([
            `Listen to this agricultural field voice note (may be in Kannada, Malayalam, Tamil, Hindi, Marathi, Bahasa, French, Spanish, or English).
Return ONLY valid JSON:
{
  "languageDetected": "string",
  "transcript": "string",
  "entryType": "sale | harvest | plot",
  "farmerName": "string or null",
  "village": "string or null",
  "commodity": "Coffee | Rubber | Cocoa | Wood | Oil Palm | Soya | Other",
  "estimatedKg": number or null,
  "rateInrPerKg": number or null,
  "buyerName": "string or null",
  "areaHectares": number or null,
  "replyInSameLanguage": "short 1-sentence confirmation"
}`,
            { inlineData: { data: cleanAudioB64, mimeType: payload.audioMimeType || 'audio/ogg' } },
          ]);
          const jsonMatch = audioRes.response.text().match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const voiceData = JSON.parse(jsonMatch[0]);
            const matchedFarmer = await findFarmerByPhone(sender);
            let loggedToKhata = false;
            if (matchedFarmer && Number(voiceData.estimatedKg || 0) > 0) {
              const admin = getSupabaseAdmin();
              const qty = Number(voiceData.estimatedKg);
              const rate = Number(voiceData.rateInrPerKg || 0);
              const eType = voiceData.entryType === 'harvest' ? 'harvest' : 'sale';
              await admin.from('farmer_ledger_entries').insert({
                user_id: matchedFarmer.user_id,
                farmer_id: matchedFarmer.id,
                entry_type: eType,
                crop_name: voiceData.commodity || matchedFarmer.crop_type || 'Plantation Crop',
                quantity_kg: qty,
                rate_inr_per_kg: rate,
                bonus_inr_per_kg: Number(matchedFarmer.eudr_bonus_inr_per_kg || 0),
                total_amount_inr: Number((qty * rate).toFixed(2)),
                buyer_name: voiceData.buyerName || null,
                payment_status: 'paid',
                source_channel: 'whatsapp_voice',
                notes: voiceData.transcript || null,
              });
              loggedToKhata = true;
            }
            const voiceReply =
              (voiceData.replyInSameLanguage ||
                `🎙️ Voice Logged (${voiceData.languageDetected}): ${voiceData.farmerName || 'Farmer'} • ${voiceData.commodity || 'Commodity'} • ${voiceData.estimatedKg ?? '?'} kg.`) +
              (loggedToKhata ? '\n✅ Saved to your Digital Kisan Khata.' : '');
            await sendWhatsAppReply(sender, voiceReply);
            return NextResponse.json({
              received: true,
              from: sender,
              action: 'voice_note_parsed',
              loggedToKhata,
              voiceData,
              reply: voiceReply,
            });
          }
        } catch {
          // Fall through to OCR / help message
        }
      }

      // Support land-record & mandi/weighbridge sale slip OCR over WhatsApp when imageBase64 is provided
      if (typeof payload?.imageBase64 === 'string' && process.env.GEMINI_API_KEY) {
        try {
          const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
          const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
          const cleanB64 = payload.imageBase64.replace(/^data:[^;]+;base64,/, '');
          const ocrRes = await model.generateContent([
            'Classify this image as either "sale_slip" (mandi/weighbridge/procurement receipt) or "land_record" (RTC/7-12/Pahani). Return ONLY JSON: { "docCategory": "sale_slip" | "land_record", "ownerName": string|null, "surveyNumber": string|null, "village": string|null, "normalizedAreaHectares": number|null, "crop": string|null, "quantityKg": number|null, "rateInrPerKg": number|null, "totalInr": number|null, "buyerName": string|null }.',
            { inlineData: { data: cleanB64, mimeType: payload.mimeType || 'image/jpeg' } },
          ]);
          const jsonMatch = ocrRes.response.text().match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const extracted = JSON.parse(jsonMatch[0]);
            if (extracted.docCategory === 'sale_slip' && Number(extracted.quantityKg || 0) > 0) {
              const matchedFarmer = await findFarmerByPhone(sender);
              const qty = Number(extracted.quantityKg);
              const rate = Number(extracted.rateInrPerKg || 0);
              const total = Number(extracted.totalInr || qty * rate);
              let loggedToKhata = false;
              if (matchedFarmer) {
                const admin = getSupabaseAdmin();
                await admin.from('farmer_ledger_entries').insert({
                  user_id: matchedFarmer.user_id,
                  farmer_id: matchedFarmer.id,
                  entry_type: 'sale',
                  crop_name: extracted.crop || matchedFarmer.crop_type || 'Plantation Crop',
                  quantity_kg: qty,
                  rate_inr_per_kg: rate,
                  bonus_inr_per_kg: Number(matchedFarmer.eudr_bonus_inr_per_kg || 0),
                  total_amount_inr: Number(total.toFixed(2)),
                  buyer_name: extracted.buyerName || 'Mandi / Buyer',
                  payment_status: 'paid',
                  source_channel: 'whatsapp_photo',
                });
                loggedToKhata = true;
              }
              const slipReply = `🧾 Digital Sale Receipt:\nCrop: ${extracted.crop || 'Crop'}\nQty: ${qty} kg\nRate: ₹${rate}/kg\nTotal: ₹${total.toLocaleString('en-IN')}\nBuyer: ${extracted.buyerName || 'Verified Buyer'}${loggedToKhata ? '\n✅ Saved to your Digital Kisan Khata!' : ''}`;
              await sendWhatsAppReply(sender, slipReply);
              return NextResponse.json({
                received: true,
                from: sender,
                action: 'sale_slip_logged',
                loggedToKhata,
                extracted,
                reply: slipReply,
              });
            }

            const ocrReply = `📄 Land Record OCR Extracted:\nOwner: ${extracted.ownerName || 'N/A'}\nSurvey #: ${extracted.surveyNumber || 'N/A'}\nVillage: ${extracted.village || 'N/A'}\nArea: ${extracted.normalizedAreaHectares ?? 'N/A'} ha\nNow reply with your GPS Location Pin to complete satellite verification.`;
            await sendWhatsAppReply(sender, ocrReply);
            return NextResponse.json({ received: true, from: sender, action: 'ocr_extracted', extracted, reply: ocrReply });
          }
        } catch {
          // Fall through to help message
        }
      }

      const helpMsg =
        'NaturExpress Kisan Bot: Reply "CARD" for your Kisan Passport, send a Location Pin to verify deforestation-free status, or send a Mandi/Weighbridge slip photo or voice note to log your harvest & sales.';
      await sendWhatsAppReply(sender, helpMsg);
      return NextResponse.json({
        received: true,
        from: sender,
        action: 'help_sent',
        reply: helpMsg,
      });
    }

    const token = await getSentinelToken();
    const verifyRes = await verifySinglePlot(lat, lng, token);

    let kisanCardLine = '';
    const matchedFarmer = await findFarmerByPhone(sender);
    if (matchedFarmer) {
      try {
        const admin = getSupabaseAdmin();
        const kisanToken =
          matchedFarmer.kisan_passport_token ||
          crypto.randomUUID().replace(/-/g, '').slice(0, 24);
        const nextTier =
          matchedFarmer.eudr_tier === 'Gold'
            ? 'Gold'
            : verifyRes.satellite_status === 'compliant' && !verifyRes.deforestation_detected
              ? 'Verified'
              : matchedFarmer.eudr_tier || 'Standard';

        await admin
          .from('shipment_farmers')
          .update({
            gps_latitude: lat,
            gps_longitude: lng,
            satellite_status: verifyRes.satellite_status,
            deforestation_detected: verifyRes.deforestation_detected,
            satellite_checked_at: verifyRes.satellite_checked_at,
            eudr_tier: nextTier,
            kisan_passport_token: kisanToken,
          })
          .eq('id', matchedFarmer.id);

        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://eudr.naturexpress.in';
        kisanCardLine = `🪪 Your Kisan Passport & Loan Dossier: ${baseUrl}/kisan/${kisanToken}`;
      } catch {
        // Non-fatal
      }
    }

    const acres = (areaHa * 2.47105).toFixed(2);
    const statusEmoji = verifyRes.satellite_status === 'compliant' ? '✅' : verifyRes.satellite_status === 'risk' ? '🚨' : '⚠️';
    const replyText = [
      `${statusEmoji} NaturExpress EUDR Check (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
      `Status: ${verifyRes.satellite_status.toUpperCase()}`,
      `Est. Area: ${acres} Acres (${areaHa.toFixed(2)} ha)`,
      verifyRes.satellite_evidence?.falsePositiveMitigated
        ? `SAR Radar Verified: Shade-grown agroforestry confirmed`
        : verifyRes.satellite_evidence?.summary || '',
      healedFixes.length > 0 ? `Auto-Healed: ${healedFixes.join('; ')}` : '',
      kisanCardLine,
    ]
      .filter(Boolean)
      .join('\n');

    // Optional: log into whatsapp_intake_logs if table exists
    try {
      const supabase = getSupabaseAdmin();
      await supabase.from('legality_documents').insert({
        user_id: payload.userId || '00000000-0000-0000-0000-000000000000',
        doc_type: 'Other',
        document_number: `WA-${sender}-${Date.now()}`,
        issuing_authority: 'WhatsApp Field Bot',
        ocr_extracted_data: { sender, lat, lng, areaHa, verifyRes, healedFixes },
        verified_status: verifyRes.satellite_status === 'compliant' ? 'verified' : 'pending',
      });
    } catch {
      // Non-fatal if userId is unmapped in webhook test
    }

    await sendWhatsAppReply(sender, replyText);

    return NextResponse.json({
      received: true,
      from: sender,
      coordinates: { lat, lng },
      areaHa,
      healedFixes,
      verification: verifyRes,
      reply: replyText,
    });
  } catch (err) {
    console.error('[api/whatsapp/webhook] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'WhatsApp webhook error' },
      { status: 500 }
    );
  }
}
