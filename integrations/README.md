# Website builder integrations

Connectors that put FlarePanel on sites built with WordPress, Framer and Webflow, without code. Each one installs the same tracking snippet and works with FlarePanel Cloud (the default) or a self-hosted API URL.

| Folder | What it is | Tested with |
|---|---|---|
| `wordpress/flarepanel-analytics` | WordPress plugin (PHP 7.4+, WordPress 6.3+). Tracking, role exclusion, AI crawler reports from the server, WooCommerce revenue, dashboard widget. | WordPress 7.1 in Docker, Plugin Check, PHP 7.4 lint |
| `framer` | Framer plugin (React, `framer-plugin`). Writes the snippet into the site's *end of body* custom code. | Unit tests, type check and build. Not yet run inside Framer. |
| `webflow` | Webflow Data Client app on a Cloudflare Worker. OAuth, then registers the snippet as a site script through the Data API. The token is kept encrypted in KV for one hour. | End-to-end tests against a mock Webflow API. Not yet run against Webflow. |

User docs: `apps/docs/src/pages/integrations/`.

## WordPress

```sh
./wordpress/build.sh   # builds flarepanel-wordpress.zip and copies it to the docs downloads
```

Test locally with Docker (`wordpress`, `mariadb`, `wordpress:cli`), mounting `wordpress/flarepanel-analytics` into `wp-content/plugins/flarepanel-analytics`, then `wp plugin install plugin-check --activate && wp plugin check flarepanel-analytics`.

Publishing on WordPress.org:

1. Create a WordPress.org account for the brand and add it to `Contributors:` in `readme.txt` (it is `flarepanel` now).
2. Submit the zip at https://wordpress.org/plugins/developers/add/. Review takes days to weeks.
3. When approved, commit the folder contents to the SVN `trunk/`, tag `tags/1.0.0`, and add banner and icon images to `assets/`.
4. Bump `Tested up to:` with each WordPress release.

## Framer

```sh
cd framer && bun install
bun run dev    # then in Framer: Plugins → Developer Tools → Development Plugin
bun test && bun run build
bun run pack   # makes plugin.zip for the marketplace
```

Publishing: sign in to Framer with the brand account, then submit `plugin.zip` at https://www.framer.com/marketplace/dashboard/plugins/ with an icon, a short description and screenshots. `framer.json` holds a placeholder `id`; Framer assigns the real one when the plugin is first submitted.

## Webflow

```sh
cd webflow && bun install
bun test && bun run typecheck
```

Going live:

1. In a Webflow workspace owned by the brand, register an app (Apps & Integrations → Develop → Create an App) with the **Data client** building block, scopes `sites:read`, `custom_code:read`, `custom_code:write`, and the redirect URL `https://webflow.flarepanel.dev/callback`.
2. Set the Worker's secrets: `wrangler secret put WEBFLOW_CLIENT_ID`, `WEBFLOW_CLIENT_SECRET`, and `COOKIE_KEY` (`openssl rand -base64 32`).
3. `bun run deploy` (custom domain `webflow.flarepanel.dev`).
4. Install the app on a test site with a paid site plan, install, publish, and check that visits arrive.
5. Submit the app to the Webflow Marketplace from the app's settings page.
