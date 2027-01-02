/** The demo space (ZEB-PLT-ARC-011): the demo of org_x is demo_org_x. No Firebase code here: small files use it. */
export const DEMO_PREFIX = 'demo_';

export const isDemoOrganization = (id: string | null | undefined): boolean => !!id?.startsWith(DEMO_PREFIX);

/** The same list, with the demos after the real organizations. */
export const demosLast = <T>(items: readonly T[], organizationIdOf: (item: T) => string | null | undefined): T[] =>
  [...items.filter((item) => !isDemoOrganization(organizationIdOf(item))), ...items.filter((item) => isDemoOrganization(organizationIdOf(item)))];

/** Whether the open page belongs to a demo: papers and files made there say DEMO. */
export const isDemoPage = (): boolean => typeof location !== 'undefined' && !!location.pathname?.includes(`/org/${DEMO_PREFIX}`);
