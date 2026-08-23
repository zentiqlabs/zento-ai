import React, { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, AlertCircle, Sparkles, Loader2, Zap } from 'lucide-react';
import { api } from '../hooks/useApi';
import Badge from '../components/Badge';
import Modal from '../components/Modal';

const EMPTY_FORM = {
  title: '', status: 'draft', tier: 'free',
  discount: '', sensitivity: 'medium',
  headline: '', body: '', cta: '',
  aiPrompt: '', aiContext: '',
};

// ── AI Copy Generator sub-component ──────────────────────────────────────────

function AiCopyPanel({ onApply, disabled }) {
  const [prompt,    setPrompt]    = useState('');
  const [context,   setContext]   = useState('');
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [preview,   setPreview]   = useState(null);

  const generate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError('');
    setPreview(null);
    try {
      const res = await api.post('ai/generate', { prompt: prompt.trim(), context: context.trim() });
      setPreview(res.copy);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isFallback = preview?.source?.startsWith('fallback');

  const field = 'block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';

  return (
    <div className="rounded-xl border border-brand-100 bg-brand-50 p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center">
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="text-sm font-semibold text-brand-800">AI Copywriter</span>
        {disabled && (
          <span className="ml-auto text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
            Pro required
          </span>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">What should this campaign do?</label>
        <input
          className={field}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Recover abandoned carts with a discount"
          disabled={loading}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Page context <span className="text-gray-400">(optional)</span></label>
        <input
          className={field}
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder="e.g. WooCommerce checkout page"
          disabled={loading}
        />
      </div>

      <button
        type="button"
        onClick={generate}
        disabled={loading || !prompt.trim()}
        className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 w-full justify-center"
      >
        {loading
          ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating…</>
          : <><Zap className="w-3.5 h-3.5" /> Generate Copy</>}
      </button>

      {error && (
        <p className="text-xs text-red-600 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> {error}
        </p>
      )}

      {/* Preview & apply */}
      {preview && (
        <div className="bg-white rounded-lg border border-brand-200 p-3 space-y-2">
          {isFallback && (
            <p className="text-xs text-amber-600 bg-amber-50 rounded px-2 py-1">
              Fallback copy — add a Pro API key for AI-generated suggestions.
            </p>
          )}
          <div>
            <p className="text-xs text-gray-400">Headline</p>
            <p className="text-sm font-semibold text-gray-800">{preview.headline}</p>
          </div>
          {preview.body && (
            <div>
              <p className="text-xs text-gray-400">Body</p>
              <p className="text-sm text-gray-600">{preview.body}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-gray-400">CTA</p>
            <p className="text-sm font-medium text-brand-700">{preview.cta}</p>
          </div>
          <button
            type="button"
            onClick={() => onApply(preview)}
            className="w-full text-xs font-semibold text-brand-700 border border-brand-300 rounded-lg py-1.5 hover:bg-brand-50 transition-colors"
          >
            Apply to Campaign ↓
          </button>
        </div>
      )}
    </div>
  );
}

// ── Create modal ──────────────────────────────────────────────────────────────

function CreateModal({ open, onClose, onCreated, capabilities }) {
  const [form,   setForm]   = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const applyAiCopy = (copy) => {
    setForm((f) => ({
      ...f,
      headline: copy.headline || f.headline,
      body:     copy.body     || f.body,
      cta:      copy.cta      || f.cta,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const config = {
        sensitivity: form.sensitivity,
        discount:    form.discount,
        headline:    form.headline,
        body:        form.body,
        cta:         form.cta,
      };
      await api.post('campaigns', {
        title:       form.title,
        status:      form.status,
        tier:        form.tier,
        config_json: config,
      });
      setForm(EMPTY_FORM);
      onCreated();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const field = 'block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';
  const label = 'block text-sm font-medium text-gray-700 mb-1';

  return (
    <Modal title="Create Campaign" open={open} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* AI Copywriter panel */}
        <AiCopyPanel onApply={applyAiCopy} disabled={!capabilities?.ai} />

        {/* Divider */}
        <div className="flex items-center gap-2">
          <div className="flex-1 border-t border-gray-100" />
          <span className="text-xs text-gray-400">Campaign Details</span>
          <div className="flex-1 border-t border-gray-100" />
        </div>

        <div>
          <label className={label}>Campaign Title <span className="text-red-500">*</span></label>
          <input className={field} value={form.title} onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. Summer Exit Offer" required />
        </div>

        {/* AI-filled copy fields */}
        <div>
          <label className={label}>Headline <span className="text-gray-400 text-xs font-normal">(auto-filled by AI)</span></label>
          <input className={field} value={form.headline} onChange={(e) => set('headline', e.target.value)}
            placeholder="Wait! Before you leave…" />
        </div>

        <div>
          <label className={label}>Body Copy <span className="text-gray-400 text-xs font-normal">(auto-filled by AI)</span></label>
          <input className={field} value={form.body} onChange={(e) => set('body', e.target.value)}
            placeholder="You're so close. Grab your exclusive discount." />
        </div>

        <div>
          <label className={label}>CTA Button Text <span className="text-gray-400 text-xs font-normal">(auto-filled by AI)</span></label>
          <input className={field} value={form.cta} onChange={(e) => set('cta', e.target.value)}
            placeholder="Claim My Discount" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Status</label>
            <select className={field} value={form.status} onChange={(e) => set('status', e.target.value)}>
              {['draft', 'active', 'paused', 'archived'].map((s) => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Tier</label>
            <select className={field} value={form.tier} onChange={(e) => set('tier', e.target.value)}>
              {['free', 'pro', 'ai'].map((t) => (
                <option key={t} value={t}>{t.toUpperCase()}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={label}>Exit-Intent Sensitivity</label>
          <div className="flex gap-2">
            {['low', 'medium', 'high'].map((s) => (
              <button key={s} type="button" onClick={() => set('sensitivity', s)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  form.sensitivity === s
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-brand-300'
                }`}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={label}>Discount Code</label>
          <input className={field} value={form.discount} onChange={(e) => set('discount', e.target.value)}
            placeholder="e.g. SAVE10" />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60">
            {saving ? 'Creating…' : 'Create Campaign'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Campaign row ──────────────────────────────────────────────────────────────

function CampaignRow({ campaign }) {
  return (
    <tr className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
      <td className="px-4 py-3 text-sm font-medium text-gray-900">{campaign.title}</td>
      <td className="px-4 py-3"><Badge label={campaign.status} /></td>
      <td className="px-4 py-3"><Badge label={campaign.tier} /></td>
      <td className="px-4 py-3 text-xs text-gray-400">{campaign.created_at?.slice(0, 10)}</td>
    </tr>
  );
}

// ── Main tab ──────────────────────────────────────────────────────────────────

export default function CampaignsTab() {
  const [campaigns,    setCampaigns]    = useState([]);
  const [capabilities, setCapabilities] = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');
  const [modalOpen,    setModalOpen]    = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [camps, caps] = await Promise.all([
        api.get('campaigns'),
        api.get('ai/capabilities'),
      ]);
      setCampaigns(Array.isArray(camps) ? camps : []);
      setCapabilities(caps);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900">
          Campaigns <span className="text-gray-400 font-normal text-sm ml-1">({campaigns.length})</span>
        </h2>
        <div className="flex gap-2">
          <button onClick={fetchAll}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-brand-600 rounded-lg hover:bg-brand-700 transition-colors">
            <Plus className="w-4 h-4" /> New Campaign
          </button>
        </div>
      </div>

      {/* AI tier badge */}
      {capabilities && (
        <div className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
          capabilities.ai
            ? 'bg-brand-50 border-brand-100 text-brand-700'
            : 'bg-gray-50 border-gray-100 text-gray-500'
        }`}>
          <Sparkles className="w-3.5 h-3.5" />
          {capabilities.ai
            ? `AI copy generation active — ${capabilities.tier.toUpperCase()} tier`
            : 'AI copy generation unavailable — upgrade to Pro and add an API key to enable'}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400 text-sm gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading campaigns…
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 p-6 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-12 h-12 rounded-full bg-brand-50 flex items-center justify-center">
              <Plus className="w-5 h-5 text-brand-400" />
            </div>
            <p className="text-sm text-gray-500">No campaigns yet. Create your first one.</p>
            <button onClick={() => setModalOpen(true)}
              className="text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors">
              Create Campaign →
            </button>
          </div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Title', 'Status', 'Tier', 'Created'].map((h) => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => <CampaignRow key={c.id} campaign={c} />)}
            </tbody>
          </table>
        )}
      </div>

      <CreateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={fetchAll}
        capabilities={capabilities}
      />
    </div>
  );
}
