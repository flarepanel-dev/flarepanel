<?php
/**
 * Removes the plugin's settings when it is deleted.
 *
 * @package FlarePanel
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

delete_option( 'flarepanel_settings' );
