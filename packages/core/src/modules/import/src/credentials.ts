import {
  decryptCredential,
  encryptCredential,
} from '@flarepanel/shared/server';
import type { IImportConfig } from '../import.constants';

/** The keys to someone's account at the other tool, per provider. */
const SECRET_FIELDS: Record<IImportConfig['provider'], readonly string[]> = {
  openpanel: ['clientSecret'],
  matomo: ['token'],
  mixpanel: ['serviceAccount', 'serviceSecret'],
  amplitude: ['apiKey', 'secretKey'],
  umami: [],
  plausible: [],
};

function mapSecrets(
  config: IImportConfig,
  change: (value: string) => string
): IImportConfig {
  const next: Record<string, unknown> = { ...config };
  for (const field of SECRET_FIELDS[config.provider] ?? []) {
    const value = next[field];
    if (typeof value === 'string') {
      next[field] = change(value);
    }
  }
  return next as IImportConfig;
}

/** What is stored: credentials encrypted. Sealing twice changes nothing. */
export function sealImportConfig(
  key: string | undefined,
  config: IImportConfig
): IImportConfig {
  return mapSecrets(config, (value) => encryptCredential(key, value));
}

/** What a provider needs. Imports stored before 1.1.0 are not encrypted and pass through. */
export function openImportConfig(
  key: string | undefined,
  config: IImportConfig
): IImportConfig {
  return mapSecrets(config, (value) => decryptCredential(key, value));
}

/** What is left once an import completed: it never runs again. */
export function withoutImportSecrets(config: IImportConfig): IImportConfig {
  return mapSecrets(config, () => '');
}
