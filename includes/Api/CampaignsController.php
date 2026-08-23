<?php
/**
 * REST controller for campaigns.
 *
 * Routes:
 *   GET  /wp-json/zento/v1/campaigns
 *   POST /wp-json/zento/v1/campaigns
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

class CampaignsController extends WP_REST_Controller {

	protected $namespace = 'zento/v1';
	protected $rest_base = 'campaigns';

	private const ALLOWED_STATUSES = [ 'draft', 'active', 'paused', 'archived' ];
	private const ALLOWED_TIERS    = [ 'free', 'pro', 'ai' ];

	// ── Route registration ───────────────────────────────────────────────────

	public function register_routes(): void {
		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base,
			[
				[
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => [ $this, 'get_campaigns' ],
					'permission_callback' => [ $this, 'admin_permissions_check' ],
				],
				[
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => [ $this, 'create_campaign' ],
					'permission_callback' => [ $this, 'admin_permissions_check' ],
					'args'                => $this->get_endpoint_args(),
				],
			]
		);

		// Single campaign route.
		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base . '/(?P<id>[\d]+)',
			[
				[
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => [ $this, 'get_campaign' ],
					'permission_callback' => [ $this, 'admin_permissions_check' ],
					'args'                => [
						'id' => [
							'validate_callback' => fn( $v ) => is_numeric( $v ),
							'sanitize_callback' => 'absint',
						],
					],
				],
			]
		);
	}

	// ── Handlers ─────────────────────────────────────────────────────────────

	/**
	 * GET /zento/v1/campaigns
	 */
	public function get_campaigns( WP_REST_Request $request ): WP_REST_Response {
		global $wpdb;

		$table = $wpdb->prefix . 'zento_campaigns';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_results( "SELECT * FROM `{$table}` ORDER BY id DESC", ARRAY_A );

		$data = array_map( [ $this, 'prepare_campaign_for_response' ], $rows ?: [] );

		return new WP_REST_Response( $data, 200 );
	}

	/**
	 * GET /zento/v1/campaigns/{id}
	 */
	public function get_campaign( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		global $wpdb;

		$id    = absint( $request->get_param( 'id' ) );
		$table = $wpdb->prefix . 'zento_campaigns';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$row = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM `{$table}` WHERE id = %d", $id ), ARRAY_A );

		if ( ! $row ) {
			return new WP_Error(
				'zento_not_found',
				__( 'Campaign not found.', 'zento-ai' ),
				[ 'status' => 404 ]
			);
		}

		return new WP_REST_Response( $this->prepare_campaign_for_response( $row ), 200 );
	}

	/**
	 * POST /zento/v1/campaigns
	 */
	public function create_campaign( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		global $wpdb;

		$title  = sanitize_text_field( (string) $request->get_param( 'title' ) );
		$status = sanitize_text_field( (string) $request->get_param( 'status' ) );
		$tier   = sanitize_text_field( (string) $request->get_param( 'tier' ) );
		$config = $request->get_param( 'config_json' );

		if ( $title === '' ) {
			return new WP_Error(
				'zento_missing_title',
				__( 'Campaign title is required.', 'zento-ai' ),
				[ 'status' => 400 ]
			);
		}

		if ( ! in_array( $status, self::ALLOWED_STATUSES, true ) ) {
			return new WP_Error(
				'zento_invalid_status',
				__( 'Invalid campaign status.', 'zento-ai' ),
				[ 'status' => 400 ]
			);
		}

		if ( ! in_array( $tier, self::ALLOWED_TIERS, true ) ) {
			return new WP_Error(
				'zento_invalid_tier',
				__( 'Invalid campaign tier.', 'zento-ai' ),
				[ 'status' => 400 ]
			);
		}

		// config_json must be a valid JSON object when provided.
		$config_json = null;
		if ( ! empty( $config ) ) {
			if ( is_array( $config ) ) {
				$config_json = wp_json_encode( $config );
			} elseif ( is_string( $config ) ) {
				$decoded = json_decode( $config, true );
				if ( json_last_error() !== JSON_ERROR_NONE ) {
					return new WP_Error(
						'zento_invalid_config',
						__( 'config_json must be a valid JSON object.', 'zento-ai' ),
						[ 'status' => 400 ]
					);
				}
				$config_json = wp_json_encode( $decoded );
			}
		}

		$table = $wpdb->prefix . 'zento_campaigns';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$inserted = $wpdb->insert(
			$table,
			[
				'title'       => $title,
				'status'      => $status,
				'tier'        => $tier,
				'config_json' => $config_json,
				'created_at'  => current_time( 'mysql', true ),
			],
			[ '%s', '%s', '%s', '%s', '%s' ]
		);

		if ( $inserted === false ) {
			return new WP_Error(
				'zento_db_error',
				__( 'Failed to create campaign.', 'zento-ai' ),
				[ 'status' => 500 ]
			);
		}

		$new_id = (int) $wpdb->insert_id;

		$fetch = new WP_REST_Request( 'GET', "/wp-json/zento/v1/campaigns/{$new_id}" );
		$fetch->set_param( 'id', $new_id );

		return $this->get_campaign( $fetch );
	}

	// ── Security ──────────────────────────────────────────────────────────────

	public function admin_permissions_check( WP_REST_Request $request ): bool|WP_Error {
		if ( ! current_user_can( 'manage_options' ) ) {
			return new WP_Error(
				'zento_forbidden',
				__( 'You do not have permission to manage Zento AI campaigns.', 'zento-ai' ),
				[ 'status' => 403 ]
			);
		}

		return true;
	}

	// ── Helpers ───────────────────────────────────────────────────────────────

	private function prepare_campaign_for_response( array $row ): array {
		$config = null;

		if ( ! empty( $row['config_json'] ) ) {
			$decoded = json_decode( $row['config_json'], true );
			$config  = ( json_last_error() === JSON_ERROR_NONE ) ? $decoded : null;
		}

		return [
			'id'          => (int) $row['id'],
			'title'       => esc_html( $row['title'] ),
			'status'      => esc_html( $row['status'] ),
			'tier'        => esc_html( $row['tier'] ),
			'config'      => $config,
			'created_at'  => esc_html( $row['created_at'] ),
		];
	}

	// ── Schema ────────────────────────────────────────────────────────────────

	private function get_endpoint_args(): array {
		return [
			'title' => [
				'required'          => true,
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
				'description'       => __( 'Campaign display title.', 'zento-ai' ),
			],
			'status' => [
				'required'          => false,
				'type'              => 'string',
				'default'           => 'draft',
				'enum'              => self::ALLOWED_STATUSES,
				'sanitize_callback' => 'sanitize_text_field',
			],
			'tier' => [
				'required'          => false,
				'type'              => 'string',
				'default'           => 'free',
				'enum'              => self::ALLOWED_TIERS,
				'sanitize_callback' => 'sanitize_text_field',
			],
			'config_json' => [
				'required'    => false,
				'type'        => [ 'object', 'string' ],
				'description' => __( 'Campaign configuration as a JSON object.', 'zento-ai' ),
			],
		];
	}
}
