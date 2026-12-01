<?php
/**
 * Prints the FlarePanel snippet on public pages.
 *
 * @package FlarePanel
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Whether the current request should be tracked.
 *
 * @return bool
 */
function flarepanel_should_track() {
	$s = flarepanel_settings();
	if ( '' === $s['client_id'] || is_admin() || wp_doing_ajax() || is_preview() || is_customize_preview() || is_feed() ) {
		return false;
	}
	if ( is_user_logged_in() && array_intersect( wp_get_current_user()->roles, $s['exclude_roles'] ) ) {
		return false;
	}
	return (bool) apply_filters( 'flarepanel_should_track', true );
}

/**
 * The init options passed to `op('init', …)`.
 *
 * @return array<string, mixed>
 */
function flarepanel_init_options() {
	$s       = flarepanel_settings();
	$options = array(
		'clientId'           => $s['client_id'],
		'trackScreenViews'   => true,
		'trackOutgoingLinks' => (bool) $s['outgoing_links'],
		'trackAttributes'    => (bool) $s['track_attributes'],
	);
	if ( 'https://api.flarepanel.dev' !== $s['api_url'] ) {
		$options['apiUrl'] = $s['api_url'];
	}
	return apply_filters( 'flarepanel_init_options', $options );
}

/** Queues the loader script and the inline init that runs before it. */
function flarepanel_enqueue() {
	if ( ! flarepanel_should_track() ) {
		return;
	}
	$s = flarepanel_settings();
	wp_register_script(
		'flarepanel',
		$s['script_url'],
		array(),
		null, // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- External script, versioned by FlarePanel.
		array(
			'strategy'  => 'async',
			'in_footer' => false,
		)
	);
	// A tiny queue so calls made before op1.js loads are kept.
	$queue = 'window.op=window.op||function(){var n=[];return new Proxy(function(){arguments.length&&n.push([].slice.call(arguments))},{get:function(t,r){return"q"===r?n:"call"===r||"apply"===r||"bind"===r?t[r]:function(){n.push([r].concat([].slice.call(arguments)))}},has:function(t,r){return"q"===r}})}();';
	wp_add_inline_script( 'flarepanel', $queue . 'window.op("init",' . wp_json_encode( flarepanel_init_options() ) . ');', 'before' );
	wp_enqueue_script( 'flarepanel' );
}
add_action( 'wp_enqueue_scripts', 'flarepanel_enqueue', 1 );
