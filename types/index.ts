// types/index.ts - FINAL PRODUCTION VERSION
// Combined "Pro" Logic + Compatibility with your Dashboard/Generator

// --- ENUMS (Better Type Safety) ---
export type PlanTier = 'Free' | 'Basic' | 'Pro' | 'Enterprise';

export enum RiskLevel { 
  Low = 'Low', 
  Medium = 'Medium', 
  High = 'High' 
}

export enum ProductType {
  Cattle = 'Cattle',
  Cocoa = 'Cocoa',
  Coffee = 'Coffee',
  OilPalm = 'Oil Palm',
  Rubber = 'Rubber',
  Soya = 'Soya',
  Wood = 'Wood'
}

export enum TraceabilityLevel { 
  None = 'None', 
  Basic = 'Basic', 
  Advanced = 'Advanced', 
  Blockchain = 'Blockchain' 
}

export enum SupplierType {
  Smallholder = 'Individual Smallholders',
  Cooperative = 'Farmer Cooperative',
  Trader = 'Local Aggregator/Trader',
  Wholesaler = 'International Wholesaler',
  Processor = 'Processing Facility/Mill',
  CorporateFarm = 'Large Corporate Farm',
  DirectFarmer = 'Direct Farmer',
  Unknown = 'Unknown'
}

export enum LandRecordType {
  RTC = 'RTC (Pahani)',
  Patta = 'Patta Passbook',
  Extract_7_12 = '7/12 Extract',
  Lease = 'Lease Deed',
  Other = 'Other Legal Document'
}

// --- USER & AUTH ---
export interface UserProfile {
  id: string;
  email: string;
  companyName: string;
  plan: PlanTier;
  createdAt: string;
  onboarded: boolean;
  stripeCustomerId?: string;     // Ready for payments
  stripeSubscriptionId?: string; // Ready for payments
  updatedAt?: string;
}

// --- EXPORTER FORM DATA (Hybrid: Supports Old & New) ---
export interface ExporterFormData {
  // Core Info
  companyName: string;
  productType: string;
  exportCountry: string;
  
  // Assessment Logic Fields (Backward Compatibility)
  supplyChainType: 'Direct' | 'Indirect';
  supplierCount: number;
  hasGPS: boolean;              // Kept for existing Assessment Page
  hasPolygons: boolean;         // Kept for existing Assessment Page
  traceabilitySystem: boolean;  // Kept for existing Assessment Page
  riskAssessmentConducted: boolean;
  deforestationFreeCert: boolean;

  // New Pro Fields (Optional for now)
  isFarmKnown?: boolean;
  isGpsAvailable?: boolean;
  isHighDeforestationRisk?: boolean;
  plotSize?: string;
  geolocationData?: string;
  traceabilityLevel?: TraceabilityLevel | string; // Flexible type
  annualVolume?: string;
  supplyChainComplexity?: 'Simple' | 'Moderate' | 'Complex';
}

// --- COMPLIANCE RESULT ---
export interface ComplianceScoreBreakdown {
  countryRisk?: number;
  commodityRisk?: number;
  supplierRisk?: number;
  traceabilityRisk?: number;
  documentationRisk?: number;
}

export interface ComplianceResult {
  score: number;
  riskLevel: RiskLevel;
  timestamp: string;
  missingGaps: string[];
  recommendations: string[];
  estimatedTime: string;
  
  // Advanced Reporting
  scoreBreakdown?: ComplianceScoreBreakdown;
  detailedBreakdown?: {
    traceabilityScore: number;
    documentationScore: number;
  };
}

// --- SATELLITE ENGINE ---
export interface SatelliteAnalysisResult {
  id: string;
  status: 'Compliant' | 'Non-Compliant' | 'Warning';
  confidence: number;
  date: string;
  
  // Advanced Fields
  coordinates?: { lat: number; lng: number };
  forestLossHectares?: number;
  baselineYear?: number;
  region?: string;
  riskLevel?: string;
  tileUrl?: string;
  
  // New Pro Fields
  deforestationDetected?: boolean;
  totalAreaHa?: number;
  message?: string;
}

// --- FARMERS & LAND RECORDS ---
export interface FarmerRecord {
  id: string;
  name: string;
  farmLocation: string;
  gpsCoordinates: string;
  landArea: number;
  status: 'Active' | 'Pending' | 'Inactive';
  
  // Pro Fields
  country?: string;
  landOwnershipType?: 'Owned' | 'Leased' | 'Community';
  landRecordType?: LandRecordType; // Using the new Enum
  landRecordFileName?: string;
  lastVerified?: string;
}

// --- SUPPLIERS ---
export interface Supplier {
  id: string;
  name: string;
  country: string;
  type: 'Farmer' | 'Cooperative' | 'Aggregator' | string; // Flexible
  riskTag: RiskLevel;
  lastAssessmentDate: string;
  status: 'Active' | 'Pending' | 'Blocked';
  
  // Pro Fields
  gpsAvailable?: boolean;
  contactPerson?: string;
  email?: string;
  phone?: string;
}

// --- DOCUMENTS ---
export interface GeneratedDocument {
  id: string;
  title: string;
  type: 'DDS' | 'Risk Assessment' | 'Supplier Declaration' | string;
  referenceNumber: string;
  date: string;
  status: 'Draft' | 'Final' | 'Submitted';
  fileSize: string;
  
  // Pro Fields
  url?: string;
  format?: 'PDF' | 'XML' | 'DOCX';
  downloads?: number;
}

// --- DDS GENERATOR (CRITICAL FIX) ---
// This matches your Generator Component EXACTLY
export interface DDSRequestData {
  companyName: string;          // Required for Generator
  countryOfProduction: string;  // Required for Generator
  hsCode: string;
  netMassKg: number;           // Fixed type (number)
  invoiceNumber: string;
  buyerName: string;
  buyerAddress: string;
  
  // Optional Fields
  certificationScheme?: string;
  relevantLegislation?: string;
  transportMode?: 'Sea' | 'Air' | 'Road' | 'Rail';
  buyerEORI?: string;
  portOfEntry?: string;
  shipmentDate?: string;
}

export interface DDSSubmission {
  id: string;
  referenceNumber: string;
  requestData?: DDSRequestData;
  xmlOutput?: string;
  status: 'Pending' | 'Approved';
}