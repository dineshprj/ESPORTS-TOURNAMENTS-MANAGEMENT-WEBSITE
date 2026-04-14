import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Toggle = ({ enabled, onChange, label, description, danger }) => (
  <div className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
    enabled
      ? danger ? 'bg-rose-500/10 border-rose-500/30' : 'bg-indigo-500/10 border-indigo-500/30'
      : 'bg-white/[0.03] border-white/[0.06]'
  }`}>
    <div>
      <p className={`text-sm font-bold ${enabled ? (danger ? 'text-rose-300' : 'text-indigo-300') : 'text-gray-300'}`}>
        {label}
      </p>
      <p className="text-gray-500 text-xs mt-0.5">{description}</p>
    </div>
    <button
      onClick={onChange}
      className={`relative w-12 h-6 rounded-full transition-all duration-300 flex-shrink-0 ${
        enabled
          ? danger ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]' : 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]'
          : 'bg-white/20'
      }`}
    >
      <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${enabled ? 'translate-x-6' : ''}`} />
    </button>
  </div>
);

const AdminSettings = () => {
  const [settings, setSettings] = useState({
    siteName: '',
    siteUrl: '',
    email: '',
    maintenanceMode: false,
    registrationOpen: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/admin/settings');
      setSettings(res.data);
    } catch (err) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/admin/settings', settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8 pb-8 max-w-2xl">
      <div>
        <h1 className="text-4xl font-black text-white tracking-tighter">Platform Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Configure site-wide options and access controls.</p>
      </div>

      {/* General Info */}
      <div className="bg-[#0f1117] border border-white/10 rounded-2xl p-6 space-y-5 shadow-xl">
        <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest">General Information</h2>

        {[
          { key: 'siteName', label: 'Platform Name', type: 'text', placeholder: 'Satyam Esports' },
          { key: 'siteUrl',  label: 'Client URL',    type: 'text', placeholder: 'http://localhost:5173' },
          { key: 'email',    label: 'Admin Email',   type: 'email', placeholder: 'admin@esports.com' },
        ].map(({ key, label, type, placeholder }) => (
          <div key={key}>
            <label className="block text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">{label}</label>
            <input
              type={type}
              value={settings[key] || ''}
              onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
              placeholder={placeholder}
              className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-sm"
            />
          </div>
        ))}
      </div>

      {/* Access Controls */}
      <div className="bg-[#0f1117] border border-white/10 rounded-2xl p-6 space-y-3 shadow-xl">
        <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4">Access Controls</h2>

        <Toggle
          label="Player Registration"
          description="Allow new players to register on the platform"
          enabled={settings.registrationOpen}
          onChange={() => setSettings({ ...settings, registrationOpen: !settings.registrationOpen })}
        />

        <Toggle
          label="Maintenance Mode"
          description="Lock the entire client website — only admin panel remains accessible"
          enabled={settings.maintenanceMode}
          onChange={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
          danger
        />

        {settings.maintenanceMode && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 text-rose-300 text-xs font-medium leading-relaxed">
            ⚠️ <strong>Maintenance Mode is ON.</strong> The client website is currently locked. All visitors will see a maintenance screen. Turn this off to restore public access.
          </div>
        )}
      </div>

      {/* Save */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-2xl font-black uppercase tracking-widest text-sm transition-all shadow-lg hover:shadow-[0_0_20px_rgba(99,102,241,0.4)] active:scale-[0.99]"
      >
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </div>
  );
};

export default AdminSettings;