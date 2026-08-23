<?php
/**
 * Registers the Zento AI admin menu and enqueues the React dashboard bundle.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Admin;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class AdminMenu {

	private const PAGE_HOOK  = 'toplevel_page_zento-ai';
	private const MENU_SLUG  = 'zento-ai';
	private const SCRIPT_HDL = 'zento-ai-admin';
	private const STYLE_HDL  = 'zento-ai-admin-css';

	public function init(): void {
		add_action( 'admin_menu',            [ $this, 'register_menu' ] );
		add_action( 'admin_enqueue_scripts', [ $this, 'enqueue_assets' ] );
	}

	// ── Menu ─────────────────────────────────────────────────────────────────

	public function register_menu(): void {
		add_menu_page(
			__( 'Zento AI', 'zento-ai' ),        // Page title
			__( 'Zento AI', 'zento-ai' ),        // Menu label
			'manage_options',                     // Capability
			self::MENU_SLUG,                      // Slug
			[ $this, 'render_page' ],             // Callback
			$this->get_menu_icon(),               // Icon
			58                                    // Position (between WooCommerce and Tools)
		);
	}

	/**
	 * Outputs the root container React mounts into.
	 */
	public function render_page(): void {
		echo '<div id="zento-ai-app"></div>';
	}

	// ── Assets ────────────────────────────────────────────────────────────────

	public function enqueue_assets( string $hook ): void {
		// Only load on our own page.
		if ( $hook !== self::PAGE_HOOK ) {
			return;
		}

		$dist = ZENTO_AI_DIR . 'admin/dist/';
		$js   = $dist . 'zento-admin.js';
		$css  = $dist . 'zento-admin.css';

		if ( ! file_exists( $js ) ) {
			// Build hasn't run yet — show a notice instead of a silent blank page.
			add_action( 'admin_notices', static function (): void {
				echo '<div class="notice notice-warning is-dismissible"><p>'
					. esc_html__( 'Zento AI: admin assets have not been built yet. Run `npm run build` inside the /admin directory.', 'zento-ai' )
					. '</p></div>';
			} );
			return;
		}

		wp_enqueue_script(
			self::SCRIPT_HDL,
			ZENTO_AI_URL . 'admin/dist/zento-admin.js',
			[],
			ZENTO_AI_VERSION,
			true  // Footer
		);

		// Pass PHP data to the React app.
		wp_localize_script(
			self::SCRIPT_HDL,
			'zentoAdmin',
			[
				'apiUrl'    => esc_url_raw( rest_url( 'zento/v1/' ) ),
				'nonce'     => wp_create_nonce( 'wp_rest' ),
				'pluginUrl' => esc_url_raw( ZENTO_AI_URL ),
			]
		);

		if ( file_exists( $css ) ) {
			wp_enqueue_style(
				self::STYLE_HDL,
				ZENTO_AI_URL . 'admin/dist/zento-admin.css',
				[],
				ZENTO_AI_VERSION
			);
		}
	}

	// ── Helpers ───────────────────────────────────────────────────────────────

	private function get_menu_icon(): string {
		// Inline SVG base64-encoded — bolt/lightning icon in brand colour.
		$svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" '
			. 'stroke="#a0aec0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
			. '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'
			. '</svg>';

		return 'data:image/svg+xml;base64,' . base64_encode( $svg );
	}
}
