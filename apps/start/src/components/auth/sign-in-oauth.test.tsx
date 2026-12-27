// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

const social = vi.fn((_input: Record<string, unknown>) =>
  Promise.resolve({ data: {}, error: null })
);
vi.mock('@/integrations/auth/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/integrations/auth/client')>()),
  useAuthClient: () => ({ signIn: { social } }),
}));
vi.mock('@/hooks/use-app-context', () => ({
  useAppContext: () => ({ dashboardUrl: 'https://dash.example.com' }),
}));
vi.mock('@/utils/funnel-tracking', () => ({
  trackFunnel: vi.fn(),
  failureReason: String,
}));

const { SignInOAuth } = await import('./sign-in-oauth');

afterEach(() => {
  cleanup();
  social.mockClear();
});

async function signUp(inviteId?: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SignInOAuth inviteId={inviteId} provider="github" type="sign-up" />
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole('button'));
  await waitFor(() => expect(social).toHaveBeenCalledTimes(1));
  return social.mock.calls[0]?.[0];
}

test('a new account lands on the step that reports the sign-up', async () => {
  expect(await signUp()).toMatchObject({
    callbackURL: 'https://dash.example.com',
    newUserCallbackURL:
      'https://dash.example.com/onboarding/project?signup=github',
  });
});

test('an invited person still goes to their workspace', async () => {
  expect((await signUp('invite_1'))?.newUserCallbackURL).toBeUndefined();
});
