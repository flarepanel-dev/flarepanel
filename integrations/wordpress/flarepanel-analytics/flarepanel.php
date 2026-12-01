<?php
/**
 * Plugin Name:       FlarePanel Analytics
 * Plugin URI:        https://docs.flarepanel.dev/integrations/wordpress
 * Description:       Cookieless web and product analytics, plus a record of which AI crawlers (GPTBot, ClaudeBot, PerplexityBot…) read your site. Add your FlarePanel client ID and you are done.
 * Version:           1.0.0
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            FlarePanel
 * Author URI:        https://flarepanel.dev
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       flarepanel-analytics
 *
 * @package FlarePanel
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'FLAREPANEL_VERSION', '1.0.0' );
define( 'FLAREPANEL_OPTION', 'flarepanel_settings' );
define( 'FLAREPANEL_DIR', plugin_dir_path( __FILE__ ) );

require_once FLAREPANEL_DIR . 'includes/settings.php';
require_once FLAREPANEL_DIR . 'includes/tracking.php';
require_once FLAREPANEL_DIR . 'includes/crawlers.php';
require_once FLAREPANEL_DIR . 'includes/woocommerce.php';
require_once FLAREPANEL_DIR . 'includes/dashboard.php';

/**
 * The saved settings merged over the defaults.
 *
 * @return array<string, mixed>
 */
function flarepanel_settings() {
	$defaults = array(
		'client_id'        => '',
		'client_secret'    => '',
		'api_url'          => 'https://api.flarepanel.dev',
		'script_url'       => 'https://flarepanel.dev/op1.js',
		'exclude_roles'    => array( 'administrator', 'editor' ),
		'outgoing_links'   => true,
		'track_attributes' => true,
		'track_crawlers'   => true,
		'woocommerce'      => true,
		'widget_url'       => '',
	);
	$saved = get_option( FLAREPANEL_OPTION, array() );
	return array_merge( $defaults, is_array( $saved ) ? $saved : array() );
}

/**
 * Adds a "Settings" link next to the plugin on the Plugins screen.
 *
 * @param string[] $links Existing links.
 * @return string[]
 */
function flarepanel_action_links( $links ) {
	$url = admin_url( 'options-general.php?page=flarepanel' );
	array_unshift( $links, '<a href="' . esc_url( $url ) . '">' . esc_html__( 'Settings', 'flarepanel-analytics' ) . '</a>' );
	return $links;
}
add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), 'flarepanel_action_links' );
