import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { SupportService, SupportTicket, TicketItem } from '../support/support.service';
import { ImpactListComponent } from './graph/impact-list.component';
import { InventoryDialogs } from './inventory-dialogs.service';
import { CLASS_ICONS, Ci, STATUS_CLASSES, STATUS_LABELS, movesFor, shownStatus } from './inventory-model';
import { FIELD_STYLES } from './inventory-ui';
import { InventoryService } from './inventory.service';
import { CameraViewComponent } from './scan/camera-view.component';
import { TicketProblemComponent } from './service-desk/ticket-problem.component';

const MAX_ITEMS = 10;

/**
 * Equipment on a support ticket (design 5.10): the linked items with their
 * status, what a failure of each affects, Send to repair, and Link equipment
 * for the organization's staff and above. Everybody else who can open the
 * ticket (its requester, Zebron Support) sees the names only.
 */
@Component({
  selector: 'app-ticket-equipment',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, CameraViewComponent, ImpactListComponent, TicketProblemComponent],
  template: `
    @if (ticket().items?.length || canLink()) {
      <section class="card mb-4 p-4" data-testid="ticket-equipment">
        <div class="flex items-center gap-2">
          <h2 class="m-0 flex-1 text-sm font-semibold text-navy">{{ 'Equipment' | t }}</h2>
          @if (canLink() && !adding() && (ticket().items?.length ?? 0) < max) {
            <button type="button" class="btn btn-small" (click)="adding.set(true)" data-testid="ticket-link"><mat-icon>add_link</mat-icon>{{ 'Link equipment' | t }}</button>
          }
        </div>

        @if (adding()) {
          <div class="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3">
            <div class="flex items-end gap-2">
              <label class="field flex-1">{{ 'Search by name, tag or serial number' | t }}
                <input name="search" type="search" [ngModel]="search()" (ngModelChange)="find($event)" autocomplete="off" data-testid="ticket-search" />
              </label>
              <button type="button" class="btn" (click)="camera.set(!camera())" [attr.aria-pressed]="camera()" [attr.aria-label]="'Scan' | t"><mat-icon>qr_code_scanner</mat-icon></button>
            </div>
            @if (camera()) {
              <app-camera-view (scanned)="scanned($event)" />
            }
            <ul class="m-0 max-h-48 list-none overflow-y-auto rounded-lg border border-slate-200 p-0 text-sm">
              @for (item of found(); track item.id) {
                <li><button type="button" class="w-full px-3 py-2 text-left hover:bg-brand-faint" [disabled]="busy()" (click)="link(item.id)" data-testid="ticket-found"><strong>{{ item.name }}</strong>&ngsp;<span class="text-xs text-slate-500">{{ item.tag }} {{ item.storeName }}</span></button></li>
              } @empty {
                <li class="px-3 py-2 text-slate-500">{{ (searching() ? 'Loading…' : search().trim().length > 1 ? 'Nothing matches.' : 'Type at least 2 letters.') | t }}</li>
              }
            </ul>
            <button type="button" class="btn btn-small justify-self-start" (click)="stopAdding()">{{ 'Cancel' | t }}</button>
          </div>
        }
        @if (error()) {
          <p class="error mt-2" role="alert" data-testid="ticket-equipment-error">{{ error() }}</p>
        }

        <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
          @for (item of ticket().items; track item.ciId) {
            <li class="py-2" data-testid="ticket-item">
              <div class="flex flex-wrap items-center gap-2">
                <mat-icon class="shrink-0 text-slate-500" aria-hidden="true">{{ icons[item.class] || 'devices' }}</mat-icon>
                <span class="min-w-0 flex-1 basis-40">
                  @if (cis().get(item.ciId); as ci) {
                    <a [routerLink]="[base(), 'item', ci.id]" class="font-semibold break-words text-brand hover:underline">{{ ci.name }}</a>
                  } @else {
                    <strong class="break-words">{{ item.name }}</strong>
                  }
                  <span class="block text-xs text-slate-500" translate="no">{{ item.tag }}</span>
                </span>
                @if (cis().get(item.ciId); as ci) {
                  <span class="pill" [class]="statusClasses[status(ci)]">{{ statusLabels[status(ci)] | t }}</span>
                }
                @if (canLink()) {
                  <button type="button" class="text-xs font-semibold text-red-700 hover:underline" [disabled]="busy()" (click)="unlink(item)" data-testid="ticket-unlink">{{ (removing() === item.ciId ? 'Take it off this ticket?' : 'Unlink') | t }}</button>
                }
              </div>
              @if (cis().get(item.ciId); as ci) {
                @if (ci.rel.dependents > 0) {
                  <details class="mt-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3" open data-testid="ticket-impact">
                    <summary class="cursor-pointer text-sm font-semibold">{{ 'If {name} is unavailable' | t: { name: ci.name } }}</summary>
                    <div class="mt-2"><app-impact-list [ci]="ci" /></div>
                  </details>
                }
                @if (repair(ci); as action) {
                  <div class="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-brand-soft px-3 py-2">
                    <span class="flex-1">{{ (action === 'repair_out' ? 'Send to repair?' : 'Is it back from repair?') | t }}</span>
                    <button type="button" class="btn btn-small btn-line" (click)="act(ci, action)" [attr.data-testid]="'ticket-' + action"><mat-icon>{{ action === 'repair_out' ? 'build' : 'build_circle' }}</mat-icon>{{ (action === 'repair_out' ? 'Send to repair' : 'Back from repair') | t }}</button>
                  </div>
                }
              }
            </li>
          } @empty {
            <li class="py-1 text-slate-500">{{ 'Link the equipment this request is about, to see what else is affected.' | t }}</li>
          }
        </ul>
      </section>
    }
    @if (canLink() && inventory.isManager()) { <app-ticket-problem [ticketId]="ticket().id" [itemId]="ticket().items?.[0]?.ciId ?? ''" /> }
  `,
  styles: [FIELD_STYLES],
})
export class TicketEquipmentComponent {
  readonly ticket = input.required<SupportTicket>();
  /** The ticket or an item changed. */
  readonly changed = output<void>();
  protected readonly inventory = inject(InventoryService);
  private readonly support = inject(SupportService);
  private readonly dialogs = inject(InventoryDialogs);

