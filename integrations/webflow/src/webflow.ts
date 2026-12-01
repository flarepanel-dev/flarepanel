// The few Webflow Data API v2 calls the app needs.

export const SCRIPT_NAME = 'FlarePanel';
const SCRIPT_ID_PREFIX = 'flarepanel';

export interface Site {
  customDomains?: { url: string }[];
  displayName: string;
  id: string;
  shortName?: string;
}

export interface AppliedScript {
  attributes?: Record<string, string>;
  id: string;
  location: 'header' | 'footer';
  version: string;
}

export class WebflowError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class Webflow {
  private readonly base: string;
  private readonly token: string;

  constructor(token: string, base = 'https://api.webflow.com') {
    this.token = token;
    this.base = base;
  }

  private async call<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const response = await fetch(`${this.base}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${this.token}`,
        accept: 'application/json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const text = await response.text();
      let message = text.slice(0, 300);
      try {
        message = (JSON.parse(text) as { message?: string }).message ?? message;
      } catch {
        // Not JSON; keep the text.
      }
      throw new WebflowError(response.status, message);
    }
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  async sites(): Promise<Site[]> {
    return (await this.call<{ sites: Site[] }>('GET', '/v2/sites')).sites ?? [];
  }

  async site(siteId: string): Promise<Site> {
    return this.call<Site>('GET', `/v2/sites/${encodeURIComponent(siteId)}`);
  }

  async appliedScripts(siteId: string): Promise<AppliedScript[]> {
    try {
      const result = await this.call<{ scripts?: AppliedScript[] }>(
        'GET',
        `/v2/sites/${encodeURIComponent(siteId)}/custom_code`
      );
      return result.scripts ?? [];
    } catch (error) {
      // A site that never had custom code answers 404 ("Custom code block
      // not found"): that means no scripts yet.
      if (error instanceof WebflowError && error.status === 404) {
        return [];
      }
      throw error;
    }
  }

  /** Registers the snippet as a new version and returns its script id. */
  async register(
    siteId: string,
    sourceCode: string,
    version: string
  ): Promise<{ id: string; version: string }> {
    return this.call(
      'POST',
      `/v2/sites/${encodeURIComponent(siteId)}/registered_scripts/inline`,
      {
        sourceCode,
        version,
        displayName: SCRIPT_NAME,
      }
    );
  }

  /** Replaces the site's applied scripts, keeping everything that is not ours. */
  async apply(siteId: string, ours: AppliedScript | null): Promise<void> {
    const others = (await this.appliedScripts(siteId)).filter(
      (script) => !isOurs(script)
    );
    const scripts = ours ? [...others, ours] : others;
    const path = `/v2/sites/${encodeURIComponent(siteId)}/custom_code`;
    if (scripts.length === 0) {
      await this.call('DELETE', path);
    } else {
      await this.call('PUT', path, { scripts });
    }
  }
}

export function isOurs(script: { id: string }): boolean {
  return script.id.toLowerCase().startsWith(SCRIPT_ID_PREFIX);
}

/** A new semver for every install, so each registration is unique. */
export function nextVersion(now = Date.now()): string {
  return `1.0.${Math.floor(now / 1000)}`;
}
