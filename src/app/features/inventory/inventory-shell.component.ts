import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, HostListener, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { MatMenuModule } from '@angular/material/menu';

import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
import { DemoOfferComponent } from '../partner/demo/demo-offer.component';
import { ApprovalsService } from './approvals/approvals.service';
import { BarItem, InventoryBar } from './inventory-bar.service';
import { CURRENCIES, LOCATION_KINDS, LOCATION_LABELS } from './inventory-model';
import { MenuGroup, MenuPage, RULES_PAGE, entryOf, groupsFor, openPage, readLast } from './inventory-menu';
import { InventoryService } from './inventory.service';
import { FIELD_STYLES } from './inventory-ui';
import { KeyWedge } from './scan/scan-code';

const LAST_PAGES = 'zb-inventory-pages';

/**
 * Assets & Inventory: the bar with Scan, the menu a person's role allows (inventory-menu.ts),
 * Set up for the first administrator, and reading USB or Bluetooth scanners
 * on every page (design 5 and 8.5).
 */
@Component({
  selector: 'app-inventory-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DemoOfferComponent, FormsModule, MatIconModule, MatMenuModule, NgTemplateOutlet, RouterLink, RouterOutlet, TranslatePipe, PageBarComponent],
  template: `
    <div class="mt-16 min-h-screen bg-gray-50 pb-24" [style.--inventory-head]="headHeight() + 'px'">
      <!-- Stays under the Zebron header while the page scrolls. Phones: without the page list, to leave room. -->
      <div #head class="sticky top-[calc(3.5rem+var(--zb-demo-band,0px))] z-30" data-testid="inventory-head">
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
          @if (inventory.rank() >= rules.from) {
            <a class="zb-bar-action !hidden !w-8 justify-center !px-0 sm:!inline-flex" [routerLink]="[base(), rules.path]" [attr.aria-label]="rules.label | t" [title]="rules.label | t" [attr.aria-current]="open().path === rules.path ? 'page' : null" data-testid="inventory-rules">
              <mat-icon aria-hidden="true">{{ rules.icon }}</mat-icon>
            </a>
          }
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

      @if (inventory.state() === 'ready' && groups().length) {
        <nav class="border-b border-slate-200 bg-white" [attr.aria-label]="'Assets and inventory' | t">
          <div class="mx-auto flex max-w-7xl gap-1 px-2 sm:px-6 lg:px-8">
            @for (tab of tabs(); track tab.id) {
              <a [routerLink]="tab.path ? [base(), tab.path] : [base()]" [attr.aria-current]="tab.current ? 'true' : null" [attr.data-testid]="'menu-' + tab.id"
                class="inline-flex min-w-0 items-center justify-center gap-1.5 border-b-2 px-1 py-2.5 text-sm font-semibold hover:text-brand max-sm:flex-auto sm:px-4"
                [class]="tab.current ? 'border-brand text-brand' : 'border-transparent text-slate-600'">
                <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] shrink-0 !text-[18px] max-sm:!hidden">{{ tab.icon }}</mat-icon>
                <span class="truncate sm:hidden">{{ tab.short | t }}</span><span class="hidden sm:inline">{{ tab.label | t }}</span>
                @if (tab.id === 'requests' && approvals.badge(); as waiting) { <span class="rounded-full bg-amber-100 px-1.5 text-xs font-semibold text-amber-900" [title]="'{count} waiting for your approval' | t: { count: waiting }" data-testid="group-badge">{{ waiting }}</span> }
              </a>
            }
          </div>
        </nav>
        <div class="max-sm:hidden"><ng-container [ngTemplateOutlet]="pageList" /></div>
      }
      </div>
      <div class="sm:hidden"><ng-container [ngTemplateOutlet]="pageList" /></div>

      <ng-template #pageList>
        @if (inventory.state() === 'ready' && pages(); as group) {
          <nav class="border-b border-slate-200 bg-white" [attr.aria-label]="group.label | t">
            <div class="mx-auto flex max-w-7xl flex-wrap gap-1 px-2 py-1.5 sm:px-6 lg:px-8">
              @for (page of group.pages; track page.path) {
                <a [routerLink]="page.path ? [base(), page.path] : [base()]" [attr.aria-current]="open().path === page.path ? 'page' : null" [attr.data-testid]="'page-' + (page.path || 'register')"
                  class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium hover:text-brand"
                  [class]="open().path === page.path ? 'bg-brand-soft text-brand' : 'text-slate-600'">
                  <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] max-sm:!hidden">{{ page.icon }}</mat-icon>{{ page.label | t }}
                  @if (page.path === 'approvals' && approvals.badge(); as waiting) { <span class="rounded-full bg-amber-100 px-1.5 text-xs font-semibold text-amber-900" data-testid="approvals-badge">{{ waiting }}</span> }
                </a>
              }
            </div>
          </nav>
        }
      </ng-template>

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
              <app-demo-offer [organizationId]="organizationId()" />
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
  protected readonly approvals = inject(ApprovalsService);
  private readonly head = viewChild.required<ElementRef<HTMLElement>>('head');
  /** For what sticks below the bar (the selection line of the register). */
  protected readonly headHeight = signal(0);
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

  protected readonly organizationId = computed(() => this.params()?.get('organizationId') ?? '');
  protected readonly base = computed(() => `/partner/org/${this.organizationId()}/inventory`);

  protected readonly rules: MenuPage = RULES_PAGE;
  protected readonly groups = computed(() => groupsFor(this.inventory.rank()));
  protected readonly open = computed(() => openPage(this.url(), this.base()));
  /** The page used last in each group, kept in this browser. */
  private readonly last = signal(readLast(null));

  /** The top row: the groups; a member's few pages stand there themselves. */
  protected readonly tabs = computed(() => {
    const open = this.open();
    if (!this.inventory.isStaff()) {
      return this.groups().flatMap((group) => group.pages.map((page) => ({ id: page.path, path: page.path, label: page.label, short: page.label, icon: page.icon, current: open.path === page.path })));
    }
    return this.groups().map((group) => ({ id: group.key as string, path: entryOf(group, this.last()), label: group.label, short: group.short, icon: group.icon, current: open.group === group.key }));
  });

  /** The second row: the pages of the open group, when there is a choice. */
  protected readonly pages = computed<MenuGroup | null>(() => {
    if (!this.inventory.isStaff()) return null;
    const group = this.groups().find((entry) => entry.key === this.open().group);
    return group && group.pages.length > 1 ? group : null;
  });

  /** The page's own entries, then (on phones) Rules, which has a gear on larger screens. */
  protected readonly menu = computed<BarItem[]>(() => [
    ...this.bar.items(),
    ...(this.inventory.rank() >= RULES_PAGE.from ? [{ label: RULES_PAGE.label, icon: RULES_PAGE.icon, link: [this.base(), RULES_PAGE.path], id: 'tab' }] : []),
  ]);

  private readonly wedge = new KeyWedge();

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => this.searchField()?.nativeElement.focus());
    effect((onCleanup) => {
      const head = this.head().nativeElement;
      const observer = new ResizeObserver(() => this.headHeight.set(head.offsetHeight));
      observer.observe(head);
      onCleanup(() => observer.disconnect());
    });
    try {
      this.last.set(readLast(localStorage.getItem(LAST_PAGES)));
    } catch {
      // No storage: each group opens on its first page.
    }
    effect(() => {
      const { group, path } = this.open();
      if (!group || this.inventory.state() !== 'ready') return;
      const last = { ...untracked(this.last), [group]: path };
      this.last.set(last);
      try {
        localStorage.setItem(LAST_PAGES, JSON.stringify(last));
      } catch {
        // As above.
      }
    });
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
