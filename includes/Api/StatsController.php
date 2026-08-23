<?php
/**
 * REST controller for dashboard analytics.
 *
 * Routes:
 *   GET /wp-json/zento/v1/stats/overview
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Api;

use WP_REST_Controller;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;
use WP_Error;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class StatsController extends WP_REST_Controller {

	protected $namespace = 'zento/v1';
	protected $rest_base = 'stats';

	public function register_routes(): void {
		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base . '/overview',
			[
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => [ $this, 'get_overview' ],
				'permission_callback' => [ $this, 'admin_permissions_check' ],
			]
		);
	}

	// ── Handler ───────────────────────────────────────────────────────────────

	/**
	 * GET /zento/v1/stats/overview
	 *
	 * Returns real event counts for the last 30 days, derived from
	 * wp_zento_events. All queries use prepare() for safety.
	 */
	public function get_overview( WP_REST_Request $request ): WP_REST_Response {
		global $wpdb;

		$events_table    = $wpdb->prefix . 'zento_events';
		$campaigns_table = $wpdb->prefix . 'zento_campaigns';
		$since           = gmdate( 'Y-m-d H:i:s', strtotime( '-30 days' ) );

		// ── Per-event-type counts (last 30 days) ──────────────────────────────
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT event_type, COUNT(*) AS cnt
				 FROM `{$events_table}`
				 WHERE created_at >= %s
				 GROUP BY event_type",
				$since
			),
			ARRAY_A
		) ?: [];

		$counts = [
			'impression'   => 0,
			'conversion'   => 0,
			'dismissal'    => 0,
			'email_submit' => 0,
		];

		foreach ( $rows as $row ) {
			$type = sanitize_text_field( $row['event_type'] );
			if ( array_key_exists( $type, $counts ) ) {
				$counts[ $type ] = (int) $row['cnt'];
			}
		}

		$impressions   = $counts['impression'];
		$conversions   = $counts['conversion'];
		$dismissals    = $counts['dismissal'];
		$email_submits = $counts['email_submit'];

		// ── Conversion rate ───────────────────────────────────────────────────
		$conversion_rate = $impressions > 0
			? round( ( $conversions / $impressions ) * 100, 1 )
			: 0.0;

		// ── Recovered carts: real WooCommerce/EDD recovery events ───────────────
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$recovered_carts = (int) $wpdb->get_var(
			$wpdb->prepare(
				"SELECT COUNT(*)
				 FROM `{$events_table}`
				 WHERE event_type = 'wc_order_recovered'
				   AND created_at >= %s",
				$since
			)
		);

		// ── Previous 30-day window for delta ─────────────────────────────────
		$prev_since = gmdate( 'Y-m-d H:i:s', strtotime( '-60 days' ) );
		$prev_until = $since;

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$prev_impressions = (int) $wpdb->get_var(
			$wpdb->prepare(
				"SELECT COUNT(*) FROM `{$events_table}`
				 WHERE event_type = 'impression'
				   AND created_at >= %s AND created_at < %s",
				$prev_since,
				$prev_until
			)
		);

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$prev_conversions = (int) $wpdb->get_var(
			$wpdb->prepare(
				"SELECT COUNT(*) FROM `{$events_table}`
				 WHERE event_type = 'conversion'
				   AND created_at >= %s AND created_at < %s",
				$prev_since,
				$prev_until
			)
		);

		$prev_rate  = $prev_impressions > 0
			? round( ( $prev_conversions / $prev_impressions ) * 100, 1 )
			: 0.0;
		$rate_delta = round( $conversion_rate - $prev_rate, 1 );

		// ── Percentage bars (relative to impressions) ─────────────────────────
		$pct = static function ( int $n, int $base ): int {
			return $base > 0 ? (int) round( ( $n / $base ) * 100 ) : 0;
		};

		return new WP_REST_Response(
			[
				// Top stat cards
				'impressions'     => $impressions,
				'conversion_rate' => $conversion_rate,
				'rate_delta'      => $rate_delta,
				'recovered_carts' => $recovered_carts,

				// Event breakdown cards
				'events' => [
					[
						'label' => 'Impressions',
						'key'   => 'impression',
						'value' => $impressions,
						'pct'   => $impressions > 0 ? 100 : 0,
					],
					[
						'label' => 'Conversions',
						'key'   => 'conversion',
						'value' => $conversions,
						'pct'   => $pct( $conversions, $impressions ),
					],
					[
						'label' => 'Dismissals',
						'key'   => 'dismissal',
						'value' => $dismissals,
						'pct'   => $pct( $dismissals, $impressions ),
					],
					[
						'label' => 'Email Submits',
						'key'   => 'email_submit',
						'value' => $email_submits,
						'pct'   => $pct( $email_submits, $impressions ),
					],
				],

				'period_days' => 30,
			],
			200
		);
	}

	// ── Security ──────────────────────────────────────────────────────────────

	public function admin_permissions_check( WP_REST_Request $request ): bool|WP_Error {
		if ( ! current_user_can( 'manage_options' ) ) {
			return new WP_Error(
				'zento_forbidden',
				__( 'You do not have permission to view Zento AI analytics.', 'zento-ai' ),
				[ 'status' => 403 ]
			);
		}

		return true;
	}
}
