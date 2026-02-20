'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Upload, Save, User, Building2, Phone, MapPin, FileText, Image as ImageIcon } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const { user } = useApp();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [brandColor, setBrandColor] = useState('#1d4ed8');
  
  // Form state
  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    companyPhone: '',
    companyAddress: '',
    companyCity: '',
    companyState: '',
    companyPincode: '',
    companyGSTIN: '',
    logoUrl: '',
  });

  useEffect(() => {
    if (!user) {
      router.push('/');
      return;
    }
    loadUserProfile();
  }, [user, router]);

  const loadUserProfile = async () => {
  if (!user) return;
  // ✅ REMOVED the premature data reference

  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) throw error;

    if (data) {
      if (data.brand_color) setBrandColor(data.brand_color);
        setFormData({
          companyName: data.company_name || '',
          contactPerson: data.contact_person || '',
          email: data.email || '',
          companyPhone: data.company_phone || '',
          companyAddress: data.company_address || '',
          companyCity: data.company_city || '',
          companyState: data.company_state || '',
          companyPincode: data.company_pincode || '',
          companyGSTIN: data.company_gstin || '',
          logoUrl: data.logo_url || '',
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Logo must be less than 2MB');
      return;
    }

    setUploadingLogo(true);

    try {
      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}_${Date.now()}.${fileExt}`;
      const filePath = `logos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('company-assets')
        .getPublicUrl(filePath);

      if (urlData) {
        setFormData(prev => ({ ...prev, logoUrl: urlData.publicUrl }));
      }
    } catch (error) {
      console.error('Error uploading logo:', error);
      alert('Failed to upload logo. Please try again.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;

    setSaving(true);

    try {
      const { error } = await supabase
        .from('users')
        .update({
          company_name: formData.companyName,
          contact_person: formData.contactPerson,
          company_phone: formData.companyPhone,
          company_address: formData.companyAddress,
          company_city: formData.companyCity,
          company_state: formData.companyState,
          company_pincode: formData.companyPincode,
          company_gstin: formData.companyGSTIN,
          logo_url: formData.logoUrl,
          updated_at: new Date().toISOString(),
          brand_color: brandColor,
        })
        .eq('id', user.id);

      if (error) throw error;

      // Update localStorage
      const updatedUser = {
        ...user,
        companyName: formData.companyName,
        companyAddress: formData.companyAddress,
        companyCity: formData.companyCity,
        companyState: formData.companyState,
        companyPincode: formData.companyPincode,
        companyGSTIN: formData.companyGSTIN,
        companyPhone: formData.companyPhone,
        contactPerson: formData.contactPerson,
        logoUrl: formData.logoUrl,
      };
      localStorage.setItem('nx_user', JSON.stringify(updatedUser));

      alert('✓ Profile updated successfully!');
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <h1 className="text-xl font-bold text-green-600">NatureXpress</h1>
            <nav className="flex gap-6">
              <button
                onClick={() => router.push('/dashboard')}
                className="text-gray-700 hover:text-green-600 font-medium"
              >
                Dashboard
              </button>
              <button
                onClick={() => router.push('/profile')}
                className="text-green-600 font-medium border-b-2 border-green-600"
              >
                Profile
              </button>
              <button
                onClick={() => router.push('/pricing')}
                className="text-gray-700 hover:text-green-600 font-medium"
              >
                Pricing
              </button>
            </nav>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-gray-600 hover:text-gray-900"
          >
            ← Back
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Company Profile</h1>
          <p className="text-gray-600">
            Update your company information for invoices and compliance documents
          </p>
        </div>

        {/* Logo Upload Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-8 mb-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <ImageIcon size={20} />
            Company Logo
          </h2>
          
          <div className="flex items-start gap-6">
            {/* Logo Preview */}
            <div className="flex-shrink-0">
              {formData.logoUrl ? (
                <img
                  src={formData.logoUrl}
                  alt="Company Logo"
                  className="w-32 h-32 object-contain border-2 border-gray-200 rounded-lg bg-white p-2"
                />
              ) : (
                <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                  <ImageIcon className="text-gray-400" size={40} />
                </div>
              )}
            </div>

            {/* Upload Button */}
            <div className="flex-1">
              <p className="text-sm text-gray-600 mb-3">
                Upload your company logo (PNG or JPG, max 2MB). This will appear on your invoices and PDF documents.
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
                id="logo-upload"
                disabled={uploadingLogo}
              />
              <label
                htmlFor="logo-upload"
                className={`inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium cursor-pointer hover:bg-blue-700 ${
                  uploadingLogo ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <Upload size={18} />
                {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
              </label>
              {formData.logoUrl && (
                <button
                  onClick={() => setFormData(prev => ({ ...prev, logoUrl: '' }))}
                  className="ml-3 text-sm text-red-600 hover:text-red-700"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Company Information */}
        <div className="bg-white rounded-xl border border-gray-200 p-8 mb-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Building2 size={20} />
            Company Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Company Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Name *
              </label>
              <input
                type="text"
                name="companyName"
                value={formData.companyName}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                placeholder="Your Company Pvt Ltd"
                required
              />
            </div>
            {/* Brand Color */}
<div>
  <label className="block text-sm font-semibold text-gray-700 mb-2">
    Brand Color
    <span className="text-xs text-gray-500 font-normal ml-2">
      Used on your PDF documents
    </span>
  </label>
  <div className="flex items-center gap-4">
    <input
      type="color"
      value={brandColor}
      onChange={(e) => setBrandColor(e.target.value)}
      className="w-16 h-12 rounded-lg border-2 border-gray-300 cursor-pointer p-1"
    />
    <div className="flex gap-3">
      {['#1d4ed8', '#16a34a', '#9333ea', '#dc2626', '#d97706', '#0f172a'].map(color => (
        <button
          key={color}
          onClick={() => setBrandColor(color)}
          className={`w-10 h-10 rounded-lg border-4 transition-all ${
            brandColor === color ? 'border-gray-900 scale-110' : 'border-transparent'
          }`}
          style={{ backgroundColor: color }}
          title={color}
        />
      ))}
    </div>
    <span className="text-sm font-mono text-gray-600 bg-gray-100 px-3 py-2 rounded-lg">
      {brandColor}
    </span>
  </div>
  <p className="text-xs text-gray-500 mt-2">
    This color will appear on your compliance PDF headers and invoice
  </p>
</div>

            {/* Contact Person */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact Person
              </label>
              <input
                type="text"
                name="contactPerson"
                value={formData.contactPerson}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                placeholder="John Doe"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                disabled
                className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                name="companyPhone"
                value={formData.companyPhone}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                placeholder="+91 80771 70715"
              />
            </div>

            {/* GSTIN */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                name="companyGSTIN"
                value={formData.companyGSTIN}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                placeholder="22AAAAA0000A1Z5"
                maxLength={15}
              />
              <p className="text-xs text-gray-500 mt-1">
                15-digit GST Identification Number (will appear on invoices)
              </p>
            </div>
          </div>
        </div>

        {/* Address Information */}
        <div className="bg-white rounded-xl border border-gray-200 p-8 mb-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
            <MapPin size={20} />
            Registered Address
          </h2>

          <div className="space-y-4">
            {/* Street Address */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Street Address *
              </label>
              <textarea
                name="companyAddress"
                value={formData.companyAddress}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none resize-none"
                placeholder="Building name, Street, Area"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* City */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  City *
                </label>
                <input
                  type="text"
                  name="companyCity"
                  value={formData.companyCity}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  placeholder="Mumbai"
                  required
                />
              </div>

              {/* State */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State *
                </label>
                <select
                  name="companyState"
                  value={formData.companyState}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  required
                >
                  <option value="">Select State</option>
                  <option value="Andhra Pradesh">Andhra Pradesh</option>
                  <option value="Karnataka">Karnataka</option>
                  <option value="Kerala">Kerala</option>
                  <option value="Tamil Nadu">Tamil Nadu</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Gujarat">Gujarat</option>
                  <option value="Rajasthan">Rajasthan</option>
                  <option value="Uttar Pradesh">Uttar Pradesh</option>
                  <option value="West Bengal">West Bengal</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Madhya Pradesh">Madhya Pradesh</option>
                  <option value="Punjab">Punjab</option>
                  <option value="Haryana">Haryana</option>
                  <option value="Bihar">Bihar</option>
                  <option value="Odisha">Odisha</option>
                  <option value="Telangana">Telangana</option>
                  <option value="Assam">Assam</option>
                  <option value="Jharkhand">Jharkhand</option>
                  <option value="Chhattisgarh">Chhattisgarh</option>
                  <option value="Uttarakhand">Uttarakhand</option>
                  <option value="Himachal Pradesh">Himachal Pradesh</option>
                  <option value="Goa">Goa</option>
                </select>
              </div>

              {/* Pincode */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pincode *
                </label>
                <input
                  type="text"
                  name="companyPincode"
                  value={formData.companyPincode}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                  placeholder="400001"
                  maxLength={6}
                  required
                />
              </div>
            </div>
          </div>
        </div>

        {/* Account Information (Read-only) */}
        <div className="bg-gradient-to-r from-blue-50 to-green-50 border-2 border-blue-200 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <User size={20} />
            Account Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Plan:</span>
              <span className="ml-2 font-semibold text-gray-900">{user.plan}</span>
            </div>
            <div>
              <span className="text-gray-600">Member Since:</span>
              <span className="ml-2 font-semibold text-gray-900">
                {new Date(user.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.push('/dashboard')}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          
          <button
            onClick={handleSaveProfile}
            disabled={saving || !formData.companyName || !formData.companyAddress}
            className="px-8 py-3 bg-green-600 text-white rounded-lg font-bold flex items-center gap-2 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed shadow-lg"
          >
            <Save size={20} />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </main>
    </div>
  );
}