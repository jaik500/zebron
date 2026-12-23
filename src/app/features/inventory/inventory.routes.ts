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
      { path: 'stock', data, loadComponent: () => import('./stock/stock-list.component').then((m) => m.StockListComponent) },
      { path: 'stock/item/:itemId', data, loadComponent: () => import('./stock/stock-item.component').then((m) => m.StockItemComponent) },
      { path: 'stock/move', data, loadComponent: () => import('./stock/stock-move.component').then((m) => m.StockMoveComponent) },
      { path: 'stock/link', data, loadComponent: () => import('./stock/link-products.component').then((m) => m.LinkProductsComponent) },
      { path: 'transfers', data, loadComponent: () => import('./stock/transfers.component').then((m) => m.TransfersComponent) },
      { path: 'counts', data, loadComponent: () => import('./stock/counts.component').then((m) => m.CountsComponent) },
      { path: 'counts/:countId', data, loadComponent: () => import('./stock/count.component').then((m) => m.CountComponent) },
      { path: '**', redirectTo: '' },
    ],
  },
];
