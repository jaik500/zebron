import { Ci, CiClass, FINAL_STATUSES, Label, Relationship, RelationshipType, SYMMETRIC_TYPES, shownStatus } from '../inventory-model';

/**
 * The dependency map and the impact search (ZEB-INV-ARC-001 section 7.4) as
 * plain code: no Angular, no Firebase. The graph is never loaded whole: it
 * is read level by level from a GraphSource, up to the limits below, and
 * whatever is left out is counted, never silently missing.
 */

export const LINKS_PER_ITEM = 25;
export const MAP_LEVELS = 4;
export const MAP_ITEMS = 150;
export const IMPACT_LEVELS = 5;
export const IMPACT_ITEMS = 300;

/** Which end of its links an item is. */
export type End = 'from' | 'to';

export interface GraphSource {
  /** One page of an item's links at one end; `more` is how many were left out. */
  links(key: string, end: End, types: string[] | null, ended: boolean): Promise<{ links: Relationship[]; more: number }>;
  /** The items with these IDs that the person may read (one read each). */
  items(ids: string[]): Promise<Ci[]>;
}

export interface GraphNode {
  key: string;
  id: string;
  /** An item's class, or person, team, project, location. */
  kind: string;
  name: string;
  /** Steps from the item in the middle. */
  level: number;
  /** null: a person, a place, or an item this person may not open. */
  ci: Ci | null;
}

export const isItem = (key: string): boolean => key.startsWith('ci_');
export const farKey = (link: Relationship, key: string): string => (link.fromKey === key ? link.toKey : link.fromKey);
export const statusOf = (node: GraphNode): string => (node.ci ? shownStatus(node.ci) : '');

/** Shown in warning colours: it does not work, or is gone. */
export const isTroubled = (node: GraphNode): boolean => ['in_repair', 'down', 'lost', 'expired', ...FINAL_STATUSES].includes(statusOf(node));

function nodeAt(link: Relationship, key: string, level: number): GraphNode {
  const end = link.fromKey === key ? link.from : link.to;
  return { key, id: end.id, kind: end.kind === 'ci' ? end.class : end.kind, name: end.name, level, ci: null };
}

const rootNode = (ci: Ci): GraphNode => ({ key: `ci_${ci.id}`, id: ci.id, kind: ci.class, name: ci.tag ? `${ci.name} (${ci.tag})` : ci.name, level: 0, ci });

/** Puts what the register knows (status, tickets, place) on new nodes. */
async function fill(source: GraphSource, nodes: GraphNode[]): Promise<void> {
  const wanted = new Map(nodes.filter((node) => isItem(node.key)).map((node) => [node.id, node]));
  if (!wanted.size) return;
  for (const ci of await source.items([...wanted.keys()])) {
    const node = wanted.get(ci.id);
    if (node) node.ci = ci;
  }
}

// ------------------------------------------------------------ the map

/** The part of the graph loaded so far, around one item. */
export class ItemGraph {
  readonly root: GraphNode;
  readonly nodes = new Map<string, GraphNode>();
  readonly links = new Map<string, Relationship>();
  /** Links left out of an item, by its key. */
  readonly more = new Map<string, number>();
  /** Items whose own links were read. */
  readonly opened = new Set<string>();
  /** The map reached MAP_ITEMS. */
  full = false;

  constructor(
    private readonly source: GraphSource,
    root: Ci,
    private readonly ended = false,
  ) {
    this.root = rootNode(root);
    this.nodes.set(this.root.key, this.root);
  }

  /** Reads until everything up to `levels` steps away is there. */
  async grow(levels: number): Promise<void> {
    for (let level = 0; level < Math.min(levels, MAP_LEVELS); level++) {
      await this.open([...this.nodes.values()].filter((node) => node.level === level).map((node) => node.key));
    }
  }

