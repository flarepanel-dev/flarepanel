<?php
/**
 * Settings → FlarePanel.
 *
 * @package FlarePanel
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Registers the settings page. */
function flarepanel_admin_menu() {
	add_options_page(
		__( 'FlarePanel Analytics', 'flarepanel-analytics' ),
		__( 'FlarePanel', 'flarepanel-analytics' ),
		'manage_options',
		'flarepanel',
		'flarepanel_render_settings'
	);
}
add_action( 'admin_menu', 'flarepanel_admin_menu' );

/** Registers the option with its sanitizer. */
function flarepanel_register_settings() {
	register_setting(
		'flarepanel',
		FLAREPANEL_OPTION,
		array(
			'type'              => 'array',
			'sanitize_callback' => 'flarepanel_sanitize_settings',
			'show_in_rest'      => false,
		)
	);
}
add_action( 'admin_init', 'flarepanel_register_settings' );

/**
 * Cleans the submitted settings. An empty secret field keeps the saved
 * secret, so it never has to be shown again.
 *
 * @param mixed $input Raw form values.
 * @return array<string, mixed>
 */
function flarepanel_sanitize_settings( $input ) {
	$input   = is_array( $input ) ? $input : array();
	$current = flarepanel_settings();
	$out     = array();

	$client_id        = isset( $input['client_id'] ) ? sanitize_text_field( wp_unslash( $input['client_id'] ) ) : '';
	$out['client_id'] = preg_match( '/^[A-Za-z0-9_-]{1,64}$/', $client_id ) ? $client_id : '';

	$secret = isset( $input['client_secret'] ) ? sanitize_text_field( wp_unslash( $input['client_secret'] ) ) : '';
	if ( ! empty( $input['clear_secret'] ) ) {
		$out['client_secret'] = '';
	} elseif ( '' === $secret ) {
		$out['client_secret'] = $current['client_secret'];
	} else {
		$out['client_secret'] = preg_match( '/^[A-Za-z0-9_-]{1,128}$/', $secret ) ? $secret : $current['client_secret'];
	}

	foreach ( array( 'api_url', 'script_url' ) as $key ) {
		$url         = isset( $input[ $key ] ) ? esc_url_raw( trim( wp_unslash( $input[ $key ] ) ), array( 'https', 'http' ) ) : '';
		$out[ $key ] = '' !== $url ? untrailingslashit( $url ) : flarepanel_default( $key );
	}

	$widget            = isset( $input['widget_url'] ) ? esc_url_raw( trim( wp_unslash( $input['widget_url'] ) ), array( 'https' ) ) : '';
	$out['widget_url'] = ( '' !== $widget && false !== strpos( $widget, '/widget/' ) ) ? $widget : '';

	$roles                = isset( $input['exclude_roles'] ) && is_array( $input['exclude_roles'] ) ? $input['exclude_roles'] : array();
	$valid                = array_keys( wp_roles()->get_names() );
	$out['exclude_roles'] = array_values( array_intersect( array_map( 'sanitize_key', $roles ), $valid ) );

	foreach ( array( 'outgoing_links', 'track_attributes', 'track_crawlers', 'woocommerce' ) as $key ) {
		$out[ $key ] = ! empty( $input[ $key ] );
	}
	return $out;
}

/**
 * The default for one setting.
 *
 * @param string $key Setting name.
 * @return string
 */
function flarepanel_default( $key ) {
	$defaults = array(
		'api_url'    => 'https://api.flarepanel.dev',
		'script_url' => 'https://flarepanel.dev/op1.js',
	);
	return isset( $defaults[ $key ] ) ? $defaults[ $key ] : '';
}

