<?php
/**
 * Reports AI crawler and bot page requests to FlarePanel (POST /track/crawl).
 *
 * Crawlers never run JavaScript, so the server is the only place that sees
 * them. Only requests whose user agent looks like a bot are sent; FlarePanel
 * matches them against its bot list and drops the rest. The report is sent
 * after the page has gone out, so it never slows a visitor down.
 *
 * @package FlarePanel
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * True when a user agent might be a bot or AI crawler (a cheap pre-filter,
 * the same as FlarePanel's own SDK).
 *
 * @param string $user_agent The request's User-Agent header.
 * @return bool
 */
function flarepanel_looks_like_bot( $user_agent ) {
	return '' !== $user_agent && (bool) preg_match( '/bot|crawl|spider|slurp|scrape|archiver|preview|fetch|GPT|Claude|anthropic|Perplexity|Google-|cohere|MistralAI|meta-external|facebookexternalhit|Bytespider|Amazonbot|Applebot|DuckAssist|YouBot|CCBot|Kimi|Grok|xAI/i', $user_agent );
}

/**
 * The crawl report for the current request, or null when nothing should be sent.
 *
 * @return array<string, mixed>|null
 */
function flarepanel_crawl_hit() {
	$s = flarepanel_settings();
	if ( ! $s['track_crawlers'] || '' === $s['client_id'] || '' === $s['client_secret'] ) {
		return null;
	}
	$method = isset( $_SERVER['REQUEST_METHOD'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REQUEST_METHOD'] ) ) : '';
	if ( 'GET' !== $method && 'HEAD' !== $method ) {
		return null;
	}
	if ( is_admin() || wp_doing_ajax() || wp_doing_cron() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
		return null;
	}
	$user_agent = isset( $_SERVER['HTTP_USER_AGENT'] ) ? substr( sanitize_text_field( wp_unslash( $_SERVER['HTTP_USER_AGENT'] ) ), 0, 1024 ) : '';
	if ( ! flarepanel_looks_like_bot( $user_agent ) ) {
		return null;
	}
	$path = isset( $_SERVER['REQUEST_URI'] ) ? substr( esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ), 0, 2048 ) : '/';
	if ( preg_match( '/\.(?:css|js|mjs|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|mp4|webm)(?:\?|$)/i', $path ) ) {
		return null;
	}
	$hit = array(
		'path'      => '' !== $path ? $path : '/',
		'host'      => wp_parse_url( home_url(), PHP_URL_HOST ),
		'userAgent' => $user_agent,
	);
	$status = http_response_code();
	if ( is_int( $status ) && $status >= 100 && $status <= 599 ) {
		$hit['status'] = $status;
	}
	if ( ! empty( $_SERVER['HTTP_REFERER'] ) ) {
		$hit['referrer'] = substr( esc_url_raw( wp_unslash( $_SERVER['HTTP_REFERER'] ) ), 0, 2048 );
	}
	return apply_filters( 'flarepanel_crawl_hit', $hit );
}

/** Sends the report once the response is finished. */
function flarepanel_report_crawl() {
	$hit = flarepanel_crawl_hit();
	if ( null === $hit ) {
		return;
	}
	if ( function_exists( 'fastcgi_finish_request' ) ) {
		fastcgi_finish_request();
	}
	$s = flarepanel_settings();
	wp_remote_post(
		$s['api_url'] . '/track/crawl',
		array(
			'timeout'  => 2,
			'blocking' => false,
			'headers'  => array(
				'Content-Type'            => 'application/json',
				'openpanel-client-id'     => $s['client_id'],
				'openpanel-client-secret' => $s['client_secret'],
			),
			'body'     => wp_json_encode( $hit ),
		)
	);
}
add_action( 'shutdown', 'flarepanel_report_crawl' );
