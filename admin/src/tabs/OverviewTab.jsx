import React, { useState, useEffect, useCallback } from 'react';
import {
  Eye, TrendingUp, ShoppingCart,
  Brain, Flame, LineChart,
  ArrowUpRight, Lock,
  CheckCircle2, XOctagon, Mail,
  Loader2, RefreshCw, AlertCircle,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import { api } from '../hooks/useApi';

// Styling per event key — purely presentational, never comes from the server
const EVENT_STYLE = {
  impression: {
    icon: Eye, track: 'bg-brand-500', bg: 'bg-brand-50',
    iconCl: 'text-brand-600', border: 'border-brand-100',
    badge: 'text-brand-700 bg-brand-100',
  },
  conversion: {
    icon: CheckCircle2, track: 'bg-green-500', bg: 'bg-green-50',
    iconCl: 'text-green-600', border: 'border-green-100',
    badge: 'text-green-700 bg-green-100',
  },
  dismissal: {
    icon: XOctagon, track: 'bg-amber-400', bg: 'bg-amber-50',
    iconCl: 'text-amber-600', border: 'border-amber-100',
    badge: 'text-amber-700 bg-amber-100',
  },
  email_submit: {
    icon: Mail, track: 'bg-purple-500', bg: 'bg-purple-50',
    iconCl: 'text-purple-600', border: 'border-purple-100',
    badge: 'text-purple-700 bg-purple-100',
  },
};

const PRO_STATS = [
  { title: 'AI Copy Win Rate',   value: '—', sub: 'Requires AI tier',  icon: Brain,     color: 'purple', locked: true },
  { title: 'Sentiment Insights', value: '—', sub: 'Requires Pro tier', icon: Flame,     color: 'purple', locked: true },
  { title: 'Conversion Heatmap', value: '—', sub: 'Requires Pro tier', icon: LineChart, color: 'purple', locked: true },
];

function fmt(n) {
  return typeof n === 'number' ? n.toLocaleString() : '—';
}

function EventCard({ label, key: _key, eventKey, value, pct }) {
  const s = EVENT_STYLE[eventKey] || EVENT_STYLE.impression;
  const Icon = s.icon;
  return (
    <div className={`flex flex-col gap-4 rounded-xl border ${s.border} bg-white p-6`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center shrink-0`}>
            <Icon className={`w-4 h-4 ${s.iconCl}`} />
          </div>
          <span className="text-sm font-medium text-gray-700">{label}</span>
        </div>
        <span className={`text-xs font-bold rounded-full px-2.5 py-1 ${s.badge}`}>
          {pct}%
        </span>
      </div>
      <p className="text-2xl font-extrabold text-gray-900 leading-none">{fmt(value)}</p>
      <div className="w-full bg-gray-100 rounded-full" style={{ height: '10px' }}>
        <div
          className={`${s.track} rounded-full transition-all duration-700 ease-out`}
          style={{ width: `${pct}%`, height: '10px' }}
        />
      </div>
    </div>
  );
}

export default function OverviewTab() {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('stats/overview');
      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  // Derive top stat cards from live data
  const freeStats = stats ? [
    {
      title: 'Total Impressions',
      value: fmt(stats.impressions),
      sub:   'Last 30 days',
      icon:  Eye,
      color: 'brand',
    },
    {
      title: 'Conversion Rate',
      value: `${stats.conversion_rate}%`,
      sub:   stats.rate_delta >= 0
               ? `+${stats.rate_delta}% vs last month`
               : `${stats.rate_delta}% vs last month`,
      icon:  TrendingUp,
      color: 'green',
    },
    {
      title: 'Recovered Carts',
      value: fmt(stats.recovered_carts),
      sub:   'Last 30 days',
      icon:  ShoppingCart,
      color: 'amber',
    },
  ] : [];

  return (
    <div className="space-y-6">

      {/* Top stat cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Performance</h2>
          <button
            onClick={fetchStats}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3 mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {loading && !stats ? (
          <div className="flex items-center justify-center py-12 text-gray-400 gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading analytics…
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {freeStats.map((s) => <StatCard key={s.title} {...s} />)}
          </div>
        )}
      </div>

      {/* Event Breakdown */}
      {stats && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Event Breakdown</h2>
            <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-3 py-1">Last 30 days</span>
          </div>
          {stats.events.every((e) => e.value === 0) ? (
            <div className="rounded-xl border border-gray-100 bg-gray-50 py-12 text-center text-sm text-gray-400">
              No events recorded yet. Events will appear here once visitors interact with your campaigns.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {stats.events.map((e) => (
                <EventCard key={e.key} {...e} eventKey={e.key} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pro / AI locked metrics */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Pro Insights</h2>
          <span className="text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Upgrade to unlock
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {PRO_STATS.map((s) => <StatCard key={s.title} {...s} />)}
        </div>
      </div>

      {/* Upgrade CTA */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-white font-bold text-lg">Unlock AI-powered copy generation</p>
          <p className="text-brand-200 text-sm mt-1">
            Upgrade to Pro to enable real-time AI suggestions, A/B testing, and conversion heatmaps.
          </p>
        </div>
        <a
          href="https://zentiqLabs.com/plugins/zento-ai#pricing"
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0 flex items-center gap-2 bg-white text-brand-700 font-semibold text-sm rounded-xl px-5 py-2.5 hover:bg-brand-50 transition-colors"
        >
          View Pricing <ArrowUpRight className="w-4 h-4" />
        </a>
      </div>

    </div>
  );
}
