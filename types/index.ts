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
  DirectFarmer = "DirectFarmer",
  Trader = "Trader",
  Wholesaler = "Wholesaler",
  Smallholder = "Smallholder",
  Cooperative = "Cooperative"
}

export enum PlotSize {
  Small = "Small",
  Large = "Large"
}

export type DocumentType = 
  | 'Due Diligence Statement' 
  | 'Supplier Declaration' 
  | 'Risk Assessment' 
  | 'GPS Report' 
  | 'DDS' 
  | 'Traceability Report' 
  | 'Compliance Certificate';

export interface ComplianceGap {
  id: string;
  area: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  description: string;
  impact: string;
  requiredAction: string;
}

export interface ComplianceRecommendation {
  id: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  category: string;
  title: string;
  description: string;
  estimatedCost: number;
  estimatedTime: number;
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
  plan: 'Free' | 'PayPerShipment' | 'Monthly';
  createdAt: string;
  onboarded: boolean;
  brandColor?: string;
  
  // New profile fields
  companyAddress?: string;
  companyCity?: string;
  companyState?: string;
  companyPincode?: string;
  companyGSTIN?: string;
  companyPhone?: string;
  contactPerson?: string;
  logoUrl?: string;
}

// --- EXPORTER FORM DATA (Hybrid: Supports Old & New) ---
export interface ExporterFormData {
  // Core Info
  companyName: string;
  productType: string;
  exportCountry: string;
  supplierType?: SupplierType;

  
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
  hasSupplierList: boolean;
  hasGPSData: boolean;
  hasLandRecords: boolean;
  hasThirdPartyCert: boolean;
  certificationBody?: string;
  deforestationRiskRegion: boolean;
}

// --- COMPLIANCE RESULT ---
export interface ComplianceScoreBreakdown {
  traceabilityRisk: number;
  documentationRisk: number;
  gpsRisk: number;
  certification: number;
  riskMitigation: number;
  countryRisk: number;
  commodityRisk: number;
  supplierRisk: number;
  deforestationRisk: number;
  supplyChainRisk: number;
}

export interface ComplianceResult {
  id: string;
  score: number;
  riskLevel: RiskLevel;
  timestamp: string;
  missingGaps: string[];
  recommendations: ComplianceRecommendation[];
  gaps: ComplianceGap[];
  estimatedTime: string;
  strengths: string[];

  scoreBreakdown?: ComplianceScoreBreakdown;
  deforestationRisk: number;
  supplyChainRisk: number;

  nextSteps?: {
    id: string;
    title: string;
    completed: boolean;
    deadline?: string;
  }[];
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
export interface FarmerCertification {
  id: string;
  name: string;
  issuingBody: string;
  issueDate: string;
  expiryDate?: string;
  certificateNumber?: string;
}

export interface FarmerRecord {
  id: string;
  name: string;
  farmLocation: string;
  country?: string;
  gpsCoordinates: string;
  landArea: number;

  landOwnershipType: 'Owned' | 'Leased' | 'Community';
  status: 'Active' | 'Inactive' | 'Pending';

  lastVerified: string;
  verifiedBy?: string;

  // Optional fields
  registrationNumber?: string;
  certifications?: FarmerCertification[];

  // EUDR-specific
  landRecordType?: string;
  landRecordFileName?: string;
  hasHarvestRights?: boolean;
  cropScientificName?: string;

  // System & Metadata
  createdAt?: string;
  updatedAt?: string;
  notes?: string;
  deforestationCheckPassed?: boolean;
  lastDeforestationCheck?: string;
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
  location?: string;
  productType?: string;
  gpsCoordinates?: string;
  landArea?: number;
  landRecords?: boolean;
  notes?: string;
  documents?: any[];
  lastVerified?: string;
  createdAt?: string;
  updatedAt?: string;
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
  buyerCountry?: string;
  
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
// --- SHIPMENT SYSTEM (Enterprise Package Generation) ---

export interface Shipment {
  id: string;
  user_id: string;
  
  // Shipment Info
  shipment_name: string;
  product_type: string;
  destination_country: string;
  
  // Farmer Data
  farmer_count: number;
  total_land_area: number;
  
  // Status
  status: 'draft' | 'processing' | 'completed' | 'paid';
  compliance_score?: number;
  risk_level?: string;
  
  // Generated Files
  pdf_url?: string;
  xml_url?: string;
  
  // Payment (Razorpay Integration)
  payment_status: 'unpaid' | 'paid' | 'refunded';
  amount_paid: number;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  
  // Timestamps
  created_at: string;
  updated_at?: string;
  completed_at?: string;
}

export interface ShipmentFarmer {
  id: string;
  shipment_id: string;
  user_id: string;
  
  // Farmer Identity
  farmer_name: string;
  farmer_id?: string;
  phone?: string;
  village?: string;
  district?: string;
  state?: string;
  
  // Land Details
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  plot_number?: string;
  survey_number?: string;
  
  // Verification Status
  gps_verified: boolean;
  satellite_status: 'pending' | 'compliant' | 'risk' | 'failed';
  satellite_checked_at?: string;
  deforestation_detected: boolean;
  
  // Additional Data
  crop_type: string;
  certification?: string;
  notes?: string;
  
  // Timestamps
  created_at: string;
  updated_at?: string;
}

// CSV Upload Types
export interface CSVFarmerRow {
  'Farmer Name': string;
  'Village': string;
  'District': string;
  'State': string;
  'GPS Latitude': number;
  'GPS Longitude': number;
  'Land Area (Hectares)': number;
  'Plot Number'?: string;
  'Survey Number'?: string;
  'Phone'?: string;
  'Crop Type'?: string;
}

export interface BulkUploadResult {
  success: boolean;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  errors: Array<{ row: number; error: string }>;
  shipment_id?: string;
}

// --- SATELLITE VERIFICATION TYPES ---
export interface SatelliteVerification {
  // Core Identity
  id: string;
  farmerId: string;
  farmerName: string;
  imageUrl?: string;
  createdAt: string;

    
  // Location
  latitude: number;
  longitude: number;
  coordinates?: { lat: number; lng: number };
  
  // Status
  status: 'compliant' | 'risk' | 'pending' | 'error';
  deforestationDetected: boolean;
  verificationDate: string;
  
  // Risk Assessment
  riskLevel?: 'low' | 'medium' | 'high';
  riskScore?: number;
  alertLevel?: 'none' | 'warning' | 'critical';
  
  // Forest Analysis
  forestCoverChange?: number;
  forestLossPercent?: number;
  ndvi2020?: number;
  ndvi2024?: number;
  
  // Confidence & Quality
  confidence?: number;
  message?: string;
  
  // Provider Info
  satelliteProvider?: string;
  imageDate?: string;
  
  // Additional Details
  details?: {
    landCoverType?: string;
    vegetationIndex?: number;
    changeDetected?: boolean;
    analysisDate?: string;
    imageResolution?: string;
    cloudCoverage?: number;
    [key: string]: any;
  };
}