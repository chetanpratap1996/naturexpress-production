import { Resend } from 'resend';
import { render } from '@react-email/render';
import { PaymentReceiptEmail, ShipmentReadyEmail } from './emailTemplates';

const resend = new Resend(process.env.RESEND_API_KEY);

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

export async function sendPaymentReceiptEmail(params: SendPaymentReceiptParams) {
  try {
    const emailHtml = render(
      PaymentReceiptEmail({
        companyName: params.companyName,
        invoiceNumber: params.invoiceNumber,
        amount: params.amount,
        paymentId: params.paymentId,
        shipmentName: params.shipmentName,
        farmerCount: params.farmerCount,
      })
    );

    const attachments = params.invoiceAttachment
      ? [
          {
            filename: `Invoice_${params.invoiceNumber}.pdf`,
            content: params.invoiceAttachment,
          },
        ]
      : [];

    const emailData: any = {
      from: 'NatureXpress <noreply@naturexpress.com>',
      to: params.to,
      subject: `Payment Successful - Invoice ${params.invoiceNumber}`,
      html: emailHtml,
    };

    if (attachments.length > 0) {
      emailData.attachments = attachments;
    }

    const { data, error } = await resend.emails.send(emailData);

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

export interface SendShipmentReadyParams {
  to: string;
  companyName: string;
  shipmentName: string;
  farmerCount: number;
  compliantCount: number;
  shipmentId: string;
}

export async function sendShipmentReadyEmail(params: SendShipmentReadyParams) {
  try {
    const emailHtml = render(
      ShipmentReadyEmail({
        companyName: params.companyName,
        shipmentName: params.shipmentName,
        farmerCount: params.farmerCount,
        compliantCount: params.compliantCount,
        shipmentId: params.shipmentId,
      })
    );

    const emailData: any = {
      from: 'NatureXpress <noreply@naturexpress.com>',
      to: params.to,
      subject: `Your shipment "${params.shipmentName}" is ready!`,
      html: emailHtml,
    };

    const { data, error } = await resend.emails.send(emailData);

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

// Welcome email for new users
export async function sendWelcomeEmail(to: string, companyName: string) {
  try {
    const emailData: any = {
      from: 'NatureXpress <noreply@naturexpress.com>',
      to: to,
      subject: 'Welcome to NatureXpress! 🌱',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #16a34a; color: white; padding: 30px; text-align: center;">
            <h1 style="margin: 0;">Welcome to NatureXpress!</h1>
          </div>
          <div style="padding: 30px;">
            <p>Hi ${companyName},</p>
            <p>Thank you for signing up! We're excited to help you achieve EUDR compliance.</p>
            <p><strong>What you can do now:</strong></p>
            <ul>
              <li>Upload your first farmer CSV file</li>
              <li>Get automatic satellite verification</li>
              <li>Download professional compliance packages</li>
            </ul>
            <p>Need help getting started? Check out our quick start guide.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://naturexpress.com/shipments" style="background: #16a34a; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; display: inline-block;">Create Your First Shipment</a>
            </div>
            <p>Best regards,<br>The NatureXpress Team</p>
          </div>
        </div>
      `,
    };

    const { data, error } = await resend.emails.send(emailData);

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

/* =========================
   ADD THIS AT THE END
   (TOP LEVEL — NOT INSIDE ANY FUNCTION)
========================= */

export interface SendShipmentCreatedParams {
  to: string;
  companyName: string;
  shipmentName: string;
  farmerCount: number;
  shipmentId: string;
}

export async function sendShipmentCreatedEmail(params: SendShipmentCreatedParams) {
  try {
    const emailData: any = {
      from: 'NatureXpress <noreply@naturexpress.com>',
      to: params.to,
      subject: `Shipment "${params.shipmentName}" Created Successfully`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1d4ed8; color: white; padding: 30px; text-align: center;">
            <h1 style="margin: 0;">Shipment Created!</h1>
          </div>
          <div style="padding: 30px; background: white;">
            <p style="font-size: 16px;">Hi ${params.companyName},</p>
            
            <p style="font-size: 16px;">
              Your shipment <strong>"${params.shipmentName}"</strong> has been created successfully.
            </p>
            
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #1d4ed8;">Shipment Details</h3>
              <p style="margin: 8px 0;"><strong>Shipment Name:</strong> ${params.shipmentName}</p>
              <p style="margin: 8px 0;"><strong>Farmers Uploaded:</strong> ${params.farmerCount}</p>
              <p style="margin: 8px 0;"><strong>Status:</strong> Processing</p>
            </div>
            
            <p style="font-size: 16px;"><strong>What's happening now:</strong></p>
            <ul style="font-size: 15px; line-height: 1.8;">
              <li>📡 Satellite verification is running (takes 2-5 minutes)</li>
              <li>🗺️ GPS coordinates being validated</li>
              <li>🌳 Checking for deforestation since Dec 2020</li>
            </ul>
            
            <p style="font-size: 16px;">
              You'll receive another email when satellite verification is complete!
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://naturexpress.com/shipments/${params.shipmentId}" 
                 style="background: #1d4ed8; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                View Shipment Details
              </a>
            </div>
            
            <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">
              Best regards,<br>
              The NatureXpress Team
            </p>
          </div>
          <div style="background: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="font-size: 12px; color: #6b7280; margin: 0;">
              © 2026 NatureXpress. All rights reserved.
            </p>
          </div>
        </div>
      `,
    };

    const { data, error } = await resend.emails.send(emailData);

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
