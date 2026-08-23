=== Zento AI ===
Contributors:      zentiqLabs
Tags:              exit-intent, cart-recovery, ai, conversion, popup
Requires at least: 6.0
Tested up to:      6.8
Requires PHP:      8.0
Stable tag:        1.0.0
License:           GPLv2 or later
License URI:       https://www.gnu.org/licenses/gpl-2.0.html

AI-powered exit-intent and cart recovery engine. Boost conversions with smart overlays. Free tier included; Pro adds AI copy generation and advanced analytics.

== Description ==

Zento AI detects when visitors are about to leave your site and presents a personalised overlay to recover them — completely free, with no third-party service required for the core exit-intent feature.

**Pro tier (optional)** unlocks:
* AI-generated headline and copy suggestions via the Zentiq Labs cloud gateway.
* Advanced analytics dashboard with time-series charts.
* Webhook dispatch to third-party automation tools.

= Third-Party Service Disclosure =

When a license key is configured by the site administrator, Zento AI communicates with the following external service:

* **Zentiq Labs API** — https://api.zentiqlabs.com
  * Used for: license verification and AI copy generation (proxied through our servers).
  * Data sent: your site domain, license key, and campaign prompt text.
  * Privacy Policy: https://zentiqlabs.com/privacy
  * Terms of Use: https://zentiqlabs.com/terms

**No data is sent to any external service unless you explicitly enter a license key in the plugin settings.**
The free tier operates entirely on your own server without any external API calls.

== Installation ==

1. Upload the `zento-ai` folder to `/wp-content/plugins/`.
2. Activate the plugin through the **Plugins** screen in WordPress.
3. Navigate to **Zento AI** in the admin sidebar.
4. (Optional) Add your Zentiq Labs license key to enable AI copy generation and Pro features.

== Frequently Asked Questions ==

= Does the free tier require an API key? =
No. Exit-intent detection and local recovery overlays work entirely without any API key.

= How is the license key stored? =
Your license key is stored in wp_options and sent to api.zentiqlabs.com for verification. It is never exposed in client-side scripts.

= What data is collected? =
Zento AI logs anonymised events (page URL, IP address, campaign ID, and event type) in a custom database table. Events older than 30 days are automatically pruned.

== Changelog ==

= 1.0.0 =
* Initial release.

== Upgrade Notice ==

= 1.0.0 =
First stable release.
