import React from 'react';

const variants = {
  active:   'bg-green-100 text-green-700',
  draft:    'bg-gray-100 text-gray-600',
  paused:   'bg-amber-100 text-amber-700',
  archived: 'bg-red-100 text-red-600',
  free:     'bg-blue-100 text-blue-600',
  pro:      'bg-purple-100 text-purple-700',
  ai:       'bg-brand-100 text-brand-700',
};

export default function Badge({ label }) {
  const cls = variants[label?.toLowerCase()] ?? 'bg-gray-100 text-gray-600';
  return (
    <span className={`inline-block text-xs font-semibold rounded-full px-2.5 py-0.5 capitalize ${cls}`}>
      {label}
    </span>
  );
}
