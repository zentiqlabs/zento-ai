import React, { useState } from 'react';
import {
  BookOpen, ChevronDown, ChevronRight,
  ShoppingCart, Zap, BarChart2, KeyRound,
  ExternalLink, CheckCircle2, AlertCircle, Settings,
} from 'lucide-react';

// ── Accordion item ────────────────────────────────────────────────────────────

function Faq({ q, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-gray-100 last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between py-3 text-sm font-medium text-gray-800 text-left hover:text-brand-600 transition-colors"
      >
        {q}
        {open
          ? <ChevronDown className="w-4 h-4 shrink-0 text-gray-400" />
          : <ChevronRight className="w-4 h-4 shrink-0 text-gray-400" />}
      </button>
      {open && (
        <div className="pb-4 text-sm text-gray-600 leading-relaxed space-y-2">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Step chip ─────────────────────────────────────────────────────────────────

function Step({ n, title, children }) {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center mt-0.5">
        {n}
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-800 mb-1">{title}</p>
        <div className="text-sm text-gray-600 leading-relaxed space-y-1">{children}</div>
      </div>
    </div>
  );
}

// ── Compat badge ──────────────────────────────────────────────────────────────

function CompatBadge({ label, color = 'green' }) {
  const cls = {
    green:  'bg-green-50 border-green-200 text-green-700',
    blue:   'bg-blue-50  border-blue-200  text-blue-700',
    gray:   'bg-gray-50  border-gray-200  text-gray-600',
  }[color];
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium border rounded-full px-2.5 py-1 ${cls}`}>
      <CheckCircle2 className="w-3 h-3" /> {label}
    </span>
  );
}

// ── External link ─────────────────────────────────────────────────────────────

function DocLink({ href, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-brand-600 hover:text-brand-700 font-medium text-sm underline underline-offset-2"
    >
      {children} <ExternalLink className="w-3 h-3" />
    </a>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function HelpTab() {
  return (
    <div className="max-w-3xl space-y-8">

      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
          <BookOpen className="w-5 h-5 text-brand-600" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-gray-900">Help & Documentation</h2>
          <p className="text-sm text-gray-500">Setup guides, FAQs, and compatibility info.</p>
        </div>
      </div>

      {/* ── Compatibility ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-brand-500" />
          <h3 className="text-sm font-semibold text-gray-800">Platform Compatibility</h3>
        </div>
        <p className="text-sm text-gray-600">
          Zento AI works out of the box with any WordPress site. Ecommerce features activate automatically when a supported cart plugin is detected — no manual configuration needed.
        </p>
        <div className="flex flex-wrap gap-2">
          <CompatBadge label="WooCommerce" />
          <CompatBadge label="Easy Digital Downloads" />
          <CompatBadge label="WordPress (any theme)" color="blue" />
          <CompatBadge label="All page builders" color="blue" />
          <CompatBadge label="Headless / block themes" color="gray" />
        </div>
        <div className="text-sm text-gray-600 bg-gray-50 rounded-lg px-4 py-3 space-y-1">
          <p className="font-medium text-gray-700">What activates automatically with WooCommerce:</p>
          <ul className="list-disc list-inside space-y-0.5 text-gray-600">
            <li>Cart item count, total, and currency exposed to exit-intent logic</li>
            <li>Popup fires on <code className="text-xs bg-gray-200 px-1 rounded">/cart</code> and <code className="text-xs bg-gray-200 px-1 rounded">/checkout</code> when cart is non-empty</li>
            <li>Recovery cookie set on email submit — attributed to campaign</li>
            <li><strong>Recovered Carts</strong> metric counts real completed orders (not just clicks)</li>
          </ul>
        </div>
      </div>

      {/* ── Quick-start guide ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-5">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-brand-500" />
          <h3 className="text-sm font-semibold text-gray-800">Quick-Start Guide</h3>
        </div>

        <Step n="1" title="Create your first campaign">
          <p>Go to the <strong>Campaigns</strong> tab and click <em>New Campaign</em>. Fill in a headline, body copy, and CTA. Set status to <strong>Active</strong> when ready.</p>
          <p>The AI Copywriter panel (Pro) can generate copy automatically — just describe what the campaign should do.</p>
        </Step>

        <Step n="2" title="Publish your site — no shortcodes needed">
          <p>The exit-intent engine loads automatically on every public page. There is nothing to embed or configure in your theme.</p>
          <p>On <strong>cart and checkout pages</strong> the popup fires when the visitor shows intent to leave and has items in their cart.</p>
        </Step>

        <Step n="3" title="Watch the Overview dashboard">
          <p>The <strong>Overview</strong> tab shows live impressions, conversion rate, and recovered carts — all sourced from real visitor interactions, not samples.</p>
          <p>Data updates in real time; click <em>Refresh</em> to pull the latest counts.</p>
        </Step>

        <Step n="4" title="(Optional) Add a Pro license key">
          <p>Go to the <strong>AI &amp; License</strong> tab and enter your Zentiq Labs license key to unlock:</p>
          <ul className="list-disc list-inside space-y-0.5">
            <li>AI-generated popup copy</li>
            <li>Minimum cart value &amp; category targeting (Cart Rules tab)</li>
            <li>Webhook dispatch on recovery events</li>
          </ul>
        </Step>
      </div>

      {/* ── FAQ ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="w-4 h-4 text-brand-500" />
          <h3 className="text-sm font-semibold text-gray-800">Frequently Asked Questions</h3>
        </div>

        <Faq q="Does the popup show on every page?">
          <p>By default it shows on all public pages. On cart and checkout pages it is weighted to fire first because those visitors have the highest recovery value. Each visitor sees the popup at most once every 7 days per campaign (localStorage cooldown).</p>
        </Faq>

        <Faq q="How does WooCommerce recovery tracking work?">
          <p>When a visitor submits the popup email form, Zento AI sets a <code className="text-xs bg-gray-100 px-1 rounded">zento_campaign_id</code> cookie (30-day expiry).</p>
          <p>When that visitor later completes a WooCommerce order, the <code className="text-xs bg-gray-100 px-1 rounded">woocommerce_thankyou</code> hook reads the cookie and writes a <code className="text-xs bg-gray-100 px-1 rounded">wc_order_recovered</code> event to the database. The <em>Recovered Carts</em> stat on the Overview dashboard counts those real order events — not clicks.</p>
        </Faq>

        <Faq q="What if I don't use WooCommerce?">
          <p>Zento AI works on any WordPress site. Without WooCommerce or Easy Digital Downloads, the exit-intent popup still fires using desktop mouse-boundary and mobile scroll-velocity signals. The "Recovered Carts" metric will simply remain zero since there are no orders to attribute.</p>
          <p>Easy Digital Downloads is also fully supported with the same cookie-based attribution flow.</p>
        </Faq>

        <Faq q="Where is data stored? Does anything leave my server?">
          <p>All event data (<code className="text-xs bg-gray-100 px-1 rounded">wp_zento_events</code>) and campaign data (<code className="text-xs bg-gray-100 px-1 rounded">wp_zento_campaigns</code>) are stored in your own WordPress database.</p>
          <p>The only outbound requests are:</p>
          <ul className="list-disc list-inside">
            <li><strong>License verification</strong> — sent to <code className="text-xs bg-gray-100 px-1 rounded">api.zentiqlabs.com</code> when you save a license key (cached 12 hours)</li>
            <li><strong>AI copy generation</strong> — your prompt is sent to <code className="text-xs bg-gray-100 px-1 rounded">api.zentiqlabs.com</code> only when you click "Generate Copy" (Pro)</li>
          </ul>
          <p>No visitor data ever leaves your server.</p>
        </Faq>

        <Faq q="How do I set the minimum cart value rule?">
          <p>Go to the <strong>Cart Rules</strong> tab. The Minimum Cart Value field requires a Pro license. Once unlocked, set any dollar value — the popup will only fire when the cart subtotal meets or exceeds that amount.</p>
        </Faq>

        <Faq q="Can I target specific product categories?">
          <p>Yes — also in the <strong>Cart Rules</strong> tab (Pro). Enter a comma-separated list of WooCommerce category IDs. To find a category ID, go to <em>Products → Categories</em> in WordPress admin and hover over the category name — the ID appears in the URL.</p>
        </Faq>

        <Faq q="The popup is not appearing — how do I debug?">
          <p>Check these in order:</p>
          <ol className="list-decimal list-inside space-y-0.5">
            <li>Is there at least one campaign with status <strong>Active</strong>?</li>
            <li>Has the 7-day cooldown elapsed? Clear localStorage for your site and try again.</li>
            <li>Open browser DevTools → Network and confirm <code className="text-xs bg-gray-100 px-1 rounded">GET /wp-json/zento/v1/campaigns</code> returns your active campaign.</li>
            <li>On mobile, scroll down at least 200 px, then scroll up quickly.</li>
          </ol>
        </Faq>
      </div>

      {/* ── Resources ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Settings className="w-4 h-4 text-brand-500" />
          <h3 className="text-sm font-semibold text-gray-800">Resources</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="flex flex-col gap-1">
            <DocLink href="https://zentiqlabs.com/plugins/zento-ai">Plugin homepage</DocLink>
            <DocLink href="https://zentiqlabs.com/plugins/zento-ai#pricing">Pricing & Pro license</DocLink>
            <DocLink href="https://zentiqlabs.com/docs/zento-ai">Full documentation</DocLink>
          </div>
          <div className="flex flex-col gap-1">
            <DocLink href="https://wordpress.org/plugins/zento-ai/">WordPress.org listing</DocLink>
            <DocLink href="https://wordpress.org/support/plugin/zento-ai/">Support forum</DocLink>
            <DocLink href="https://zentiqlabs.com/contact">Contact Zentiq Labs</DocLink>
          </div>
        </div>
      </div>

    </div>
  );
}
