import React, { useState } from 'react';
import { BarChart2, BookOpen, Megaphone, Settings, ShoppingCart, Zap } from 'lucide-react';
import OverviewTab from './tabs/OverviewTab';
import CampaignsTab from './tabs/CampaignsTab';
import ApiSetupTab from './tabs/ApiSetupTab';
import CartRulesTab from './tabs/CartRulesTab';
import HelpTab from './tabs/HelpTab';

const TABS = [
  { id: 'overview',    label: 'Overview',       icon: BarChart2    },
  { id: 'campaigns',   label: 'Campaigns',       icon: Megaphone    },
  { id: 'cart-rules',  label: 'Cart Rules',      icon: ShoppingCart },
  { id: 'api-setup',   label: 'AI & License',    icon: Settings     },
  { id: 'help',        label: 'Help & Docs',     icon: BookOpen     },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-brand-600">
          <Zap className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900 leading-none">Zento AI</h1>
          <p className="text-xs text-gray-500 mt-0.5">Exit-Intent & Cart Recovery</p>
        </div>
        {/* Compatibility badges */}
        <div className="ml-auto flex items-center gap-2 flex-wrap justify-end">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-purple-50 border border-purple-200 text-purple-700 rounded-full px-3 py-1">
            <ShoppingCart className="w-3 h-3" /> Works with WooCommerce
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-gray-50 border border-gray-200 text-gray-600 rounded-full px-3 py-1">
            <ShoppingCart className="w-3 h-3" /> Easy Digital Downloads
          </span>
        </div>
      </div>

      {/* Tab bar */}
      <div className="bg-white border-b border-gray-200 px-6">
        <nav className="flex gap-1" aria-label="Dashboard tabs">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === id
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      <div className="p-6">
        {activeTab === 'overview'   && <OverviewTab />}
        {activeTab === 'campaigns'  && <CampaignsTab />}
        {activeTab === 'cart-rules' && <CartRulesTab />}
        {activeTab === 'api-setup'  && <ApiSetupTab />}
        {activeTab === 'help'       && <HelpTab />}
      </div>
    </div>
  );
}
