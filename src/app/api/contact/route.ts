import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, company, subject, message, category } = body;

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Send notification email to support team
    const { Resend } = await import('resend');
    const resend = new Resend(process.env.RESEND_API_KEY);

    const { data, error } = await resend.emails.send({
      from: 'NatureXpress Contact <noreply@eudr.naturexpress.in>',
      to: 'support@naturexpress.in',
      replyTo: email,
      subject: `[Contact Form] ${(category ? String(category) : 'GENERAL').toUpperCase()}: ${subject || 'New Message'}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1d4ed8; color: white; padding: 24px;">
            <h2 style="margin: 0;">New Contact Form Submission</h2>
          </div>
          <div style="padding: 24px; background: white; border: 1px solid #e5e7eb;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px; font-weight: bold; color: #374151; width: 140px;">Category:</td>
                <td style="padding: 8px; color: #1d4ed8; font-weight: bold; text-transform: uppercase;">${category}</td>
              </tr>
              <tr style="background: #f9fafb;">
                <td style="padding: 8px; font-weight: bold; color: #374151;">Name:</td>
                <td style="padding: 8px;">${name}</td>
              </tr>
              <tr>
                <td style="padding: 8px; font-weight: bold; color: #374151;">Email:</td>
                <td style="padding: 8px;"><a href="mailto:${email}">${email}</a></td>
              </tr>
              <tr style="background: #f9fafb;">
                <td style="padding: 8px; font-weight: bold; color: #374151;">Company:</td>
                <td style="padding: 8px;">${company || 'Not provided'}</td>
              </tr>
              <tr>
                <td style="padding: 8px; font-weight: bold; color: #374151;">Subject:</td>
                <td style="padding: 8px;">${subject || 'Not provided'}</td>
              </tr>
            </table>
            
            <div style="margin-top: 16px; padding: 16px; background: #f3f4f6; border-radius: 8px;">
              <p style="font-weight: bold; color: #374151; margin-top: 0;">Message:</p>
              <p style="color: #4b5563; white-space: pre-wrap; margin-bottom: 0;">${message}</p>
            </div>

            <div style="margin-top: 16px; padding: 12px; background: #dbeafe; border-radius: 8px; font-size: 13px; color: #1e40af;">
              📧 Reply directly to this email to respond to ${name} at ${email}
            </div>
          </div>
          <div style="padding: 16px; text-align: center; color: #9ca3af; font-size: 12px;">
            Submitted: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
          </div>
        </div>
      `,
    });

    // Also send auto-reply to user
    await resend.emails.send({
      from: 'NatureXpress Support <noreply@eudr.naturexpress.in>',
      to: email,
      subject: 'We received your message — NatureXpress',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1d4ed8; color: white; padding: 24px; text-align: center;">
            <h2 style="margin: 0;">Thank You, ${name}!</h2>
          </div>
          <div style="padding: 30px; background: white;">
            <p style="font-size: 16px; color: #374151;">
              We've received your message and will respond within <strong>24 hours</strong> (business hours: Mon–Fri, 9 AM – 6 PM IST).
            </p>
            
            <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0; font-weight: bold; color: #374151;">Your message summary:</p>
              <p style="margin: 8px 0 0; color: #6b7280; font-size: 14px;">${message.substring(0, 200)}${message.length > 200 ? '...' : ''}</p>
            </div>

            <p style="color: #374151;">
              If you need immediate assistance, call us at <strong>+91 80771 70715</strong>
            </p>
            
            <div style="text-align: center; margin-top: 24px;">
              <a href="https://eudr.naturexpress.in/dashboard" 
                 style="background: #1d4ed8; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                Go to Dashboard
              </a>
            </div>
          </div>
          <div style="padding: 16px; text-align: center; color: #9ca3af; font-size: 12px; border-top: 1px solid #e5e7eb;">
            © 2026 NatureXpress. All rights reserved.
          </div>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending contact email:', error);
      // Return success anyway - we don't want to block the user
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Contact API error:', error);
    // Return success to not block user experience
    return NextResponse.json({ success: true });
  }
}
