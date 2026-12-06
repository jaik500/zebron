import { describe, expect, it } from 'vitest';

import { groupByType, plain } from '../../src/app/features/cameroon/cameroon-resources';
import { Resource } from '../../src/app/core/models/resource.model';
import { ResourceType } from '../../src/app/core/models/resource-type.model';

/** The Cameroon resources page (/cm/ressources): types first, then resources by type. */
describe('Cameroon resources', () => {
  const type = (id: string, slug: string, sortOrder: number, active = true) =>
    ({ id, slug, name: slug, active, sortOrder }) as ResourceType;
  const resource = (name: string, resourceType: string) => ({ id: name, name, resourceType }) as Resource;
  const describe_ = (t: ResourceType) => ({ name: t.slug, description: '', icon: 'x' });
  const other = { name: 'Autres', description: '', icon: 'category' };

  it('lists every active type in order, with its resources by name', () => {
    const groups = groupByType(
      [resource('Zèbre', 'a'), resource('CCIMA', 'a'), resource('DGI', 'b')],
      [type('a', 'service', 1), type('b', 'online-tool', 2), type('c', 'program', 3), type('d', 'old', 4, false)],
      describe_,
      other,
    );
    expect(groups.map((g) => g.id)).toEqual(['a', 'b', 'c']);
    expect(groups[0].resources.map((r) => r.name)).toEqual(['CCIMA', 'Zèbre']);
    expect(groups[2].resources).toEqual([]);
  });

  it('hides empty types that keepEmpty leaves out', () => {
    const groups = groupByType(
      [resource('DGI', 'b')],
      [type('a', 'service', 1), type('b', 'test-type', 2), type('c', 'hellooo', 3)],
      describe_,
      other,
      (t) => t.slug === 'service',
    );
    expect(groups.map((g) => g.id)).toEqual(['a', 'b']);
  });

  it('puts resources of a missing or inactive type in a last group', () => {
    const groups = groupByType([resource('X', 'gone'), resource('Y', 'd')], [type('a', 'service', 1), type('d', 'old', 2, false)], describe_, other);
    expect(groups.at(-1)).toMatchObject({ id: '', name: 'Autres' });
    expect(groups.at(-1)!.resources.map((r) => r.name)).toEqual(['X', 'Y']);
  });

  it('searches without case or accents', () => {
    expect(plain('Impôts et NIU — Yaoundé')).toBe('impots et niu — yaounde');
  });
});
