/**
 * The designs of an organization's home page (/partner/org/<id>/dashboard).
 * Owners and administrators choose one in Administration > Appearance; it is
 * kept as `homeDesign` on organizations/{id}/settings/branding, which the page
 * reads anyway. Every design shows the same information and buttons
 * (partner-admin.component.ts); only the arrangement differs.
 *
 * firestore.rules (validBranding) lists the same keys.
 */
export const HOME_DESIGNS = [
  { key: 'cards', label: 'Cards', description: 'Big cards, easy to recognize.' },
  { key: 'list', label: 'List', description: 'One line per application.' },
  { key: 'icons', label: 'App icons', description: 'Like the home screen of a phone.' },
  { key: 'side', label: 'Side menu', description: 'Quick links on the left on a computer.' },
  { key: 'banner', label: 'Welcome banner', description: 'Your logo and color first.' },
  { key: 'top', label: 'Top menu', description: 'Categories in a bar at the top, each with its own menu.' },
] as const;

export type HomeDesignKey = (typeof HOME_DESIGNS)[number]['key'];

/** What an organization has until it chooses. */
export const DEFAULT_HOME_DESIGN: HomeDesignKey = 'cards';

export function isHomeDesign(key: unknown): key is HomeDesignKey {
  return HOME_DESIGNS.some((design) => design.key === key);
}

/** The design saved under this key; Cards for anything unknown. */
export function homeDesign(key: unknown): (typeof HOME_DESIGNS)[number] {
  return HOME_DESIGNS.find((design) => design.key === key) ?? HOME_DESIGNS[0];
}
