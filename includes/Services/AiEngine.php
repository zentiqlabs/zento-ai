<?php
/**
 * AI copy generation engine — SaaS proxy model.
 *
 * All generation requests route through api.zentiqlabs.com using the site's
 * license key as the credential.  Direct provider keys are never stored on
 * the plugin side; the SaaS backend owns those relationships.
 *
 * Falls back gracefully to preset templates when:
 *   - The site is on the free tier (no license key).
 *   - The SaaS proxy is unreachable (network error / timeout).
 *   - The backend returns an unexpected response shape.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Services;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class AiEngine {

	private const PROXY_ENDPOINT  = LicenseManager::SAAS_BASE . '/v1/ai/generate';
	private const OPT_LICENSE_KEY = 'zento_license_key';
	private const TIMEOUT         = 10; // seconds — proxy has its own provider timeout

	// ── Public API ────────────────────────────────────────────────────────────

	/**
	 * Generate exit-popup copy for the given campaign context.
	 *
	 * @param string $prompt  Short description of what the campaign should achieve.
	 * @param string $context Page/product context (e.g. "WooCommerce cart page").
	 * @return array{headline: string, body: string, cta: string, source: string}
	 */
	public function generate_copy( string $prompt, string $context ): array {
		if ( ! TierManager::can_use_ai() ) {
			return $this->fallback( 'tier_insufficient' );
		}

		$license_key = sanitize_text_field( (string) get_option( self::OPT_LICENSE_KEY, '' ) );

		if ( $license_key === '' ) {
			return $this->fallback( 'missing_license_key' );
		}

		try {
			$result = $this->call_saas_proxy( $license_key, $prompt, $context );

			return $result ?? $this->fallback( 'parse_error' );

		} catch ( \Throwable $e ) {
			return $this->fallback( 'exception' );
		}
	}

	// ── Proxy call ────────────────────────────────────────────────────────────

	/**
	 * POST to api.zentiqlabs.com/v1/ai/generate.
	 * License key is sent as X-Zentiq-License-Key header — never in the body.
	 */
	private function call_saas_proxy( string $license_key, string $prompt, string $context ): ?array {
		$response = wp_remote_post(
			self::PROXY_ENDPOINT,
			[
				'timeout' => self::TIMEOUT,
				'headers' => [
					'Content-Type'            => 'application/json',
					'X-Zentiq-License-Key'    => $license_key,
					'X-Zentiq-Plugin'         => 'zento-ai/' . ZENTO_AI_VERSION,
					'X-Zentiq-Site-URL'       => esc_url_raw( home_url() ),
				],
				'body' => wp_json_encode( [
					'prompt'  => wp_strip_all_tags( $prompt ),
					'context' => wp_strip_all_tags( $context ),
				] ),
			]
		);

		if ( is_wp_error( $response ) ) {
			return null;
		}

		$code = (int) wp_remote_retrieve_response_code( $response );

		if ( $code !== 200 ) {
			return null;
		}

		$body = json_decode( wp_remote_retrieve_body( $response ), true );

		if ( ! is_array( $body ) ) {
			return null;
		}

		// The SaaS backend may return the copy directly or nested under 'copy'.
		$copy = $body['copy'] ?? $body;

		return $this->parse_copy( $copy, 'saas_proxy' );
	}

	// ── Helpers ───────────────────────────────────────────────────────────────

	private function parse_copy( mixed $data, string $source ): ?array {
		if ( ! is_array( $data ) ) {
			return null;
		}

		$headline = sanitize_text_field( (string) ( $data['headline'] ?? '' ) );
		$body     = sanitize_text_field( (string) ( $data['body']     ?? '' ) );
		$cta      = sanitize_text_field( (string) ( $data['cta']      ?? '' ) );

		if ( $headline === '' ) {
			return null;
		}

		return [
			'headline' => $headline,
			'body'     => $body,
			'cta'      => $cta ?: 'Claim Offer',
			'source'   => $source,
		];
	}

	/**
	 * Returns pre-configured fallback copy so the modal always has something to show.
	 */
	private function fallback( string $reason ): array {
		$templates = [
			[
				'headline' => 'Wait! Before you leave…',
				'body'     => 'You\'re so close. Grab your exclusive discount before it expires.',
				'cta'      => 'Claim My Discount',
			],
			[
				'headline' => 'Hold on — we have a deal for you.',
				'body'     => 'Don\'t miss out. Your cart is waiting and we\'d love to help.',
				'cta'      => 'Complete My Order',
			],
			[
				'headline' => 'One last thing before you go…',
				'body'     => 'Get 10% off your order today. No code needed — just say yes.',
				'cta'      => 'Get 10% Off',
			],
		];

		$pick = $templates[ array_rand( $templates ) ];

		return array_merge( $pick, [ 'source' => 'fallback:' . $reason ] );
	}
}
