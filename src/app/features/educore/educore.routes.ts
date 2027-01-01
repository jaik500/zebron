import { Routes } from '@angular/router';

const data = { applicationId: 'educore', title: 'Partner | School', organizationHeader: true };

/** /partner/org/:organizationId/educore (ZEB-EDU-ARC-001 section 6). */
/** Marks typed but not saved: the page asks first. */
const canDeactivate = [(page: { canLeave?: () => boolean }) => page?.canLeave?.() ?? true];

export const EDUCORE_ROUTES: Routes = [
  {
    path: '',
    data,
    loadComponent: () => import('./educore-shell.component').then((m) => m.EducoreShellComponent),
    children: [
      { path: '', pathMatch: 'full', data, loadComponent: () => import('./home/home.component').then((m) => m.EducoreHomeComponent) },
      { path: 'arrange', data, canDeactivate, loadComponent: () => import('./home/arrange-home.component').then((m) => m.ArrangeHomeComponent) },
      { path: 'pupils', data, loadComponent: () => import('./pages/pupils.component').then((m) => m.PupilsComponent) },
      { path: 'pupil/:pupilId', data, loadComponent: () => import('./pages/pupil.component').then((m) => m.PupilComponent) },
      { path: 'import', data, loadComponent: () => import('./pages/pupil-import.component').then((m) => m.PupilImportComponent) },
      { path: 'classes', data, loadComponent: () => import('./pages/classes.component').then((m) => m.ClassesComponent) },
      { path: 'classes/:classId', data, loadComponent: () => import('./pages/class.component').then((m) => m.ClassComponent) },
      { path: 'marks', data, canDeactivate, loadComponent: () => import('./marks/marks.component').then((m) => m.MarksComponent) },
      { path: 'marks/results', data, loadComponent: () => import('./marks/results.component').then((m) => m.ResultsComponent) },
      { path: 'marks/cards', data, canDeactivate, loadComponent: () => import('./marks/cards.component').then((m) => m.CardsComponent) },
      { path: 'marks/cards/print', data, loadComponent: () => import('./marks/cards-print.component').then((m) => m.CardsPrintComponent) },
      { path: 'fees', data, loadComponent: () => import('./fees/fees.component').then((m) => m.FeesComponent) },
      { path: 'fees/day', data, loadComponent: () => import('./fees/fees-day.component').then((m) => m.FeesDayComponent) },
      { path: 'fees/lists', data, loadComponent: () => import('./fees/fee-lists.component').then((m) => m.FeeListsComponent) },
      { path: 'fees/pupil/:pupilId', data, loadComponent: () => import('./fees/pupil-fees.component').then((m) => m.PupilFeesComponent) },
      { path: 'fees/receipt/:paymentId', data, loadComponent: () => import('./fees/receipt.component').then((m) => m.ReceiptComponent) },
      { path: 'life', data, loadComponent: () => import('./life/life.component').then((m) => m.SchoolLifeComponent) },
      { path: 'life/:section', data, loadComponent: () => import('./life/life.component').then((m) => m.SchoolLifeComponent) },
      { path: 'families', data, loadComponent: () => import('./portal/waiting-links.component').then((m) => m.WaitingLinksComponent) },
      { path: 'portal', data, loadComponent: () => import('./portal/portal-preview.component').then((m) => m.PortalPreviewComponent) },
      { path: 'settings', data, loadComponent: () => import('./settings/settings.component').then((m) => m.EducoreSettingsComponent) },
      { path: 'settings/:section', data, loadComponent: () => import('./settings/settings.component').then((m) => m.EducoreSettingsComponent) },
      { path: '**', redirectTo: '' },
    ],
  },
];
