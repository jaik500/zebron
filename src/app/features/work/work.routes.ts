import { Routes } from '@angular/router';

const data = { title: 'Partner | My work', organizationHeader: true };

/** /partner/org/:organizationId/work (ZEB-PLT-ARC-009). workAction decides who sees My team. */
export const WORK_ROUTES: Routes = [
  {
    path: '',
    data,
    loadComponent: () => import('./work-shell.component').then((m) => m.WorkShellComponent),
    children: [
      { path: '', data, loadComponent: () => import('./today.component').then((m) => m.WorkTodayComponent) },
      { path: 'team', data, loadComponent: () => import('./team.component').then((m) => m.WorkTeamComponent) },
      { path: 'me', data, loadComponent: () => import('./my-profile.component').then((m) => m.WorkProfileComponent) },
    ],
  },
];
