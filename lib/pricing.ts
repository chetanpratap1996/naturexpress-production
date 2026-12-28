// lib/pricing.ts — Single Source of Truth for NatureXpress EUDR Pricing & Quotas

export type PlanKey = 'Free' | 'Growth' | 'Pro' | 'Enterprise';
export type BillingPeriod = 'quarterly' | 'annual';

export interface CanonicalPlan {
  key: PlanKey;
  name: string;
  pricePaise: {
    quarterly?: number;
    annual?: number;
  };
  displayPrice: string;
  displayPeriod: string;
  subNote: string;
  maxShipments: number;
  maxFarmersTotal: number;
  maxSatelliteChecks: number;
  maxDds: number;
  bulkImport: boolean;
  selfServe: boolean;
}

export const CANONICAL_PLANS: Record<PlanKey, CanonicalPlan> = {
  Free: {
    key: 'Free',
    name: 'Free Trial (5 Plots)',
    pricePaise: {},
    displayPrice: '₹0',
    displayPeriod: 'one-time trial',
    subNote: '5-plot satellite check · No credit card required',
    maxShipments: 1,
    maxFarmersTotal: 5,
    maxSatelliteChecks: 5,
    maxDds: 0,
    bulkImport: false,
    selfServe: false,
  },
  Growth: {
    key: 'Growth',
    name: 'Growth',
    pricePaise: { quarterly: 2499900 }, // ₹24,999/quarter
    displayPrice: '₹24,999',
    displayPeriod: '/quarter',
    subNote: '~₹8,333/month · GST invoice via Razorpay',
    maxShipments: 15,
    maxFarmersTotal: 500,
    maxSatelliteChecks: 1000,
    maxDds: 15,
    bulkImport: true,
    selfServe: true,
  },
  Pro: {
    key: 'Pro',
    name: 'Pro Annual',
    pricePaise: { annual: 8900000 }, // ₹89,000/year
    displayPrice: '₹89,000',
    displayPeriod: '/year',
    subNote: '~₹7,417/month · Save ₹10,996 vs quarterly',
    maxShipments: 60,
    maxFarmersTotal: 2500,
    maxSatelliteChecks: 5000,
    maxDds: 60,
    bulkImport: true,
    selfServe: true,
  },
  Enterprise: {
    key: 'Enterprise',
    name: 'Managed White-Label / Enterprise',
    pricePaise: { annual: 25000000 }, // Starting at ₹2,50,000/year (custom sales-assisted)
    displayPrice: 'From ₹2,50,000',
    displayPeriod: '/year',
    subNote: 'Own-brand passport · Contracted bands · Dedicated SLA',
    maxShipments: 1000,
    maxFarmersTotal: 10000,
    maxSatelliteChecks: 25000,
    maxDds: 1000,
    bulkImport: true,
    selfServe: false,
  },
};

export const RAZORPAY_PLAN_PRICES: Record<string, Partial<Record<BillingPeriod, number>>> = {
  Growth: { quarterly: CANONICAL_PLANS.Growth.pricePaise.quarterly },
  Pro: { annual: CANONICAL_PLANS.Pro.pricePaise.annual },
};

export function getSelfServeAmountPaise(plan: string, billingPeriod: string): number | null {
  const row = RAZORPAY_PLAN_PRICES[plan];
  if (!row) return null;
  if (billingPeriod !== 'quarterly' && billingPeriod !== 'annual') return null;
  const amount = row[billingPeriod];
  return typeof amount === 'number' && amount > 0 ? amount : null;
}

export function formatINRFromPaise(paise: number | null | undefined): string {
  const rupees = Math.round(Number(paise ?? 0) / 100);
  return `₹${rupees.toLocaleString('en-IN')}`;
}
