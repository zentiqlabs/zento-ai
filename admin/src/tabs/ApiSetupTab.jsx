import React, { useState, useEffect } from 'react';
import { KeyRound, CheckCircle2, AlertCircle, ShieldCheck, Loader2, Zap } from 'lucide-react';
import { api } from '../hooks/useApi';

export default function ApiSetupTab() {
  const [settings,   setSettings]   = useState(null);
  const [licenseKey, setLicenseKey] = useState('');
  const [saving,     setSaving]     = useState(false);
  const [toast,      setToast]      = useState(null); // { type: 'success'|'error', msg }

  useEffect(() => {
    api.get('settings').then((data) => {
      setSettings(data);
      setLicenseKey(data.license_key ?? '');
    }).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const updated = await api.post('settings', {
        ...(licenseKey.trim() ? { license_key: licenseKey.trim() } : {}),
      });
      setSettings(updated);
      setToast({ type: 'success', msg: 'License key saved and verified.' });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 4000);
    }
  };

  const licenseStatus = settings?.license_status;
  const tier          = licenseStatus?.tier ?? 'free';
  const isValid       = licenseStatus?.valid ?? false;

  const tierColor = {
    free: 'bg-gray-100 text-gray-600',
    pro:  'bg-brand-100 text-brand-700',
    gold: 'bg-amber-100 text-amber-700',
  }[tier] ?? 'bg-gray-100 text-gray-600';

  const fieldCls = 'block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-base font-semibold text-gray-900">License & Cloud Gateway</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Enter your Zentiq Labs license key to unlock AI copy generation and Pro features.
          AI requests are routed securely through <strong>api.zentiqlabs.com</strong> — no provider API keys required.
        </p>
      </div>

      {/* Current license status card */}
      {settings && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 flex items-center gap-4">
          <div className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${tierColor}`}>
            {tier}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900">
              {isValid ? 'License active' : 'Free tier — no license key active'}
            </p>
            {licenseStatus?.expires_at && (
              <p className="text-xs text-gray-400 mt-0.5">
                Expires: {licenseStatus.expires_at.slice(0, 10)}
              </p>
            )}
          </div>
          {isValid
            ? <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
            : <Zap className="w-5 h-5 text-gray-300 shrink-0" />}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* License key input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            License Key
          </label>
          <input
            type="text"
            className={fieldCls}
            value={licenseKey}
            onChange={(e) => setLicenseKey(e.target.value)}
            placeholder="ZENTO-XXXX-XXXX-XXXX"
            autoComplete="off"
            spellCheck={false}
          />
          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            Your key is verified against api.zentiqlabs.com and cached locally for 12 hours.
          </p>
        </div>

        {/* Features unlocked by tier */}
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">What's included</p>
          {[
            { label: 'Exit-intent engine',                    free: true  },
            { label: 'Campaign management',                   free: true  },
            { label: 'Event tracking & recovered carts',      free: true  },
            { label: 'WooCommerce & EDD cart recovery',       free: true  },
            { label: 'Min cart value + category rules (Pro)', free: false },
            { label: 'AI copy generation (Pro+)',              free: false },
            { label: 'Webhook dispatch (Pro+)',                free: false },
            { label: 'Advanced analytics (Gold)',              free: false },
          ].map(({ label, free }) => (
            <div key={label} className="flex items-center gap-2 text-sm">
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${free || isValid ? 'text-brand-500' : 'text-gray-200'}`} />
              <span className={free || isValid ? 'text-gray-700' : 'text-gray-400'}>{label}</span>
            </div>
          ))}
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
            {saving ? 'Saving…' : 'Save & Verify'}
          </button>
          <p className="text-xs text-gray-400">
            <KeyRound className="w-3 h-3 inline mr-1" />
            Get a license key at <span className="text-brand-600">zentiqlabs.com</span>
          </p>
        </div>
      </form>
    </div>
  );
}
