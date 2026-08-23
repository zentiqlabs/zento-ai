<?php
/**
 * AES-256-CBC encryption / decryption using WordPress secret keys.
 */

declare( strict_types=1 );

namespace Zentiq\ZentoAI\Services;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Encryption {

	private const CIPHER = 'AES-256-CBC';

	/**
	 * Encrypt a plaintext value.
	 *
	 * Derives a 32-byte key from AUTH_KEY and a 16-byte IV from SECURE_AUTH_SALT.
	 * Output is base64-encoded: "<iv_hex>::<ciphertext_base64>".
	 */
	public static function encrypt( string $value ): string {
		if ( $value === '' ) {
			return '';
		}

		[ $key, $iv ] = self::key_and_iv();

		$cipher = openssl_encrypt( $value, self::CIPHER, $key, OPENSSL_RAW_DATA, $iv );

		if ( $cipher === false ) {
			return '';
		}

		return base64_encode( bin2hex( $iv ) . '::' . base64_encode( $cipher ) );
	}

	/**
	 * Decrypt a value previously encrypted by ::encrypt().
	 */
	public static function decrypt( string $value ): string {
		if ( $value === '' ) {
			return '';
		}

		$decoded = base64_decode( $value, true );

		if ( $decoded === false || strpos( $decoded, '::' ) === false ) {
			return '';
		}

		[ $iv_hex, $cipher_b64 ] = explode( '::', $decoded, 2 );

		$iv     = hex2bin( $iv_hex );
		$cipher = base64_decode( $cipher_b64, true );

		if ( $iv === false || $cipher === false ) {
			return '';
		}

		[ $key ] = self::key_and_iv();

		$plain = openssl_decrypt( $cipher, self::CIPHER, $key, OPENSSL_RAW_DATA, $iv );

		return ( $plain === false ) ? '' : $plain;
	}

	/**
	 * Mask a key for safe display: show first 7 and last 4 characters.
	 * Example: "sk-1234...abcd"
	 */
	public static function mask( string $plain ): string {
		$len = strlen( $plain );

		if ( $len <= 11 ) {
			return str_repeat( '*', $len );
		}

		return substr( $plain, 0, 7 ) . '...' . substr( $plain, -4 );
	}

	// ── Internals ─────────────────────────────────────────────────────────────

	/**
	 * Returns [ $key (32 bytes), $iv (16 bytes) ] derived from WP secret constants.
	 *
	 * We do NOT store the IV per-encryption here because the key material is
	 * site-specific (bound to AUTH_KEY + SECURE_AUTH_SALT), making brute-force
	 * impractical. A random IV is still generated per encrypt() call and prepended
	 * to the output so decryption is always deterministic.
	 */
	private static function key_and_iv(): array {
		$auth_key  = defined( 'AUTH_KEY' )          ? AUTH_KEY          : 'zento-fallback-auth-key';
		$auth_salt = defined( 'SECURE_AUTH_SALT' )   ? SECURE_AUTH_SALT  : 'zento-fallback-auth-salt';

		$key = substr( hash( 'sha256', $auth_key,  true ), 0, 32 );
		$iv  = substr( hash( 'sha256', $auth_salt, true ), 0, 16 );

		// IV stored in output so decrypt() can read it; generate a fresh random one.
		$random_iv = openssl_random_pseudo_bytes( 16 );

		return [ $key, $random_iv ];
	}
}
