'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { Download, ArrowLeft, CheckCircle, AlertCircle, MapPin, FileSpreadsheet, /* other imports */ } from 'lucide-react';
import { Shipment, ShipmentFarmer } from '@/types';
import { generateShipmentPDF } from '@/lib/pdfGenerator';
import { generateTracesXML, generateTracesFilename } from '@/lib/tracesXMLGenerator';
import { loadRazorpayScript, createRazorpayOrder, openRazorpayCheckout, verifyRazorpayPayment } from '@/lib/razorpayService';
import { supabase } from '@/lib/supabase';
import dynamic from 'next/dynamic';
import { generateInvoicePDF, generateInvoiceNumber, calculateInvoiceAmounts } from '@/lib/invoiceGenerator';
import { sendPaymentReceiptEmail } from '@/lib/emailService';
import { exportShipmentFarmersToExcel, ExportFarmer } from '@/lib/excelExportService';

// Dynamically import map to avoid SSR issues
const FarmerMap = dynamic(() => import('@/components/FarmerMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[500px] flex items-center justify-center bg-gray-100 rounded-lg">
      <div className="text-gray-500">Loading map...</div>
    </div>
  ),
});

export default function ShipmentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, getShipment, getShipmentFarmers } = useApp();
  
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [farmers, setFarmers] = useState<ShipmentFarmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatingXML, setGeneratingXML] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push('/');
      return;
    }
    loadShipmentData();
  }, [user, params.id]);

  const loadShipmentData = async () => {
    try {
      const shipmentId = params.id as string;
      const [shipmentData, farmersData] = await Promise.all([
        getShipment(shipmentId),
        getShipmentFarmers(shipmentId)
      ]);
      
      if (shipmentData) setShipment(shipmentData);
      setFarmers(farmersData);
    } catch (error) {
      console.error('Error loading shipment:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
  if (!shipment || !user) return;
  
  setGenerating(true);
  try {
    // Fetch user profile for company details
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();
    
    const companyDetails = userData ? {
      address: userData.company_address,
      city: userData.company_city,
      state: userData.company_state,
      pincode: userData.company_pincode,
      phone: userData.company_phone,
      gstin: userData.company_gstin,
      logoUrl: userData.logo_url,
      brandColor: userData.brand_color || '#1d4ed8',
    } : undefined;
    
    const pdfBlob = await generateShipmentPDF(
      shipment, 
      farmers, 
      user.companyName,
      companyDetails
    );
    
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${shipment.shipment_name.replace(/\s+/g, '_')}_Compliance_Package.pdf`;
    link.click();
    
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error generating PDF:', error);
    alert('Failed to generate PDF. Please try again.');
  } finally {
    setGenerating(false);
  }
};

  const handleDownloadXML = async () => {
    if (!shipment || !user) return;
    
    setGeneratingXML(true);
    try {
      const xmlData = {
        companyName: user.companyName,
        companyAddress: 'India',
        productType: shipment.product_type,
        hsCode: '0901',
        netMass: shipment.total_land_area * 1000,
        originCountry: 'IN',
        farmers: farmers,
        shipmentReference: shipment.id,
        dateOfProduction: new Date().toISOString().split('T')[0],
      };

      const xmlContent = generateTracesXML(xmlData);
      
      const blob = new Blob([xmlContent], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = generateTracesFilename(shipment.id);
      link.click();
      
      URL.revokeObjectURL(url);
      
      alert('TRACES XML file downloaded successfully!');
    } catch (error) {
      console.error('Error generating XML:', error);
      alert('Failed to generate XML. Please try again.');
    } finally {
      setGeneratingXML(false);
    }
  };

  const handleDownloadCompletePackage = async () => {
  if (!shipment || !user) return;
  
  setGenerating(true);
  setGeneratingXML(true);
  
  try {
    // Fetch user profile for company details
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();
    
    const companyDetails = userData ? {
      address: userData.company_address,
      city: userData.company_city,
      state: userData.company_state,
      pincode: userData.company_pincode,
      phone: userData.company_phone,
      gstin: userData.company_gstin,
      logoUrl: userData.logo_url,
    } : undefined;
    
    // Generate XML content
    const xmlContent = generateTracesXML({
      companyName: user.companyName,
      companyAddress: companyDetails?.address || 'India',
      productType: shipment.product_type,
      hsCode: '0901',
      netMass: shipment.total_land_area * 1000,
      originCountry: 'IN',
      farmers: farmers,
      shipmentReference: shipment.id,
      dateOfProduction: new Date().toISOString().split('T')[0],
    });
    
    // Generate PDF with company details
    const pdfBlob = await generateShipmentPDF(
      shipment, 
      farmers, 
      user.companyName,
      companyDetails
    );
    
    // Download PDF
    const pdfUrl = URL.createObjectURL(pdfBlob);
    const pdfLink = document.createElement('a');
    pdfLink.href = pdfUrl;
    pdfLink.download = `${shipment.shipment_name.replace(/\s+/g, '_')}_Compliance_Package.pdf`;
    pdfLink.click();
    URL.revokeObjectURL(pdfUrl);
    
    // Download XML (with slight delay)
    setTimeout(() => {
      const xmlBlob = new Blob([xmlContent], { type: 'application/xml' });
      const xmlUrl = URL.createObjectURL(xmlBlob);
      const xmlLink = document.createElement('a');
      xmlLink.href = xmlUrl;
      xmlLink.download = generateTracesFilename(shipment.id);
      xmlLink.click();
      URL.revokeObjectURL(xmlUrl);
    }, 500);
    
    alert('Complete compliance package downloaded! (PDF + TRACES XML)');
    
  } catch (error) {
    console.error('Error generating package:', error);
    alert('Failed to generate complete package. Please try again.');
  } finally {
    setGenerating(false);
    setGeneratingXML(false);
  }
};

  const handlePayAndDownload = async () => {
  if (!shipment || !user) return;

  // Check if already paid
  if (shipment.payment_status === 'paid') {
    handleDownloadCompletePackage();
    return;
  }

  setProcessingPayment(true);

  try {
    // Load Razorpay script
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      alert('Failed to load payment gateway. Please check your internet connection.');
      setProcessingPayment(false);
      return;
    }

    // Create Razorpay order
    const amount = 1999900; // ₹19,999 in paise
    const orderData = {
      amount: amount,
      currency: 'INR',
      receipt: `shipment_${shipment.id.substring(0, 8)}`,
      notes: {
        shipmentId: shipment.id,
        companyName: user.companyName,
        farmerCount: shipment.farmer_count.toString(),
      }
    };

    const order = await createRazorpayOrder(orderData);

    // Open Razorpay checkout
    openRazorpayCheckout(
      order.id,
      amount,
      async (paymentResponse) => {
        // Payment successful
        console.log('Payment successful:', paymentResponse);

        // Verify payment on server
        const verified = await verifyRazorpayPayment(paymentResponse);

        if (verified) {
          // Calculate amounts with GST
          const amounts = calculateInvoiceAmounts(19999);
          
          // Generate invoice number
          const invoiceNumber = generateInvoiceNumber();
          const invoiceDate = new Date().toLocaleDateString('en-IN');
          const paymentDate = new Date().toLocaleDateString('en-IN');

          // Update shipment payment status in database
          const { error: updateError } = await supabase
            .from('shipments')
            .update({
              payment_status: 'paid',
              amount_paid: amounts.total,
              razorpay_order_id: order.id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
              status: 'completed',
              completed_at: new Date().toISOString(),
            })
            .eq('id', shipment.id);

          if (!updateError) {
            // Generate invoice PDF
            try {
              const invoiceData = {
                invoiceNumber: invoiceNumber,
                invoiceDate: invoiceDate,
                companyName: user.companyName,
                companyAddress: 'India', // Will be updated when we add profile
                companyEmail: user.email,
                shipmentName: shipment.shipment_name,
                shipmentReference: shipment.id.substring(0, 12).toUpperCase(),
                farmerCount: shipment.farmer_count,
                landArea: shipment.total_land_area,
                amount: amounts.amount,
                gst: amounts.gst,
                total: amounts.total,
                paymentId: paymentResponse.razorpay_payment_id,
                paymentDate: paymentDate,
                paymentMethod: 'Razorpay',
              };

              const invoiceBlob = await generateInvoicePDF(invoiceData);
              
              // Convert blob to buffer for email attachment
              const invoiceBuffer = await invoiceBlob.arrayBuffer();
              
              // Send payment receipt email with invoice
              await sendPaymentReceiptEmail({
                to: user.email,
                companyName: user.companyName,
                invoiceNumber: invoiceNumber,
                amount: amounts.total,
                paymentId: paymentResponse.razorpay_payment_id,
                shipmentName: shipment.shipment_name,
                farmerCount: shipment.farmer_count,
                invoiceAttachment: Buffer.from(invoiceBuffer),
              });

              console.log('✓ Invoice generated and email sent');
            } catch (emailError) {
              console.error('Email sending failed (non-critical):', emailError);
              // Don't block the flow if email fails
            }

            alert('🎉 Payment successful! Invoice sent to your email. Downloading compliance package...');
            
            // Reload shipment data
            await loadShipmentData();
            
            // Download package
            setTimeout(() => {
              handleDownloadCompletePackage();
            }, 1000);
          } else {
            alert('Payment recorded but failed to update database. Please contact support.');
          }
        } else {
          alert('Payment verification failed. Please contact support with payment ID: ' + paymentResponse.razorpay_payment_id);
        }
        
        setProcessingPayment(false);
      },
      (error) => {
        // Payment failed or cancelled
        console.error('Payment failed:', error);
        alert('Payment was cancelled or failed. Please try again.');
        setProcessingPayment(false);
      }
    );

  } catch (error) {
    console.error('Payment error:', error);
    alert('Failed to initiate payment. Please try again.');
    setProcessingPayment(false);
  }
};
const handleDownloadInvoice = async () => {
  if (!shipment || !user) return;

  try {
    const amounts = calculateInvoiceAmounts(shipment.amount_paid || 19999);
    
    const invoiceData = {
      invoiceNumber: `NX${shipment.razorpay_payment_id?.substring(4, 12) || '00000000'}`,
      invoiceDate: shipment.completed_at 
        ? new Date(shipment.completed_at).toLocaleDateString('en-IN') 
        : new Date().toLocaleDateString('en-IN'),
      companyName: user.companyName,
      companyAddress: 'India',
      companyEmail: user.email,
      shipmentName: shipment.shipment_name,
      shipmentReference: shipment.id.substring(0, 12).toUpperCase(),
      farmerCount: shipment.farmer_count,
      landArea: shipment.total_land_area,
      amount: amounts.amount,
      gst: amounts.gst,
      total: amounts.total,
      paymentId: shipment.razorpay_payment_id || 'N/A',
      paymentDate: shipment.completed_at 
        ? new Date(shipment.completed_at).toLocaleDateString('en-IN') 
        : new Date().toLocaleDateString('en-IN'),
      paymentMethod: 'Razorpay',
    };

    // ✅ Now awaited since function is async
    const invoiceBlob = await generateInvoicePDF(invoiceData);
    
    const url = URL.createObjectURL(invoiceBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice_${invoiceData.invoiceNumber}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error generating invoice:', error);
    alert('Failed to generate invoice. Please try again.');
  }
};
const handleExportFarmersExcel = () => {
  if (!shipment || farmers.length === 0) {
    alert('No farmer data to export');
    return;
  }

  const exportFarmers: ExportFarmer[] = farmers.map(f => ({
    farmer_name: f.farmer_name,
    village: f.village || '',
    district: f.district || '',
    state: f.state || '',
    gps_latitude: f.gps_latitude,
    gps_longitude: f.gps_longitude,
    land_area_hectares: f.land_area_hectares,
    plot_number: f.plot_number,
    survey_number: f.survey_number,
    phone: f.phone,
    crop_type: f.crop_type,
    satellite_status: f.satellite_status,
    deforestation_detected: f.deforestation_detected,
    gps_verified: f.gps_verified,
    created_at: f.created_at,
    shipment_name: shipment.shipment_name,
  }));

  exportShipmentFarmersToExcel(exportFarmers, shipment.shipment_name);
};

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading shipment...</div>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-xl font-bold text-gray-900 mb-2">Shipment Not Found</h3>
          <button
            onClick={() => router.push('/shipments/list')}
            className="text-blue-600 hover:underline"
          >
            Back to Shipments
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/shipments/list')}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2 font-medium"
            >
              <ArrowLeft size={20} />
              Back to Shipments
            </button>
          </div>
          
          {/* Download Buttons - Conditional based on payment */}
          <div className="flex gap-3">
            {shipment.payment_status === 'paid' ? (
  // Already paid - show download buttons
  <>
    <button
      onClick={handleDownloadCompletePackage}
      disabled={generating || generatingXML}
      className="px-8 py-3 bg-green-600 text-white rounded-lg flex items-center gap-2 hover:bg-green-700 font-bold disabled:bg-gray-400 shadow-lg transition-all hover:shadow-xl"
    >
      <Download size={20} />
      {(generating || generatingXML) ? 'Generating...' : 'Download Package (Paid ✓)'}
    </button>

    {/* ✅ NEW: Excel Export Button */}
    <button
      onClick={handleExportFarmersExcel}
      className="px-4 py-2 border-2 border-green-600 text-green-600 rounded-lg flex items-center gap-2 hover:bg-green-50 font-semibold transition-all"
    >
      <FileSpreadsheet size={18} />
      Farmers Excel
    </button>
        
    <button
      onClick={handleDownloadInvoice}
      className="px-4 py-2 border-2 border-blue-600 text-blue-600 rounded-lg flex items-center gap-2 hover:bg-blue-50 font-semibold transition-all"
    >
      <Download size={18} />
      Invoice
    </button>
    
    <button
      onClick={handleDownloadXML}
      disabled={generatingXML}
      className="px-4 py-2 border-2 border-purple-600 text-purple-600 rounded-lg flex items-center gap-2 hover:bg-purple-50 font-semibold disabled:bg-gray-100 transition-all"
    >
      <Download size={18} />
      XML Only
    </button>
    
    <button
      onClick={handleDownloadPDF}
      disabled={generating}
      className="px-4 py-2 border-2 border-green-600 text-green-600 rounded-lg flex items-center gap-2 hover:bg-green-50 font-semibold disabled:bg-gray-100 transition-all"
    >
      <Download size={18} />
      PDF Only
    </button>
  </>
) : (
  // Not paid - show payment button
  <button
    onClick={handlePayAndDownload}
    disabled={processingPayment}
    className="px-8 py-4 bg-gradient-to-r from-blue-600 to-green-600 text-white rounded-lg flex items-center gap-3 hover:from-blue-700 hover:to-green-700 font-bold text-lg disabled:opacity-50 shadow-lg transition-all hover:shadow-xl"
  >
    {processingPayment ? (
      <>
        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
        Processing Payment...
      </>
    ) : (
      <>
        <Download size={22} />
        Pay ₹23,599 & Download Package
      </>
    )}
  </button>
)}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Shipment Header */}
        <div className="bg-white rounded-xl border border-gray-200 p-8 mb-6 shadow-sm">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {shipment.shipment_name}
              </h1>
              <p className="text-gray-600">
                Reference: {shipment.id.substring(0, 8).toUpperCase()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className={`px-4 py-2 rounded-full text-sm font-semibold ${
                shipment.status === 'completed' ? 'bg-green-100 text-green-800' :
                shipment.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {shipment.status.toUpperCase()}
              </div>
              
              <div className={`px-4 py-2 rounded-full text-sm font-semibold ${
                shipment.payment_status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {shipment.payment_status === 'paid' ? '✓ PAID' : 'UNPAID'}
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <div className="text-sm text-gray-500 mb-1">Product Type</div>
              <div className="font-semibold text-gray-900">{shipment.product_type}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Destination</div>
              <div className="font-semibold text-gray-900">{shipment.destination_country}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Created Date</div>
              <div className="font-semibold text-gray-900">
                {new Date(shipment.created_at).toLocaleDateString()}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Amount</div>
              <div className="font-semibold text-gray-900">
                {shipment.payment_status === 'paid' ? `₹${shipment.amount_paid?.toLocaleString()}` : '₹19,999'}
              </div>
            </div>
          </div>
        </div>

        {/* Payment Status Card */}
        {shipment.payment_status !== 'paid' && (
          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-xl p-6 mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-yellow-400 rounded-full p-3">
                <AlertCircle className="text-yellow-900" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  Payment Required to Download Compliance Package
                </h3>
                <p className="text-gray-700 mb-4">
                  Your shipment data has been verified and is ready. Complete payment of <strong>₹19,999</strong> to 
                  download your professional compliance package including PDF report and TRACES XML.
                </p>
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="text-green-600" size={16} />
                    <span>All {farmers.length} farmers verified</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="text-green-600" size={16} />
                    <span>Satellite check complete</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="text-green-600" size={16} />
                    <span>Package ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {shipment.payment_status === 'paid' && (
          <div className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-300 rounded-xl p-6 mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-green-500 rounded-full p-3">
                <CheckCircle className="text-white" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  ✓ Payment Complete - Package Ready for Download
                </h3>
                <p className="text-gray-700 mb-3">
                  Thank you! Your payment of ₹19,999 has been processed successfully. 
                  You can now download your compliance package anytime.
                </p>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span><strong>Payment ID:</strong> {shipment.razorpay_payment_id?.substring(0, 20)}...</span>
                  <span><strong>Paid:</strong> ₹{shipment.amount_paid?.toLocaleString()}</span>
                  <span><strong>Date:</strong> {shipment.completed_at ? new Date(shipment.completed_at).toLocaleDateString() : 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="text-green-600" size={24} />
              <div className="text-sm text-gray-500">Total Farmers</div>
            </div>
            <div className="text-3xl font-bold text-gray-900">{shipment.farmer_count}</div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <MapPin className="text-blue-600" size={24} />
              <div className="text-sm text-gray-500">Total Land Area</div>
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {shipment.total_land_area.toFixed(2)}
              <span className="text-lg font-normal text-gray-500 ml-2">ha</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="text-green-600" size={24} />
              <div className="text-sm text-gray-500">Compliant</div>
            </div>
            <div className="text-3xl font-bold text-green-600">
              {farmers.filter(f => f.satellite_status === 'compliant').length}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <AlertCircle className="text-red-600" size={24} />
              <div className="text-sm text-gray-500">Risk Detected</div>
            </div>
            <div className="text-3xl font-bold text-red-600">
              {farmers.filter(f => f.satellite_status === 'risk').length}
            </div>
          </div>
        </div>

        {/* Interactive Map */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm mb-6">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-green-50">
            <h2 className="text-lg font-bold text-gray-900">Farmer Locations - Satellite View</h2>
            <p className="text-sm text-gray-600 mt-1">
              Interactive map showing all {farmers.length} farmer locations with real-time compliance status
            </p>
          </div>
          <div className="p-6">
            <FarmerMap farmers={farmers} height="600px" />
          </div>
        </div>

        {/* Farmers Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-bold text-gray-900">Farmer Details & Satellite Verification</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">#</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Farmer Name</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Village</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">District</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">State</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">GPS Coordinates</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Land (ha)</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Crop</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {farmers.map((farmer, index) => (
                  <tr key={farmer.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">{index + 1}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{farmer.farmer_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{farmer.village || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{farmer.district || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{farmer.state || '-'}</td>
                    <td className="px-6 py-4 text-sm font-mono text-gray-600">
                      {farmer.gps_latitude.toFixed(4)}, {farmer.gps_longitude.toFixed(4)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">{farmer.land_area_hectares}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{farmer.crop_type}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                        farmer.satellite_status === 'compliant' ? 'bg-green-100 text-green-800' :
                        farmer.satellite_status === 'risk' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {farmer.satellite_status === 'compliant' ? '✓' :
                         farmer.satellite_status === 'risk' ? '⚠' : '○'}
                        {' '}
                        {farmer.satellite_status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}