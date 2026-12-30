import { NextRequest, NextResponse } from 'next/server';
import { sendContactSupportEmail } from '@/lib/serverEmail';
import { checkRateLimit } from '@/lib/rateLimit';

function sanitizeAttrTag(raw?: unknown, maxLen = 64): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
  return cleaned || undefined;
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';
    const rl = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }
    const body = await request.json();
    const { name, email, company, subject, message, category, attribution } = body as {
      name?: string;
      email?: string;
      company?: string;
      subject?: string;
      message?: string;
      category?: string;
      attribution?: {
        utm_source?: string;
        utm_medium?: string;
        utm_campaign?: string;
        hs?: string;
      };
    };

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }
    if (message.length > 5000) {
      return NextResponse.json({ error: 'Message is too long (max 5000 characters)' }, { status: 400 });
    }

    const result = await sendContactSupportEmail({
      name: name.trim(),
      email: email.trim(),
      company: company?.trim(),
      subject: subject?.trim(),
      message: message.trim(),
      category: category?.trim(),
      attribution: attribution
        ? {
            utm_source: sanitizeAttrTag(attribution.utm_source),
            utm_medium: sanitizeAttrTag(attribution.utm_medium),
            utm_campaign: sanitizeAttrTag(attribution.utm_campaign),
            hs: typeof attribution.hs === 'string' ? attribution.hs.replace(/[^0-9]/g, '').slice(0, 8) || undefined : undefined,
          }
        : undefined,
    });

    if (!result.success) {
      return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: result.data?.id });
  } catch (error) {
    console.error('[api/contact] Error:', error);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
