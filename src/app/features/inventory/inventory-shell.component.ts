import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, HostListener, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { MatMenuModule } from '@angular/material/menu';

import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
import { BarItem, InventoryBar } from './inventory-bar.service';
import { CURRENCIES, LOCATION_KINDS, LOCATION_LABELS } from './inventory-model';
import { InventoryService } from './inventory.service';
import { FIELD_STYLES } from './inventory-ui';
import { KeyWedge } from './scan/scan-code';

/**
 * Assets & Inventory: the bar with Scan, the tabs a person's role allows,
 * Set up for the first administrator, and reading USB or Bluetooth scanners
 * on every page (design 5 and 8.5).
 */
@Component({
  selector: 'app-inventory-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, MatMenuModule, RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe, PageBarComponent],
  template: `
    <div class="mt-16 min-h-screen bg-gray-50 pb-24">
      <app-page-bar icon="inventory_2" [title]="'Assets and inventory' | t" [text]="'Assets and inventory' | t">
        @if (inventory.state() === 'ready' && inventory.isStaff()) {
          @if (bar.search(); as search) {
            <button type="button" class="zb-bar-action !w-8 justify-center !px-0" (click)="bar.toggleSearch()" [attr.aria-label]="search.label | t" [title]="search.label | t" [attr.aria-expanded]="bar.searchOpen()" data-testid="inventory-search-toggle">
              <mat-icon aria-hidden="true">{{ bar.searchOpen() ? 'close' : 'search' }}</mat-icon>
            </button>
          }
          <a class="zb-bar-action-primary !w-8 justify-center !px-0 sm:!w-auto sm:!px-3" [routerLink]="[base(), 'scan']" [attr.aria-label]="'Scan' | t" data-testid="inventory-scan">
            <mat-icon aria-hidden="true">qr_code_scanner</mat-icon><span class="hidden sm:inline">{{ 'Scan' | t }}</span>
          </a>
          @if (menu().length) {
            <button type="button" class="zb-bar-action !w-8 justify-center !px-0" [class]="bar.items().length ? '' : 'sm:!hidden'" [matMenuTriggerFor]="more" [attr.aria-label]="'More actions' | t" data-testid="inventory-menu"><mat-icon aria-hidden="true">more_vert</mat-icon></button>
            <mat-menu #more="matMenu" xPosition="before">
              @for (item of menu(); track item.label) {
                @if (item.link) {
                  <a mat-menu-item [routerLink]="item.link" [queryParams]="item.query" [class]="item.id === 'tab' ? 'sm:!hidden' : ''"><mat-icon>{{ item.icon }}</mat-icon>{{ item.label | t }}</a>
                } @else {
                  <button mat-menu-item type="button" (click)="item.run?.()" [attr.data-testid]="item.id"><mat-icon>{{ item.icon }}</mat-icon>{{ item.label | t }}</button>
                }
              }
            </mat-menu>
          }
        }
      </app-page-bar>

      @if (bar.searchOpen() && bar.search(); as search) {
        <div class="border-b border-slate-200 bg-white px-2 py-2 sm:px-6 lg:px-8">
          <input #searchField type="search" [ngModel]="search.value()" (ngModelChange)="search.change($event)" [placeholder]="search.label | t" [attr.aria-label]="search.label | t" (keydown.escape)="bar.toggleSearch()"
            class="mx-auto block h-10 w-full max-w-7xl rounded-full border border-slate-300 bg-white px-4 text-sm" data-testid="inventory-search" />
        </div>
      }

      @if (inventory.state() === 'ready' && tabs().length > 1) {
        <nav class="border-b border-slate-200 bg-white" [attr.aria-label]="'Assets and inventory' | t">
          <div class="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 sm:px-6 lg:px-8">
            @for (tab of tabs(); track tab.path) {
              <a
                [routerLink]="tab.path ? [base(), tab.path] : [base()]"
                routerLinkActive="!border-brand !text-brand"
                [routerLinkActiveOptions]="{ exact: !tab.path }"
                ariaCurrentWhenActive="page"
                class="shrink-0 items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-slate-600 hover:text-brand"
                [class]="tab.second ? 'hidden sm:inline-flex' : 'inline-flex'"
              >
                <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px]">{{ tab.icon }}</mat-icon>{{ tab.label | t }}
              </a>
            }
          </div>
        </nav>
      }

      <div class="mx-auto w-full max-w-7xl px-2 py-3 sm:px-6 sm:py-6 lg:px-8">
        @if (inventory.offline()) {
          <p class="m-0 mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">{{ 'You are offline. You can go on with counts opened on this phone; everything else needs a connection.' | t }}</p>
        }
        @switch (inventory.state()) {
          @case ('loading') {
            <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
          }
          @case ('error') {
            <div class="card p-6 text-sm">
              <p class="m-0">{{ 'Assets and inventory could not be opened. Check your connection and try again.' | t }}</p>
              <button type="button" class="btn btn-main mt-3" (click)="reload()">{{ 'Try again' | t }}</button>
            </div>
          }
          @case ('off') {
            <p class="card m-0 p-6 text-sm" data-testid="inventory-off">{{ 'Assets & Inventory is not switched on for this organization, or you have no role in it.' | t }} <span translate="no">(ZINV-ACC-001)</span></p>
          }
          @case ('setup') {
            @if (inventory.isAdmin()) {
              <form class="card mx-auto max-w-xl p-5" (ngSubmit)="setUp()" data-testid="inventory-setup">
                <h2 class="m-0 text-lg font-semibold text-navy">{{ 'Set up Assets & Inventory' | t }}</h2>
                <p class="mt-1 text-sm text-slate-600">{{ 'This adds common item types (laptop, phone, licence, internet line and others). You can change everything later under Rules.' | t }}</p>
                <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label class="field">{{ 'Letters at the start of your tags' | t }}
                    <input name="prefix" [(ngModel)]="prefix" maxlength="4" required autocapitalize="characters" class="uppercase" data-testid="setup-prefix" />
                    <span class="hint">{{ 'For example ZB gives tags such as ZB-LAP-0001.' | t }}</span>
                  </label>
                  <label class="field">{{ 'Currency' | t }}
                    <select name="currency" [(ngModel)]="currency">
                      @for (item of currencies; track item) {
                        <option translate="no" [value]="item">{{ item === 'XAF' ? 'FCFA (XAF)' : item }}</option>
                      }
                    </select>
                  </label>
                  <label class="field">{{ 'First location' | t }}
                    <input name="location" [(ngModel)]="locationName" maxlength="80" [placeholder]="'For example Akwa office' | t" data-testid="setup-location" />
                    <span class="hint">{{ 'Leave it empty if your stores are already in Zebron POS.' | t }}</span>
                  </label>
                  <label class="field">{{ 'Kind of location' | t }}
                    <select name="kind" [(ngModel)]="locationKind">
                      @for (kind of kinds; track kind) {
                        <option [value]="kind">{{ kindLabels[kind] | t }}</option>
                      }
                    </select>
                  </label>
                </div>
                @if (error()) {
                  <p class="error mt-3" role="alert">{{ error() }}</p>
                }
                <button type="submit" class="btn btn-main mt-4" [disabled]="busy()" data-testid="setup-save">{{ (busy() ? 'Saving…' : 'Set up') | t }}</button>
              </form>
            } @else {
              <p class="card m-0 p-6 text-sm">{{ 'Set up Assets & Inventory first: an administrator opens it and chooses Set up.' | t }} <span translate="no">(ZINV-ACC-004)</span></p>
            }
          }
          @case ('ready') {
            <router-outlet />
          }
        }
      </div>
    </div>
  `,
  styles: [FIELD_STYLES],
})
export class InventoryShellComponent {
  protected readonly inventory = inject(InventoryService);
  protected readonly bar = inject(InventoryBar);
  private readonly searchField = viewChild<ElementRef<HTMLInputElement>>('searchField');
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly currencies = CURRENCIES;
  protected readonly kinds = LOCATION_KINDS;
  protected readonly kindLabels = LOCATION_LABELS;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected prefix = '';
  protected currency = 'XAF';
  protected locationName = '';
  protected locationKind = 'office';

