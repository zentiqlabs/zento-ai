<?php
/**
 * Creates and upgrades custom database tables on plugin activation.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Database;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Installer {

	/**
	 * Execute table creation / upgrade.
	 */
	public function run(): void {
		global $wpdb;

		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset = $wpdb->get_charset_collate();

		$this->create_campaigns_table( $wpdb, $charset );
		$this->create_events_table( $wpdb, $charset );

		update_option( 'zento_ai_db_version', ZENTO_AI_DB_VER );
	}

	// ── Table definitions ─────────────────────────────────────────────────────

	private function create_campaigns_table( \wpdb $wpdb, string $charset ): void {
		$table = $wpdb->prefix . 'zento_campaigns';

		// dbDelta is safe to run repeatedly — it only alters what has changed.
		dbDelta( "CREATE TABLE {$table} (
			id          BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
			title       VARCHAR(255)        NOT NULL DEFAULT '',
			status      VARCHAR(20)         NOT NULL DEFAULT 'draft',
			tier        VARCHAR(20)         NOT NULL DEFAULT 'free',
			config_json LONGTEXT,
			created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY  (id),
			KEY idx_status (status),
			KEY idx_tier   (tier)
		) {$charset};" );
	}

	private function create_events_table( \wpdb $wpdb, string $charset ): void {
		$table = $wpdb->prefix . 'zento_events';

		dbDelta( "CREATE TABLE {$table} (
			id          BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
			campaign_id BIGINT(20) UNSIGNED NOT NULL,
			event_type  VARCHAR(50)         NOT NULL DEFAULT '',
			user_ip     VARCHAR(45)         NOT NULL DEFAULT '',
			page_url    VARCHAR(2083)        NOT NULL DEFAULT '',
			created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY  (id),
			KEY idx_campaign  (campaign_id),
			KEY idx_event_type (event_type),
			KEY idx_created_at (created_at)
		) {$charset};" );
	}
}