  /** Reads the links of these items. People and places are not followed: an office would bring in everything it holds. */
  async open(keys: string[]): Promise<void> {
    const fresh = keys.map((key) => this.nodes.get(key)).filter((node): node is GraphNode => node !== undefined && isItem(node.key) && !this.opened.has(node.key));
    const pages = await Promise.all(
      fresh.map((node) => {
        // The item's own counters say which side is empty: no query for it.
        const rel = this.ended ? undefined : node.ci?.rel;
        const ends = (['from', 'to'] as const).filter((end) => !rel || (end === 'from' ? rel.up : rel.down) > 0);
        return Promise.all(ends.map((end) => this.source.links(node.key, end, null, this.ended)));
      }),
    );
    const added: GraphNode[] = [];
    fresh.forEach((node, index) => {
      this.opened.add(node.key);
      let left = pages[index].reduce((sum, page) => sum + page.more, 0);
      for (const link of pages[index].flatMap((page) => page.links)) {
        const key = farKey(link, node.key);
        if (!this.nodes.has(key)) {
          if (this.nodes.size >= MAP_ITEMS) {
            this.full = true;
            left++;
            continue;
          }
          const next = nodeAt(link, key, node.level + 1);
          this.nodes.set(key, next);
          added.push(next);
        }
        this.links.set(link.id, link);
      }
      if (left) this.more.set(node.key, left);
    });
    await fill(this.source, added);
  }

  linksOf(key: string): Relationship[] {
    return [...this.links.values()].filter((link) => link.fromKey === key || link.toKey === key);
  }

  /** Whether opening this item would show more than what is there. */
  canOpen(key: string): boolean {
    const node = this.nodes.get(key);
    if (!node || !isItem(key) || this.opened.has(key)) return false;
    return !node.ci || this.ended || node.ci.rel.up + node.ci.rel.down > this.linksOf(key).filter((link) => link.active).length;
  }
}

export interface MapFilter {
  /** One relationship type, or '' for all. */
  type: string;
  /** One kind of item, or '' for all. */
  kind: string;
  people: boolean;
}

/**
 * What the map shows with a filter: the matching nodes, and those on the way
 * to them from the item in the middle (else they would hang in the air).
 */
export function visibleKeys(graph: ItemGraph, filter: MapFilter): Set<string> {
  const parent = new Map<string, string>([[graph.root.key, '']]);
  let frontier = [graph.root.key];
  while (frontier.length) {
    const next: string[] = [];
    for (const key of frontier) {
      for (const link of graph.linksOf(key)) {
        const far = farKey(link, key);
        if (parent.has(far) || (filter.type && link.type !== filter.type)) continue;
        if (!filter.people && graph.nodes.get(far)?.kind === 'person') continue;
        parent.set(far, key);
        next.push(far);
      }
    }
    frontier = next;
  }
  if (!filter.kind) return new Set(parent.keys());
  const shown = new Set([graph.root.key]);
  for (const key of parent.keys()) {
    if (graph.nodes.get(key)?.kind !== filter.kind) continue;
    for (let at = key; at; at = parent.get(at) ?? '') shown.add(at);
  }
  return shown;
}

/** "runs on" or "hosts": the link in words, read from one of its ends. */
export function linkLabel(link: Relationship, key: string, types: RelationshipType[]): Label {
  const type = types.find((item) => item.id === link.type);
  const forward = link.fromKey === key || SYMMETRIC_TYPES.includes(link.type);
  return (forward ? type?.label : type?.reverseLabel) ?? { en: link.type, fr: link.type };
}

export interface TreeRow {
  /** The keys from the middle to this row: the same item can be reached two ways. */
  path: string;
  node: GraphNode;
  depth: number;
  /** The link in words, from the row above; null for the item in the middle. */
  label: Label | null;
  loop: boolean;
  opens: boolean;
  open: boolean;
  more: number;
}

/** The same graph as an indented list, for phones: only the opened branches. */
export function treeRows(graph: ItemGraph, visible: Set<string>, open: ReadonlySet<string>, types: RelationshipType[], typeId = ''): TreeRow[] {
  const rows: TreeRow[] = [];
  const add = (key: string, trail: string[], label: Label | null, loop: boolean) => {
    const node = graph.nodes.get(key);
    if (!node) return;
    const path = [...trail, key].join('/');
    const below = graph.linksOf(key).filter((link) => {
      const far = farKey(link, key);
      return visible.has(far) && !trail.includes(far) && (!typeId || link.type === typeId);
    });
    const isOpen = open.has(path);
    rows.push({ path, node, depth: trail.length, label, loop, opens: below.length > 0 || graph.canOpen(key), open: isOpen, more: isOpen ? (graph.more.get(key) ?? 0) : 0 });
    if (isOpen) for (const link of below) add(farKey(link, key), [...trail, key], linkLabel(link, key, types), link.loop);
  };
  add(graph.root.key, [], null, false);
  return rows;
}

