'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import Papa from 'papaparse';
import { Upload, CheckCircle, AlertCircle, FileText, Download } from 'lucide-react';
import { ShipmentFarmer } from '@/types';

export default function ShipmentsPage() {
  const router = useRouter();
  const { user, addShipment } = useApp();
  
  const [shipmentName, setShipmentName] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ShipmentFarmer[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'upload' | 'preview' | 'success'>('upload');

  useEffect(() => {
    if (!user) {
      router.push('/');
    }
  }, [user, router]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Redirecting...</div>
      </div>
    );
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCsvFile(file);
      parseCSV(file);
    }
  };

  const parseCSV = (file: File) => {
    setIsProcessing(true);
    setErrors([]);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        validateAndTransformData(results.data as any[]);
      },
      error: (error) => {
        setErrors([`CSV parsing error: ${error.message}`]);
        setIsProcessing(false);
      },
    });
  };

  const validateAndTransformData = async (rows: any[]) => {
    const validatedFarmers: ShipmentFarmer[] = [];
    const validationErrors: string[] = [];

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      const rowNum = index + 2;

      if (!row['Farmer Name']) {
        validationErrors.push(`Row ${rowNum}: Missing Farmer Name`);
        continue;
      }

      const lat = parseFloat(row['GPS Latitude']);
      const lng = parseFloat(row['GPS Longitude']);
      const area = parseFloat(row['Land Area (Hectares)']);

      if (isNaN(lat) || lat < -90 || lat > 90) {
        validationErrors.push(`Row ${rowNum}: Invalid GPS Latitude`);
        continue;
      }

      if (isNaN(lng) || lng < -180 || lng > 180) {
        validationErrors.push(`Row ${rowNum}: Invalid GPS Longitude`);
        continue;
      }

      if (isNaN(area) || area <= 0) {
        validationErrors.push(`Row ${rowNum}: Invalid Land Area`);
        continue;
      }

      validatedFarmers.push({
        id: '',
        shipment_id: '',
        user_id: user.id,
        farmer_name: row['Farmer Name']?.trim() || '',
        village: row['Village']?.trim() || '',
        district: row['District']?.trim() || '',
        state: row['State']?.trim() || '',
        gps_latitude: lat,
        gps_longitude: lng,
        land_area_hectares: area,
        plot_number: row['Plot Number']?.trim(),
        survey_number: row['Survey Number']?.trim(),
        phone: row['Phone']?.trim(),
        crop_type: row['Crop Type']?.trim() || 'Coffee',
        gps_verified: false,
        satellite_status: 'pending',
        deforestation_detected: false,
        created_at: new Date().toISOString(),
      });
    }

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setIsProcessing(false);
      return;
    }

    console.log(`🛰️ Running satellite verification for ${validatedFarmers.length} farmers...`);
    
    try {
      const { batchCheckSatellite } = await import('@/lib/satelliteService');
      
      const farmersToCheck = validatedFarmers.map((f, index) => ({
        id: index.toString(),
        lat: f.gps_latitude,
        lng: f.gps_longitude,
      }));

      const satelliteResults = await batchCheckSatellite(farmersToCheck);

      validatedFarmers.forEach((farmer, index) => {
        const result = satelliteResults.get(index.toString());
        if (result) {
          farmer.satellite_status = result.status;
          farmer.deforestation_detected = result.deforestationDetected;
          farmer.gps_verified = true;
        }
      });

      console.log(`✅ Satellite verification complete!`);
      console.log(`🟢 Compliant: ${validatedFarmers.filter(f => f.satellite_status === 'compliant').length}`);
      console.log(`🔴 Risk: ${validatedFarmers.filter(f => f.satellite_status === 'risk').length}`);
      console.log(`🟡 Pending: ${validatedFarmers.filter(f => f.satellite_status === 'pending').length}`);

    } catch (error) {
      console.error('Satellite verification error:', error);
    }

    setParsedData(validatedFarmers);
    setStep('preview');
    setIsProcessing(false);
  };

  const downloadTemplate = () => {
    const template = `Farmer Name,Village,District,State,GPS Latitude,GPS Longitude,Land Area (Hectares),Plot Number,Survey Number,Phone,Crop Type
Rajesh Kumar,Kadakola,Chikmagalur,Karnataka,13.3161,75.7720,2.5,Plot-001,Survey-123,9876543210,Coffee
Priya Devi,Mudigere,Hassan,Karnataka,13.1333,75.6333,1.8,Plot-002,Survey-124,9876543211,Coffee
Manjunath,Sakleshpur,Hassan,Karnataka,12.9411,75.7847,3.2,Plot-003,Survey-125,9876543212,Coffee`;

    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'farmer_upload_template.csv';
    a.click();
  };

  const createShipment = async () => {
    if (!shipmentName.trim()) {
      setErrors(['Please enter a shipment name']);
      return;
    }

    setIsProcessing(true);

    try {
      const shipmentId = await addShipment(shipmentName, parsedData);
      
      if (shipmentId) {
        console.log('Shipment created successfully:', shipmentId);
        
        // ✅ TRIGGER: Shipment Created Email
        try {
          const { data: userData } = await supabase
            .from('users')
            .select('email_settings')
            .eq('id', user.id)
            .single();

          const emailSettings = userData?.email_settings 
            ? JSON.parse(userData.email_settings) 
            : { shipmentCreated: true };

          if (emailSettings.shipmentCreated) {
            await fetch('/api/email/shipment-created', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: user.email,
                companyName: user.companyName,
                shipmentName: shipmentName,
                farmerCount: parsedData.length,
                shipmentId: shipmentId,
              }),
            });
            console.log('✅ Shipment created email sent');
          }
        } catch (emailError) {
          console.error('Failed to send shipment created email:', emailError);
        }

        // ✅ TRIGGER: Shipment Ready Email (since satellite is already done)
        try {
          const { data: userData } = await supabase
            .from('users')
            .select('email_settings')
            .eq('id', user.id)
            .single();

          const emailSettings = userData?.email_settings 
            ? JSON.parse(userData.email_settings) 
            : { shipmentReady: true };

          if (emailSettings.shipmentReady) {
            const compliantCount = parsedData.filter(f => f.satellite_status === 'compliant').length;
            
            await fetch('/api/email/shipment-ready', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: user.email,
                companyName: user.companyName,
                shipmentName: shipmentName,
                farmerCount: parsedData.length,
                compliantCount: compliantCount,
                shipmentId: shipmentId,
              }),
            });
            console.log('✅ Shipment ready email sent');
          }
        } catch (emailError) {
          console.error('Failed to send shipment ready email:', emailError);
        }

        setStep('success');
      } else {
        setErrors(['Failed to create shipment. Please try again.']);
      }
    } catch (error) {
      console.error('Shipment creation error:', error);
      setErrors(['An error occurred while creating the shipment.']);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Bulk Farmer Upload</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-gray-600 hover:text-gray-900"
          >
            ← Back to Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-center gap-4">
          <div className={`flex items-center gap-2 ${step === 'upload' ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'upload' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
              1
            </div>
            <span className="font-medium">Upload CSV</span>
          </div>
          <div className="w-16 h-0.5 bg-gray-300"></div>
          <div className={`flex items-center gap-2 ${step === 'preview' ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'preview' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
              2
            </div>
            <span className="font-medium">Preview Data</span>
          </div>
          <div className="w-16 h-0.5 bg-gray-300"></div>
          <div className={`flex items-center gap-2 ${step === 'success' ? 'text-green-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'success' ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>
              3
            </div>
            <span className="font-medium">Complete</span>
          </div>
        </div>

        {step === 'upload' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="bg-white rounded-xl border-2 border-dashed border-gray-300 p-12 text-center">
              <Upload className="mx-auto text-gray-400 mb-4" size={48} />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Upload Farmer Data CSV
              </h3>
              <p className="text-gray-600 mb-6">
                {isProcessing ? 
                  '🛰️ Verifying GPS coordinates via satellite...' : 
                  'Drag and drop your CSV file here, or click to browse'
                }
              </p>
              
              {isProcessing ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-center gap-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                    <span className="text-sm text-gray-600">
                      Running satellite verification...
                    </span>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                    ℹ️ This may take 30-60 seconds for large uploads. 
                    We're checking each GPS coordinate against satellite imagery.
                  </div>
                </div>
              ) : (
                <>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="csv-upload"
                    disabled={isProcessing}
                  />
                  <label
                    htmlFor="csv-upload"
                    className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold cursor-pointer hover:bg-blue-700"
                  >
                    Choose File
                  </label>
                </>
              )}
              
              {csvFile && !isProcessing && (
                <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-600">
                  <FileText size={16} />
                  <span>{csvFile.name}</span>
                </div>
              )}
            </div>

            <button
              onClick={downloadTemplate}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium"
            >
              <Download size={20} />
              Download CSV Template
            </button>

            {errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="text-red-600 shrink-0 mt-0.5" size={20} />
                  <div>
                    <h4 className="font-semibold text-red-900 mb-2">Validation Errors</h4>
                    <ul className="text-sm text-red-700 space-y-1">
                      {errors.map((error, i) => (
                        <li key={i}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                Shipment Details
              </h3>
              <div className="max-w-md">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Shipment Name *
                </label>
                <input
                  type="text"
                  value={shipmentName}
                  onChange={(e) => setShipmentName(e.target.value)}
                  placeholder="e.g., March 2026 - Germany Export"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="text-green-600" size={24} />
                <div className="flex-1">
                  <h4 className="font-semibold text-green-900">
                    {parsedData.length} Farmers Ready to Import
                  </h4>
                  <p className="text-sm text-green-700">
                    Total Land Area: {parsedData.reduce((sum, f) => sum + f.land_area_hectares, 0).toFixed(2)} hectares
                  </p>
                  <div className="flex gap-4 mt-2 text-sm">
                    <span className="text-green-700">
                      🟢 Compliant: {parsedData.filter(f => f.satellite_status === 'compliant').length}
                    </span>
                    <span className="text-red-700">
                      🔴 Risk: {parsedData.filter(f => f.satellite_status === 'risk').length}
                    </span>
                    <span className="text-yellow-700">
                      🟡 Pending: {parsedData.filter(f => f.satellite_status === 'pending').length}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Farmer Name</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Village</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">District</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">GPS</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Land (Ha)</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Satellite</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {parsedData.slice(0, 10).map((farmer, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">{farmer.farmer_name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{farmer.village}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{farmer.district}</td>
                        <td className="px-4 py-3 text-sm font-mono text-gray-600">
                          {farmer.gps_latitude.toFixed(4)}, {farmer.gps_longitude.toFixed(4)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">{farmer.land_area_hectares}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            farmer.satellite_status === 'compliant' ? 'bg-green-100 text-green-800' :
                            farmer.satellite_status === 'risk' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {farmer.satellite_status === 'compliant' ? '✅' :
                             farmer.satellite_status === 'risk' ? '⚠️' : '⏳'}
                            {' '}
                            {farmer.satellite_status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedData.length > 10 && (
                <div className="px-4 py-3 bg-gray-50 text-sm text-gray-600 text-center">
                  Showing 10 of {parsedData.length} farmers
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setStep('upload')}
                className="px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
              >
                ← Back
              </button>
              <button
                onClick={createShipment}
                disabled={isProcessing || !shipmentName.trim()}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {isProcessing ? 'Creating Shipment...' : 'Create Shipment'}
              </button>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="max-w-2xl mx-auto text-center space-y-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="text-green-600" size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                Shipment Created Successfully!
              </h3>
              <p className="text-gray-600">
                {parsedData.length} farmers have been added to your shipment with satellite verification complete
              </p>
              <p className="text-sm text-green-600 mt-2">
                ✅ Confirmation emails sent to {user.email}
              </p>
            </div>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => router.push('/shipments/list')}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                View All Shipments
              </button>
              <button
                onClick={() => {
                  setStep('upload');
                  setCsvFile(null);
                  setParsedData([]);
                  setShipmentName('');
                }}
                className="px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
              >
                Upload Another
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}