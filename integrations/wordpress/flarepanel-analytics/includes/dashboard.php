<?php
/**
 * A FlarePanel box on the WordPress dashboard.
 *
 * @package FlarePanel
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Adds the box for users who can manage options. */
function flarepanel_dashboard_setup() {
	if ( current_user_can( 'manage_options' ) ) {
		wp_add_dashboard_widget( 'flarepanel', __( 'FlarePanel Analytics', 'flarepanel-analytics' ), 'flarepanel_render_dashboard' );
	}
}
add_action( 'wp_dashboard_setup', 'flarepanel_dashboard_setup' );

/** Renders the box: the public traffic widget when set, a short guide otherwise. */
function flarepanel_render_dashboard() {
	$s = flarepanel_settings();
	if ( '' === $s['client_id'] ) {
		echo '<p>' . esc_html__( 'FlarePanel is not connected yet.', 'flarepanel-analytics' ) . ' <a href="' . esc_url( admin_url( 'options-general.php?page=flarepanel' ) ) . '">' . esc_html__( 'Add your client ID', 'flarepanel-analytics' ) . '</a></p>';
		return;
	}
	if ( '' !== $s['widget_url'] ) {
		echo '<iframe src="' . esc_url( add_query_arg( 'theme', 'light', $s['widget_url'] ) ) . '" title="' . esc_attr__( 'FlarePanel traffic', 'flarepanel-analytics' ) . '" style="width:100%;height:420px;border:0;border-radius:8px" loading="lazy"></iframe>';
	} else {
		echo '<p>' . esc_html__( 'Tracking is on. Add the traffic widget link in the settings to see the chart here.', 'flarepanel-analytics' ) . '</p>';
	}
	$dashboard = 'https://api.flarepanel.dev' === $s['api_url'] ? 'https://dashboard.flarepanel.dev' : '';
	if ( '' !== $dashboard ) {
		echo '<p><a class="button" href="' . esc_url( $dashboard ) . '" target="_blank" rel="noopener noreferrer">' . esc_html__( 'Open FlarePanel', 'flarepanel-analytics' ) . '</a></p>';
	}
}
