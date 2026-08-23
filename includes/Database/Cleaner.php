<?php
/**
 * WP Cron job that prunes zento_events rows older than 30 days.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Database;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Cleaner {

	private const HOOK     = 'zento_ai_prune_events';
	private const INTERVAL = 'daily';
	private const MAX_DAYS = 30;

	/**
	 * Schedule the cron event if not already scheduled.
	 */
	public function schedule(): void {
		if ( ! wp_next_scheduled( self::HOOK ) ) {
			wp_schedule_event( time(), self::INTERVAL, self::HOOK );
		}

		add_action( self::HOOK, [ $this, 'prune' ] );
	}

	/**
	 * Remove the cron event on plugin deactivation.
	 */
	public function unschedule(): void {
		$timestamp = wp_next_scheduled( self::HOOK );
		if ( $timestamp ) {
			wp_unschedule_event( $timestamp, self::HOOK );
		}
	}

	/**
	 * Delete events older than MAX_DAYS days.
	 * Uses prepare() to avoid any raw interpolation.
	 */
	public function prune(): void {
		global $wpdb;

		$table     = $wpdb->prefix . 'zento_events';
		$threshold = gmdate( 'Y-m-d H:i:s', strtotime( '-' . self::MAX_DAYS . ' days' ) );

		$wpdb->query( // phpcs:ignore WordPress.DB.DirectDatabaseQuery
			$wpdb->prepare(
				"DELETE FROM `{$table}` WHERE created_at < %s", // phpcs:ignore WordPress.DB.PreparedSQLPlaceholders
				$threshold
			)
		);
	}
}
