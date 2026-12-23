import { describe, expect, it } from 'vitest';

import { GraphSource, IMPACT_ITEMS, ItemGraph, LINKS_PER_ITEM, MAP_ITEMS, findImpact, layoutMap, treeRows, visibleKeys } from '../../src/app/features/inventory/graph/graph-model';
import { Ci, DEFAULT_RELATIONSHIP_TYPES, Relationship, RelationshipType } from '../../src/app/features/inventory/inventory-model';

type Link = [from: string, type: string, to: string];
const CLASSES: Record<string, string> = { s: 'service', e: 'equipment', n: 'network', w: 'software', l: 'licence', c: 'contract' };
/** 's:pos' is an item (a service); 'person:marie', 'location:akwa' are other ends. */
const keyOf = (name: string) => {
  const [kind, id] = name.split(':');
  return kind in CLASSES ? `ci_${id}` : `${{ person: 'emp', location: 'loc', team: 'team', project: 'prj' }[kind]}_${id}`;
};

/** A register in memory that counts what Firestore would charge: each document, and one for an empty query. */
function register(links: Link[], details: Record<string, Partial<Ci>> = {}, types: RelationshipType[] = DEFAULT_RELATIONSHIP_TYPES) {
  const cis = new Map<string, Ci>();
  const end = (name: string) => {
    const [kind, id] = name.split(':');
    const item = kind in CLASSES;
    if (item && !cis.has(id)) {
      cis.set(id, { id, name: id, class: CLASSES[kind], tag: '', status: 'active', endDate: '', storeName: '', importance: '', rel: { up: 0, down: 0, dependents: 0 }, tickets: { open: 0, total: 0, thisYear: 0, repairThisYear: 0 }, ...details[id] } as Ci);
    }
    return { kind: item ? 'ci' : kind, id, name: id, class: item ? CLASSES[kind] : '' };
  };
  const all = links.map(([from, type, to]): Relationship => {
    const link = { id: `${from}~${type}~${to}`, fromKey: keyOf(from), toKey: keyOf(to), from: end(from), to: end(to), type, active: true, startDate: '', endDate: '', note: '', loop: false, personal: false, createdByName: '', createdAt: 0 };
    const impact = types.find((item) => item.id === type)?.impact;
    const a = cis.get(link.from.id);
    const b = cis.get(link.to.id);
    if (a) { a.rel.up++; if (impact === 'to') a.rel.dependents++; }
    if (b && link.to.kind === 'ci') { b.rel.down++; if (impact === 'from') b.rel.dependents++; }
    return link;
  });
  const cost = { reads: 0, queries: 0 };
  const source: GraphSource = {
    links: async (key, side, wanted) => {
      const found = all.filter((link) => (side === 'from' ? link.fromKey : link.toKey) === key && (!wanted || wanted.includes(link.type)));
      const page = found.slice(0, LINKS_PER_ITEM);
      cost.queries++;
      cost.reads += Math.max(1, Math.min(found.length, LINKS_PER_ITEM + 1)) + (found.length > LINKS_PER_ITEM ? 1 : 0);
      return { links: page, more: found.length - page.length };
    },
    items: async (ids) => {
      cost.reads += ids.length;
      return ids.map((id) => cis.get(id)).filter((ci): ci is Ci => Boolean(ci));
    },
  };
  return { source, cost, ci: (id: string) => cis.get(id)! };
}

const names = (nodes: { name: string }[]) => nodes.map((node) => node.name).sort();
const impactOf = async (links: Link[], root: string, details = {}, types = DEFAULT_RELATIONSHIP_TYPES) => {
  const made = register(links, details, types);
  return { ...(await findImpact(made.source, made.ci(root), types)), cost: made.cost };
};

describe('impact follows the direction of each relationship type', () => {
  const affected = async (link: Link, root: string) => {
    const impact = await impactOf([link], root);
    return names([...impact.services, ...impact.people, ...impact.others]).concat(impact.locations);
  };
  it.each<[Link, string[], string[]]>([
    // the link, what fails with its first end, what fails with its second end
    [['s:pos', 'depends_on', 'n:net'], [], ['pos']],
    [['w:app', 'runs_on', 'e:server'], [], ['app']],
    [['e:card', 'part_of', 'e:rack'], ['rack'], []],
    [['e:a', 'connected_to', 'e:b'], [], []],
    [['w:app', 'installed_on', 'e:laptop'], [], ['app']],
    [['l:office', 'licensed_to', 'e:laptop'], ['laptop'], []],
    [['e:laptop', 'covered_by', 'c:care'], [], []],
  ])('%s', async (link, first, second) => {
    expect(await affected(link, link[0].split(':')[1])).toEqual(first);
    expect(await affected(link, link[2].split(':')[1])).toEqual(second);
  });
  it('reaches the person who has the item, not its place', async () => {
    expect(await affected(['e:laptop', 'assigned_to', 'person:marie'], 'laptop')).toEqual(['marie']);
    expect(await affected(['e:laptop', 'located_at', 'location:akwa'], 'laptop')).toEqual([]);
  });
  it('follows a type the organization changed', async () => {
    const types = DEFAULT_RELATIONSHIP_TYPES.map((type) => (type.id === 'connected_to' ? { ...type, impact: 'from' as const } : type));
    expect(names((await impactOf([['e:a', 'connected_to', 'e:b']], 'b', {}, types)).others)).toEqual(['a']);
  });
});

