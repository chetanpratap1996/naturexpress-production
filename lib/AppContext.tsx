'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from './supabase';
import {
  ExporterFormData,
  ComplianceResult,
  UserProfile,
  GeneratedDocument,
  Supplier,
  FarmerRecord,
  SatelliteAnalysisResult,
  DDSSubmission,
  Shipment,
  ShipmentFarmer,
} from '@/types';

// ─── Corrected plan type — matches DB CHECK constraint ────────────────────────
export type PlanType = 'Free' | 'Basic' | 'Growth' | 'Pro' | 'Enterprise';

// ─── Extended UserProfile with billing fields ─────────────────────────────────
export interface UserProfileExtended extends Omit<UserProfile, 'plan' | 'logoUrl'> {
  plan: PlanType;
  billingPeriod: 'monthly' | 'quarterly' | 'annual';
  planStartedAt: string | null;
  planEndsAt: string | null;
  trialEndsAt: string | null;
  contactPerson: string;
  companyPhone: string;
  companyCity: string;
  companyState: string;
  companyPincode: string;
  companyGstin: string;
  logoUrl: string | null | undefined;
}

interface AppContextType {
  // User Management
  user: UserProfileExtended | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, companyName: string) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
  refreshUser: () => Promise<void>;

  // Assessment Management
  currentAssessment: ComplianceResult | null;
  currentFormData: ExporterFormData | null;
  setCurrentAssessment: (result: ComplianceResult, formData: ExporterFormData) => Promise<void>;
  assessments: Array<{ formData: ExporterFormData; result: ComplianceResult; timestamp: string }>;

  // Document Management
  documents: GeneratedDocument[];
  addDocument: (doc: Omit<GeneratedDocument, 'id'>) => Promise<void>;

  // Supplier Management
  suppliers: Supplier[];
  addSupplier: (supplier: Omit<Supplier, 'id' | 'createdAt'>) => Promise<void>;
  updateSupplier: (id: string, updates: Partial<Supplier>) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;

  // Farmer Management
  farmers: FarmerRecord[];
  addFarmer: (farmer: Omit<FarmerRecord, 'id' | 'createdAt'>) => Promise<void>;

  // Satellite Analysis
  satelliteResults: SatelliteAnalysisResult[];
  addSatelliteResult: (result: Omit<SatelliteAnalysisResult, 'id'>) => Promise<void>;

  // DDS Submissions
  ddsSubmissions: DDSSubmission[];
  addDDSSubmission: (submission: Omit<DDSSubmission, 'id' | 'createdAt'>) => Promise<void>;

  // Shipment Management
  shipments: Shipment[];
  addShipment: (
    shipmentName: string,
    farmers: Omit<ShipmentFarmer, 'id' | 'shipment_id' | 'user_id' | 'created_at' | 'updated_at'>[],
    productType?: string,
    destinationCountry?: string,
  ) => Promise<string | null>;
  getShipment: (shipmentId: string) => Promise<Shipment | null>;
  getShipmentFarmers: (shipmentId: string) => Promise<ShipmentFarmer[]>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// ─── Helper — map DB row to UserProfileExtended ───────────────────────────────
