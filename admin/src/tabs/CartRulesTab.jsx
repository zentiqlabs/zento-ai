import React, { useState, useEffect } from 'react';
import {
  ShoppingCart, Lock, CheckCircle2, AlertCircle,
  Loader2, Zap, Globe, Tag,
} from 'lucide-react';
import { api } from '../hooks/useApi';

// ── Pro upsell banner ─────────────────────────────────────────────────────────

function ProUpsell({ feature }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
      <Lock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-amber-800">
          Upgrade to Zento AI Pro to unlock {feature}
        </p>
        <p className="text-xs text-amber-600 mt-0.5">
          Advanced cart rules &amp; webhooks require a Pro or Gold license key.{' '}
          <a
            href="https://zentiqlabs.com/plugins/zento-ai#pricing"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-medium hover:text-amber-800"
          >
            View pricing →
          </a>
        </p>
      </div>
    </div>
  );
}

// ── Section wrapper that optionally dims + shows upsell ───────────────────────

function ProSection({ allowed, feature, children }) {
  return (
    <div className="space-y-3">
      {!allowed && <ProUpsell feature={feature} />}
      <fieldset disabled={!allowed} className={!allowed ? 'opacity-40 pointer-events-none select-none' : ''}>
        {children}
      </fieldset>
    </div>
  );
}

// ── Main tab ──────────────────────────────────────────────────────────────────

export default function CartRulesTab() {
  const [settings,    setSettings]    = useState(null);
  const [form,        setForm]        = useState({ min_cart_value: '', category_ids: '', webhook_url: '', webhook_secret: '' });
  const [saving,      setSaving]      = useState(false);
  const [toast,       setToast]       = useState(null);

  useEffect(() => {
    api.get('settings').then((data) => {
      setSettings(data);
      const r = data.cart_rules || {};
      setForm({
        min_cart_value: r.min_cart_value != null ? String(r.min_cart_value) : '',
        category_ids:   Array.isArray(r.category_ids) ? r.category_ids.join(', ') : '',
        webhook_url:    r.webhook_url    || '',
        webhook_secret: r.webhook_secret || '',
      });
    }).catch(() => {});
  }, []);

  const capabilities = settings?.capabilities ?? {};
  const canCartRules = !!capabilities.cart_rules;
  const canWebhooks  = !!capabilities.webhooks;

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const payload = {
        cart_rules: {
          min_cart_value: parseFloat(form.min_cart_value) || 0,
          category_ids:   form.category_ids
            .split(',').map((s) => parseInt(s.trim(), 10)).filter(Boolean),
          webhook_url:    form.webhook_url.trim(),
          webhook_secret: form.webhook_secret.trim(),
        },
      };
      const updated = await api.post('settings', payload);
      setSettings(updated);
      setToast({ type: 'success', msg: 'Cart rules saved.' });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 4000);
    }
  };

  const field = 'block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:bg-gray-50';
  const label = 'block text-sm font-medium text-gray-700 mb-1';

  return (
    <div className="max-w-2xl space-y-8">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <ShoppingCart className="w-5 h-5 text-brand-600" />
          <h2 className="text-base font-semibold text-gray-900">WooCommerce Cart Rules</h2>
        </div>
        <p className="text-sm text-gray-500">
          Control when Zento AI exit-intent popups fire based on cart state.
          Free tier always triggers on cart &amp; checkout pages when items are present.
          Pro tier adds minimum value and category targeting.
        </p>
      </div>

      {/* Free tier: always-on summary */}
      <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-2">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Free tier — always active</p>
        {[
          'Exit-intent popup fires on cart & checkout pages',
          'Triggers when cart has at least one item',
          'Desktop (mouse boundary) + mobile (scroll velocity + tab switch)',
          'Recovered cart tracking via order completion event',
        ].map((t) => (
          <div key={t} className="flex items-center gap-2 text-sm text-gray-700">
            <CheckCircle2 className="w-4 h-4 text-brand-500 shrink-0" />
            {t}
          </div>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-6">

        {/* ── Minimum Cart Value ── */}
        <ProSection allowed={canCartRules} feature="Minimum Cart Value rules">
          <div>
            <label className={label}>
              Minimum Cart Value
              <span className="ml-2 text-xs font-normal text-brand-600 bg-brand-50 border border-brand-200 rounded-full px-2 py-0.5">Pro</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                className={field + ' pl-7'}
                value={form.min_cart_value}
                onChange={(e) => set('min_cart_value', e.target.value)}
                placeholder="0.00  (no minimum)"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Popup only fires when the cart subtotal meets or exceeds this value. Set 0 to disable.
            </p>
          </div>
        </ProSection>

        {/* ── Category Targeting ── */}
        <ProSection allowed={canCartRules} feature="Product Category targeting">
          <div>
            <label className={label}>
              Product Category IDs
              <span className="ml-2 text-xs font-normal text-brand-600 bg-brand-50 border border-brand-200 rounded-full px-2 py-0.5">Pro</span>
            </label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                className={field + ' pl-9'}
                value={form.category_ids}
                onChange={(e) => set('category_ids', e.target.value)}
                placeholder="e.g. 12, 45, 87"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Comma-separated WooCommerce category IDs. Popup fires only when the cart contains a product from one of these categories. Leave blank for all categories.
            </p>
          </div>
        </ProSection>

        {/* ── Webhooks ── */}
        <ProSection allowed={canWebhooks} feature="Webhook dispatching">
          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <Globe className="w-4 h-4 text-gray-400" />
              Webhook Dispatch
              <span className="text-xs font-normal text-brand-600 bg-brand-50 border border-brand-200 rounded-full px-2 py-0.5">Pro</span>
            </p>
            <div>
              <label className={label}>Webhook URL</label>
              <input
                type="url"
                className={field}
                value={form.webhook_url}
                onChange={(e) => set('webhook_url', e.target.value)}
                placeholder="https://hooks.zapier.com/..."
              />
              <p className="text-xs text-gray-400 mt-1">
                Receives a POST payload on every recovered cart event (wc_order_recovered).
              </p>
            </div>
            <div>
              <label className={label}>Webhook Secret <span className="text-xs font-normal text-gray-400">(optional)</span></label>
              <input
                type="password"
                className={field}
                value={form.webhook_secret}
                onChange={(e) => set('webhook_secret', e.target.value)}
                placeholder="Used to sign the X-Zento-Signature header"
                autoComplete="new-password"
              />
            </div>
          </div>
        </ProSection>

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

        {/* Save */}
        {canCartRules && (
          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Saving…' : 'Save Cart Rules'}
            </button>
          </div>
        )}

        {/* Upgrade CTA when no Pro */}
        {!canCartRules && (
          <div className="rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-white font-bold">Unlock advanced cart targeting</p>
              <p className="text-brand-200 text-sm mt-0.5">
                Min cart value, category filters, and webhook dispatch — all in Pro.
              </p>
            </div>
            <a
              href="https://zentiqlabs.com/plugins/zento-ai#pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 flex items-center gap-2 bg-white text-brand-700 font-semibold text-sm rounded-xl px-5 py-2.5 hover:bg-brand-50 transition-colors"
            >
              <Zap className="w-4 h-4" /> Upgrade to Pro
            </a>
          </div>
        )}
      </form>
    </div>
  );
}
