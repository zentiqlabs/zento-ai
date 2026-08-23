import React from 'react';
import {
  Eye, TrendingUp, ShoppingCart,
  Brain, Flame, LineChart,
  ArrowUpRight, Lock,
  CheckCircle2, XOctagon, Mail,
} from 'lucide-react';
import StatCard from '../components/StatCard';

const FREE_STATS = [
  { title: 'Total Impressions',   value: '1,284',  sub: 'Last 30 days',        icon: Eye,          color: 'brand'  },
  { title: 'Conversion Rate',     value: '6.2%',   sub: '+1.1% vs last month', icon: TrendingUp,   color: 'green'  },
  { title: 'Recovered Carts',     value: '43',     sub: 'Last 30 days',        icon: ShoppingCart, color: 'amber'  },
];

const PRO_STATS = [
  { title: 'AI Copy Win Rate',   value: '—', sub: 'Requires AI tier',  icon: Brain,     color: 'purple', locked: true },
  { title: 'Sentiment Insights', value: '—', sub: 'Requires Pro tier', icon: Flame,     color: 'purple', locked: true },
  { title: 'Conversion Heatmap', value: '—', sub: 'Requires Pro tier', icon: LineChart, color: 'purple', locked: true },
];

const EVENTS = [
  {
    label:  'Impressions',
    value:  '1,284',
    pct:    100,
    icon:   Eye,
    track:  'bg-brand-500',
    bg:     'bg-brand-50',
    iconCl: 'text-brand-600',
    border: 'border-brand-100',
    badge:  'text-brand-700 bg-brand-100',
  },
  {
    label:  'Conversions',
    value:  '796',
    pct:    62,
    icon:   CheckCircle2,
    track:  'bg-green-500',
    bg:     'bg-green-50',
    iconCl: 'text-green-600',
    border: 'border-green-100',
    badge:  'text-green-700 bg-green-100',
  },
  {
    label:  'Dismissals',
    value:  '398',
    pct:    31,
    icon:   XOctagon,
    track:  'bg-amber-400',
    bg:     'bg-amber-50',
    iconCl: 'text-amber-600',
    border: 'border-amber-100',
    badge:  'text-amber-700 bg-amber-100',
  },
  {
    label:  'Email Submits',
    value:  '231',
    pct:    18,
    icon:   Mail,
    track:  'bg-purple-500',
    bg:     'bg-purple-50',
    iconCl: 'text-purple-600',
    border: 'border-purple-100',
    badge:  'text-purple-700 bg-purple-100',
  },
];

function EventCard({ label, value, pct, icon: Icon, track, bg, iconCl, border, badge }) {
  return (
    <div className={`flex flex-col gap-4 rounded-xl border ${border} bg-white p-6`}>
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
            <Icon className={`w-4 h-4 ${iconCl}`} />
          </div>
          <span className="text-sm font-medium text-gray-700">{label}</span>
        </div>
        <span className={`text-xs font-bold rounded-full px-2.5 py-1 ${badge}`}>
          {pct}%
        </span>
      </div>

      {/* Count */}
      <p className="text-2xl font-extrabold text-gray-900 leading-none">{value}</p>

      {/* Pill bar */}
      <div className="w-full bg-gray-100 rounded-full" style={{ height: '10px' }}>
        <div
          className={`${track} rounded-full transition-all duration-700 ease-out`}
          style={{ width: `${pct}%`, height: '10px' }}
        />
      </div>
    </div>
  );
}

export default function OverviewTab() {
  return (
    <div className="space-y-6">

      {/* Free metrics */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Performance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {FREE_STATS.map((s) => <StatCard key={s.title} {...s} />)}
        </div>
      </div>

      {/* Event Breakdown — polished mini-cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Event Breakdown</h2>
          <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-3 py-1">Last 30 days</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {EVENTS.map((e) => <EventCard key={e.label} {...e} />)}
        </div>
      </div>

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
