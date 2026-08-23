<?php
/**
 * PSR-4 compliant autoloader for the Zentiq\ZentoAI namespace.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Autoloader {

	private const PREFIX   = 'Zentiq\\ZentoAI\\';
	private const BASE_DIR = __DIR__ . DIRECTORY_SEPARATOR;

	/**
	 * Register this autoloader with the SPL stack.
	 */
	public function register(): void {
		spl_autoload_register( [ $this, 'load' ] );
	}

	/**
	 * Resolve a fully-qualified class name to a file and require it.
	 */
	public function load( string $class ): void {
		// Only handle our namespace.
		if ( strncmp( $class, self::PREFIX, strlen( self::PREFIX ) ) !== 0 ) {
			return;
		}

		$relative = substr( $class, strlen( self::PREFIX ) );
		$file     = self::BASE_DIR . str_replace( '\\', DIRECTORY_SEPARATOR, $relative ) . '.php';

		if ( is_file( $file ) ) {
			require_once $file;
		}
	}
}
