<?php
/**
 * Enqueues Zento AI public scripts and styles on frontend pages.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\PublicFacing;

use Zentiq\ZentoAI\Integrations\CartDataProvider;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Frontend {

	private const SCRIPT_HDL = 'zento-ai-public';
	private const STYLE_HDL  = 'zento-ai-public-css';

	public function init(): void {
		add_action( 'wp_enqueue_scripts', [ $this, 'enqueue' ] );
	}

	public function enqueue(): void {
		// Never load in wp-admin or on the login page.
		if ( is_admin() ) {
			return;
		}

		$js  = ZENTO_AI_DIR . 'public/assets/js/zento-public.js';
		$css = ZENTO_AI_DIR . 'public/assets/css/zento-public.css';

		if ( ! file_exists( $js ) ) {
			return;
		}

		// Enqueue asynchronously in the footer — zero render-blocking impact.
		wp_enqueue_script(
			self::SCRIPT_HDL,
			ZENTO_AI_URL . 'public/assets/js/zento-public.js',
			[],
			ZENTO_AI_VERSION,
			[
				'in_footer' => true,
				'strategy'  => 'defer',
			]
		);

		// Pass API base URL, nonce, and cart context — never expose raw API keys.
		wp_localize_script(
			self::SCRIPT_HDL,
			'zentoPublicData',
			[
				'apiUrl' => esc_url_raw( rest_url( 'zento/v1/' ) ),
				'nonce'  => wp_create_nonce( 'wp_rest' ),
				'cart'   => CartDataProvider::get(),
			]
		);

		if ( file_exists( $css ) ) {
			wp_enqueue_style(
				self::STYLE_HDL,
				ZENTO_AI_URL . 'public/assets/css/zento-public.css',
				[],
				ZENTO_AI_VERSION
			);
		}
	}
}