  private readonly organizationId = computed(() => this.params()?.get('organizationId') ?? '');
  protected readonly base = computed(() => `/partner/org/${this.organizationId()}/inventory`);

  protected readonly tabs = computed(() => {
    const rank = this.inventory.rank();
    return [
      { path: '', label: 'Assets', icon: 'devices', from: 2, second: false },
      { path: 'stock', label: 'Stock', icon: 'inventory_2', from: 2, second: false },
      { path: 'counts', label: 'Counts', icon: 'fact_check', from: 2, second: false },
      { path: 'mine', label: 'My equipment', icon: 'backpack', from: 1, second: false },
      { path: 'requests', label: 'Requests', icon: 'shopping_cart', from: 1, second: rank > 1 },
      { path: 'reminders', label: 'Reminders', icon: 'notifications_active', from: 3, second: true },
      { path: 'desk', label: 'Help desk', icon: 'support_agent', from: 3, second: true },
      { path: 'orders', label: 'Purchase orders', icon: 'receipt_long', from: 3, second: true },
      { path: 'suppliers', label: 'Suppliers', icon: 'store', from: 3, second: true },
      { path: 'transfers', label: 'Transfers', icon: 'local_shipping', from: 2, second: true },
      { path: 'returns', label: 'Returns', icon: 'assignment_return', from: 3, second: true },
      { path: 'value', label: 'Book value', icon: 'savings', from: 3, second: true },
      { path: 'found', label: 'Found items', icon: 'volunteer_activism', from: 3, second: true },
      { path: 'catalogue', label: 'Catalogue', icon: 'category', from: 3, second: true },
      { path: 'rules', label: 'Rules', icon: 'tune', from: 4, second: true },
    ].filter((tab) => rank >= tab.from);
  });

