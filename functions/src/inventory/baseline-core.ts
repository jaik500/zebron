/** Comparing two saved pictures of what an item is linked to (ZEB-INV-ARC-001 section 7.5), without Firebase. */
export const MAX_BASELINE_ITEMS = 300;
export const MAX_BASELINE_LINKS = 600;

export interface BaselineNode { key: string; name: string; class: string; status: string }
export interface BaselineLink { from: string; type: string; to: string }
export interface Graph { nodes: BaselineNode[]; links: BaselineLink[] }

/** A link in words needs its names, also when an end is gone. */
export interface NamedLink extends BaselineLink { fromName: string; toName: string }

export interface Comparison {
  added: BaselineNode[];
  removed: BaselineNode[];
  /** Same item, another status. */
  changed: { key: string; name: string; class: string; before: string; after: string }[];
  linksAdded: NamedLink[];
  linksRemoved: NamedLink[];
}

/**
 * What is new, gone or different.
 *
 * @param {Graph} before The first picture.
 * @param {Graph} after The later one.
 * @return {Comparison} The differences.
 */
export function compareBaselines(before: Graph, after: Graph): Comparison {
  const old = new Map(before.nodes.map((node) => [node.key, node]));
  const now = new Map(after.nodes.map((node) => [node.key, node]));
  const idOf = (link: BaselineLink) => `${link.from}~${link.type}~${link.to}`;
  const oldLinks = new Set(before.links.map(idOf));
  const nowLinks = new Set(after.links.map(idOf));
  const name = (key: string) => (now.get(key) ?? old.get(key))?.name ?? "";
  const named = (link: BaselineLink): NamedLink =>
    ({from: link.from, type: link.type, to: link.to, fromName: name(link.from), toName: name(link.to)});
  return {
    added: after.nodes.filter((node) => !old.has(node.key)),
    removed: before.nodes.filter((node) => !now.has(node.key)),
    changed: after.nodes.flatMap((node) => {
      const was = old.get(node.key);
      return was && was.status !== node.status ? [{key: node.key, name: node.name, class: node.class, before: was.status, after: node.status}] : [];
    }),
    linksAdded: after.links.filter((link) => !oldLinks.has(idOf(link))).map(named),
    linksRemoved: before.links.filter((link) => !nowLinks.has(idOf(link))).map(named),
  };
}
