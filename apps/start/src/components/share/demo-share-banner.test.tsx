// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { DemoShareBanner, DemoShareEnd } from './demo-share-banner';
import { isDemoShare, parseDemoShareIds } from '@/utils/demo-share';

const context = vi.hoisted(() => ({ demoShareIds: [] as string[] }));
const trackFunnel = vi.hoisted(() => vi.fn());
vi.mock('@/utils/funnel-tracking', () => ({ trackFunnel }));
vi.mock('@/hooks/use-app-context', () => ({
  useAppContext: () => context,
}));

describe('parseDemoShareIds', () => {
  test('reads a comma-separated list, ignoring blanks and spaces', () => {
    expect(parseDemoShareIds(' abc, def ,,')).toEqual(['abc', 'def']);
    expect(parseDemoShareIds('')).toEqual([]);
    expect(parseDemoShareIds(undefined)).toEqual([]);
  });

  test('matches whole ids only', () => {
    expect(isDemoShare('abc', ['abc'])).toBe(true);
    expect(isDemoShare('ab', ['abc'])).toBe(false);
    expect(isDemoShare('', [''])).toBe(false);
    expect(isDemoShare('abc', undefined)).toBe(false);
  });
});

describe('DemoShareBanner', () => {
  afterEach(cleanup);

  test('says the data is sample data and links to sign-up on a demo share', () => {
    context.demoShareIds = ['demo1'];
    render(<DemoShareBanner shareId="demo1" />);
    expect(screen.getByText(/Demo with sample data/)).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: 'Try it on your site' })
        .getAttribute('href')
    ).toBe('/onboarding');
  });

  test('reports which of the two buttons was used', () => {
    context.demoShareIds = ['demo1'];
    render(
      <>
        <DemoShareBanner shareId="demo1" />
        <DemoShareEnd shareId="demo1" />
      </>
    );
    for (const link of screen.getAllByRole('link')) {
      link.addEventListener('click', (event) => event.preventDefault());
      fireEvent.click(link);
    }
    expect(trackFunnel.mock.calls).toEqual([
      ['demo_signup_clicked', { placement: 'banner' }],
      ['demo_signup_clicked', { placement: 'end' }],
    ]);
  });

  test('renders nothing on any other share', () => {
    context.demoShareIds = ['demo1'];
    const { container } = render(
      <>
        <DemoShareBanner shareId="other" />
        <DemoShareEnd shareId="other" />
      </>
    );
    expect(container.innerHTML).toBe('');
  });
});
