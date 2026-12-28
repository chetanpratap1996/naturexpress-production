import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function isConfigured(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !/YOUR_|placeholder|changeme/i.test(trimmed);
}

export async function GET() {
  const whatsappCloudApi = Boolean(
    isConfigured(process.env.WHATSAPP_APP_SECRET) &&
      isConfigured(process.env.WHATSAPP_VERIFY_TOKEN) &&
      isConfigured(process.env.WHATSAPP_ACCESS_TOKEN) &&
      isConfigured(process.env.WHATSAPP_PHONE_NUMBER_ID)
  );

  const configured = {
    supabase: isConfigured(process.env.NEXT_PUBLIC_SUPABASE_URL) && isConfigured(process.env.SUPABASE_SERVICE_ROLE_KEY),
    sentinel: isConfigured(process.env.SENTINEL_HUB_CLIENT_ID) && isConfigured(process.env.SENTINEL_HUB_CLIENT_SECRET),
    razorpay:
      isConfigured(process.env.RAZORPAY_KEY_ID) &&
      isConfigured(process.env.RAZORPAY_KEY_SECRET) &&
      isConfigured(process.env.RAZORPAY_WEBHOOK_SECRET),
    gemini: isConfigured(process.env.GEMINI_API_KEY),
    resend: isConfigured(process.env.RESEND_API_KEY),
    cron: isConfigured(process.env.CRON_SECRET),
    whatsappCloudApi,
  };

  let dbConnected = false;
  if (configured.supabase) {
    try {
      const sb = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );
      const { error } = await sb.from('plan_limits').select('plan').limit(1);
      dbConnected = !error;
    } catch {
      dbConnected = false;
    }
  }

  return NextResponse.json({
    status: configured.supabase && dbConnected ? 'ok' : 'degraded',
    dbConnected,
    timestamp: new Date().toISOString(),
    whatsappMode: whatsappCloudApi ? 'cloud_api' : 'free_deep_link',
    services: configured,
  });
}
