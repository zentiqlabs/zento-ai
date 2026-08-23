<?php
/**
 * Public REST controller for event tracking.
 *
 * Routes:
 *   POST /wp-json/zento/v1/track
 *
 * Public endpoint: no auth required, but nonce-validated and rate-limited per IP.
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

class TrackController extends WP_REST_Controller {

	protected $namespace = 'zento/v1';
	protected $rest_base = 'track';

	private const ALLOWED_EVENTS   = [ 'impression', 'conversion', 'dismissal', 'email_submit', 'wc_order_recovered' ];
	private const RATE_LIMIT_COUNT = 30;   // max requests
	private const RATE_LIMIT_TTL   = 60;   // per this many seconds

	// ── Route registration ───────────────────────────────────────────────────

	public function register_routes(): void {
		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base,
			[
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => [ $this, 'log_event' ],
				'permission_callback' => '__return_true', // public; nonce checked inside handler
				'args'                => $this->get_endpoint_args(),
			]
		);
	}

	// ── Handler ───────────────────────────────────────────────────────────────

	/**
	 * POST /zento/v1/track
	 */
	public function log_event( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		// ── Nonce validation ──────────────────────────────────────────────────
		$nonce = (string) $request->get_header( 'X-WP-Nonce' );

		if ( ! wp_verify_nonce( $nonce, 'wp_rest' ) ) {
			return new WP_Error(
				'zento_bad_nonce',
				__( 'Invalid or expired security token.', 'zento-ai' ),
				[ 'status' => 403 ]
			);
		}

		// ── Rate limiting (transient-based, per IP) ───────────────────────────
		$ip          = $this->get_client_ip();
		$rate_key    = 'zento_rl_' . md5( $ip );
		$rate_count  = (int) get_transient( $rate_key );

		if ( $rate_count >= self::RATE_LIMIT_COUNT ) {
			return new WP_Error(
				'zento_rate_limited',
				__( 'Too many requests. Please slow down.', 'zento-ai' ),
				[ 'status' => 429 ]
			);
		}

		set_transient( $rate_key, $rate_count + 1, self::RATE_LIMIT_TTL );

		// ── Input sanitisation ────────────────────────────────────────────────
		$campaign_id = absint( $request->get_param( 'campaign_id' ) );
		$event_type  = sanitize_text_field( (string) $request->get_param( 'event_type' ) );
		$page_url    = esc_url_raw( (string) $request->get_param( 'page_url' ) );

		if ( $campaign_id === 0 ) {
			return new WP_Error(
				'zento_missing_campaign',
				__( 'A valid campaign_id is required.', 'zento-ai' ),
				[ 'status' => 400 ]
			);
		}

		if ( ! in_array( $event_type, self::ALLOWED_EVENTS, true ) ) {
			return new WP_Error(
				'zento_invalid_event',
				__( 'Invalid event_type.', 'zento-ai' ),
				[ 'status' => 400 ]
			);
		}

		// ── Persist ───────────────────────────────────────────────────────────
		global $wpdb;

		$table = $wpdb->prefix . 'zento_events';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$inserted = $wpdb->insert(
			$table,
			[
				'campaign_id' => $campaign_id,
				'event_type'  => $event_type,
				'user_ip'     => $ip,
				'page_url'    => $page_url,
				'created_at'  => current_time( 'mysql', true ),
			],
			[ '%d', '%s', '%s', '%s', '%s' ]
		);

		if ( $inserted === false ) {
			return new WP_Error(
				'zento_db_error',
				__( 'Event could not be recorded.', 'zento-ai' ),
				[ 'status' => 500 ]
			);
		}

		return new WP_REST_Response( [ 'recorded' => true ], 201 );
	}

	// ── Helpers ───────────────────────────────────────────────────────────────

	/**
	 * Returns the client IP, preferring the first valid forwarded address.
	 * Stored for debugging only — never used for authentication.
	 */
	private function get_client_ip(): string {
		$candidates = [
			$_SERVER['HTTP_CF_CONNECTING_IP'] ?? '',   // Cloudflare
			$_SERVER['HTTP_X_FORWARDED_FOR']  ?? '',
			$_SERVER['REMOTE_ADDR']           ?? '',
		];

		foreach ( $candidates as $candidate ) {
			// Take the first IP in a comma-separated list.
			$ip = trim( explode( ',', $candidate )[0] );

			if ( filter_var( $ip, FILTER_VALIDATE_IP ) !== false ) {
				return $ip;
			}
		}

		return '0.0.0.0';
	}

	// ── Schema ────────────────────────────────────────────────────────────────

	private function get_endpoint_args(): array {
		return [
			'campaign_id' => [
				'required'          => true,
				'type'              => 'integer',
				'minimum'           => 1,
				'sanitize_callback' => 'absint',
				'description'       => __( 'ID of the campaign that triggered the event.', 'zento-ai' ),
			],
			'event_type' => [
				'required'          => true,
				'type'              => 'string',
				'enum'              => self::ALLOWED_EVENTS,
				'sanitize_callback' => 'sanitize_text_field',
				'description'       => __( 'Type of visitor interaction.', 'zento-ai' ),
			],
			'page_url' => [
				'required'          => false,
				'type'              => 'string',
				'sanitize_callback' => 'esc_url_raw',
				'description'       => __( 'URL of the page where the event occurred.', 'zento-ai' ),
			],
		];
	}
}