export const NODE_WIDTH = 190;
/** Room for three lines of name and the status (dependency-map.component.ts, #face). */
export const NODE_HEIGHT = 72;
const COLUMN = 290;
const ROW = 86;

export interface MapEdge {
  link: Relationship;
  path: string;
  /** Where its words stand. */
  x: number;
  y: number;
}

export interface MapLayout {
  width: number;
  height: number;
  places: Map<string, { x: number; y: number }>;
  edges: MapEdge[];
}

/**
 * Columns: the item in the middle, what it depends on or uses to the right,
 * what depends on it to the left, and so on outwards. In a column, items
 * stand near the ones they are linked to.
 */
export function layoutMap(graph: ItemGraph, visible: Set<string>, typeId = ''): MapLayout {
  const links = [...graph.links.values()].filter((link) => visible.has(link.fromKey) && visible.has(link.toKey) && (!typeId || link.type === typeId));
  const near = new Map<string, Relationship[]>();
  for (const link of links) for (const key of [link.fromKey, link.toKey]) near.set(key, [...(near.get(key) ?? []), link]);

  const column = new Map<string, number>([[graph.root.key, 0]]);
  const columns = new Map<number, string[]>([[0, [graph.root.key]]]);
  let frontier = [graph.root.key];
  while (frontier.length) {
    const next: string[] = [];
    for (const key of frontier) {
      const at = column.get(key) ?? 0;
      for (const link of near.get(key) ?? []) {
        const far = farKey(link, key);
        if (column.has(far)) continue;
        const side = SYMMETRIC_TYPES.includes(link.type) ? (at < 0 ? -1 : 1) : link.fromKey === key ? 1 : -1;
        column.set(far, at + side);
        columns.set(at + side, [...(columns.get(at + side) ?? []), far]);
        next.push(far);
      }
    }
    frontier = next;
  }

  const order = [...columns.keys()].sort((a, b) => a - b);
  const first = order[0];
  const height = Math.max(...[...columns.values()].map((keys) => keys.length)) * ROW + 24;
  const places = new Map<string, { x: number; y: number }>();
  // From the middle outwards, so each column can follow the one before it.
  for (const index of [...order].sort((a, b) => Math.abs(a) - Math.abs(b))) {
    const keys = columns.get(index) ?? [];
    const pull = new Map(
      keys.map((key) => {
        const ys = (near.get(key) ?? []).map((link) => places.get(farKey(link, key))?.y).filter((y): y is number => y !== undefined);
        return [key, ys.length ? ys.reduce((sum, y) => sum + y, 0) / ys.length : height / 2];
      }),
    );
    keys.sort((a, b) => (pull.get(a) ?? 0) - (pull.get(b) ?? 0));
    const top = (height - keys.length * ROW) / 2 + (ROW - NODE_HEIGHT) / 2;
    keys.forEach((key, row) => places.set(key, { x: (index - first) * COLUMN + 12, y: top + row * ROW }));
  }

  const edges = links.flatMap((link): MapEdge[] => {
    const from = places.get(link.fromKey);
    const to = places.get(link.toKey);
    if (!from || !to) return [];
    const y1 = from.y + NODE_HEIGHT / 2;
    const y2 = to.y + NODE_HEIGHT / 2;
    if (from.x === to.x) {
      const x = from.x + NODE_WIDTH;
      return [{ link, path: `M${x} ${y1} C${x + 50} ${y1} ${x + 50} ${y2} ${x} ${y2}`, x: x + 38, y: (y1 + y2) / 2 }];
    }
    const right = to.x > from.x;
    const x1 = right ? from.x + NODE_WIDTH : from.x;
    const x2 = right ? to.x : to.x + NODE_WIDTH;
    const middle = (x1 + x2) / 2;
    return [{ link, path: `M${x1} ${y1} C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`, x: middle, y: (y1 + y2) / 2 }];
  });
  return { width: (order[order.length - 1] - first) * COLUMN + NODE_WIDTH + 24, height, places, edges };
}