describe('the impact search', () => {
  const office: Link[] = [
    ['n:net', 'depends_on', 'e:router'],
    ['s:pos', 'depends_on', 'n:net'],
    ['s:mail', 'depends_on', 'n:net'],
    ['e:till', 'depends_on', 'n:net'],
    ['e:till', 'assigned_to', 'person:marie'],
    ['e:till', 'located_at', 'location:akwa'],
    ['e:old', 'depends_on', 'n:net'],
    ['s:past', 'depends_on', 'e:old'],
    ['e:router', 'located_at', 'location:bona'],
  ];
  const details = { pos: { importance: 'high' }, till: { storeName: 'Akwa', tickets: { open: 3, total: 4, thisYear: 4, repairThisYear: 0 } }, net: { tickets: { open: 1, total: 1, thisYear: 1, repairThisYear: 0 } }, old: { status: 'retired' } };

  it('groups what is affected, with places and open tickets, and leaves out items out of use', async () => {
    const impact = await impactOf(office, 'router', details);
    // The important service first, though "mail" comes before "pos".
    expect(impact.services.map((node) => node.name)).toEqual(['pos', 'mail']);
    expect(impact.locations).toEqual(['Akwa']);
    expect(names(impact.people)).toEqual(['marie']);
    expect(names(impact.others)).toEqual(['net', 'till']);
    expect(impact).toMatchObject({ levels: 3, total: 5, openTickets: 4, more: 0, capped: false });
  });
  it('reads only links that carry impact and the items they lead to', async () => {
    const { cost } = await impactOf(office, 'router', details);
    // Router, net and till, two directions each: links, an empty answer, and the items found.
    expect(cost.queries).toBe(6);
    expect(cost.reads).toBeLessThanOrEqual(15);
    const alone = await impactOf([['e:a', 'located_at', 'location:x']], 'a');
    expect(alone.cost).toEqual({ reads: 0, queries: 0 });
  });
  it('ends in a loop', async () => {
    const impact = await impactOf([['e:a', 'depends_on', 'e:b'], ['e:b', 'depends_on', 'e:c'], ['e:c', 'depends_on', 'e:a']], 'a');
    expect(names(impact.others)).toEqual(['b', 'c']);
  });
  it('stops after 5 levels and says so', async () => {
    const chain = Array.from({ length: 8 }, (_, index): Link => [`e:i${index + 1}`, 'depends_on', `e:i${index}`]);
    expect(await impactOf(chain, 'i0')).toMatchObject({ levels: 5, total: 5, capped: true });
    expect(await impactOf(chain.slice(0, 5), 'i0')).toMatchObject({ levels: 5, total: 5, capped: false });
  });
  it('counts what a page of 25 links leaves out', async () => {
    const many = Array.from({ length: 37 }, (_, index): Link => [`s:s${index}`, 'depends_on', 'e:router']);
    expect(await impactOf(many, 'router')).toMatchObject({ total: 25, more: 12, capped: true });
  });
  it('stops at 300 items', async () => {
    const wide: Link[] = [];
    for (let a = 0; a < 20; a++) {
      wide.push([`e:a${a}`, 'depends_on', 'e:root']);
      for (let b = 0; b < 20; b++) wide.push([`e:b${a}-${b}`, 'depends_on', `e:a${a}`]);
    }
    const impact = await impactOf(wide, 'root');
    expect(impact.total).toBe(IMPACT_ITEMS);
    expect(impact.more).toBe(420 - IMPACT_ITEMS);
    expect(impact.cost.reads).toBeLessThan(1000);
  });
});

