<?php
/**
 * REST controller for AI copy generation.
 *
 * Routes:
 *   POST /wp-json/zento/v1/ai/generate
 *   GET  /wp-json/zento/v1/ai/capabilities
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Api;

use Zentiq\ZentoAI\Services\AiEngine;
use Zentiq\ZentoAI\Services\TierManager;
use WP_REST_Controller;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;
use WP_Error;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class AiController extends WP_REST_Controller {

	protected $namespace = 'zento/v1';
	protected $rest_base = 'ai';

	public function register_routes(): void {
		// POST /zento/v1/ai/generate — generate copy via AI.
		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base . '/generate',
			[
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => [ $this, 'generate' ],
				'permission_callback' => [ $this, 'admin_permissions_check' ],
				'args'                => [
					'prompt' => [
						'required'          => true,
						'type'              => 'string',
						'minLength'         => 3,
						'maxLength'         => 300,
						'sanitize_callback' => 'sanitize_text_field',
						'description'       => __( 'Short description of the campaign goal.', 'zento-ai' ),
					],
					'context' => [
						'required'          => false,
						'type'              => 'string',
						'default'           => '',
						'maxLength'         => 200,
						'sanitize_callback' => 'sanitize_text_field',
						'description'       => __( 'Page or product context for more relevant copy.', 'zento-ai' ),
					],
				],
			]
		);

		// GET /zento/v1/ai/capabilities — returns tier & feature flags to the dashboard.
		register_rest_route(
			$this->namespace,
			'/' . $this->rest_base . '/capabilities',
			[
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => [ $this, 'capabilities' ],
				'permission_callback' => [ $this, 'admin_permissions_check' ],
			]
		);
	}

	// ── Handlers ─────────────────────────────────────────────────────────────

	/**
	 * POST /zento/v1/ai/generate
	 */
	public function generate( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$prompt  = sanitize_text_field( (string) $request->get_param( 'prompt' ) );
		$context = sanitize_text_field( (string) $request->get_param( 'context' ) );

		if ( $prompt === '' ) {
			return new WP_Error(
				'zento_missing_prompt',
				__( 'A prompt is required.', 'zento-ai' ),
				[ 'status' => 400 ]
			);
		}

		$engine = new AiEngine();
		$copy   = $engine->generate_copy( $prompt, $context );

		// Always 200 — caller checks `source` to detect fallback.
		return new WP_REST_Response(
			[
				'copy'         => $copy,
				'capabilities' => TierManager::capabilities(),
			],
			200
		);
	}

	/**
	 * GET /zento/v1/ai/capabilities
	 */
	public function capabilities( WP_REST_Request $request ): WP_REST_Response {
		return new WP_REST_Response( TierManager::capabilities(), 200 );
	}

	// ── Security ──────────────────────────────────────────────────────────────

	public function admin_permissions_check( WP_REST_Request $request ): bool|WP_Error {
		if ( ! current_user_can( 'manage_options' ) ) {
			return new WP_Error(
				'zento_forbidden',
				__( 'You do not have permission to use Zento AI generation.', 'zento-ai' ),
				[ 'status' => 403 ]
			);
		}

		return true;
	}
}
