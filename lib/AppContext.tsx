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

interface AppContextType {
  // User Management
  user: UserProfile | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, companyName: string) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;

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
    farmers: Omit<ShipmentFarmer, 'id' | 'shipment_id' | 'user_id' | 'created_at' | 'updated_at'>[]
  ) => Promise<string | null>;
  getShipment: (shipmentId: string) => Promise<Shipment | null>;
  getShipmentFarmers: (shipmentId: string) => Promise<ShipmentFarmer[]>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentAssessment, setCurrentAssessmentState] = useState<ComplianceResult | null>(null);
  const [currentFormData, setCurrentFormDataState] = useState<ExporterFormData | null>(null);
  const [assessments, setAssessments] = useState<Array<{ formData: ExporterFormData; result: ComplianceResult; timestamp: string }>>([]);
  const [documents, setDocuments] = useState<GeneratedDocument[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [farmers, setFarmers] = useState<FarmerRecord[]>([]);
  const [satelliteResults, setSatelliteResults] = useState<SatelliteAnalysisResult[]>([]);
  const [ddsSubmissions, setDDSSubmissions] = useState<DDSSubmission[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);

  // ── Auth listener — this is the ONLY place session is loaded ─────────────
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        loadUserProfile(session.user.id, session.user.email!);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadUserProfile(session.user.id, session.user.email!);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load user data whenever user changes
  useEffect(() => {
    if (user?.id) {
      loadUserData(user.id);
    }
  }, [user?.id]);

  // ── Load profile from public.users ───────────────────────────────────────
  const loadUserProfile = async (authId: string, email: string) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', authId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setUser({
          id: data.id,
          email: data.email,
          companyName: data.company_name || '',
          plan: data.plan || 'Free',
          createdAt: data.created_at,
          onboarded: data.onboarded || false,
        });
      } else {
        // Profile doesn't exist yet (trigger may not have fired) — create it
        const { data: newProfile, error: insertError } = await supabase
          .from('users')
          .insert({ id: authId, email, company_name: '', plan: 'Free', onboarded: false })
          .select()
          .single();

        if (insertError) throw insertError;

        setUser({
          id: newProfile.id,
          email: newProfile.email,
          companyName: newProfile.company_name || '',
          plan: newProfile.plan || 'Free',
          createdAt: newProfile.created_at,
          onboarded: newProfile.onboarded || false,
        });
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  // ── LOGIN with email + password ───────────────────────────────────────────
  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    // onAuthStateChange listener above handles the rest
  };

  // ── SIGNUP with email + password + company name ───────────────────────────
  const signup = async (email: string, password: string, companyName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { company_name: companyName }, // passed to trigger via raw_user_meta_data
      },
    });
    if (error) throw new Error(error.message);
    // Trigger on auth.users insert creates the public.users row automatically
    // onAuthStateChange listener handles session + profile load
  };

  // ── LOGOUT ────────────────────────────────────────────────────────────────
  const logout = async () => {
    // 1. Clear all local state FIRST so UI reacts immediately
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

    // 2. Sign out from Supabase (clears session cookie + localStorage)
    await supabase.auth.signOut();

    // 3. Hard redirect AFTER signOut completes — window.location.replace
    //    prevents back-button from returning to dashboard
    window.location.replace('/');
  };

  // ── Load all user data from Supabase ──────────────────────────────────────
  const loadUserData = async (userId: string) => {
    try {
      // Assessments (localStorage legacy)
      const savedAssessments = localStorage.getItem('nx_assessments');
      if (savedAssessments) setAssessments(JSON.parse(savedAssessments));

      // Suppliers
      const { data: supplierData } = await supabase
        .from('suppliers')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (supplierData) {
        setSuppliers(supplierData.map(s => ({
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

      // Documents
      const { data: docData } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (docData) {
        setDocuments(docData.map(d => ({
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

      // Farmers
      const { data: farmerData } = await supabase
        .from('farmers')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (farmerData) {
        setFarmers(farmerData.map(f => ({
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

      // Satellite analyses
      const { data: satData } = await supabase
        .from('satellite_analyses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (satData) {
        setSatelliteResults(satData.map(s => ({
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

      // DDS submissions
      const { data: ddsData } = await supabase
        .from('dds_submissions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (ddsData) {
        setDDSSubmissions(ddsData.map(d => ({
          id: d.id,
          referenceNumber: d.reference_number,
          status: d.status || 'Pending',
          requestData: {
            companyName: user?.companyName || '',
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

      // Shipments
      const { data: shipmentData } = await supabase
        .from('shipments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (shipmentData) setShipments(shipmentData as Shipment[]);

    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  // ── All other methods unchanged ───────────────────────────────────────────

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

  const addSupplier = async (supplier: any) => {
    if (!user?.id) return;
    try {
      const { error } = await supabase.from('suppliers').insert({
        user_id: user.id,
        name: supplier.name || '',
        location: '',
        country: supplier.country || '',
        product_type: supplier.type || '',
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
      const updateData: any = { updated_at: new Date().toISOString() };
      if (updates.name) updateData.name = updates.name;
      if (updates.country) updateData.country = updates.country;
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
      const { error } = await supabase.from('suppliers').delete().eq('id', id);
      if (error) throw error;
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error deleting supplier:', error);
    }
  };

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

  const addDDSSubmission = async (submission: Omit<DDSSubmission, 'id' | 'createdAt'>) => {
    if (!user?.id) return;
    try {
      const { error } = await supabase.from('dds_submissions').insert({
        user_id: user.id,
        reference_number: submission.referenceNumber,
        hs_code: submission.requestData?.hsCode || '',
        net_mass_kg: submission.requestData?.netMassKg || 0,
        invoice_number: submission.requestData?.invoiceNumber || '',
        buyer_name: submission.requestData?.buyerName || '',
        buyer_address: submission.requestData?.buyerAddress || '',
        xml_content: submission.xmlOutput || '',
        status: submission.status || 'Pending',
      });
      if (error) throw error;
      await loadUserData(user.id);
    } catch (error) {
      console.error('Error adding DDS submission:', error);
    }
  };

  const addShipment = async (
    shipmentName: string,
    farmers: Omit<ShipmentFarmer, 'id' | 'shipment_id' | 'user_id' | 'created_at' | 'updated_at'>[]
  ): Promise<string | null> => {
    if (!user?.id) return null;
    try {
      const totalLandArea = farmers.reduce((sum, f) => sum + f.land_area_hectares, 0);
      const { data: shipment, error: shipmentError } = await supabase
        .from('shipments')
        .insert({
          user_id: user.id,
          shipment_name: shipmentName,
          product_type: 'Coffee',
          destination_country: 'Germany',
          farmer_count: farmers.length,
          total_land_area: totalLandArea,
          status: 'draft',
          payment_status: 'unpaid',
          amount_paid: 0,
        })
        .select()
        .single();
      if (shipmentError) throw shipmentError;

      const farmersWithShipmentId = farmers.map(f => ({
        shipment_id: shipment.id,
        user_id: user.id,
        farmer_name: f.farmer_name,
        farmer_id: f.farmer_id,
        phone: f.phone,
        village: f.village,
        district: f.district,
        state: f.state,
        gps_latitude: f.gps_latitude,
        gps_longitude: f.gps_longitude,
        land_area_hectares: f.land_area_hectares,
        plot_number: f.plot_number,
        survey_number: f.survey_number,
        gps_verified: f.gps_verified,
        satellite_status: f.satellite_status,
        deforestation_detected: f.deforestation_detected,
        crop_type: f.crop_type,
        certification: f.certification,
        notes: f.notes,
      }));

      const { error: farmersError } = await supabase
        .from('shipment_farmers')
        .insert(farmersWithShipmentId);
      if (farmersError) throw farmersError;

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
        .from('shipment_farmers').select('*').eq('shipment_id', shipmentId);
      if (error) throw error;
      return data as ShipmentFarmer[];
    } catch (error) {
      console.error('Error fetching shipment farmers:', error);
      return [];
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        login,
        signup,
        logout,
        loading,
        currentAssessment,
        currentFormData,
        setCurrentAssessment,
        assessments,
        documents,
        addDocument,
        suppliers,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        farmers,
        addFarmer,
        satelliteResults,
        addSatelliteResult,
        ddsSubmissions,
        addDDSSubmission,
        shipments,
        addShipment,
        getShipment,
        getShipmentFarmers,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
