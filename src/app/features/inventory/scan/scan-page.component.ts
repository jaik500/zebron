import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import type { ItemAction } from '../dialogs/move-dialog.component';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { FINAL_STATUSES, MOVE_ICONS, MOVE_LABELS, STATUS_CLASSES, STATUS_LABELS, movesFor, shownStatus } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, Lookup } from '../inventory.service';
import { MOVE_STOCK_ICONS, MOVE_TITLES } from '../stock/stock-model';
import { CameraViewComponent } from './camera-view.component';

/** Scan (design 5.8): camera, USB or Bluetooth scanner, or a typed code; then the item with its quick actions. */
@Component({
  selector: 'app-scan-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, CameraViewComponent],
  template: `
    <div class="mx-auto grid max-w-xl grid-cols-1 gap-3">
      @if (camera()) {
        <app-camera-view (scanned)="read($event)" />
        <button type="button" class="btn" (click)="camera.set(false)"><mat-icon>videocam_off</mat-icon>{{ 'Close the camera' | t }}</button>
      } @else {
        <button type="button" class="btn btn-main !min-h-14 !text-base" (click)="openCamera()" data-testid="scan-camera"><mat-icon>photo_camera</mat-icon>{{ 'Scan with the camera' | t }}</button>
      }

      <form class="card flex items-end gap-2 p-4" (ngSubmit)="read(typed)">
        <label class="field flex-1">{{ 'Or use a scanner, or type the tag' | t }}
          <input name="code" [(ngModel)]="typed" data-scan autocomplete="off" autocapitalize="characters" spellcheck="false" translate="no" [placeholder]="example" data-testid="scan-code" />
        </label>
        <button type="submit" class="btn" [disabled]="busy()" data-testid="scan-find">{{ 'Find' | t }}</button>
      </form>

      <div aria-live="polite">
        @if (busy()) {
          <div class="h-28 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
        } @else if (error()) {
          <p class="card error p-4" role="alert">{{ error() }}</p>
        } @else if (result(); as found) {
          @switch (found.kind) {
            @case ('ci') {
              <section class="card p-4" data-testid="scan-item">
                <div class="flex items-start gap-3">
                  <div class="min-w-0 flex-1">
                    <h2 class="m-0 text-base font-semibold break-words text-navy">{{ found.ci.name }}</h2>
                    <p class="m-0 text-sm text-slate-600"><strong>{{ found.ci.tag }}</strong>@if (found.ci.storeName) { · {{ found.ci.storeName }} }</p>
                    @if (found.ci.assignee) {
                      <p class="m-0 text-sm text-slate-600">{{ 'With {name}' | t: { name: found.ci.assignee.name } }}</p>
                    }
                  </div>
                  <span class="pill" [class]="statusClasses[status(found.ci)]">{{ statusLabels[status(found.ci)] | t }}</span>
                </div>
                <div class="mt-4 grid grid-cols-2 gap-2">
                  <a class="btn btn-line" [routerLink]="[base(), 'item', found.ci.id]" data-testid="scan-view"><mat-icon>visibility</mat-icon>{{ 'View' | t }}</a>
                  @for (action of actions(); track action) {
                    <button type="button" class="btn" (click)="act(action)"><mat-icon>{{ moveIcons[action] }}</mat-icon>{{ moveLabels[action] | t }}</button>
                  }
                </div>
              </section>
            }
            @case ('catalogue') {
              <section class="card p-4">
                <p class="m-0 text-xs text-slate-500">{{ 'In the catalogue' | t }}</p>
                <h2 class="m-0 text-base font-semibold text-navy">{{ found.item.name }}</h2>
                <p class="m-0 text-sm text-slate-600">{{ found.item.barcodes.join(', ') }}</p>
                @if (inventory.isManager()) {
                  <button type="button" class="btn btn-main mt-3" (click)="addFrom()"><mat-icon>add</mat-icon>{{ 'Add one to the register' | t }}</button>
                }
              </section>
            }
            @case ('stock') {
              <section class="card p-4" data-testid="scan-stock">
                <p class="m-0 text-xs text-slate-500">{{ 'Stock' | t }}</p>
                <h2 class="m-0 text-base font-semibold break-words text-navy">{{ found.item.name }}</h2>
                <p class="m-0 text-sm text-slate-600">{{ found.item.barcodes[0] || found.item.internalCode }}</p>
                <div class="mt-4 grid grid-cols-2 gap-2">
                  <a class="btn btn-line" [routerLink]="[base(), 'stock', 'item', found.item.id]"><mat-icon>visibility</mat-icon>{{ 'View' | t }}</a>
                  @if (inventory.isManager()) {
                    @for (kind of stockKinds; track kind) {
                      <a class="btn" [routerLink]="[base(), 'stock', 'move']" [queryParams]="{ kind: kind, item: found.item.id }"><mat-icon>{{ stockIcons[kind] }}</mat-icon>{{ stockTitles[kind] | t }}</a>
                    }
                  }
                </div>
              </section>
            }
            @case ('personal') {
              <p class="card m-0 p-4 text-sm">{{ 'This item is assigned to a person. A manager can open it.' | t }} <span translate="no">(ZINV-ACC-002)</span></p>
            }
            @case ('other') {
              <p class="card m-0 p-4 text-sm" data-testid="scan-other">{{ 'This tag belongs to another organization.' | t }} <span translate="no">(ZINV-TAG-003)</span></p>
            }
            @case ('missing') {
              <section class="card p-4 text-sm" data-testid="scan-missing">
                <p class="m-0">{{ 'Not found in this organization: {tag}' | t: { tag: found.code } }} <span translate="no">(ZINV-TAG-002)</span></p>
                @if (inventory.isManager()) {
                  <button type="button" class="btn mt-3" (click)="addNew(found.code)"><mat-icon>add</mat-icon>{{ 'Add as new item' | t }}</button>
                }
              </section>
            }
          }
        }
      </div>
    </div>
  `,
  styles: [FIELD_STYLES],
})
export class ScanPageComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly stockKinds = ['received', 'transfer', 'damaged'] as const;
  protected readonly stockIcons = MOVE_STOCK_ICONS;
  protected readonly stockTitles = MOVE_TITLES;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusClasses = STATUS_CLASSES;
  protected readonly status = shownStatus;
  protected readonly moveLabels = MOVE_LABELS as Record<string, string>;
  protected readonly moveIcons = MOVE_ICONS as Record<string, string>;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);

  protected readonly camera = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly result = signal<Lookup | null>(null);
  protected readonly example = 'ZB-LAP-0007';
  protected typed = '';

  protected readonly actions = computed<ItemAction[]>(() => {
    const found = this.result();
    if (found?.kind !== 'ci') return [];
    const moves = movesFor(found.ci, this.inventory.moveRank()).filter((move) => !['retire', 'dispose', 'lose'].includes(move));
    const place = !FINAL_STATUSES.includes(found.ci.status) && ['equipment', 'network'].includes(found.ci.class);
    return [...moves, ...(place ? (['relocate'] as const) : [])];
  });

  constructor() {
    // A tag opened from its QR link: straight to the record.
    const tag = this.route.snapshot.queryParamMap.get('tag');
    if (tag) void this.read(tag, true);
    // Codes from a USB or Bluetooth scanner, read by the page around this one.
    effect(() => {
      const scan = this.inventory.scanned();
      if (!scan) return;
      untracked(() => {
        this.inventory.scanned.set(null);
        void this.read(scan.code);
      });
    });
  }

  protected openCamera(): void {
    this.result.set(null);
    this.error.set('');
    this.camera.set(true);
  }

  protected async read(code: string, open = false): Promise<void> {
    if (this.busy() || !code.trim()) return;
    this.busy.set(true);
    this.error.set('');
    this.result.set(null);
    this.camera.set(false);
    try {
      const found = await this.inventory.lookup(code);
      if (open && found.kind === 'stock') {
        await this.router.navigate([this.base(), 'stock', 'item', found.item.id], { replaceUrl: true });
        return;
      }
      if (open && found.kind === 'ci') {
        await this.router.navigate([this.base(), 'item', found.ci.id], { replaceUrl: true });
        return;
      }
      this.result.set(found);
      this.typed = '';
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async act(action: ItemAction): Promise<void> {
    const found = this.result();
    if (found?.kind !== 'ci' || !(await this.dialogs.move(found.ci, action))) return;
    this.toast.success(this.i18n.t('Saved.'));
    const ci = await this.inventory.item(found.ci.id).catch(() => null);
    this.result.set(ci ? { kind: 'ci', ci } : null);
  }

  protected async addFrom(): Promise<void> {
    const found = this.result();
    if (found?.kind === 'catalogue') this.opened(await this.dialogs.item({ from: found.item }));
  }

  protected async addNew(code: string): Promise<void> {
    // A maker's barcode or a web address is not a tag: the item gets the next number.
    this.opened(await this.dialogs.item({ tag: /^\d{8,14}$|[^A-Za-z0-9._-]/.test(code) ? '' : code }));
  }

  private opened(added: { ciId: string }[] | null): void {
    if (added?.length === 1) void this.router.navigate([this.base(), 'item', added[0].ciId]);
    else if (added) void this.router.navigate([this.base()]);
  }
}
