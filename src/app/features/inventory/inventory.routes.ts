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
      { path: 'reminders', data, loadComponent: () => import('./care/reminders.component').then((m) => m.RemindersComponent) },
      { path: 'found', data, loadComponent: () => import('./care/found-reports.component').then((m) => m.FoundReportsComponent) },
      { path: 'value', data, loadComponent: () => import('./care/value-report.component').then((m) => m.ValueReportComponent) },
      { path: 'stock', data, loadComponent: () => import('./stock/stock-list.component').then((m) => m.StockListComponent) },
      { path: 'stock/item/:itemId', data, loadComponent: () => import('./stock/stock-item.component').then((m) => m.StockItemComponent) },
      { path: 'stock/move', data, loadComponent: () => import('./stock/stock-move.component').then((m) => m.StockMoveComponent) },
      { path: 'stock/link', data, loadComponent: () => import('./stock/link-products.component').then((m) => m.LinkProductsComponent) },
      { path: 'transfers', data, loadComponent: () => import('./stock/transfers.component').then((m) => m.TransfersComponent) },
      { path: 'counts', data, loadComponent: () => import('./stock/counts.component').then((m) => m.CountsComponent) },
      { path: 'counts/:countId', data, loadComponent: () => import('./stock/count.component').then((m) => m.CountComponent) },
      { path: 'requests', data, loadComponent: () => import('./purchasing/requests.component').then((m) => m.PurchaseRequestsComponent) },
      { path: 'approvals', data, loadComponent: () => import('./approvals/approvals.component').then((m) => m.ApprovalsComponent) },
      { path: 'requests/service', data, loadComponent: () => import('./service-desk/ask-service.component').then((m) => m.AskServiceComponent) },
      { path: 'requests/new', data, loadComponent: () => import('./purchasing/request-form.component').then((m) => m.PurchaseRequestFormComponent) },
      { path: 'requests/:requestId', data, loadComponent: () => import('./purchasing/request.component').then((m) => m.PurchaseRequestComponent) },
      { path: 'requests/:requestId/edit', data, loadComponent: () => import('./purchasing/request-form.component').then((m) => m.PurchaseRequestFormComponent) },
      { path: 'orders', data, loadComponent: () => import('./purchasing/orders.component').then((m) => m.PurchaseOrdersComponent) },
      { path: 'orders/:poId', data, loadComponent: () => import('./purchasing/order.component').then((m) => m.PurchaseOrderComponent) },
      { path: 'orders/:poId/receive', data, loadComponent: () => import('./purchasing/receive.component').then((m) => m.ReceiveOrderComponent) },
      { path: 'suppliers', data, loadComponent: () => import('./purchasing/suppliers.component').then((m) => m.SuppliersComponent) },
      { path: 'suppliers/:supplierId', data, loadComponent: () => import('./purchasing/supplier.component').then((m) => m.SupplierComponent) },
      { path: 'desk', data, loadComponent: () => import('./service-desk/help-desk.component').then((m) => m.HelpDeskComponent) },
      { path: 'desk/problems/:problemId', data, loadComponent: () => import('./service-desk/problem.component').then((m) => m.ProblemComponent) },
      { path: 'desk/changes/:changeId', data, loadComponent: () => import('./service-desk/change.component').then((m) => m.PlannedChangeComponent) },
      { path: '**', redirectTo: '' },
    ],
  },
];
