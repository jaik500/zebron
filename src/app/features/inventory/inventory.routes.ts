import { Routes } from '@angular/router';

const data = { applicationId: 'assets-inventory', title: 'Partner | Assets and inventory', organizationHeader: true };

/** /partner/org/:organizationId/inventory (ZEB-INV-ARC-001, section 5). Each page loads when it is opened. */
export const INVENTORY_ROUTES: Routes = [
  {
    path: '',
    data,
    loadComponent: () => import('./inventory-shell.component').then((m) => m.InventoryShellComponent),
    children: [
      { path: '', pathMatch: 'full', data, loadComponent: () => import('./pages/asset-list.component').then((m) => m.AssetListComponent) },
      { path: 'item/:ciId', data, loadComponent: () => import('./pages/item-record.component').then((m) => m.ItemRecordComponent) },
      { path: 'scan', data, loadComponent: () => import('./scan/scan-page.component').then((m) => m.ScanPageComponent) },
      { path: 'mine', data, loadComponent: () => import('./pages/my-equipment.component').then((m) => m.MyEquipmentComponent) },
      { path: 'returns', data, loadComponent: () => import('./pages/returns.component').then((m) => m.ReturnsComponent) },
      { path: 'catalogue', data, loadComponent: () => import('./pages/catalogue.component').then((m) => m.CatalogueComponent) },
      { path: 'import', data, loadComponent: () => import('./pages/import.component').then((m) => m.ImportComponent) },
      { path: 'rules', data, loadComponent: () => import('./pages/rules.component').then((m) => m.RulesComponent) },
      { path: '**', redirectTo: '' },
    ],
  },
];
