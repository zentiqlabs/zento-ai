<?php
/**
 * Unified cart data interface for all supported ecommerce platforms.
 *
 * Returns a normalised array regardless of which platform is active,
 * so the rest of the plugin never needs to branch on platform identity.
 *
 * Supported platforms (in priority order):
 *   1. WooCommerce
 *   2. Easy Digital Downloads (EDD)
 *   3. Generic / no ecommerce (safe fallback)
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Integrations;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class CartDataProvider {

	/**
	 * Returns a normalised cart snapshot for the current request.
	 *
	 * Shape:
	 * {
	 *   platform:             'woocommerce'|'edd'|'none',
	 *   cart_count:           int,
	 *   cart_total:           float,
	 *   cart_total_formatted: string,
	 *   is_cart:              bool,
	 *   is_checkout:          bool,
	 *   currency:             string,
	 * }
	 */
	public static function get(): array {
		// ── WooCommerce ───────────────────────────────────────────────────────
		if ( self::is_woocommerce_active() ) {
			return self::from_woocommerce();
		}

		// ── Easy Digital Downloads ────────────────────────────────────────────
		if ( self::is_edd_active() ) {
			return self::from_edd();
		}

		// ── Generic fallback ──────────────────────────────────────────────────
		return self::empty_payload( 'none' );
	}

	// ── Platform detection ────────────────────────────────────────────────────

	public static function is_woocommerce_active(): bool {
		return class_exists( 'WooCommerce' )
			&& function_exists( 'WC' )
			&& WC()->cart !== null;
	}

	public static function is_edd_active(): bool {
		return class_exists( 'Easy_Digital_Downloads' )
			&& function_exists( 'edd_get_cart_quantity' );
	}

	// ── Platform implementations ──────────────────────────────────────────────

	private static function from_woocommerce(): array {
		$cart  = WC()->cart;
		$count = (int) $cart->get_cart_contents_count();

		return [
			'platform'             => 'woocommerce',
			'has_items'            => $count > 0,
			'cart_count'           => $count,
			'cart_total'           => (float) $cart->get_cart_contents_total(),
			'cart_total_formatted' => wp_strip_all_tags( $cart->get_cart_total() ),
			'is_cart'              => is_cart(),
			'is_checkout'          => is_checkout(),
			'currency'             => get_woocommerce_currency_symbol(),
		];
	}

	private static function from_edd(): array {
		$qty   = (int) edd_get_cart_quantity();
		$total = (float) edd_get_cart_total();

		return [
			'platform'             => 'edd',
			'has_items'            => $qty > 0,
			'cart_count'           => $qty,
			'cart_total'           => $total,
			'cart_total_formatted' => function_exists( 'edd_currency_filter' )
				? edd_currency_filter( edd_format_amount( $total ) )
				: (string) $total,
			'is_cart'              => function_exists( 'edd_is_checkout' ) && edd_is_checkout(),
			'is_checkout'          => function_exists( 'edd_is_checkout' ) && edd_is_checkout(),
			'currency'             => function_exists( 'edd_get_currency' ) ? edd_get_currency() : '',
		];
	}

	private static function empty_payload( string $platform ): array {
		return [
			'platform'             => $platform,
			'has_items'            => false,
			'cart_count'           => 0,
			'cart_total'           => 0.0,
			'cart_total_formatted' => '',
			'is_cart'              => false,
			'is_checkout'          => false,
			'currency'             => '',
		];
	}
}
