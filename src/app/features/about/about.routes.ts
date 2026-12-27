import { Routes } from '@angular/router';

const data = { title: 'Partner | About', organizationHeader: true };

/** /partner/org/:organizationId/about (ZEB-PLT-ARC-008). A section not saved: the page asks first. */
export const ABOUT_ROUTES: Routes = [
  { path: '', data, loadComponent: () => import('./about-page.component').then((m) => m.AboutPageComponent) },
  {
    path: 'edit',
    data,
    canDeactivate: [(page: { canLeave?: () => boolean }) => page?.canLeave?.() ?? true],
    loadComponent: () => import('./about-editor.component').then((m) => m.AboutEditorComponent),
  },
];
