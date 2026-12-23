import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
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
  imports: [FormsModule, MatIconModule, RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe, PageBarComponent],
  template: `
    <div class="mt-16 min-h-screen bg-gray-50 pb-24">
      <app-page-bar icon="inventory_2" [title]="'Assets and inventory' | t" [text]="'Assets and inventory' | t">
        @if (inventory.state() === 'ready' && inventory.isStaff()) {
          <a class="zb-bar-action-primary" [routerLink]="[base(), 'scan']" data-testid="inventory-scan">
            <mat-icon aria-hidden="true">qr_code_scanner</mat-icon><span>{{ 'Scan' | t }}</span>
          </a>
        }
      </app-page-bar>

      @if (inventory.state() === 'ready' && tabs().length > 1) {
        <nav class="border-b border-slate-200 bg-white" [attr.aria-label]="'Assets and inventory' | t">
          <div class="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 sm:px-6 lg:px-8">
            @for (tab of tabs(); track tab.path) {
              <a
                [routerLink]="tab.path ? [base(), tab.path] : [base()]"
                routerLinkActive="!border-brand !text-brand"
                [routerLinkActiveOptions]="{ exact: true }"
                ariaCurrentWhenActive="page"
                class="inline-flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-slate-600 hover:text-brand"
              >
                <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px]">{{ tab.icon }}</mat-icon>{{ tab.label | t }}
              </a>
            }
          </div>
        </nav>
      }

      <div class="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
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
      { path: '', label: 'Assets', icon: 'devices', from: 2 },
      { path: 'mine', label: 'My equipment', icon: 'backpack', from: 1 },
      { path: 'returns', label: 'Returns', icon: 'assignment_return', from: 3 },
      { path: 'catalogue', label: 'Catalogue', icon: 'category', from: 3 },
      { path: 'rules', label: 'Rules', icon: 'tune', from: 4 },
    ].filter((tab) => rank >= tab.from);
  });

  private readonly wedge = new KeyWedge();

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      const id = this.organizationId();
      // Untracked: opening changes the signals it reads, and would start itself again.
      untracked(() => void this.inventory.open(id));
    });
    // Members have one page; a tag they scan shows there when it is theirs.
    effect(() => {
      const path = this.url().split('?')[0];
      if (this.inventory.state() === 'ready' && !this.inventory.isStaff() && !path.endsWith('/mine')) {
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
    if (!this.url().split('?')[0].endsWith('/scan')) void this.router.navigate([this.base(), 'scan']);
  }
}
