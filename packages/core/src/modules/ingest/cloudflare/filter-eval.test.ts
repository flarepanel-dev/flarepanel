import { describe, expect, it } from 'bun:test';
import { matchesFilter, readFieldValues } from './filter-eval';

const row = {
  name: 'metrics',
  properties: {
    'cores.0.usage': '12',
    'cores.1.usage': '80',
    'cores.1.name': 'b',
    'tags.0': 'red',
    'tags.1': 'blue',
    plan: 'pro',
  },
};

describe('array properties on stored rows', () => {
  it('reads every index of a * key', () => {
    expect(readFieldValues(row, 'properties.cores.*.usage')).toEqual([
      '12',
      '80',
    ]);
    expect(readFieldValues(row, 'properties.tags[*]')).toEqual([
      'red',
      'blue',
    ]);
    expect(readFieldValues(row, 'properties.plan')).toEqual(['pro']);
    expect(readFieldValues(row, 'properties.missing')).toEqual([]);
  });

  it('matches when any element matches, and negations when none does', () => {
    const filter = (operator: string, value: string[]) =>
      matchesFilter(row, { name: 'properties.tags[*]', operator, value });
    expect(filter('is', ['blue'])).toBe(true);
    expect(filter('is', ['green'])).toBe(false);
    expect(filter('isNot', ['blue'])).toBe(false);
    expect(filter('isNot', ['green'])).toBe(true);
    expect(filter('isNotNull', [])).toBe(true);
    expect(
      matchesFilter(row, {
        name: 'properties.cores.*.usage',
        operator: 'gt',
        value: ['50'],
      })
    ).toBe(true);
    expect(
      matchesFilter(row, {
        name: 'properties.nothing[*]',
        operator: 'isNull',
        value: [],
      })
    ).toBe(true);
  });
});
