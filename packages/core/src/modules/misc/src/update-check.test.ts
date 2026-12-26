import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { getPlatformStores } from '@flarepanel/platform';
import { testCoreConfig } from '../../../../test/config-fixture';
import { getUpdateNotice, isNewerVersion } from './update-check';

const silent = { warn: () => undefined } as never;
const deps = (over: Parameters<typeof testCoreConfig>[0] = {}) => ({
  config: testCoreConfig({ selfHosted: true, ...over }),
  logger: silent,
});
const URL_1_2 =
  'https://github.com/flarepanel-dev/flarepanel/releases/tag/v1.2.0';

const spy = spyOn(globalThis, 'fetch');
const answer = (body: unknown, status = 200) =>
  spy.mockImplementation((() =>
    Promise.resolve(Response.json(body, { status }))) as never);

beforeEach(async () => {
  spy.mockClear();
  await getPlatformStores().cache.delete('update-check:v1');
});
afterEach(() => {
  spy.mockReset();
});

test('compares versions as numbers', () => {
  expect(isNewerVersion('1.10.0', '1.9.3')).toBe(true);
  expect(isNewerVersion('v2.0.0', '1.9.3')).toBe(true);
  expect(isNewerVersion('1.1.0', '1.1.0')).toBe(false);
  expect(isNewerVersion('1.0.9', '1.1.0')).toBe(false);
  expect(isNewerVersion('1.2.0-beta.1', '1.1.0')).toBe(false);
});

describe('getUpdateNotice', () => {
  test('names a newer release and asks GitHub once', async () => {
    answer({ tag_name: 'v1.2.0', html_url: URL_1_2 });
    const notice = { version: '1.2.0', url: URL_1_2 };
    expect(await getUpdateNotice(deps(), '1.1.0')).toEqual(notice);
    expect(await getUpdateNotice(deps(), '1.1.0')).toEqual(notice);
    expect(await getUpdateNotice(deps(), '1.2.0')).toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('says nothing about the install', async () => {
    answer({ tag_name: 'v1.2.0', html_url: URL_1_2 });
    await getUpdateNotice(
      deps({ dashboardUrl: 'https://stats.example.com' }),
      '1.1.0'
    );
    expect(JSON.stringify(spy.mock.calls)).not.toContain('example.com');
    expect(JSON.stringify(spy.mock.calls)).not.toContain('1.1.0');
  });

  test('asks nobody when it is turned off or hosted by us', async () => {
    expect(await getUpdateNotice(deps({ updateCheckDisabled: true }))).toBe(
      null
    );
    expect(await getUpdateNotice(deps({ selfHosted: false }))).toBe(null);
    expect(spy).not.toHaveBeenCalled();
  });

  test('stays quiet when GitHub cannot answer, and does not ask again', async () => {
    answer({ message: 'rate limit' }, 403);
    expect(await getUpdateNotice(deps(), '1.1.0')).toBeNull();
    expect(await getUpdateNotice(deps(), '1.1.0')).toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('ignores a link that is not a FlarePanel release', async () => {
    answer({ tag_name: 'v9.0.0', html_url: 'https://example.com/v9' });
    expect(await getUpdateNotice(deps(), '1.1.0')).toBeNull();
  });
});
