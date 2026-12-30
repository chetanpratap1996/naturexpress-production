import { Resend } from 'resend';

const FROM_ADDRESS = 'NatureXpress <noreply@eudr.naturexpress.in>';

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getResendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn('[serverEmail] RESEND_API_KEY not configured — email skipped');
    return null;
  }
  return new Resend(key);
}

export async function sendServerShipmentCreatedEmail(params: {
  to: string;
  companyName: string;
  shipmentName: string;
  farmerCount: number;
  shipmentId: string;
}) {
  const resend = getResendClient();
  if (!resend) return { success: true, simulated: true };

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eudr.naturexpress.in';
  const { data, error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to: params.to,
    subject: `Shipment Created: ${params.shipmentName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1a56db; color: white; padding: 24px; text-align: center;">
          <h2 style="margin:0;">Shipment Created</h2>
        </div>
        <div style="padding: 24px; background: #fff; border: 1px solid #e5e7eb;">
          <p>Hi ${escapeHtml(params.companyName)},</p>
          <p>Your EUDR shipment <strong>${escapeHtml(params.shipmentName)}</strong> (${Number(params.farmerCount || 0)} plots) has been created and queued for satellite verification.</p>
          <p style="margin-top: 20px;">
            <a href="${baseUrl}/shipments/${encodeURIComponent(params.shipmentId)}" style="background:#1a56db;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold;">View Shipment</a>
          </p>
        </div>
      </div>
    `,
  });

  if (error) return { success: false, error };
  return { success: true, data };
}

export async function sendServerShipmentReadyEmail(params: {
  to: string;
  companyName: string;
  shipmentName: string;
  farmerCount: number;
  compliantCount: number;
  shipmentId: string;
}) {
  const resend = getResendClient();
  if (!resend) return { success: true, simulated: true };

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eudr.naturexpress.in';
  const { data, error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to: params.to,
    subject: `EUDR Verification Complete: ${params.shipmentName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #16a34a; color: white; padding: 24px; text-align: center;">
          <h2 style="margin:0;">Verification Complete</h2>
        </div>
        <div style="padding: 24px; background: #fff; border: 1px solid #e5e7eb;">
          <p>Hi ${escapeHtml(params.companyName)},</p>
          <p>Satellite verification for <strong>${escapeHtml(params.shipmentName)}</strong> is complete: <strong>${Number(params.compliantCount || 0)}</strong> of <strong>${Number(params.farmerCount || 0)}</strong> plots are compliant.</p>
          <p style="margin-top: 20px;">
            <a href="${baseUrl}/shipments/${encodeURIComponent(params.shipmentId)}" style="background:#16a34a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold;">Open Shipment &amp; File DDS</a>
          </p>
        </div>
      </div>
    `,
  });

  if (error) return { success: false, error };
  return { success: true, data };
}