describe('the map', () => {
  const links: Link[] = [
    ['e:laptop', 'depends_on', 'n:net'],
    ['e:laptop', 'located_at', 'location:akwa'],
    ['e:laptop', 'assigned_to', 'person:marie'],
    ['l:office', 'licensed_to', 'e:laptop'],
    ['n:net', 'depends_on', 'e:router'],
    ['s:pos', 'depends_on', 'n:net'],
    ['e:router', 'covered_by', 'c:care'],
  ];
  const load = async (levels: number, all = links, root = 'laptop') => {
    const made = register(all);
    const graph = new ItemGraph(made.source, made.ci(root));
    await graph.grow(levels);
    return { graph, ...made };
  };
  const everything = { type: '', kind: '', people: true };

  it('opens level by level and does not follow people or places', async () => {
    const one = await load(1);
    expect(names([...one.graph.nodes.values()])).toEqual(['akwa', 'laptop', 'marie', 'net', 'office']);
    const two = await load(2);
    expect(two.graph.nodes.size).toBe(7);
    expect((await load(3)).graph.nodes.get('ci_care')?.level).toBe(3);
    expect(one.graph.canOpen('ci_net')).toBe(true);
    expect(one.graph.canOpen('ci_office')).toBe(false);
    expect(one.graph.canOpen('loc_akwa')).toBe(false);
    await one.graph.open(['ci_net']);
    expect(one.graph.nodes.size).toBe(7);
  });
  it('asks nothing for sides the counters say are empty', async () => {
    // Laptop: both sides (3 + 1 links, 2 items). Net: both (1 + 2, 2 items). Licence: one (1).
    expect((await load(1)).cost).toEqual({ queries: 2, reads: 6 });
    expect((await load(2)).cost).toEqual({ queries: 5, reads: 12 });
  });
  it('counts "+N more" for a page and for the whole map', async () => {
    const star = Array.from({ length: 37 }, (_, index): Link => [`e:x${index}`, 'depends_on', 'n:net']);
    expect((await load(1, star, 'net')).graph.more.get('ci_net')).toBe(12);
    const wide: Link[] = [];
    for (let a = 0; a < 20; a++) {
      wide.push([`e:a${a}`, 'depends_on', 'n:net']);
      for (let b = 0; b < 20; b++) wide.push([`e:b${a}-${b}`, 'depends_on', `e:a${a}`]);
    }
    const { graph, cost } = await load(4, wide, 'net');
    expect(graph.nodes.size).toBe(MAP_ITEMS);
    expect(graph.full).toBe(true);
    expect([...graph.more.values()].reduce((sum, count) => sum + count, 0)).toBe(421 - MAP_ITEMS);
    expect(cost.reads).toBeLessThan(1000);
  });
  it('filters by relationship, kind and people, keeping the way to what matches', async () => {
    const { graph } = await load(2);
    expect(visibleKeys(graph, everything).size).toBe(7);
    expect([...visibleKeys(graph, { ...everything, people: false })]).not.toContain('emp_marie');
    expect([...visibleKeys(graph, { ...everything, type: 'depends_on' })].sort()).toEqual(['ci_laptop', 'ci_net', 'ci_pos', 'ci_router']);
    expect([...visibleKeys(graph, { ...everything, kind: 'service' })].sort()).toEqual(['ci_laptop', 'ci_net', 'ci_pos']);
  });
  it('stands what it uses to the right and what needs it to the left, without overlaps', async () => {
    const { graph } = await load(2);
    const { places, edges, width, height } = layoutMap(graph, visibleKeys(graph, everything));
    const x = (key: string) => places.get(key)!.x;
    expect(x('ci_net')).toBeGreaterThan(x('ci_laptop'));
    expect(x('ci_office')).toBeLessThan(x('ci_laptop'));
    expect(new Set([...places.values()].map((place) => `${place.x}/${place.y}`)).size).toBe(7);
    expect(edges).toHaveLength(6);
    for (const place of places.values()) {
      expect(place.x).toBeGreaterThanOrEqual(0);
      expect(place.y).toBeGreaterThanOrEqual(0);
      expect(place.x).toBeLessThan(width);
      expect(place.y).toBeLessThan(height);
    }
  });
  it('is a tree on phones: opened branches only, and a loop ends', async () => {
    const { graph } = await load(3, [['e:a', 'depends_on', 'e:b'], ['e:b', 'depends_on', 'e:c'], ['e:c', 'depends_on', 'e:a']], 'a');
    const visible = visibleKeys(graph, everything);
    const rows = (open: string[]) => treeRows(graph, visible, new Set(open), DEFAULT_RELATIONSHIP_TYPES);
    expect(rows([])).toHaveLength(1);
    const opened = rows(['ci_a', 'ci_a/ci_b', 'ci_a/ci_b/ci_c']);
    expect(opened.map((row) => [row.depth, row.node.name, row.label?.en])).toEqual([[0, 'a', undefined], [1, 'b', 'depends on'], [2, 'c', 'depends on'], [1, 'c', 'required by']]);
    expect(opened[2].opens).toBe(false);
  });
});
