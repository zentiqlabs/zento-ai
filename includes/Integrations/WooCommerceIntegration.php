<?php
/**
 * WooCommerce-specific hooks for cart recovery attribution.
 *
 * Reads the `zento_campaign_id` cookie (set by the public JS when a visitor
 * submits the exit-intent form) and records a `wc_order_recovered` event
 * when that visitor subsequently completes a WooCommerce order.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Integrations;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class WooCommerceIntegration {

	private const COOKIE_KEY    = 'zento_campaign_id';
	private const ORDER_META    = '_zento_recovered_campaign';
	private const RECOVERY_EVENT = 'wc_order_recovered';

	public function init(): void {
		if ( ! CartDataProvider::is_woocommerce_active() ) {
			return;
		}

		// Fire after WooCommerce records the order — thank-you page.
		add_action( 'woocommerce_thankyou', [ $this, 'track_recovered_order' ], 10, 1 );

		// Also fires for server-side payment gateways that skip the thank-you page.
		add_action( 'woocommerce_payment_complete', [ $this, 'track_recovered_order' ], 10, 1 );
	}

	/**
	 * Records a recovery event when a visitor who saw an exit-intent popup
	 * completes a WooCommerce order.
	 *
	 * @param int $order_id WooCommerce order ID.
	 */
	public function track_recovered_order( int $order_id ): void {
		$campaign_id = $this->get_cookie_campaign_id();

		if ( $campaign_id === 0 ) {
			return;
		}

		// Idempotency — only record once per order.
		$order = wc_get_order( $order_id );
		if ( ! $order || $order->get_meta( self::ORDER_META ) ) {
			return;
		}

		// Persist attribution on the order.
		$order->update_meta_data( self::ORDER_META, $campaign_id );
		$order->save_meta_data();

		// Record in zento_events for dashboard reporting.
		global $wpdb;
		$table = $wpdb->prefix . 'zento_events';

		$wpdb->insert( // phpcs:ignore WordPress.DB.DirectDatabaseQuery
			$table,
			[
				'campaign_id' => $campaign_id,
				'event_type'  => self::RECOVERY_EVENT,
				'user_ip'     => '',  // not needed for recovery attribution
				'page_url'    => esc_url_raw( $order->get_checkout_order_received_url() ),
				'created_at'  => current_time( 'mysql', true ),
			],
			[ '%d', '%s', '%s', '%s', '%s' ]
		);
	}

	// ── Helpers ───────────────────────────────────────────────────────────────

	private function get_cookie_campaign_id(): int {
		if ( ! isset( $_COOKIE[ self::COOKIE_KEY ] ) ) {
			return 0;
		}

		return absint( $_COOKIE[ self::COOKIE_KEY ] );
	}
}
