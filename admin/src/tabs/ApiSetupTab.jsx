import React, { useState, useEffect } from 'react';
import { KeyRound, CheckCircle2, AlertCircle, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '../hooks/useApi';

const PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'GPT-4o — best for nuanced, high-conversion copy.',
    logo: '🤖',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    description: 'Claude 3.5 Sonnet — excellent for long-form and empathetic copy.',
    logo: '🧠',
  },
];

function ProviderCard({ provider, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(provider.id)}
      className={`w-full text-left rounded-xl border-2 p-4 transition-all ${
        selected
          ? 'border-brand-500 bg-brand-50'
          : 'border-gray-200 bg-white hover:border-brand-200'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl">{provider.logo}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-gray-900">{provider.name}</p>
            {selected && <CheckCircle2 className="w-4 h-4 text-brand-600" />}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{provider.description}</p>
        </div>
      </div>
    </button>
  );
}

export default function ApiSetupTab() {
  const [settings, setSettings] = useState(null);
  const [provider, setProvider]   = useState('openai');
  const [apiKey, setApiKey]       = useState('');
  const [licenseKey, setLicenseKey] = useState('');
  const [showKey, setShowKey]     = useState(false);
  const [saving, setSaving]       = useState(false);
  const [toast, setToast]         = useState(null); // { type: 'success'|'error', msg }

  // Load current settings on mount.
  useEffect(() => {
    api.get('settings').then((data) => {
      setSettings(data);
      setProvider(data.provider ?? 'openai');
      setLicenseKey(data.license_key ?? '');
    }).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const body = { provider };
      if (apiKey.trim())     body.api_key     = apiKey.trim();
      if (licenseKey.trim()) body.license_key = licenseKey.trim();

      const updated = await api.post('settings', body);
      setSettings(updated);
      setApiKey('');
      setToast({ type: 'success', msg: 'Settings saved successfully.' });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 4000);
    }
  };

  const fieldCls = 'block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-base font-semibold text-gray-900">AI & API Configuration</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Configure your AI provider to enable dynamic copy generation for campaigns.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Provider selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">AI Provider</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PROVIDERS.map((p) => (
              <ProviderCard
                key={p.id}
                provider={p}
                selected={provider === p.id}
                onSelect={setProvider}
              />
            ))}
          </div>
        </div>

        {/* API key input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            API Key
            {settings?.api_key_set && (
              <span className="ml-2 text-xs font-normal text-green-600 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Key saved — enter new value to replace
              </span>
            )}
          </label>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              className={`${fieldCls} pr-10`}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={settings?.api_key_masked || 'sk-…'}
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Stored encrypted — never exposed in page source.
          </p>
        </div>

        {/* License key */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            License Key
            <span className="ml-2 text-xs font-normal text-gray-400">
              Status: <strong className="capitalize">{settings?.license_status ?? 'free'}</strong>
            </span>
          </label>
          <input
            type="text"
            className={fieldCls}
            value={licenseKey}
            onChange={(e) => setLicenseKey(e.target.value)}
            placeholder="ZENTO-XXXX-XXXX-XXXX"
          />
        </div>

        {/* Toast */}
        {toast && (
          <div className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm ${
            toast.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
            {toast.type === 'success'
              ? <CheckCircle2 className="w-4 h-4 shrink-0" />
              : <AlertCircle  className="w-4 h-4 shrink-0" />}
            {toast.msg}
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {saving ? 'Saving…' : 'Save Settings'}
          </button>
          <p className="text-xs text-gray-400">
            <KeyRound className="w-3 h-3 inline mr-1" />
            Keys are encrypted using AES-256-CBC before storage.
          </p>
        </div>
      </form>
    </div>
  );
}
