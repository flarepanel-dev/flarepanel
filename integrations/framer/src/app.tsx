import { type CustomCode, framer } from 'framer-plugin';
import { useEffect, useState } from 'react';
import {
  buildSnippet,
  cleanUrl,
  DEFAULT_API_URL,
  DEFAULT_SCRIPT_URL,
  defaultSettings,
  installedClientId,
  isValidClientId,
  type Settings,
} from './snippet.ts';

const LOCATION = 'bodyEnd';
const SETTINGS_KEY = 'flarepanel-settings';
const SIGNUP_URL =
  'https://dashboard.flarepanel.dev/onboarding?utm_source=framer-plugin';
const DOCS_URL = 'https://docs.flarepanel.dev/integrations/framer';

async function loadSettings(): Promise<Settings> {
  const raw = await framer.getPluginData(SETTINGS_KEY);
  if (!raw) {
    return defaultSettings;
  }
  try {
    return { ...defaultSettings, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return defaultSettings;
  }
}

export function App() {
  const [code, setCode] = useState<CustomCode | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canEdit = framer.isAllowedTo('setCustomCode', 'setPluginData');

  useEffect(() => framer.subscribeToCustomCode(setCode), []);
  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  if (!(settings && code)) {
    return <main className="center">Loading…</main>;
  }

  const installedHtml = code[LOCATION].html;
  const installedId = installedClientId(installedHtml);
  const otherCode = installedHtml !== null && installedId === null;
  const advanced =
    settings.apiUrl !== DEFAULT_API_URL ||
    settings.scriptUrl !== DEFAULT_SCRIPT_URL;

  const update = (patch: Partial<Settings>) => {
    setSettings({ ...settings, ...patch });
    setError(null);
  };

  const install = async () => {
    const clientId = settings.clientId.trim();
    if (!isValidClientId(clientId)) {
      setError('Paste the client ID from FlarePanel: Settings → Clients.');
      return;
    }
    if (
      (settings.apiUrl && !cleanUrl(settings.apiUrl)) ||
      (settings.scriptUrl && !cleanUrl(settings.scriptUrl))
    ) {
      setError('The self-hosted URLs must start with https://');
      return;
    }
    setBusy(true);
    try {
      const next = { ...settings, clientId };
      await framer.setPluginData(SETTINGS_KEY, JSON.stringify(next));
      await framer.setCustomCode({
        html: buildSnippet(next),
        location: LOCATION,
      });
      framer.notify(
        'FlarePanel is installed. Publish your site to start tracking.',
        { variant: 'success' }
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not save the custom code.'
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await framer.setCustomCode({ html: null, location: LOCATION });
      framer.notify(
        'FlarePanel was removed. Publish to update the live site.',
        { variant: 'info' }
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main>
      <header>
        <p className="status">
          <span className={installedId ? 'dot on' : 'dot'} />
          {installedId ? 'Installed' : 'Not installed'}
        </p>
        <p className="muted">
          Cookieless analytics for this site. Sessions, sources, pages and
          countries show up in your FlarePanel dashboard.
        </p>
      </header>

      {otherCode && (
        <p className="warn">
          This site already has other code at the end of the body. Installing
          FlarePanel replaces it; move that code to another place in Site
          Settings first.
        </p>
      )}

      <label className="field">
        <span>Client ID</span>
        <input
          autoComplete="off"
          disabled={!canEdit}
          onChange={(e) => update({ clientId: e.target.value })}
          placeholder="Paste from Settings → Clients"
          spellCheck={false}
          value={settings.clientId}
        />
      </label>

      <label className="check">
        <input
          checked={settings.trackOutgoingLinks}
          disabled={!canEdit}
          onChange={(e) => update({ trackOutgoingLinks: e.target.checked })}
          type="checkbox"
        />
        Count clicks on links to other sites
      </label>
      <label className="check">
        <input
          checked={settings.trackAttributes}
          disabled={!canEdit}
          onChange={(e) => update({ trackAttributes: e.target.checked })}
          type="checkbox"
        />
        Count clicks on elements with data-track
      </label>

      <details open={advanced}>
        <summary>Self-hosted FlarePanel</summary>
        <label className="field">
          <span>API URL</span>
          <input
            disabled={!canEdit}
            onChange={(e) => update({ apiUrl: e.target.value })}
            spellCheck={false}
            value={settings.apiUrl}
          />
        </label>
        <label className="field">
          <span>Script URL</span>
          <input
            disabled={!canEdit}
            onChange={(e) => update({ scriptUrl: e.target.value })}
            spellCheck={false}
            value={settings.scriptUrl}
          />
        </label>
      </details>

      {error && <p className="error">{error}</p>}

      <div className="actions">
        <button
          className="framer-button-primary"
          disabled={busy || !canEdit}
          onClick={install}
          type="button"
        >
          {installedId ? 'Update' : 'Install'}
        </button>
        {installedId && (
          <button disabled={busy || !canEdit} onClick={remove} type="button">
            Remove
          </button>
        )}
      </div>

      <footer>
        {installedId ? (
          <a
            href="https://dashboard.flarepanel.dev"
            rel="noopener"
            target="_blank"
          >
            Open dashboard
          </a>
        ) : (
          <a href={SIGNUP_URL} rel="noopener" target="_blank">
            No account? 30 days free
          </a>
        )}
        <a href={DOCS_URL} rel="noopener" target="_blank">
          Help
        </a>
      </footer>
    </main>
  );
}