  protected readonly max = MAX_ITEMS;
  protected readonly icons = CLASS_ICONS as Record<string, string>;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusClasses = STATUS_CLASSES;
  protected readonly status = shownStatus;
  protected readonly base = computed(() => `/partner/org/${this.ticket().organizationId}/inventory`);

  protected readonly canLink = signal(false);
  /** The linked items this person may open, by ID. */
  protected readonly cis = signal<ReadonlyMap<string, Ci>>(new Map());
  protected readonly adding = signal(false);
  protected readonly camera = signal(false);
  protected readonly search = signal('');
  protected readonly searching = signal(false);
  protected readonly found = signal<Ci[]>([]);
  protected readonly removing = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      const ticket = this.ticket();
      untracked(() => void this.load(ticket));
    });
  }

  /** Opens the organization's register for its staff and above; nothing is read for others. */
  private async load(ticket: SupportTicket): Promise<void> {
    if (!ticket.organizationId) return;
    try {
      const ready = (await this.inventory.open(ticket.organizationId)) === 'ready' && this.inventory.isStaff() && !this.inventory.offline();
      if (ticket !== this.ticket()) return;
      this.canLink.set(ready);
      const ids = (ticket.items ?? []).map((item) => item.ciId);
      const cis = ready && ids.length ? await this.inventory.items(ids) : [];
      if (ticket === this.ticket()) this.cis.set(new Map(cis.map((ci) => [ci.id, ci])));
    } catch (error) {
      // The ticket is useful without it.
      console.info('[Inventory] The items of this ticket were not read.', error);
    }
  }

  /** The step the ticket suggests: to repair while it is open, back from repair afterwards. */
  protected repair(ci: Ci): 'repair_out' | 'repair_in' | null {
    const moves = movesFor(ci, this.inventory.moveRank());
    if (moves.includes('repair_in')) return 'repair_in';
    return moves.includes('repair_out') && !['resolved', 'closed'].includes(this.ticket().status) ? 'repair_out' : null;
  }

  protected async act(ci: Ci, action: 'repair_out' | 'repair_in'): Promise<void> {
    const { id, number } = this.ticket();
    if (await this.dialogs.move(ci, action, action === 'repair_out' ? { id, number } : undefined)) await this.load(this.ticket());
  }

  protected find(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.findNow(), 450);
  }

  private async findNow(): Promise<void> {
    const wanted = this.search().trim();
    if (wanted.length < 2) {
      this.found.set([]);
      return;
    }
    this.searching.set(true);
    try {
      const { items } = await this.inventory.list({ search: wanted, typeId: '', status: '', storeId: '' });
      const linked = new Set((this.ticket().items ?? []).map((item) => item.ciId));
      if (wanted === this.search().trim()) this.found.set(items.filter((item) => !linked.has(item.id)));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.searching.set(false);
    }
  }

  protected async scanned(code: string): Promise<void> {
    this.error.set('');
    try {
      const found = await this.inventory.lookup(code);
      if (found.kind === 'ci') await this.link(found.ci.id);
      else if (found.kind === 'other') this.error.set(this.inventory.message('ZINV-TAG-003', 'This tag belongs to another organization.'));
      else this.error.set(this.inventory.message('ZINV-TAG-002', 'Not found in this organization: {tag}', { tag: code }));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async link(ciId: string): Promise<void> {
    if (await this.change(() => this.support.linkItem(this.ticket().id, ciId))) this.stopAdding();
  }

  /** The first press asks, the second takes it off. */
  protected async unlink(item: TicketItem): Promise<void> {
    if (this.removing() !== item.ciId) {
      this.removing.set(item.ciId);
      return;
    }
    await this.change(() => this.support.unlinkItem(this.ticket().id, item.ciId));
    this.removing.set('');
  }

  protected stopAdding(): void {
    this.adding.set(false);
    this.camera.set(false);
    this.search.set('');
    this.found.set([]);
  }

  private async change(work: () => Promise<unknown>): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      this.changed.emit();
      return true;
    } catch (error) {
      this.error.set(this.inventory.explain(this.inventory.failure(error)));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
