/* global zentoPublicData */
/**
 * Zento AI — Public Engine v1.0.0
 * Vanilla JS. No dependencies. Target: < 15 KB gzipped.
 */
(function () {
  'use strict';

  // ── Config ─────────────────────────────────────────────────────────────────

  var cfg  = window.zentoPublicData || {};
  var API  = (cfg.apiUrl || '').replace(/\/$/, '');
  var NONCE = cfg.nonce || '';
  var CART = cfg.cart || { platform: 'none', cart_count: 0, is_cart: false, is_checkout: false };

  var COOLDOWN_DAYS = 7;
  var COOLDOWN_MS   = COOLDOWN_DAYS * 86400 * 1000;
  var RECOVERY_COOKIE = 'zento_campaign_id';
  var RECOVERY_COOKIE_DAYS = 30;

  // ── State ──────────────────────────────────────────────────────────────────

  var campaigns      = [];
  var activeCampaign = null;
  var overlay        = null;
  var triggered      = false;

  // Desktop exit-intent tracking
  var lastY = -1;

  // Mobile scroll tracking
  var lastScrollY   = window.scrollY;
  var lastScrollTime = Date.now();

  // ── Cooldown helpers (localStorage) ────────────────────────────────────────

  function cooldownKey(id) {
    return 'zento_dismissed_campaign_' + id;
  }

  function isOnCooldown(id) {
    try {
      var ts = localStorage.getItem(cooldownKey(id));
      if (!ts) return false;
      return (Date.now() - parseInt(ts, 10)) < COOLDOWN_MS;
    } catch (_) {
      return false;
    }
  }

  function setCooldown(id) {
    try { localStorage.setItem(cooldownKey(id), String(Date.now())); } catch (_) {}
  }

  // ── Recovery cookie (WooCommerce/EDD attribution) ──────────────────────────

  function setRecoveryCookie(campaignId) {
    var expires = new Date(Date.now() + RECOVERY_COOKIE_DAYS * 86400 * 1000).toUTCString();
    document.cookie = RECOVERY_COOKIE + '=' + encodeURIComponent(campaignId) +
      '; expires=' + expires + '; path=/; SameSite=Strict';
  }

  // ── Cart awareness ─────────────────────────────────────────────────────────

  function hasCartItems() {
    // Use has_items flag (set server-side) with cart_count as fallback.
    return CART.has_items === true || CART.cart_count > 0;
  }

  function isCartOrCheckout() {
    return CART.is_cart || CART.is_checkout;
  }

  // ── REST helpers ───────────────────────────────────────────────────────────

  function rest(method, path, body) {
    return fetch(API + '/' + path, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'X-WP-Nonce': NONCE,
      },
      body: body ? JSON.stringify(body) : undefined,
      keepalive: true,
    }).catch(function () {});
  }

  function track(campaignId, eventType) {
    rest('POST', 'track', {
      campaign_id: campaignId,
      event_type: eventType,
      page_url: window.location.href,
    });
  }

  // ── Campaign selection ─────────────────────────────────────────────────────

  function pickCampaign() {
    for (var i = 0; i < campaigns.length; i++) {
      var c = campaigns[i];
      if (c.status === 'active' && !isOnCooldown(c.id)) return c;
    }
    return null;
  }

  // ── Modal DOM builder ──────────────────────────────────────────────────────

  function buildModal(campaign) {
    var config   = campaign.config || {};
    var headline = config.headline || 'Wait! Before you leave…';
    var body     = config.body     || 'Get an exclusive offer just for you.';
    var cta      = config.cta      || 'Claim Offer';
    var discount = config.discount || '';
    var badge    = config.badge    || 'Special Offer';

    var el = document.createElement('div');
    el.className = 'zento-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', headline);

    var discountHtml = discount
      ? '<div class="zento-discount">Use code: <strong>' + escHtml(discount) + '</strong></div>'
      : '';

    el.innerHTML =
      '<div class="zento-modal" role="document">' +
        '<button class="zento-close" aria-label="Close" data-zento="close">&times;</button>' +
        '<span class="zento-badge">' + escHtml(badge) + '</span>' +
        '<h2 class="zento-headline">' + escHtml(headline) + '</h2>' +
        '<p class="zento-body">' + escHtml(body) + '</p>' +
        '<form class="zento-form" data-zento="form" novalidate>' +
          '<input class="zento-email" type="email" placeholder="your@email.com" aria-label="Email address" required />' +
          '<button type="submit" class="zento-btn">' + escHtml(cta) + '</button>' +
        '</form>' +
        discountHtml +
      '</div>';

    return el;
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ── Modal lifecycle ────────────────────────────────────────────────────────

  function openModal(campaign) {
    if (overlay) return;
    activeCampaign = campaign;
    triggered      = true;

    overlay = buildModal(campaign);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    // Trigger transition on next frame
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('zento-visible');
      });
    });

    // Trap focus inside modal
    var modal = overlay.querySelector('.zento-modal');
    var firstFocus = overlay.querySelector('button, input');
    if (firstFocus) firstFocus.focus();

    // Event listeners
    overlay.addEventListener('click', handleOverlayClick);
    modal.addEventListener('submit', handleFormSubmit, true);

    track(campaign.id, 'impression');
  }

  function closeModal(eventType) {
    if (!overlay || !activeCampaign) return;

    if (eventType) track(activeCampaign.id, eventType);
    setCooldown(activeCampaign.id);

    overlay.classList.remove('zento-visible');

    var el = overlay;
    setTimeout(function () {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 320);

    overlay        = null;
    activeCampaign = null;
    document.body.style.overflow = '';
  }

  function showSuccess() {
    var modal = overlay && overlay.querySelector('.zento-modal');
    if (!modal) return;
    modal.innerHTML =
      '<div class="zento-success">' +
        '<div class="zento-success-icon">&#127881;</div>' +
        '<h3>You\'re in!</h3>' +
        '<p>Check your inbox for your exclusive offer.</p>' +
      '</div>';
    setTimeout(function () { closeModal(null); }, 3000);
  }

  // ── Event handlers ─────────────────────────────────────────────────────────

  function handleOverlayClick(e) {
    var target = e.target;
    if (target === overlay) {
      closeModal('dismissal');
      return;
    }
    if (target.getAttribute('data-zento') === 'close' ||
        target.closest('[data-zento="close"]')) {
      closeModal('dismissal');
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    var email = (overlay.querySelector('input[type="email"]') || {}).value;
    if (!email || !email.includes('@')) return;

    // Set recovery cookie so PHP can attribute the order if visitor converts.
    if (hasCartItems()) {
      setRecoveryCookie(activeCampaign.id);
    }

    track(activeCampaign.id, 'conversion');
    showSuccess();
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape' && overlay) closeModal('dismissal');
  }

  // ── Trigger engine ─────────────────────────────────────────────────────────

  function mayTrigger() {
    if (triggered || overlay) return false;
    var c = pickCampaign();
    if (!c) return false;
    openModal(c);
    return true;
  }

  // Desktop: mouse approaching top boundary with upward velocity
  function onMouseMove(e) {
    if (triggered) { document.removeEventListener('mousemove', onMouseMove); return; }
    var y = e.clientY;
    if (lastY !== -1 && y <= 10 && y < lastY) {
      mayTrigger();
    }
    lastY = y;
  }

  // Mobile: rapid upward scroll velocity OR visibility change
  function onScroll() {
    if (triggered) { window.removeEventListener('scroll', onScroll, { passive: true }); return; }
    var now      = Date.now();
    var scrollY  = window.scrollY;
    var elapsed  = now - lastScrollTime;
    if (elapsed < 16) return; // debounce

    var velocity = (lastScrollY - scrollY) / elapsed; // positive = scrolling up
    if (velocity > 2 && scrollY > 200) mayTrigger(); // fast upward, not at top

    lastScrollY   = scrollY;
    lastScrollTime = now;
  }

  function onVisibilityChange() {
    if (triggered) return;
    if (document.visibilityState === 'hidden') mayTrigger();
  }

  // ── Initialisation ─────────────────────────────────────────────────────────

  function init() {
    if (!API || !NONCE) return;

    // Fetch campaigns without blocking render
    rest('GET', 'campaigns').then(function (res) {
      if (!res || !res.ok) return;
      return res.json();
    }).then(function (data) {
      if (!Array.isArray(data)) return;
      campaigns = data;
      attachListeners();
    }).catch(function () {});
  }

  function attachListeners() {
    if (!campaigns.length) return;

    var isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

    // On cart/checkout pages with items, also trigger on tab-away (visibility change)
    // regardless of device — highest-value abandonment signal.
    if (isCartOrCheckout() && hasCartItems()) {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    if (isMobile) {
      window.addEventListener('scroll', onScroll, { passive: true });
      if (!isCartOrCheckout()) {
        // Only add visibilitychange once; skip duplicate if already added above.
        document.addEventListener('visibilitychange', onVisibilityChange);
      }
    } else {
      document.addEventListener('mousemove', onMouseMove);
    }

    document.addEventListener('keydown', handleKeyDown);
  }

  // Wait for DOM then boot
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
