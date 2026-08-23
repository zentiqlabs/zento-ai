<?php
/**
 * Remote license verification against api.zentiqlabs.com.
 *
 * Caches the server response in a WP Transient (12 h) so every admin page
 * load does NOT hit the SaaS backend.  Falls back to the last cached value
 * — or 'free' — when the server is unreachable, ensuring zero WP-Admin
 * disruption during network outages.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Services;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class LicenseManager {

	// ── Constants ─────────────────────────────────────────────────────────────

	public const SAAS_BASE        = 'https://api.zentiqlabs.com';
	private const VERIFY_ENDPOINT = self::SAAS_BASE . '/v1/license/verify';

	private const TRANSIENT_KEY   = 'zento_license_status_cache';
	private const CACHE_TTL       = 12 * HOUR_IN_SECONDS; // 12 hours

	private const OPT_LICENSE_KEY = 'zento_license_key';
	private const TIMEOUT         = 8; // seconds

	// ── Public API ────────────────────────────────────────────────────────────

	/**
	 * Returns the verified license payload.
	 *
	 * Payload shape (matches api.zentiqlabs.com contract):
	 * {
	 *   "valid":      bool,
	 *   "tier":       "free"|"pro"|"gold",
	 *   "expires_at": "2026-12-31T23:59:59Z"|null,
	 *   "features":   { "ai": bool, "webhooks": bool, "analytics_pro": bool, ... }
	 * }
	 *
	 * Always returns a valid array — never throws.
	 */
	public static function get_status(): array {
		// 1. Return cached payload if still fresh.
		$cached = get_transient( self::TRANSIENT_KEY );
		if ( is_array( $cached ) ) {
			return $cached;
		}

		// 2. Try remote verification.
		$license_key = sanitize_text_field( (string) get_option( self::OPT_LICENSE_KEY, '' ) );

		if ( $license_key === '' ) {
			// No key stored — free tier, no network call needed.
			$status = self::free_payload( 'no_license_key' );
			set_transient( self::TRANSIENT_KEY, $status, self::CACHE_TTL );
			return $status;
		}

		$status = self::verify_license( $license_key );

		// Cache regardless of outcome (including failure → free tier).
		set_transient( self::TRANSIENT_KEY, $status, self::CACHE_TTL );

		return $status;
	}

	/**
	 * Force a fresh verification, bypassing the transient cache.
	 * Call this after the admin saves a new license key.
	 */
	public static function refresh(): array {
		delete_transient( self::TRANSIENT_KEY );
		return self::get_status();
	}

	/**
	 * Make the remote verification call.
	 * Returns a free-tier payload on any network or HTTP error.
	 *
	 * @param string $license_key Raw license key value.
	 * @return array Verified payload.
	 */
	public static function verify_license( string $license_key ): array {
		$response = wp_remote_post(
			self::VERIFY_ENDPOINT,
			[
				'timeout'    => self::TIMEOUT,
				'blocking'   => true,
				'headers'    => [
					'Content-Type'       => 'application/json',
					'X-Zentiq-Plugin'    => 'zento-ai/' . ZENTO_AI_VERSION,
					'X-Zentiq-Site-URL'  => esc_url_raw( home_url() ),
				],
				'body' => wp_json_encode( [
					'license_key' => sanitize_text_field( $license_key ),
					'domain'      => wp_parse_url( home_url(), PHP_URL_HOST ),
				] ),
			]
		);

		// Network error — fall back silently.
		if ( is_wp_error( $response ) ) {
			return self::free_payload( 'network_error:' . $response->get_error_code() );
		}

		$code = (int) wp_remote_retrieve_response_code( $response );

		// Non-2xx — treat as invalid key.
		if ( $code < 200 || $code >= 300 ) {
			return self::free_payload( 'http_' . $code );
		}

		$body = json_decode( wp_remote_retrieve_body( $response ), true );

		if ( ! is_array( $body ) || empty( $body['valid'] ) ) {
			return self::free_payload( 'invalid_response' );
		}

		// Validate and sanitize server payload before trusting it.
		return self::sanitize_payload( $body );
	}

	// ── Helpers ───────────────────────────────────────────────────────────────

	/**
	 * Safe fallback payload — always 'free', always valid structure.
	 */
	private static function free_payload( string $reason = '' ): array {
		return [
			'valid'      => false,
			'tier'       => 'free',
			'expires_at' => null,
			'features'   => [
				'ai'            => false,
				'webhooks'      => false,
				'analytics_pro' => false,
			],
			'_source'    => 'fallback:' . $reason,
		];
	}

	/**
	 * Sanitize the server payload — defend against a compromised or
	 * misconfigured backend returning unexpected shapes.
	 */
	private static function sanitize_payload( array $raw ): array {
		$allowed_tiers = [ 'free', 'pro', 'gold' ];
		$tier          = in_array( $raw['tier'] ?? '', $allowed_tiers, true )
			? $raw['tier']
			: 'free';

		$features = is_array( $raw['features'] ?? null ) ? $raw['features'] : [];

		return [
			'valid'      => (bool) ( $raw['valid'] ?? false ),
			'tier'       => $tier,
			'expires_at' => isset( $raw['expires_at'] ) ? sanitize_text_field( (string) $raw['expires_at'] ) : null,
			'features'   => [
				'ai'            => (bool) ( $features['ai']            ?? false ),
				'webhooks'      => (bool) ( $features['webhooks']      ?? false ),
				'analytics_pro' => (bool) ( $features['analytics_pro'] ?? false ),
			],
			'_source'    => 'remote',
		];
	}
}