function mapUserRow(data: Record<string, unknown>): UserProfileExtended {
  return {
    id:             data.id as string,
    email:          data.email as string,
    companyName:    (data.company_name as string) || '',
    plan:           ((data.plan as string) || 'Free') as PlanType,
    billingPeriod:  ((data.billing_period as string) || 'monthly') as 'monthly' | 'annual',
    planStartedAt:  (data.plan_started_at as string | null) ?? null,
    planEndsAt:     (data.plan_ends_at as string | null) ?? null,
    trialEndsAt:    (data.trial_ends_at as string | null) ?? null,
    contactPerson:  (data.contact_person as string) || '',
    companyPhone:   (data.company_phone as string) || '',
    companyCity:    (data.company_city as string) || '',
    companyState:   (data.company_state as string) || '',
    companyPincode: (data.company_pincode as string) || '',
    companyGstin:   (data.company_gstin as string) || '',
    logoUrl:        (data.logo_url as string | null) ?? null,
    createdAt:      data.created_at as string,
    onboarded:      (data.onboarded as boolean) || false,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser]                           = useState<UserProfileExtended | null>(null);
  const [loading, setLoading]                     = useState(true);
  const [currentAssessment, setCurrentAssessmentState] = useState<ComplianceResult | null>(null);
  const [currentFormData, setCurrentFormDataState]     = useState<ExporterFormData | null>(null);
  const [assessments, setAssessments]             = useState<Array<{ formData: ExporterFormData; result: ComplianceResult; timestamp: string }>>([]);
  const [documents, setDocuments]                 = useState<GeneratedDocument[]>([]);
  const [suppliers, setSuppliers]                 = useState<Supplier[]>([]);
  const [farmers, setFarmers]                     = useState<FarmerRecord[]>([]);
  const [satelliteResults, setSatelliteResults]   = useState<SatelliteAnalysisResult[]>([]);
  const [ddsSubmissions, setDDSSubmissions]        = useState<DDSSubmission[]>([]);
  const [shipments, setShipments]                 = useState<Shipment[]>([]);

  // ── Auth listener — single source of session ─────────────────────────────
  useEffect(() => {
    let active = true;
    let lastLoadedId: string | null = null;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        if (lastLoadedId !== session.user.id) {
          lastLoadedId = session.user.id;
          loadUserProfile(session.user.id, session.user.email!);
        }
      } else {
        lastLoadedId = null;
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load supplemental data when user id is known
  useEffect(() => {
    if (user?.id) {
      loadUserData(user.id);
    }
  }, [user?.id]);

  // ── Load full profile including billing fields ─────────────────────────────
  const loadUserProfile = async (authId: string, email: string) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id,email,company_name,plan,billing_period,plan_started_at,plan_ends_at,trial_ends_at,contact_person,company_phone,company_city,company_state,company_pincode,company_gstin,logo_url,created_at,onboarded')
        .eq('id', authId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setUser(mapUserRow(data as Record<string, unknown>));
      } else {
        // Profile doesn't exist yet — create it
        const { data: newProfile, error: insertError } = await supabase
          .from('users')
          .insert({ id: authId, email, company_name: '', plan: 'Free', onboarded: false })
          .select('id,email,company_name,plan,billing_period,plan_started_at,plan_ends_at,trial_ends_at,contact_person,company_phone,company_city,company_state,company_pincode,company_gstin,logo_url,created_at,onboarded')
          .single();

        if (insertError) throw insertError;
        setUser(mapUserRow(newProfile as Record<string, unknown>));
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : JSON.stringify(error);
      if (!msg.includes('Failed to fetch') && !msg.includes('AbortError')) {
        console.error('Error loading user profile:', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Public method to force-refresh user profile (after plan upgrade etc) ──
  const refreshUser = async () => {
    if (!user?.id) return;
    await loadUserProfile(user.id, user.email);
  };

  // ── Auth methods ──────────────────────────────────────────────────────────
  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  };

  const signup = async (email: string, password: string, companyName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { company_name: companyName } },
    });
    if (error) throw new Error(error.message);
  };

  const logout = async () => {
    setUser(null);
    setCurrentAssessmentState(null);
    setCurrentFormDataState(null);
    setAssessments([]);
    setDocuments([]);
    setSuppliers([]);
    setFarmers([]);
    setSatelliteResults([]);
    setDDSSubmissions([]);
    setShipments([]);
    await supabase.auth.signOut();
    window.location.replace('/');
  };

  // ── Load supplemental data (not profile) ──────────────────────────────────
  const loadUserData = async (userId: string) => {
    try {
      // Assessments (localStorage legacy — keep for backwards compat)
      const savedAssessments = localStorage.getItem('nx_assessments');
      if (savedAssessments) setAssessments(JSON.parse(savedAssessments));

      // Run all queries in parallel — do not await sequentially
      const [supplierRes, docRes, farmerRes, satRes, ddsRes, shipRes] = await Promise.all([
        supabase.from('suppliers').select('*').eq('user_id', userId).is('deleted_at', null).order('created_at', { ascending: false }),
        supabase.from('documents').select('*').eq('user_id', userId).is('deleted_at', null).order('created_at', { ascending: false }),
        supabase.from('farmers').select('*').eq('user_id', userId).is('deleted_at', null).order('created_at', { ascending: false }),
        supabase.from('satellite_analyses').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
        supabase.from('dds_submissions').select('*').eq('user_id', userId).is('deleted_at', null).order('created_at', { ascending: false }),
        supabase.from('shipments').select('*').eq('user_id', userId).is('deleted_at', null).order('created_at', { ascending: false }),
      ]);

      if (supplierRes.data) {
        setSuppliers(supplierRes.data.map(s => ({
          id: s.id,
          name: s.name,
          location: s.location || '',
          country: s.country,
          type: s.product_type,
          riskTag: s.risk_tag,
          lastAssessmentDate: s.created_at,
          status: 'Active' as const,
          gpsAvailable: s.gps_available,
          contactPerson: s.contact_person,
          email: s.email,
          phone: s.phone,
        })));
      }

      if (docRes.data) {
        setDocuments(docRes.data.map(d => ({
          id: d.id,
          title: d.filename,
          type: d.document_type,
          referenceNumber: d.id.substring(0, 8).toUpperCase(),
          date: d.created_at,
          status: 'Final' as const,
          fileSize: d.size ? `${Math.round(d.size / 1024)}KB` : '0KB',
          url: d.url,
          format: d.format || 'PDF',
          downloads: d.downloads || 0,
        })));
      }

      if (farmerRes.data) {
        setFarmers(farmerRes.data.map(f => ({
          id: f.id,
          name: f.name,
          farmLocation: f.farm_location,
          gpsCoordinates: f.gps_coordinates,
          landArea: f.land_area,
          status: f.status || 'Active',
          country: f.country,
          landOwnershipType: 'Owned' as const,
          landRecordType: f.land_record_type,
          landRecordFileName: f.land_record_file_url,
          lastVerified: f.last_verified,
        })));
      }

      if (satRes.data) {
        setSatelliteResults(satRes.data.map(s => ({
          id: s.id,
          status: s.status,
          confidence: s.risk_score || 0,
          date: s.created_at,
          coordinates: { lat: 0, lng: 0 },
          forestLossHectares: 0,
          deforestationDetected: s.deforestation_detected,
          totalAreaHa: s.total_area_ha || 0,
          message: s.message,
        })));
      }

      if (ddsRes.data) {
        setDDSSubmissions(ddsRes.data.map(d => ({
          id: d.id,
          referenceNumber: d.reference_number,
          status: d.status || 'Draft',
          requestData: {
            companyName: '',
            countryOfProduction: 'India',
            hsCode: d.hs_code,
            netMassKg: d.net_mass_kg,
            invoiceNumber: d.invoice_number,
            buyerName: d.buyer_name,
            buyerAddress: d.buyer_address,
          },
          xmlOutput: d.xml_content,
        })));
      }

      if (shipRes.data) setShipments(shipRes.data as Shipment[]);

    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  // ── Assessment ────────────────────────────────────────────────────────────
  const setCurrentAssessment = async (result: ComplianceResult, formData: ExporterFormData) => {
    setCurrentAssessmentState(result);
    setCurrentFormDataState(formData);
    const newAssessment = {
      formData,
      result: { ...result, timestamp: new Date().toISOString() },
      timestamp: new Date().toISOString(),
    };
    const updated = [newAssessment, ...assessments];
    setAssessments(updated);
    localStorage.setItem('nx_assessments', JSON.stringify(updated));
  };

  // ── Document ──────────────────────────────────────────────────────────────
  const addDocument = async (doc: Omit<GeneratedDocument, 'id'>) => {
    if (!user?.id) return;
    try {
      const { error } = await supabase.from('documents').insert({
        user_id: user.id,
        document_type: doc.type,
        filename: doc.title,
        content: '',
        url: doc.url,
        format: doc.format || 'PDF',
        size: parseInt(doc.fileSize) || 0,
      });
      if (error) throw error;
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error adding document:', error);
    }
  };

  // ── Supplier ──────────────────────────────────────────────────────────────
  const addSupplier = async (supplier: Omit<Supplier, 'id' | 'createdAt'>) => {
    if (!user?.id) return;
    try {
      const { error } = await supabase.from('suppliers').insert({
        user_id: user.id,
        name: supplier.name || '',
        location: '',
        country: supplier.country || '',
        product_type: (supplier as Record<string, unknown>).type || '',
        gps_available: false,
        risk_tag: supplier.riskTag || 'Low',
        contact_person: supplier.contactPerson || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        traceability: '',
      });
      if (error) throw error;
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error adding supplier:', error);
    }
  };

  const updateSupplier = async (id: string, updates: Partial<Supplier>) => {
    if (!user?.id) return;
    try {
      const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (updates.name)    updateData.name     = updates.name;
      if (updates.country) updateData.country  = updates.country;
      if (updates.riskTag) updateData.risk_tag = updates.riskTag;
      const { error } = await supabase.from('suppliers').update(updateData).eq('id', id);
      if (error) throw error;
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error updating supplier:', error);
    }
  };

  const deleteSupplier = async (id: string) => {
    if (!user?.id) return;
    try {
      await supabase.from('suppliers').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error deleting supplier:', error);
    }
  };

  // ── Farmer ────────────────────────────────────────────────────────────────
  const addFarmer = async (farmer: Omit<FarmerRecord, 'id' | 'createdAt'>) => {
    if (!user?.id) return;
    try {
      const { error } = await supabase.from('farmers').insert({
        user_id: user.id,
        name: farmer.name,
        farm_location: farmer.farmLocation,
        country: farmer.country,
        gps_coordinates: farmer.gpsCoordinates,
        land_area: farmer.landArea,
        land_record_type: farmer.landRecordType,
        status: farmer.status || 'Active',
        last_verified: farmer.lastVerified,
      });
      if (error) throw error;
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error adding farmer:', error);
    }
  };

  // ── Satellite ─────────────────────────────────────────────────────────────
  const addSatelliteResult = async (result: Omit<SatelliteAnalysisResult, 'id'>) => {
    if (!user?.id) return;
    try {
      const { error } = await supabase.from('satellite_analyses').insert({
        user_id: user.id,
        coordinates: `${result.coordinates?.lat || 0},${result.coordinates?.lng || 0}`,
        status: result.status,
        deforestation_detected: result.deforestationDetected || false,
        last_forest_loss_year: null,
        total_area_ha: result.totalAreaHa || 0,
        risk_score: result.confidence,
        message: result.message || '',
      });
      if (error) throw error;
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error adding satellite result:', error);
    }
  };

  // ── DDS — fixed: status is 'Draft' not 'Pending' ─────────────────────────
  const addDDSSubmission = async (submission: Omit<DDSSubmission, 'id' | 'createdAt'>) => {
    if (!user?.id) return;
    try {
      const { error } = await supabase.from('dds_submissions').insert({
        user_id:          user.id,
        reference_number: submission.referenceNumber,
        hs_code:          submission.requestData?.hsCode || '',
        net_mass_kg:      submission.requestData?.netMassKg || 0,
        invoice_number:   submission.requestData?.invoiceNumber || '',
        buyer_name:       submission.requestData?.buyerName || '',
        buyer_address:    submission.requestData?.buyerAddress || '',
        buyer_country:    submission.requestData?.buyerCountry || 'Germany',
        xml_content:      submission.xmlOutput || '',
        status:           'Draft',  // Fixed: was incorrectly 'Pending'
      });
      if (error) throw error;
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error adding DDS submission:', error);
    }
  };

  // ── Shipment — fixed: no longer hardcodes Coffee/Germany ─────────────────
  const addShipment = async (
    shipmentName: string,
    farmers: Omit<ShipmentFarmer, 'id' | 'shipment_id' | 'user_id' | 'created_at' | 'updated_at'>[],
    productType = 'Coffee',
    destinationCountry = 'Germany',
  ): Promise<string | null> => {
    if (!user?.id) return null;
    try {
      const totalLandArea = farmers.reduce((sum, f) => sum + f.land_area_hectares, 0);

      const { data: shipment, error: shipmentError } = await supabase
        .from('shipments')
        .insert({
          user_id:             user.id,
          shipment_name:       shipmentName,
          product_type:        productType,
          destination_country: destinationCountry,
          farmer_count:        farmers.length,
          total_land_area:     totalLandArea,
          status:              'draft',
          payment_status:      'unpaid',
          amount_paid:         0,
        })
        .select()
        .single();

      if (shipmentError) throw shipmentError;

      if (farmers.length > 0) {
        const farmersWithIds = farmers.map(f => ({
          shipment_id:          shipment.id,
          user_id:              user.id,
          farmer_name:          f.farmer_name,
          farmer_id:            f.farmer_id ?? null,
          phone:                f.phone ?? null,
          village:              f.village ?? null,
          district:             f.district ?? null,
          state:                f.state ?? null,
          gps_latitude:         f.gps_latitude,
          gps_longitude:        f.gps_longitude,
          land_area_hectares:   f.land_area_hectares,
          plot_number:          f.plot_number ?? null,
          survey_number:        f.survey_number ?? null,
          gps_verified:         f.gps_verified ?? false,
          satellite_status:     f.satellite_status ?? 'pending',
          deforestation_detected: f.deforestation_detected ?? false,
          crop_type:            f.crop_type ?? 'Coffee',
          certification:        f.certification ?? null,
          notes:                f.notes ?? null,
        }));

        const { error: farmersError } = await supabase
          .from('shipment_farmers')
          .insert(farmersWithIds);
        if (farmersError) throw farmersError;
      }

      // Audit log
      await supabase.from('audit_log').insert({
        user_id:    user.id,
        action:     'SHIPMENT_CREATED',
        table_name: 'shipments',
        record_id:  shipment.id,
        new_values: { shipment_name: shipmentName, product_type: productType, farmer_count: farmers.length },
      });

      await loadUserData(user.id);
      return shipment.id;
    } catch (error) {
      console.error('Error creating shipment:', error);
      return null;
    }
  };

  const getShipment = async (shipmentId: string): Promise<Shipment | null> => {
    try {
      const { data, error } = await supabase
        .from('shipments').select('*').eq('id', shipmentId).single();
      if (error) throw error;
      return data as Shipment;
    } catch (error) {
      console.error('Error fetching shipment:', error);
      return null;
    }
  };

  const getShipmentFarmers = async (shipmentId: string): Promise<ShipmentFarmer[]> => {
    try {
      const { data, error } = await supabase
        .from('shipment_farmers').select('*').eq('shipment_id', shipmentId).is('deleted_at', null);
      if (error) throw error;
      return data as ShipmentFarmer[];
    } catch (error) {
      console.error('Error fetching shipment farmers:', error);
      return [];
    }
  };

  return (
    <AppContext.Provider value={{
      user,
      login, signup, logout, loading, refreshUser,
      currentAssessment, currentFormData, setCurrentAssessment, assessments,
      documents, addDocument,
      suppliers, addSupplier, updateSupplier, deleteSupplier,
      farmers, addFarmer,
      satelliteResults, addSatelliteResult,
      ddsSubmissions, addDDSSubmission,
      shipments, addShipment, getShipment, getShipmentFarmers,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
