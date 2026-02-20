'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Bell, Key, Shield, Mail, Save, Check } from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const { user } = useApp();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  
  // Email Preferences
  const [emailSettings, setEmailSettings] = useState({
    shipmentCreated: true,
    shipmentReady: true,
    paymentReceived: true,
    weeklyReport: false,
  });

  // Notification Preferences
  const [notificationSettings, setNotificationSettings] = useState({
    browserNotifications: false,
    emailNotifications: true,
    smsNotifications: false,
  });

  useEffect(() => {
    if (!user) {
      router.push('/');
      return;
    }
    loadSettings();
  }, [user, router]);

  const loadSettings = async () => {
    if (!user) return;

    try {
      // Load user settings from database
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      // If settings exist, load them
      if (data?.email_settings) {
        setEmailSettings(JSON.parse(data.email_settings));
      }
      if (data?.notification_settings) {
        setNotificationSettings(JSON.parse(data.notification_settings));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!user) return;

    setSaving(true);
    setSaved(false);

    try {
      const { error } = await supabase
        .from('users')
        .update({
          email_settings: JSON.stringify(emailSettings),
          notification_settings: JSON.stringify(notificationSettings),
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) throw error;

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b-2 border-gray-200">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <img 
              src="/images/naturexpress logo 200-60.png" 
              alt="NatureXpress" 
              className="h-12 w-auto"
            />
            <nav className="hidden md:flex gap-8">
              <button
                onClick={() => router.push('/dashboard')}
                className="text-gray-700 hover:text-blue-700 font-medium"
              >
                Dashboard
              </button>
              <button
                onClick={() => router.push('/profile')}
                className="text-gray-700 hover:text-blue-700 font-medium"
              >
                Profile
              </button>
              <button
                onClick={() => router.push('/settings')}
                className="text-blue-700 font-semibold border-b-2 border-blue-700"
              >
                Settings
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

      <main className="max-w-4xl mx-auto px-6 py-10">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Settings</h1>
          <p className="text-gray-600">Manage your account preferences and notifications</p>
        </div>

        {/* Email Preferences */}
        <div className="bg-white rounded-2xl border-2 border-gray-200 p-8 mb-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <Mail size={24} className="text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">Email Preferences</h2>
          </div>

          <div className="space-y-4">
            <label className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div>
                <div className="font-semibold text-gray-900">Shipment Created</div>
                <div className="text-sm text-gray-600">
                  Receive email when a new shipment is created
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailSettings.shipmentCreated}
                onChange={(e) => setEmailSettings({ ...emailSettings, shipmentCreated: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div>
                <div className="font-semibold text-gray-900">Shipment Ready</div>
                <div className="text-sm text-gray-600">
                  Notify when satellite verification is complete
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailSettings.shipmentReady}
                onChange={(e) => setEmailSettings({ ...emailSettings, shipmentReady: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div>
                <div className="font-semibold text-gray-900">Payment Received</div>
                <div className="text-sm text-gray-600">
                  Confirmation email with invoice when payment succeeds
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailSettings.paymentReceived}
                onChange={(e) => setEmailSettings({ ...emailSettings, paymentReceived: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div>
                <div className="font-semibold text-gray-900">Weekly Report</div>
                <div className="text-sm text-gray-600">
                  Summary of your shipments and revenue every week
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailSettings.weeklyReport}
                onChange={(e) => setEmailSettings({ ...emailSettings, weeklyReport: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
            </label>
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="bg-white rounded-2xl border-2 border-gray-200 p-8 mb-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <Bell size={24} className="text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">Notification Preferences</h2>
          </div>

          <div className="space-y-4">
            <label className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div>
                <div className="font-semibold text-gray-900">Browser Notifications</div>
                <div className="text-sm text-gray-600">
                  Get push notifications in your browser
                </div>
              </div>
              <input
                type="checkbox"
                checked={notificationSettings.browserNotifications}
                onChange={(e) => setNotificationSettings({ ...notificationSettings, browserNotifications: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div>
                <div className="font-semibold text-gray-900">Email Notifications</div>
                <div className="text-sm text-gray-600">
                  Receive important updates via email
                </div>
              </div>
              <input
                type="checkbox"
                checked={notificationSettings.emailNotifications}
                onChange={(e) => setNotificationSettings({ ...notificationSettings, emailNotifications: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div>
                <div className="font-semibold text-gray-900">SMS Notifications</div>
                <div className="text-sm text-gray-600">
                  Get text messages for urgent updates (Coming Soon)
                </div>
              </div>
              <input
                type="checkbox"
                checked={notificationSettings.smsNotifications}
                disabled
                className="w-5 h-5 text-gray-400 rounded cursor-not-allowed"
              />
            </label>
          </div>
        </div>

        {/* Account Security */}
        <div className="bg-white rounded-2xl border-2 border-gray-200 p-8 mb-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <Shield size={24} className="text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">Account Security</h2>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => alert('Password change feature coming soon!')}
              className="w-full flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg border-2 border-gray-200 hover:border-blue-300 transition-all"
            >
              <div className="text-left">
                <div className="font-semibold text-gray-900">Change Password</div>
                <div className="text-sm text-gray-600">
                  Update your account password
                </div>
              </div>
              <Key size={20} className="text-gray-400" />
            </button>

            <div className="p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
              <div className="font-semibold text-gray-900 mb-2">Account Email</div>
              <div className="text-sm text-gray-600">{user.email}</div>
              <div className="text-xs text-gray-500 mt-1">
                Email cannot be changed for security reasons
              </div>
            </div>
          </div>
        </div>

        {/* API Access (Future) */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border-2 border-blue-200 p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Key size={24} className="text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">API Access</h2>
          </div>
          <p className="text-gray-700 mb-4">
            Integrate NatureXpress with your existing systems using our API
          </p>
          <button
            onClick={() => alert('API access coming soon! Contact support@eudr.naturexpress.in for early access.')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Request API Access
          </button>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.push('/dashboard')}
            className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          
          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg font-bold flex items-center gap-2 hover:bg-blue-700 disabled:bg-gray-400 shadow-lg transition-colors"
          >
            {saved ? (
              <>
                <Check size={20} />
                Saved!
              </>
            ) : (
              <>
                <Save size={20} />
                {saving ? 'Saving...' : 'Save Settings'}
              </>
            )}
          </button>
        </div>
      </main>
    </div>
  );
}