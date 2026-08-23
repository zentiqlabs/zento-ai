=== Zento AI ===
Contributors:      zentiqLabs
Tags:              exit-intent, cart-recovery, ai, conversion, popup
Requires at least: 6.0
Tested up to:      6.6
Requires PHP:      8.0
Stable tag:        1.0.0
License:           GPLv2 or later
License URI:       https://www.gnu.org/licenses/gpl-2.0.html

AI-powered exit-intent and cart recovery engine. Boost conversions with smart overlays. Free tier included; Pro adds AI copy generation and advanced analytics.

== Description ==

Zento AI detects when visitors are about to leave your site and presents a personalised overlay to recover them — completely free, with no third-party service required for the core exit-intent feature.

**Pro tier (optional)** unlocks:
* AI-generated headline and copy suggestions (requires an OpenAI or Anthropic Claude API key that you supply).
* Advanced analytics dashboard with time-series charts.

= Third-Party Service Disclosure =

When an API key is configured by the site administrator, Zento AI sends overlay copy prompts to one of the following external services:

* **OpenAI API** — https://platform.openai.com/
  * Privacy Policy: https://openai.com/policies/privacy-policy
  * Terms of Use: https://openai.com/policies/terms-of-use
* **Anthropic Claude API** — https://www.anthropic.com/
  * Privacy Policy: https://www.anthropic.com/privacy
  * Terms of Use: https://www.anthropic.com/terms

**No data is sent to these services unless you explicitly add an API key in the plugin settings.**
The free tier operates entirely on your own server without any external API calls.

== Installation ==

1. Upload the `zento-ai` folder to `/wp-content/plugins/`.
2. Activate the plugin through the **Plugins** screen in WordPress.
3. Navigate to **Zento AI** in the admin sidebar.
4. (Optional) Add your OpenAI or Anthropic API key to enable AI copy generation.

== Frequently Asked Questions ==

= Does the free tier require an API key? =
No. Exit-intent detection and local recovery overlays work entirely without any API key.

= How are API keys stored? =
API keys are encrypted using WordPress salts before being persisted to the database. They are never exposed in client-side scripts.

= What data is collected? =
Zento AI logs anonymised events (page URL, IP address, campaign ID, and event type) in a custom database table. Events older than 30 days are automatically pruned.

== Changelog ==

= 1.0.0 =
* Initial release.

== Upgrade Notice ==

= 1.0.0 =
First stable release.