/** Renders Settings → FlarePanel. */
function flarepanel_render_settings() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$s    = flarepanel_settings();
	$name = FLAREPANEL_OPTION;
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'FlarePanel Analytics', 'flarepanel-analytics' ); ?></h1>

		<?php if ( '' === $s['client_id'] ) : ?>
			<div class="notice notice-info inline"><p>
				<?php
				printf(
					/* translators: %s: link to sign up */
					esc_html__( 'No FlarePanel account yet? %s: 30 days free, no card. Create a project for this site and paste its client ID below.', 'flarepanel-analytics' ),
					'<a href="https://dashboard.flarepanel.dev/onboarding?utm_source=wordpress-plugin" target="_blank" rel="noopener noreferrer">' . esc_html__( 'Create one', 'flarepanel-analytics' ) . '</a>'
				);
				?>
			</p></div>
		<?php endif; ?>

		<form method="post" action="options.php">
			<?php settings_fields( 'flarepanel' ); ?>
			<h2><?php esc_html_e( 'Tracking', 'flarepanel-analytics' ); ?></h2>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="fp-client-id"><?php esc_html_e( 'Client ID', 'flarepanel-analytics' ); ?></label></th>
					<td>
						<input id="fp-client-id" class="regular-text code" name="<?php echo esc_attr( $name ); ?>[client_id]" value="<?php echo esc_attr( $s['client_id'] ); ?>" autocomplete="off">
						<p class="description"><?php esc_html_e( 'In FlarePanel: your project → Settings → Clients. The client ID is public; it is safe in your pages.', 'flarepanel-analytics' ); ?></p>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Do not track', 'flarepanel-analytics' ); ?></th>
					<td>
						<?php foreach ( wp_roles()->get_names() as $role => $label ) : ?>
							<label style="display:inline-block;margin-right:14px">
								<input type="checkbox" name="<?php echo esc_attr( $name ); ?>[exclude_roles][]" value="<?php echo esc_attr( $role ); ?>" <?php checked( in_array( $role, $s['exclude_roles'], true ) ); ?>>
								<?php echo esc_html( translate_user_role( $label ) ); ?>
							</label>
						<?php endforeach; ?>
						<p class="description"><?php esc_html_e( 'Logged-in users with these roles are not counted.', 'flarepanel-analytics' ); ?></p>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Automatic events', 'flarepanel-analytics' ); ?></th>
					<td>
						<label><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[outgoing_links]" value="1" <?php checked( $s['outgoing_links'] ); ?>> <?php esc_html_e( 'Clicks on links to other sites', 'flarepanel-analytics' ); ?></label><br>
						<label><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[track_attributes]" value="1" <?php checked( $s['track_attributes'] ); ?>> <?php echo wp_kses( __( 'Clicks on elements with a <code>data-track</code> attribute', 'flarepanel-analytics' ), array( 'code' => array() ) ); ?></label>
						<?php if ( class_exists( 'WooCommerce' ) ) : ?>
							<br><label><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[woocommerce]" value="1" <?php checked( $s['woocommerce'] ); ?>> <?php esc_html_e( 'WooCommerce orders as revenue', 'flarepanel-analytics' ); ?></label>
						<?php endif; ?>
					</td>
				</tr>
			</table>

			<h2><?php esc_html_e( 'AI crawlers', 'flarepanel-analytics' ); ?></h2>
			<p><?php esc_html_e( 'GPTBot, ClaudeBot, PerplexityBot and other crawlers never run JavaScript, so only your server sees them. With a client secret, this plugin reports their visits to FlarePanel’s Bots & AI crawlers page. Human visits are never sent this way.', 'flarepanel-analytics' ); ?></p>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="fp-secret"><?php esc_html_e( 'Client secret', 'flarepanel-analytics' ); ?></label></th>
					<td>
						<input id="fp-secret" type="password" class="regular-text code" name="<?php echo esc_attr( $name ); ?>[client_secret]" value="" autocomplete="new-password" placeholder="<?php echo '' !== $s['client_secret'] ? esc_attr__( 'Saved. Leave empty to keep it.', 'flarepanel-analytics' ) : 'sec_…'; ?>">
						<?php if ( '' !== $s['client_secret'] ) : ?>
							<label style="margin-left:10px"><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[clear_secret]" value="1"> <?php esc_html_e( 'Remove', 'flarepanel-analytics' ); ?></label>
						<?php endif; ?>
						<p class="description"><?php esc_html_e( 'Shown once when you create the client. It stays on your server and is never printed into pages.', 'flarepanel-analytics' ); ?></p>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Report crawlers', 'flarepanel-analytics' ); ?></th>
					<td><label><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[track_crawlers]" value="1" <?php checked( $s['track_crawlers'] ); ?>> <?php esc_html_e( 'On (needs the client secret)', 'flarepanel-analytics' ); ?></label>
					<p class="description"><?php esc_html_e( 'Pages served from a full-page cache never reach WordPress, so crawler visits to them are not seen. Connecting Cloudflare in FlarePanel covers those.', 'flarepanel-analytics' ); ?></p></td>
				</tr>
			</table>

			<h2><?php esc_html_e( 'Dashboard widget', 'flarepanel-analytics' ); ?></h2>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="fp-widget"><?php esc_html_e( 'Traffic widget link', 'flarepanel-analytics' ); ?></label></th>
					<td>
						<input id="fp-widget" class="large-text code" name="<?php echo esc_attr( $name ); ?>[widget_url]" value="<?php echo esc_attr( $s['widget_url'] ); ?>" placeholder="https://dashboard.flarepanel.dev/widget/traffic?shareId=…">
						<p class="description"><?php esc_html_e( 'Optional. In FlarePanel: Settings → Widgets → Traffic. Shows the chart on your WordPress dashboard.', 'flarepanel-analytics' ); ?></p>
					</td>
				</tr>
			</table>

			<details<?php echo ( flarepanel_default( 'api_url' ) !== $s['api_url'] || flarepanel_default( 'script_url' ) !== $s['script_url'] ) ? ' open' : ''; ?>>
				<summary><strong><?php esc_html_e( 'Self-hosted FlarePanel', 'flarepanel-analytics' ); ?></strong></summary>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="fp-api"><?php esc_html_e( 'API URL', 'flarepanel-analytics' ); ?></label></th>
						<td><input id="fp-api" class="regular-text code" name="<?php echo esc_attr( $name ); ?>[api_url]" value="<?php echo esc_attr( $s['api_url'] ); ?>"></td>
					</tr>
					<tr>
						<th scope="row"><label for="fp-script"><?php esc_html_e( 'Script URL', 'flarepanel-analytics' ); ?></label></th>
						<td><input id="fp-script" class="regular-text code" name="<?php echo esc_attr( $name ); ?>[script_url]" value="<?php echo esc_attr( $s['script_url'] ); ?>"></td>
					</tr>
				</table>
			</details>

			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}
