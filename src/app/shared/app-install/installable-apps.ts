/**
 * Installable organization apps: an organization's own app (its name, color and
 * icon) that opens straight on one Zebron application, installed from the
 * browser as a desktop or phone shortcut.
 *
 * Plain TypeScript with no Angular or Firebase imports: the website server
 * (src/server.ts) uses it to write each app's manifest, and the browser code
 * (app-install.service.ts) uses it to point the page at that manifest.
 *
 * To add another installable application (Learning, Test Center, the whole
 * Organization Workspace), add an entry to INSTALLABLE_APPS and call
 * AppInstallService.use() on that application's main page.
 */
export interface InstallableAppDefinition {
  /** Part of the manifest address and the app's identity: /apps/{organizationId}/{key}/manifest.webmanifest */
  key: string;
  /** Added after the organization's name: "Acme Partner Dashboard". */
  label: string;
  /** The page the app opens on (':organizationId' is replaced). */
  startPath: string;
  /** Pages that stay inside the app window; anything else opens with the browser's address bar. */
  scopePath: string;
}

export const INSTALLABLE_APPS: readonly InstallableAppDefinition[] = [
  {
    key: 'partner',
    label: 'Partner Dashboard',
    startPath: '/partner/org/:organizationId/dashboard',
    scopePath: '/partner/org/:organizationId/',
  },
];

export function installableApp(key: string): InstallableAppDefinition | null {
  return INSTALLABLE_APPS.find((app) => app.key === key) ?? null;
}

/** Firestore ids: letters, digits, _ and -. Anything else is refused before a read. */
export function isSafeOrganizationId(value: string): boolean {
  return /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

export function appPath(path: string, organizationId: string): string {
  return path.replace(':organizationId', encodeURIComponent(organizationId));
}

/** Where the browser fetches the app's manifest. */
export function appManifestUrl(organizationId: string, key: string): string {
  return `/apps/${encodeURIComponent(organizationId)}/${encodeURIComponent(key)}/manifest.webmanifest`;
}

/**
 * The title bar / status bar color for each accent the organization can choose
 * (Settings → Appearance). Keep in step with ACCENT_PRESETS in
 * features/partner/branding/organization-branding.ts (the `base` colors).
 */
const ACCENT_THEME_COLORS: Record<string, string> = {
  teal: '#007979',
  blue: '#1d4ed8',
  cyan: '#0e7490',
  purple: '#7e22ce',
  rose: '#be123c',
  orange: '#c2410c',
  green: '#15803d',
  brown: '#8b4513',
  // Older names (see RENAMED_ACCENTS in organization-branding.ts).
  indigo: '#0e7490',
  slate: '#8b4513',
};

export function accentThemeColor(accent: string | null | undefined): string {
  return (accent && ACCENT_THEME_COLORS[accent]) || ACCENT_THEME_COLORS['teal'];
}

/** Zebron's own icons, used until the organization uploads a logo. */
export const ZEBRON_APP_ICONS = [
  { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
  { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];

/** Short name under the icon: the organization's name, cut to fit. */
export function shortAppName(name: string): string {
  const clean = name.trim();
  return clean.length <= 15 ? clean : clean.slice(0, 14).trimEnd() + '…';
}

export interface AppManifestInput {
  organizationId: string;
  organizationName: string;
  accent: string | null | undefined;
  /** A square PNG made from the logo (512 × 512), or null for Zebron's icons. */
  appIconUrl: string | null | undefined;
}

/** The manifest the browser installs. */
export function buildAppManifest(app: InstallableAppDefinition, input: AppManifestInput): Record<string, unknown> {
  const name = `${input.organizationName.trim()} ${app.label}`;
  const icons = input.appIconUrl
    ? [
        { src: input.appIconUrl, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: input.appIconUrl, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ]
    : ZEBRON_APP_ICONS;
  return {
    // A different id per organization and application, so several can be installed side by side.
    id: `/apps/${input.organizationId}/${app.key}`,
    name,
    short_name: shortAppName(input.organizationName),
    description: `${name}, on Zebron.`,
    lang: 'en',
    dir: 'ltr',
    start_url: `${appPath(app.startPath, input.organizationId)}?source=app`,
    scope: appPath(app.scopePath, input.organizationId),
    display: 'standalone',
    orientation: 'any',
    theme_color: accentThemeColor(input.accent),
    background_color: '#ffffff',
    categories: ['education', 'productivity', 'business'],
    icons,
  };
}
