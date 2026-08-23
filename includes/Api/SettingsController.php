<?php
/**
 * REST controller for plugin settings.
 *
 * Routes:
 *   GET  /wp-json/zento/v1/settings
 *   POST /wp-json/zento/v1/settings
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Api;

use Zentiq\ZentoAI\Services\Encryption;
use Zentiq\ZentoAI\Services\LicenseManager;
use Zentiq\ZentoAI\Services\TierManager;
use WP_REST_Controller;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;
use WP_Error;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class SettingsController extends WP_REST_Controller {

	protected $namespace = 'zento/v1';
	protected $rest_base = 'settings';

	// Option keys stored in wp_options.
	private const OPT_PROVIDER       = 'zento_ai_provider';
	private const OPT_API_KEY        = 'zento_ai_api_key';       // stored encrypted
	private const OPT_LICENSE_KEY    = 'zento_license_key';
	private const OPT_LICENSE_STATUS = 'zento_license_status';
	private const OPT_CART_RULES     = 'zento_cart_rules';       // Pro-gated JSON blob

	// ── Route registration ───────────────────────────────────────────────────

	public function register_routes(): void {
		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base,
			[
				[
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => [ $this, 'get_settings' ],
					'permission_callback' => [ $this, 'admin_permissions_check' ],
				],
				[
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => [ $this, 'update_settings' ],
					'permission_callback' => [ $this, 'admin_permissions_check' ],
					'args'                => $this->get_endpoint_args(),
				],
			]
		);
	}

	// ── Handlers ─────────────────────────────────────────────────────────────

	/**
	 * GET /zento/v1/settings
	 * Returns settings with the API key masked.
	 */
	public function get_settings( WP_REST_Request $request ): WP_REST_Response {
		$encrypted_key = (string) get_option( self::OPT_API_KEY, '' );
		$plain_key     = $encrypted_key !== '' ? Encryption::decrypt( $encrypted_key ) : '';

		$license_status = LicenseManager::get_status();

		$cart_rules_raw = get_option( self::OPT_CART_RULES, '' );
		$cart_rules     = [];
		if ( $cart_rules_raw !== '' ) {
			$decoded = json_decode( $cart_rules_raw, true );
			if ( json_last_error() === JSON_ERROR_NONE ) {
				$cart_rules = $decoded;
			}
		}

		$data = [
			'provider'        => sanitize_text_field( (string) get_option( self::OPT_PROVIDER, 'openai' ) ),
			'api_key_masked'  => $plain_key !== '' ? Encryption::mask( $plain_key ) : '',
			'api_key_set'     => $plain_key !== '',
			'license_key'     => sanitize_text_field( (string) get_option( self::OPT_LICENSE_KEY, '' ) ),
			'license_status'  => $license_status,
			'capabilities'    => TierManager::capabilities(),
			'cart_rules'      => $cart_rules,
		];

		return new WP_REST_Response( $data, 200 );
	}

	/**
	 * POST /zento/v1/settings
	 * Validates, encrypts, and persists updated settings.
	 */
	public function update_settings( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$provider   = sanitize_text_field( (string) $request->get_param( 'provider' ) );
		$api_key    = sanitize_text_field( (string) $request->get_param( 'api_key' ) );
		$license    = sanitize_text_field( (string) $request->get_param( 'license_key' ) );
		$cart_rules = $request->get_param( 'cart_rules' ); // array or null

		// Provider is optional on cart_rules-only saves.
		if ( $provider !== '' ) {
			if ( ! in_array( $provider, [ 'openai', 'anthropic' ], true ) ) {
				return new WP_Error(
					'zento_invalid_provider',
					__( 'Provider must be "openai" or "anthropic".', 'zento-ai' ),
					[ 'status' => 400 ]
				);
			}
			update_option( self::OPT_PROVIDER, $provider );
		}

		// Only overwrite the stored key when a non-empty new value is supplied.
		if ( $api_key !== '' ) {
			$encrypted = Encryption::encrypt( $api_key );
			if ( $encrypted === '' ) {
				return new WP_Error(
					'zento_encryption_failed',
					__( 'API key could not be encrypted. Check server OpenSSL support.', 'zento-ai' ),
					[ 'status' => 500 ]
				);
			}
			update_option( self::OPT_API_KEY, $encrypted );
		}

		if ( $license !== '' ) {
			update_option( self::OPT_LICENSE_KEY, $license );
			// Bust the 12-hour cache so the new key is verified immediately.
			LicenseManager::refresh();
		}

		// Cart rules — Pro-gated. Silently ignore if tier is insufficient.
		if ( is_array( $cart_rules ) ) {
			if ( ! TierManager::can_use_cart_rules() ) {
				return new WP_Error(
					'zento_pro_required',
					__( 'Advanced cart rules require a Zento AI Pro license.', 'zento-ai' ),
					[ 'status' => 403 ]
				);
			}

			// Sanitize each field we recognise; ignore anything else.
			$sanitized = [
				'min_cart_value'  => isset( $cart_rules['min_cart_value'] )
					? max( 0.0, (float) $cart_rules['min_cart_value'] )
					: 0.0,
				'category_ids'    => isset( $cart_rules['category_ids'] ) && is_array( $cart_rules['category_ids'] )
					? array_map( 'absint', $cart_rules['category_ids'] )
					: [],
				'webhook_url'     => isset( $cart_rules['webhook_url'] )
					? esc_url_raw( (string) $cart_rules['webhook_url'] )
					: '',
				'webhook_secret'  => isset( $cart_rules['webhook_secret'] )
					? sanitize_text_field( (string) $cart_rules['webhook_secret'] )
					: '',
			];

			update_option( self::OPT_CART_RULES, wp_json_encode( $sanitized ) );
		}

		return $this->get_settings( $request );
	}

	// ── Security ──────────────────────────────────────────────────────────────

	public function admin_permissions_check( WP_REST_Request $request ): bool|WP_Error {
		if ( ! current_user_can( 'manage_options' ) ) {
			return new WP_Error(
				'zento_forbidden',
				__( 'You do not have permission to manage Zento AI settings.', 'zento-ai' ),
				[ 'status' => 403 ]
			);
		}

		return true;
	}

	// ── Schema ────────────────────────────────────────────────────────────────

	private function get_endpoint_args(): array {
		return [
			'provider' => [
				'required'          => false,
				'type'              => 'string',
				'enum'              => [ 'openai', 'anthropic' ],
				'sanitize_callback' => 'sanitize_text_field',
				'description'       => __( 'AI provider to use for copy generation.', 'zento-ai' ),
			],
			'api_key' => [
				'required'          => false,
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
				'description'       => __( 'API key for the selected provider. Leave blank to keep existing key.', 'zento-ai' ),
			],
			'license_key' => [
				'required'          => false,
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
				'description'       => __( 'Zento AI Pro license key.', 'zento-ai' ),
			],
			'cart_rules' => [
				'required'    => false,
				'type'        => 'object',
				'description' => __( 'Pro-tier WooCommerce cart targeting rules.', 'zento-ai' ),
			],
		];
	}
}
