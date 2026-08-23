<?php
/**
 * Easy Digital Downloads recovery attribution hooks.
 *
 * Uses the same `zento_campaign_id` cookie strategy as WooCommerceIntegration —
 * set by the public JS on exit-intent form submit, read here on payment completion.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Integrations;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class EddIntegration {

	private const COOKIE_KEY     = 'zento_campaign_id';
	private const PAYMENT_META   = '_zento_recovered_campaign';
	private const RECOVERY_EVENT = 'wc_order_recovered'; // shared event type — same dashboard metric

	public function init(): void {
		if ( ! CartDataProvider::is_edd_active() ) {
			return;
		}

		add_action( 'edd_payment_complete', [ $this, 'track_recovered_payment' ], 10, 1 );
	}

	/**
	 * @param int $payment_id EDD payment ID.
	 */
	public function track_recovered_payment( int $payment_id ): void {
		if ( ! isset( $_COOKIE[ self::COOKIE_KEY ] ) ) {
			return;
		}

		$campaign_id = absint( $_COOKIE[ self::COOKIE_KEY ] );

		if ( $campaign_id === 0 ) {
			return;
		}

		// Idempotency guard.
		if ( function_exists( 'edd_get_payment_meta' ) &&
			 edd_get_payment_meta( $payment_id, self::PAYMENT_META, true ) ) {
			return;
		}

		if ( function_exists( 'edd_update_payment_meta' ) ) {
			edd_update_payment_meta( $payment_id, self::PAYMENT_META, $campaign_id );
		}

		global $wpdb;
		$table = $wpdb->prefix . 'zento_events';

		$wpdb->insert( // phpcs:ignore WordPress.DB.DirectDatabaseQuery
			$table,
			[
				'campaign_id' => $campaign_id,
				'event_type'  => self::RECOVERY_EVENT,
				'user_ip'     => '',
				'page_url'    => '',
				'created_at'  => current_time( 'mysql', true ),
			],
			[ '%d', '%s', '%s', '%s', '%s' ]
		);
	}
}
