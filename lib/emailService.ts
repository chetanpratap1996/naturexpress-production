"use client";

// CRITICAL: This must be a client component to avoid server-side evaluation issues
import { Resend } from 'resend';

// Safe environment variable access
const getResendKey = () => {
  if (typeof window === 'undefined') {
    // Server-side - should never happen with "use client" but safety first
    return null;
  }
  // Client-side - check if key is available
  return process.env.NEXT_PUBLIC_RESEND_API_KEY || null;
};

// Lazy initialization - only create Resend when actually needed
let resendInstance: Resend | null = null;

const getResend = () => {
  if (resendInstance) return resendInstance;
  
  const key = getResendKey();
  if (!key) {
    console.warn('⚠️  RESEND_API_KEY not configured');
    return null;
  }
  
  try {
    resendInstance = new Resend(key);
    console.log('✅ Resend initialized');
    return resendInstance;
  } catch (error) {
    console.error('Failed to initialize Resend:', error);
    return null;
  }
};

export interface SendPaymentReceiptParams {
  to: string;
  companyName: string;
  invoiceNumber: string;
  amount: number;
  paymentId: string;
  shipmentName: string;
  farmerCount: number;
  invoiceAttachment?: Buffer;
}

export interface SendShipmentReadyParams {
  to: string;
  companyName: string;
  shipmentName: string;
  farmerCount: number;
  compliantCount: number;
  shipmentId: string;
}

export interface SendShipmentCreatedParams {
  to: string;
  companyName: string;
  shipmentName: string;
  farmerCount: number;
  shipmentId: string;
}

export async function sendPaymentReceiptEmail(params: SendPaymentReceiptParams) {
  const resend = getResend();
  if (!resend) {
    console.log('📧 [SIMULATED] Payment receipt email to:', params.to);
    return { success: true, simulated: true };
  }
  
  try {
    const { data, error } = await resend.emails.send({
      from: 'NatureXpress <noreply@eudr.naturexpress.in>',
      to: params.to,
      subject: `Payment Successful - Invoice ${params.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #16a34a; color: white; padding: 30px; text-align: center;">
            <h1>Payment Successful!</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi ${params.companyName},</p>
            <p>Your payment has been successfully processed.</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Payment Details</h3>
              <p><strong>Invoice:</strong> ${params.invoiceNumber}</p>
              <p><strong>Amount:</strong> ₹${params.amount.toLocaleString('en-IN')}</p>
              <p><strong>Payment ID:</strong> ${params.paymentId}</p>
              <p><strong>Shipment:</strong> ${params.shipmentName}</p>
              <p><strong>Farmers:</strong> ${params.farmerCount}</p>
            </div>
            <p>Best regards,<br>The NatureXpress Team</p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending payment receipt email:', error);
      return { success: false, error };
    }

    console.log('Payment receipt email sent:', data);
    return { success: true, data };
  } catch (error) {
    console.error('Error sending payment receipt email:', error);
    return { success: false, error };
  }
}

export async function sendShipmentReadyEmail(params: SendShipmentReadyParams) {
  const resend = getResend();
  if (!resend) {
    console.log('📧 [SIMULATED] Shipment ready email to:', params.to);
    return { success: true, simulated: true };
  }
  
  try {
    const { data, error } = await resend.emails.send({
      from: 'NatureXpress <noreply@eudr.naturexpress.in>',
      to: params.to,
      subject: `Your shipment "${params.shipmentName}" is ready!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1d4ed8; color: white; padding: 30px; text-align: center;">
            <h1>Your Shipment is Ready! 🎉</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi ${params.companyName},</p>
            <p>Great news! Your shipment "${params.shipmentName}" has been processed.</p>
            <div style="background: #dbeafe; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Verification Results</h3>
              <p><strong>Total Farmers:</strong> ${params.farmerCount}</p>
              <p><strong>Compliant:</strong> ${params.compliantCount}</p>
              <p><strong>Rate:</strong> ${((params.compliantCount / params.farmerCount) * 100).toFixed(1)}%</p>
            </div>
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://eudr.naturexpress.in/shipments/${params.shipmentId}" 
                 style="background: #1d4ed8; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                Download Package
              </a>
            </div>
            <p>Best regards,<br>The NatureXpress Team</p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending shipment ready email:', error);
      return { success: false, error };
    }

    console.log('Shipment ready email sent:', data);
    return { success: true, data };
  } catch (error) {
    console.error('Error sending shipment ready email:', error);
    return { success: false, error };
  }
}

export async function sendWelcomeEmail(to: string, companyName: string) {
  const resend = getResend();
  if (!resend) {
    console.log('📧 [SIMULATED] Welcome email to:', to);
    return { success: true, simulated: true };
  }
  
  try {
    const { data, error } = await resend.emails.send({
      from: 'NatureXpress <noreply@eudr.naturexpress.in>',
      to: to,
      subject: 'Welcome to NatureXpress! 🌱',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #16a34a; color: white; padding: 30px; text-align: center;">
            <h1>Welcome to NatureXpress!</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi ${companyName},</p>
            <p>Thank you for signing up! We're excited to help you achieve EUDR compliance.</p>
            <p>Best regards,<br>The NatureXpress Team</p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending welcome email:', error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return { success: false, error };
  }
}

export async function sendShipmentCreatedEmail(params: SendShipmentCreatedParams) {
  const resend = getResend();
  if (!resend) {
    console.log('📧 [SIMULATED] Shipment created email to:', params.to);
    return { success: true, simulated: true };
  }
  
  try {
    const { data, error } = await resend.emails.send({
      from: 'NatureXpress <noreply@eudr.naturexpress.in>',
      to: params.to,
      subject: `Shipment "${params.shipmentName}" Created Successfully`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1d4ed8; color: white; padding: 30px; text-align: center;">
            <h1>Shipment Created!</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi ${params.companyName},</p>
            <p>Your shipment "${params.shipmentName}" has been created successfully.</p>
            <p><strong>Farmers Uploaded:</strong> ${params.farmerCount}</p>
            <p>Satellite verification is now running (takes 2-5 minutes).</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://eudr.naturexpress.in/shipments/${params.shipmentId}" 
                 style="background: #1d4ed8; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                View Shipment
              </a>
            </div>
            <p>Best regards,<br>The NatureXpress Team</p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending shipment created email:', error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error sending shipment created email:', error);
    return { success: false, error };
  }
}