  /** The page's own entries, then (on phones) the pages that have no tab there. */
  protected readonly menu = computed<BarItem[]>(() => [
    ...this.bar.items(),
    ...this.tabs().filter((tab) => tab.second).map((tab) => ({ label: tab.label, icon: tab.icon, link: [this.base(), tab.path], id: 'tab' })),
  ]);

  private readonly wedge = new KeyWedge();

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => this.searchField()?.nativeElement.focus());
    // Back online: open again with what the server says now.
    const online = () => {
      if (this.inventory.offline() && !this.url().includes('/counts/')) void this.inventory.open(this.organizationId(), true);
    };
    window.addEventListener('online', online);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('online', online));
    effect(() => {
      const id = this.organizationId();
      // Untracked: opening changes the signals it reads, and would start itself again.
      untracked(() => void this.inventory.open(id));
    });
    // Members have their equipment and their requests; a tag they scan shows with the equipment when it is theirs.
    effect(() => {
      const path = this.url().split('?')[0];
      if (this.inventory.state() === 'ready' && !this.inventory.isStaff() && !/\/(mine|requests(\/.+)?)$/.test(path)) {
        void this.router.navigate([this.base(), 'mine'], { queryParamsHandling: 'preserve', replaceUrl: true });
      }
    });
  }

  protected reload(): void {
    void this.inventory.open(this.organizationId(), true);
  }

  protected async setUp(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.inventory.setUp({ tagPrefix: this.prefix, currency: this.currency, locationName: this.locationName, locationKind: this.locationKind });
      await this.inventory.open(this.organizationId(), true);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** A USB or Bluetooth scanner types the code and presses Enter. */
  @HostListener('document:keydown', ['$event'])
  protected onKey(event: KeyboardEvent): void {
    if (this.inventory.state() !== 'ready' || !this.inventory.isStaff() || this.dialog.openDialogs.length || event.ctrlKey || event.altKey || event.metaKey) return;
    const target = event.target as HTMLElement | null;
    const typing = target?.closest?.('input, textarea, select, [contenteditable="true"]');
    // In a form field the scanner fills that field; the code field of the Scan page is read here.
    if (typing && !typing.hasAttribute('data-scan')) return;
    const code = this.wedge.push({ key: event.key, code: event.code, shift: event.shiftKey, at: event.timeStamp });
    if (!code) return;
    event.preventDefault();
    this.inventory.scanned.set({ code, at: Date.now() });
    // These pages use the scan themselves.
    if (!/\/(scan|stock\/move|counts\/[^/]+)$/.test(this.url().split('?')[0])) void this.router.navigate([this.base(), 'scan']);
  }
}
