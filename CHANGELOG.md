# Changelog

What changes for people who run or use FlarePanel, newest first. Each version
is a [GitHub release](https://github.com/flarepanel-dev/flarepanel/releases)
and a set of [Docker images](self-hosting/README.md#the-images). To upgrade,
see the guide for [your own server](https://docs.flarepanel.dev/self-hosting/server#upgrade)
or [Cloudflare](https://docs.flarepanel.dev/self-hosting/deploy).

## 1.1.0

This release has security fixes. Upgrade if you run 1.0.0.

### Before you upgrade

- **Example secrets are refused.** The API no longer starts in production when
  `COOKIE_SECRET`, `AUTH_SECRET` or `ENCRYPTION_KEY` still has the example value
  from this repository. A new `ENCRYPTION_KEY` cannot read keys stored with the
  old one: enter those again (AI providers, exports, Search Console).
- **Owners see every project.** An owner who was limited to selected projects
  gets access to all of the organization's projects.
- **Read keys cannot import.** `/import/events` now needs a write or root key.
- **Check the length of `ENCRYPTION_KEY`.** It must be 64 hexadecimal characters
  (`openssl rand -hex 32`). The first Dokploy template made one of 32, which
  cannot store any key. Imports that need a key or token now ask for a valid one.
- Database migrations run by themselves on the first start. Back up first.

### Security

- A password typed before an email address is verified stops working once
  someone signs up again with that address, and a password reset signs out every
  session.
- Only an owner can remove an owner.
- A trailing slash no longer skips the operator token or the per-IP limits on
  Cloudflare installs.
- Passwords and tokens in page addresses are kept out of logs and stored events.
- The Astro package escapes values in its inline scripts (`@flarepanel/astro` 1.6.2).
- Packages with known vulnerabilities are updated, the sign-in library included.
- Keys for the tool you import from are stored encrypted, and deleted once the
  import completes. A failed import keeps them for a retry until you delete it.

### New

- Import your history from OpenPanel, Matomo and Plausible, under a project's
  **Settings → Imports** ([guide](https://docs.flarepanel.dev/getting-started/import)).
- The dashboard tells owners and admins when a new version is out. The check
  sends nothing about your install; `DISABLE_UPDATE_CHECK=true` turns it off.
- One-click Cloudflare installs update with `npm run update`.
- Settings for a server with 2 GB of memory (`docker-compose.small.yml`).
- Delete a person and all their data, from the profile page or the API.
- The realtime page can be filtered and rearranged.
- Session replay can record canvas pages, and the dashboard plays them back.
- Connect Polar, and credit revenue to the source that brought the customer.
- A Web Vitals report.
- Filter sessions by duration and other numbers.
- The MCP server supports sign-in with OAuth, and one-click installs for Cursor
  and VS Code.
- An optional first-party cookie recognizes returning visitors on one device.
- Server events can skip the location lookup with `__geo: false`.
- Integrations for WordPress, Framer and Webflow.
- Cloudflare installs can keep their data in one jurisdiction, such as the EU.

### Fixed

- Imports on a Docker server keep the amount of revenue events and the groups of
  every event.
- One event with malformed text no longer stops the events behind it from being
  stored, and a retried write stores each event once.
- Deleting a project removes all of its analytics data.
- Preset date ranges follow the project's timezone.
- Charts with many series load faster and use less memory.
- "View Users", conversion charts, retention and funnels count correctly in
  several cases where they did not.
- AI crawler, AI referral and Search Console numbers are more accurate.

Thanks to [@geoextra](https://github.com/geoextra) for canvas playback, and to
the OpenPanel project, where many of these changes come from.

## 1.0.0

The first release: FlarePanel on Cloudflare Workers, and with Docker on your own
server.
