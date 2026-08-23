<?php
/**
 * Feature-flag and tier authorization service.
 *
 * Tier is now sourced from LicenseManager::get_status() (cloud-verified,
 * 12-hour transient cache) rather than raw wp_options, so it always reflects
 * the authoritative SaaS state.  Falls back to 'free' when offline.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Services;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class TierManager {

	// Valid tier hierarchy — order matters for comparison.
	private const TIERS = [ 'free', 'pro', 'gold' ];

	// ── Public API ────────────────────────────────────────────────────────────

	/**
	 * Returns the current site tier: 'free', 'pro', or 'gold'.
	 * Derived from the cached LicenseManager payload.
	 */
	public static function get_tier(): string {
		$status = LicenseManager::get_status();
		$tier   = $status['tier'] ?? 'free';

		return in_array( $tier, self::TIERS, true ) ? $tier : 'free';
	}

	/**
	 * AI generation requires a paid tier AND a valid license verified by the
	 * SaaS backend (features.ai flag set to true in the license payload).
	 */
	public static function can_use_ai(): bool {
		$status = LicenseManager::get_status();

		return (bool) ( $status['features']['ai'] ?? false );
	}

	/**
	 * Webhooks are available on Pro and Gold tiers.
	 */
	public static function can_use_webhooks(): bool {
		$status = LicenseManager::get_status();

		return (bool) ( $status['features']['webhooks'] ?? false );
	}

	/**
	 * Advanced WooCommerce cart targeting rules (min value, category) — Pro+.
	 */
	public static function can_use_cart_rules(): bool {
		return self::tier_at_least( 'pro' );
	}

	/**
	 * Returns a capability map for the REST API (used by the React dashboard).
	 */
	public static function capabilities(): array {
		$status = LicenseManager::get_status();

		return [
			'tier'          => self::get_tier(),
			'ai'            => (bool) ( $status['features']['ai']            ?? false ),
			'webhooks'      => (bool) ( $status['features']['webhooks']      ?? false ),
			'analytics_pro' => (bool) ( $status['features']['analytics_pro'] ?? false ),
			'cart_rules'    => self::can_use_cart_rules(),
			'license_valid' => (bool) ( $status['valid']                     ?? false ),
			'expires_at'    => $status['expires_at'] ?? null,
		];
	}

	// ── Internals ─────────────────────────────────────────────────────────────

	/**
	 * Returns true if the current tier is equal to or higher than $minimum.
	 */
	public static function tier_at_least( string $minimum ): bool {
		$current_idx = array_search( self::get_tier(), self::TIERS, true );
		$minimum_idx = array_search( $minimum,          self::TIERS, true );

		if ( $current_idx === false || $minimum_idx === false ) {
			return false;
		}

		return $current_idx >= $minimum_idx;
	}
}