export async function sendTeamInvitationEmail(params: {
  to: string;
  inviterCompany: string;
  role: string;
}) {
  const resend = getResendClient();
  if (!resend) return { success: true, simulated: true };

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eudr.naturexpress.in';
  const { data, error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to: params.to,
    subject: `You're invited to join ${params.inviterCompany} on NatureXpress EUDR`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #0f1e3d; color: white; padding: 24px; text-align: center;">
          <h2 style="margin:0;">Team Invitation</h2>
        </div>
        <div style="padding: 24px; background: #fff; border: 1px solid #e5e7eb;">
          <p>Hello,</p>
          <p><strong>${escapeHtml(params.inviterCompany)}</strong> has invited you to collaborate on NatureXpress EUDR as a <strong>${escapeHtml(params.role)}</strong>.</p>
          <p>Sign up or log in with this email address (<strong>${escapeHtml(params.to)}</strong>) to access the workspace.</p>
          <p style="margin-top: 20px;">
            <a href="${baseUrl}/signup?email=${encodeURIComponent(params.to)}" style="background:#1a56db;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold;">Accept Invitation</a>
          </p>
        </div>
      </div>
    `,
  });

  if (error) return { success: false, error };
  return { success: true, data };
}

export async function sendContactSupportEmail(params: {
  name: string;
  email: string;
  company?: string;
  subject?: string;
  message: string;
  category?: string;
  attribution?: {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    hs?: string;
  };
}) {
  const resend = getResendClient();
  if (!resend) return { success: false, error: 'Email service is not configured on this server' };

  const cat = escapeHtml((params.category || 'GENERAL').toUpperCase());
  const { data, error } = await resend.emails.send({
    from: 'NatureXpress Contact <noreply@eudr.naturexpress.in>',
    to: 'support@naturexpress.in',
    replyTo: params.email,
    subject: `[Contact Form] ${cat}: ${params.subject || 'New Message'}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1d4ed8; color: white; padding: 24px;">
          <h2 style="margin: 0;">New Contact Form Submission</h2>
        </div>
        <div style="padding: 24px; background: white; border: 1px solid #e5e7eb;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; font-weight: bold;">Category:</td><td style="padding: 8px;">${cat}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Name:</td><td style="padding: 8px;">${escapeHtml(params.name)}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Email:</td><td style="padding: 8px;">${escapeHtml(params.email)}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Company:</td><td style="padding: 8px;">${escapeHtml(params.company || 'Not provided')}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Subject:</td><td style="padding: 8px;">${escapeHtml(params.subject || 'Not provided')}</td></tr>
            ${
              params.attribution?.utm_source || params.attribution?.utm_campaign || params.attribution?.hs
                ? `<tr><td style="padding: 8px; font-weight: bold;">Attribution:</td><td style="padding: 8px;">${escapeHtml(
                    [
                      params.attribution.utm_source ? `source=${params.attribution.utm_source}` : '',
                      params.attribution.utm_medium ? `medium=${params.attribution.utm_medium}` : '',
                      params.attribution.utm_campaign ? `campaign=${params.attribution.utm_campaign}` : '',
                      params.attribution.hs ? `hs=${params.attribution.hs}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  )}</td></tr>`
                : ''
            }
          </table>
          <div style="margin-top: 16px; padding: 16px; background: #f3f4f6; border-radius: 8px;">
            <p style="font-weight: bold; margin-top: 0;">Message:</p>
            <p style="white-space: pre-wrap; margin-bottom: 0;">${escapeHtml(params.message)}</p>
          </div>
        </div>
      </div>
    `,
  });

  if (error) return { success: false, error };
  return { success: true, data };
}

export async function sendFounderLeadAlert(params: {
  eventType: string;
  userEmail: string;
  companyName?: string;
  details: string;
  badge?: string;
}) {
  try {
    const resend = getResendClient();
    if (!resend) return { success: true, simulated: true };

    const to =
      process.env.FOUNDER_ALERT_EMAIL ||
      process.env.ADMIN_EMAILS?.split(',')[0]?.trim() ||
      'chetanpratap1996@gmail.com';
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eudr.naturexpress.in';
    const badge = params.badge || (params.eventType.toLowerCase().includes('payment') ? 'REVENUE' : 'LEAD');

    const { data, error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to,
      subject: `[${badge}] ${params.eventType}: ${params.companyName || params.userEmail}`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5e4de; border-radius: 12px; overflow: hidden;">
          <div style="background: #0d1411; color: #fff; padding: 18px 22px;">
            <span style="display:inline-block;font-size:10px;font-weight:800;letter-spacing:0.08em;color:#34d399;text-transform:uppercase;margin-bottom:4px;">NatureXpress ${escapeHtml(badge)} Alert</span>
            <h2 style="margin:0;font-size:18px;">${escapeHtml(params.eventType)}</h2>
          </div>
          <div style="padding: 20px 22px; background: #fff; color: #0f172a;">
            <p style="margin:0 0 8px;font-size:14px;"><strong>User:</strong> ${escapeHtml(params.userEmail)}</p>
            ${params.companyName ? `<p style="margin:0 0 8px;font-size:14px;"><strong>Company:</strong> ${escapeHtml(params.companyName)}</p>` : ''}
            <p style="margin:0 0 18px;font-size:14px;color:#334155;">${escapeHtml(params.details)}</p>
            <a href="${baseUrl}/admin" style="display:inline-block;background:#0f4c3a;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:700;">Open Admin Command Center →</a>
          </div>
        </div>
      `,
    });

    if (error) {
      console.warn('[serverEmail] founder alert failed:', error);
      return { success: false, error };
    }
    return { success: true, data };
  } catch (err) {
    console.warn('[serverEmail] founder alert exception:', err);
    return { success: false, error: err };
  }
}