// ------------------------------------------------------------ impact

export interface Impact {
  services: GraphNode[];
  /** Places of what is affected, and places the item serves. */
  locations: string[];
  people: GraphNode[];
  others: GraphNode[];
  /** How many steps the effect goes. */
  levels: number;
  /** Things affected (places not counted). */
  total: number;
  openTickets: number;
  /** Links not followed because of the limits; `capped` also when their number is not known. */
  more: number;
  capped: boolean;
}

/**
 * What stops or suffers when an item is unavailable: breadth first along the
 * links that carry impact, from the cause to what is affected. People, teams,
 * projects and places are listed, not followed. Items out of use, disposed
 * of, lost or finished are left out: nothing is taken away from them.
 */
export async function findImpact(source: GraphSource, root: Ci, types: RelationshipType[]): Promise<Impact> {
  // The affected end: "from" means the cause is the link's far end ("to").
  const ends: [End, string[]][] = [
    ['to', types.filter((type) => type.impact === 'from').map((type) => type.id)],
    ['from', types.filter((type) => type.impact === 'to').map((type) => type.id)],
  ];
  const seen = new Map<string, GraphNode>([[`ci_${root.id}`, rootNode(root)]]);
  const affected: GraphNode[] = [];
  let frontier = [...seen.values()];
  let more = 0;
  let capped = false;
  for (let level = 1; level <= IMPACT_LEVELS + 1 && frontier.length; level++) {
    const causes = frontier.filter((node) => isItem(node.key) && (!node.ci || node.ci.rel.dependents > 0));
    if (level > IMPACT_LEVELS) {
      capped ||= causes.length > 0;
      break;
    }
    const pages = await Promise.all(causes.flatMap((node) => ends.filter(([, ids]) => ids.length).map(async ([end, ids]) => ({ node, ...(await source.links(node.key, end, ids, false)) }))));
    const found: GraphNode[] = [];
    for (const page of pages) {
      more += page.more;
      for (const link of page.links) {
        const key = farKey(link, page.node.key);
        if (seen.has(key)) continue;
        if (seen.size > IMPACT_ITEMS) {
          more++;
          continue;
        }
        const node = nodeAt(link, key, level);
        seen.set(key, node);
        found.push(node);
      }
    }
    await fill(source, found);
    frontier = found.filter((node) => !node.ci || !FINAL_STATUSES.includes(statusOf(node)));
    affected.push(...frontier);
  }

  const ofKind = (test: (node: GraphNode) => boolean) => affected.filter(test).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  const weight = (node: GraphNode) => ['high', 'normal', 'low'].indexOf(node.ci?.importance || 'normal');
  const things = affected.filter((node) => node.kind !== 'location');
  return {
    services: ofKind((node) => node.kind === 'service').sort((a, b) => weight(a) - weight(b)),
    locations: [...new Set([...affected.filter((node) => node.kind === 'location').map((node) => node.name), ...affected.map((node) => node.ci?.storeName ?? '')])].filter(Boolean).sort((a, b) => a.localeCompare(b)),
    people: ofKind((node) => ['person', 'team', 'project'].includes(node.kind)),
    others: ofKind((node) => isItem(node.key) && node.kind !== 'service'),
    levels: Math.max(0, ...affected.map((node) => node.level)),
    total: things.length,
    openTickets: affected.reduce((sum, node) => sum + (node.ci?.tickets.open ?? 0), 0),
    more,
    capped: capped || more > 0,
  };
}

/** The kinds of node on a map, for its filter. */
export const kindsOf = (graph: ItemGraph): string[] => [...new Set([...graph.nodes.values()].filter((node) => node !== graph.root).map((node) => node.kind))];
export type NodeKind = CiClass | 'person' | 'team' | 'project' | 'location';
