<?php
/**
 * Plugin Name:       Zento AI
 * Plugin URI:        https://zentiqLabs.com/plugins/zento-ai
 * Description:       AI-powered exit-intent and cart recovery engine. Boost conversions with smart, personalized overlays — free tier included, Pro unlocks AI copy generation and advanced analytics.
 * Version:           1.0.0
 * Requires at least: 6.0
 * Requires PHP:      8.0
 * Author:            Zentiq Labs
 * Author URI:        https://zentiqLabs.com
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       zento-ai
 * Domain Path:       /languages
 *
 * This plugin connects to api.zentiqlabs.com for license verification and AI copy generation
 * when a license key is configured. No data is transmitted without explicit configuration.
 * See readme.txt for full third-party service disclosure.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// ── Constants ────────────────────────────────────────────────────────────────

define( 'ZENTO_AI_VERSION',   '1.0.0' );
define( 'ZENTO_AI_FILE',      __FILE__ );
define( 'ZENTO_AI_DIR',       plugin_dir_path( __FILE__ ) );
define( 'ZENTO_AI_URL',       plugin_dir_url( __FILE__ ) );
define( 'ZENTO_AI_SLUG',      'zento-ai' );
define( 'ZENTO_AI_DB_VER',    '1' );

// ── Autoloader ───────────────────────────────────────────────────────────────

require_once ZENTO_AI_DIR . 'includes/Autoloader.php';

( new Autoloader() )->register();

// ── Activation / Deactivation ─────────────────────────────────────────────────

register_activation_hook( __FILE__, static function (): void {
	( new Database\Installer() )->run();
	( new Database\Cleaner() )->schedule();
	flush_rewrite_rules();
} );

register_deactivation_hook( __FILE__, static function (): void {
	( new Database\Cleaner() )->unschedule();
	flush_rewrite_rules();
} );

// ── Bootstrap ────────────────────────────────────────────────────────────────

add_action( 'plugins_loaded', static function (): void {
	load_plugin_textdomain( 'zento-ai', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );

	// REST API controllers.
	add_action( 'rest_api_init', static function (): void {
		( new Api\SettingsController() )->register_routes();
		( new Api\CampaignsController() )->register_routes();
		( new Api\TrackController() )->register_routes();
		( new Api\AiController() )->register_routes();
		( new Api\StatsController() )->register_routes();
	} );

	// Admin UI.
	if ( is_admin() ) {
		( new Admin\AdminMenu() )->init();
	}

	// Public frontend engine.
	( new \Zentiq\ZentoAI\PublicFacing\Frontend() )->init();

	// Ecommerce integrations (WooCommerce, EDD). Each checks for platform presence before hooking.
	( new \Zentiq\ZentoAI\Integrations\WooCommerceIntegration() )->init();
	( new \Zentiq\ZentoAI\Integrations\EddIntegration() )->init();
} );
