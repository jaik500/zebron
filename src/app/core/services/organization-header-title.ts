/**
 * The global header title on organization pages (/partner/org/:organizationId/...):
 * always the organization's name, on its own or with the application's name
 * after it ("Douala Supermarket Learning"). Used by PageTitleService.
 */

const ORGANIZATION_PAGES = 'partner/org/:organizationId';

/** Whether a route path from app.routes.ts is a page of an organization. */
export function isOrganizationPagePath(path: string | undefined): boolean {
  return path === ORGANIZATION_PAGES || !!path?.startsWith(`${ORGANIZATION_PAGES}/`);
}

/**
 * `pageTitle` is what the page asked for with setTitle(), if anything. It is
 * kept only when it starts with the organization's name; otherwise the name
 * is shown. Until the name is known: the page's own title, or `fallback`.
 */
export function organizationHeaderTitle(
  organizationName: string | null | undefined,
  pageTitle: string | null,
  fallback: string,
): string {
  const name = organizationName?.trim();
  const title = pageTitle?.trim();

  if (!name) {
    return title || fallback;
  }
  return title?.startsWith(`${name} `) ? title : name;
}
