import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PartnerAccessService } from '../../core/services/partner-access.service';
import { shopOrdersOpen } from '../shop-orders/shop-open';
import { posAddress } from './pos-address';

/**
 * Zebron POS inside Zebron (/partner/org/:organizationId/pos).
 *
 * The till itself is its own website (POS_URL), signed in with the same
 * Zebron account; its data is in the Firestore database "pos". This page
 * says who can use it and opens it for this organization.
 */
@Component({
  selector: 'zb-pos-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <main class="mt-16 min-h-screen bg-slate-50 pb-24">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex max-w-4xl items-center gap-3 px-3 sm:px-6 min-h-8 py-1">
          <a
            [routerLink]="['/partner/org', organizationId, 'dashboard']"
            class="zb-back-nav hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15 hover:text-white sm:inline-flex"
            [attr.aria-label]="'Back to the dashboard' | t"
          >
            <mat-icon>arrow_back</mat-icon>
          </a>
          <mat-icon class="!h-8 !w-8 !text-[32px]">point_of_sale</mat-icon>
          <div class="min-w-0">
            <h1 class="sr-only">Zebron POS</h1>
            <p class="truncate text-[13px] font-medium text-white">{{ 'The till, receipts, products and stock for your shop.' | t }}</p>
          </div>
        </div>
      </header>

      <div class="mx-auto grid max-w-4xl gap-4 px-3 py-6 sm:px-6">
        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 class="text-lg font-semibold text-slate-900">{{ 'Open the till' | t }}</h2>
          <p class="mt-1 text-sm text-slate-600">
            {{ 'Zebron POS opens in its own window. Sign in there with your Zebron account (the same email and password). It keeps working without internet and sends the sales when the connection is back.' | t }}
          </p>
          @if (openUrl(); as url) {
            <div class="mt-4 flex flex-wrap items-center gap-3">
              <a mat-flat-button color="primary" [href]="url" target="_blank" rel="noopener">
                <mat-icon>open_in_new</mat-icon>
                {{ 'Open Zebron POS' | t }}
              </a>
              <span class="text-xs text-slate-500">{{ address() }}</span>
            </div>
            <p class="mt-3 text-xs text-slate-500">
              {{ 'On a till computer or tablet, open it once and choose "Install" in the browser so it starts like an app.' | t }}
            </p>
          } @else {
            <div class="mt-4 flex flex-wrap items-center gap-3">
              <button mat-flat-button color="primary" type="button" disabled>
                <mat-icon>schedule</mat-icon>
                {{ 'Open Zebron POS' | t }}
              </button>
            </div>
            <p class="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {{ 'The Zebron POS app is not available yet: it is being connected to Zebron. The roles below already apply, so you can add your cashiers and managers now.' | t }}
            </p>
          }
        </section>

        @if (onlineOrders && access.isManagerOrAbove()) {
          <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 class="text-lg font-semibold text-slate-900">{{ 'Online orders' | t }}</h2>
            <p class="mt-1 text-sm text-slate-600">{{ 'Customers choose your products on their phone, and you deliver or they pick up. You are paid directly.' | t }}</p>
            <a mat-stroked-button class="mt-3" [routerLink]="['/partner/org', organizationId, 'shop-orders']" data-testid="online-orders">
              <mat-icon>shopping_basket</mat-icon>
              {{ 'Online orders' | t }}
            </a>
          </section>
        }

        <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 class="text-lg font-semibold text-slate-900">{{ 'Who can use it' | t }}</h2>
          <p class="mt-1 text-sm text-slate-600">{{ 'The POS uses your organization’s roles. Add people, set their roles and switch on “Can use the till” for your cashiers in Settings.' | t }}</p>
          <table class="mt-3 w-full text-left text-sm">
            <thead class="text-xs uppercase text-slate-500">
              <tr><th class="py-1 pr-3">{{ 'Role in Zebron' | t }}</th><th class="py-1">{{ 'In the POS' | t }}</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-slate-700">
              <tr><td class="py-2 pr-3">{{ 'Staff with “Can use the till”' | t }}</td><td class="py-2">{{ 'Cashier: sells, prints receipts, sees their own sales' | t }}</td></tr>
              <tr><td class="py-2 pr-3">{{ 'Manager, administrator, owner' | t }}</td><td class="py-2">{{ 'Manager: also stores, products, prices, stock, the journal and Mobile Money checks' | t }}</td></tr>
              <tr><td class="py-2 pr-3">{{ 'Other staff, members' | t }}</td><td class="py-2">{{ 'No access' | t }}</td></tr>
            </tbody>
          </table>
          <p class="mt-3 text-sm text-slate-600">
            {{ 'A till sells only on the device a manager approved for it. The manager does this once, on the device, in Zebron POS.' | t }}
          </p>
          <p class="mt-3 text-sm text-slate-600">
            {{ 'Your role here:' | t }} <strong>{{ roleLabel() | t }}</strong>
          </p>
          @if (access.isManagerOrAbove()) {
            <a mat-stroked-button class="mt-3" [routerLink]="['/partner/org', organizationId, 'settings']">
              <mat-icon>group</mat-icon>
              {{ 'Members and roles' | t }}
            </a>
          }
        </section>
      </div>
    </main>
  `,
})
export class PosHomeComponent {
  protected readonly access = inject(PartnerAccessService);
  private readonly route = inject(ActivatedRoute);

  protected readonly organizationId = this.route.snapshot.paramMap.get('organizationId') ?? '';

  protected readonly onlineOrders = shopOrdersOpen();
  protected readonly openUrl = computed(() => posAddress(this.organizationId));
  protected readonly address = computed(() => {
    const url = this.openUrl();
    return url ? new URL(url).host : '';
  });

  protected readonly roleLabel = computed(() => {
    if (this.access.isManagerOrAbove()) return 'Manager';
    if (this.access.canUseTill()) return 'Cashier';
    return 'No access';
  });
}
