import React from 'react';
import { Lock } from 'lucide-react';

export default function StatCard({ title, value, sub, icon: Icon, locked = false, color = 'brand' }) {
  const colors = {
    brand:  { bg: 'bg-brand-50',  icon: 'text-brand-600',  border: 'border-brand-100'  },
    green:  { bg: 'bg-green-50',  icon: 'text-green-600',  border: 'border-green-100'  },
    amber:  { bg: 'bg-amber-50',  icon: 'text-amber-600',  border: 'border-amber-100'  },
    purple: { bg: 'bg-purple-50', icon: 'text-purple-600', border: 'border-purple-100' },
  };
  const c = colors[color] ?? colors.brand;

  return (
    <div className={`relative bg-white rounded-xl border ${c.border} p-5 flex flex-col gap-3 ${locked ? 'opacity-75' : ''}`}>
      {locked && (
        <span className="absolute top-3 right-3 flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
          <Lock className="w-3 h-3" /> Pro
        </span>
      )}
      <div className={`w-10 h-10 rounded-lg ${c.bg} flex items-center justify-center`}>
        <Icon className={`w-5 h-5 ${c.icon}`} />
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className={`text-2xl font-bold mt-0.5 ${locked ? 'blur-sm select-none' : 'text-gray-900'}`}>
          {locked ? '███' : value}
        </p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
    </div>
  );
}
