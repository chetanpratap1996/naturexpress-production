// lib/buyerWebhook.ts — Signed EU Buyer Reference Push & Reusable Supplier Passport Payload
// Allows EU importers' ERPs (SAP, Odoo, custom) to ingest NatureXpress DDS references,
// verification numbers, and multi-sensor risk evidence via HMAC-SHA256 signed webhooks.

import { createHmac, timingSafeEqual } from 'crypto';

export type BuyerWebhookEventType =
  | 'dds.prepared'
  | 'dds.submitted'
  | 'dds.reference_available'
  | 'passport.shared'
  | 'watchtower.alert';

export interface BuyerWebhookPayload {
  eventId: string;
  eventType: BuyerWebhookEventType;
  occurredAt: string;
  shipmentId: string;
  internalReferenceNumber: string;
  tracesReferenceNumber?: string | null;
  tracesVerificationNumber?: string | null;
  hsCode: string;
  productType: string;
  netWeightKg: number;
  originCountry: string;
  plotCount: number;
  totalAreaHa: number;
  whispRiskCategory: 'low' | 'high' | 'more_info_needed';
  yieldPlausibilityStatus: 'plausible' | 'elevated' | 'implausible' | 'insufficient_data';
  passportUrl: string;
  dataResidencyNote: string;
}

export function signBuyerWebhookPayload(rawBody: string, secret: string, timestampSec: number): string {
  const signedContent = `${timestampSec}.${rawBody}`;
  const digest = createHmac('sha256', secret).update(signedContent, 'utf-8').digest('hex');
  return `t=${timestampSec},v1=${digest}`;
}

export function verifyBuyerWebhookSignature(
  rawBody: string,
  headerValue: string,
  secret: string,
  maxSkewSec = 300
): boolean {
  if (!secret || !headerValue) return false;
  const parts = Object.fromEntries(
    headerValue.split(',').map((pair) => {
      const idx = pair.indexOf('=');
      return idx > 0 ? [pair.slice(0, idx).trim(), pair.slice(idx + 1).trim()] : ['', ''];
    })
  );
  const ts = Number(parts.t);
  const sig = parts.v1;
  if (!Number.isFinite(ts) || !sig) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > maxSkewSec) return false;

  const expected = createHmac('sha256', secret).update(`${ts}.${rawBody}`, 'utf-8').digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf-8');
  const sigBuf = Buffer.from(sig, 'utf-8');
  if (expectedBuf.length !== sigBuf.length) return false;
  return timingSafeEqual(expectedBuf, sigBuf);
}
