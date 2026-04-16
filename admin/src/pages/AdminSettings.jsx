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
    email: '',
    maintenanceMode: false,
    registrationOpen: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/admin/settings');
      setSettings({
        siteName: res.data.siteName || '',
        email: res.data.email || '',
        maintenanceMode: !!res.data.maintenanceMode,
        registrationOpen: res.data.registrationOpen !== false,
      });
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
      setLastSaved(new Date());
      toast.success('Settings saved successfully!');
    } catch (error) {
      toast.error('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8 pb-8 max-w-2xl">
      {/* Page header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tighter">Platform Settings</h1>
          <p className="text-gray-500 text-sm mt-1">Configure site-wide options and access controls.</p>
        </div>
        {lastSaved && (
          <p className="text-gray-600 text-xs font-bold">
            Last saved {lastSaved.toLocaleTimeString('en-IN', { timeStyle: 'short' })}
          </p>
        )}
      </div>

      {/* Status banner */}
      <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl border font-bold text-sm ${
        settings.maintenanceMode
          ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          : settings.registrationOpen
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
      }`}>
        <span className="text-lg">{settings.maintenanceMode ? '🔴' : settings.registrationOpen ? '🟢' : '🟡'}</span>
        <span>
          {settings.maintenanceMode
            ? 'Platform is in Maintenance Mode — clients cannot access the site'
            : settings.registrationOpen
              ? 'Platform is Live — registration is open to all players'
              : 'Platform is Live — registration is currently closed'}
        </span>
      </div>

      {/* General Info */}
      <div className="bg-[#0f1117] border border-white/10 rounded-2xl p-6 space-y-5 shadow-xl">
        <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest">General Information</h2>

        <div>
          <label className="block text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Platform Name</label>
          <input
            type="text"
            value={settings.siteName}
            onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
            placeholder="Satyam Esports"
            className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-sm"
          />
          <p className="text-gray-600 text-[11px] mt-1.5">Shown in page titles and email communications</p>
        </div>

        <div>
          <label className="block text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Admin Contact Email</label>
          <input
            type="email"
            value={settings.email}
            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
            placeholder="admin@esports.com"
            className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-sm"
          />
          <p className="text-gray-600 text-[11px] mt-1.5">Used for support replies and system notifications</p>
        </div>
      </div>

      {/* Access Controls */}
      <div className="bg-[#0f1117] border border-white/10 rounded-2xl p-6 space-y-3 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest">Access Controls</h2>
          <span className="text-[10px] text-gray-600 font-bold">Changes take effect immediately after saving</span>
        </div>

        <Toggle
          label="Player Registration"
          description="Allow new players to sign up and enroll in tournaments"
          enabled={settings.registrationOpen}
          onChange={() => setSettings({ ...settings, registrationOpen: !settings.registrationOpen })}
        />

        <Toggle
          label="Maintenance Mode"
          description="Lock the entire client website — only the admin panel remains accessible"
          enabled={settings.maintenanceMode}
          onChange={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
          danger
        />

        {settings.maintenanceMode && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 text-rose-300 text-xs font-medium leading-relaxed">
            ⚠️ <strong>Maintenance Mode is ON.</strong> All visitors to the client site will see a maintenance screen.
            Turn this off to restore public access to the platform.
          </div>
        )}

        {!settings.registrationOpen && !settings.maintenanceMode && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-amber-300 text-xs font-medium leading-relaxed">
            ℹ️ <strong>Registration is closed.</strong> Existing players can still access the platform and view tournaments,
            but new sign-ups and tournament enrollments are blocked.
          </div>
        )}
      </div>

      {/* Save */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-black uppercase tracking-widest text-sm transition-all shadow-lg hover:shadow-[0_0_20px_rgba(99,102,241,0.4)] active:scale-[0.99]"
      >
        {saving ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Saving...
          </span>
        ) : '💾 Save Settings'}
      </button>
    </div>
  );
};

export default AdminSettings;