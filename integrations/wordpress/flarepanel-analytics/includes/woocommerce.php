<?php
/**
 * WooCommerce: sends each order as revenue from the thank-you page, once.
 *
 * It is sent from the browser, so the purchase is tied to the visitor's
 * session, source and pages.
 *
 * @package FlarePanel
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Prints the revenue call on the order-received page.
 *
 * @param int $order_id The order.
 */
function flarepanel_woocommerce_thankyou( $order_id ) {
	$s = flarepanel_settings();
	if ( ! $s['woocommerce'] || ! function_exists( 'wc_get_order' ) || ! flarepanel_should_track() ) {
		return;
	}
	$order = wc_get_order( $order_id );
	if ( ! $order || $order->get_meta( '_flarepanel_tracked' ) || $order->has_status( array( 'failed', 'cancelled' ) ) ) {
		return;
	}
	$order->update_meta_data( '_flarepanel_tracked', time() );
	$order->save();

	$properties = apply_filters(
		'flarepanel_order_properties',
		array(
			'currency' => $order->get_currency(),
			'order_id' => (string) $order->get_id(),
			'items'    => $order->get_item_count(),
		),
		$order
	);
	$amount = (float) $order->get_total();
	wp_print_inline_script_tag( 'window.op&&window.op("revenue",' . wp_json_encode( $amount ) . ',' . wp_json_encode( $properties ) . ');' );
}
add_action( 'woocommerce_thankyou', 'flarepanel_woocommerce_thankyou', 20 );
