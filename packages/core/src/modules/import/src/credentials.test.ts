import { expect, test } from 'bun:test';
import type { IImportConfig } from '../import.constants';
import {
  openImportConfig,
  sealImportConfig,
  withoutImportSecrets,
} from './credentials';

const KEY = 'ab'.repeat(32);
const range = { from: '2025-01-01', to: '2025-01-31' };

const CONFIGS: { config: IImportConfig; secrets: string[] }[] = [
  {
    config: {
      provider: 'openpanel',
      type: 'api',
      apiUrl: 'https://api.openpanel.dev',
      clientId: 'client',
      clientSecret: 's3cret-one',
      projectId: 'source',
      ...range,
    },
    secrets: ['s3cret-one'],
  },
  {
    config: {
      provider: 'matomo',
      type: 'api',
      apiUrl: 'https://matomo.example.com',
      token: 's3cret-one',
      siteId: '1',
      ...range,
    },
    secrets: ['s3cret-one'],
  },
  {
    config: {
      provider: 'mixpanel',
      type: 'api',
      serviceAccount: 's3cret-one',
      serviceSecret: 's3cret-two',
      projectId: '1',
      ...range,
    },
    secrets: ['s3cret-one', 's3cret-two'],
  },
  {
    config: {
      provider: 'amplitude',
      type: 'api',
      apiKey: 's3cret-one',
      secretKey: 's3cret-two',
      ...range,
    },
    secrets: ['s3cret-one', 's3cret-two'],
  },
];

for (const { config, secrets } of CONFIGS) {
  test(`${config.provider}: stored encrypted, opened for the import, gone after it`, () => {
    const sealed = sealImportConfig(KEY, config);
    const cleared = withoutImportSecrets(sealed);
    for (const secret of secrets) {
      expect(JSON.stringify(sealed)).not.toContain(secret);
    }
    expect(JSON.stringify(cleared)).not.toContain('enc:');
    expect(cleared.provider).toBe(config.provider);
    expect(openImportConfig(KEY, sealed)).toEqual(config);
    expect(sealImportConfig(KEY, sealed)).toEqual(sealed);
    // Stored by a version that did not encrypt.
    expect(openImportConfig(KEY, config)).toEqual(config);
  });
}

test('a file import has nothing to encrypt, so it needs no key', () => {
  const config: IImportConfig = {
    provider: 'plausible',
    type: 'file',
    fileUrl: 'https://example.com/export.zip',
  };
  expect(sealImportConfig(undefined, config)).toEqual(config);
});

test('refuses to store a credential without a valid key', () => {
  const [first] = CONFIGS;
  for (const key of [undefined, 'ab'.repeat(16)]) {
    expect(() => sealImportConfig(key, first!.config)).toThrow();
  }
});
