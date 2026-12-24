import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import type { ItemAction } from '../dialogs/move-dialog.component';
import { InventoryDialogs } from '../inventory-dialogs.service';
import {
  CLASS_ICONS,
  Ci,
  CiEvent,
  EVENT_LABELS,
  FINAL_STATUSES,
  IMPORTANCE_LABELS,
  MOVE_ICONS,
  MOVE_LABELS,
  STATUS_CLASSES,
  STATUS_LABELS,
  bookValue,
  dueState,
  money,
  movesFor,
  shownStatus,
} from '../inventory-model';
import { DependencyMapComponent } from '../graph/dependency-map.component';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { SavedPicturesComponent } from '../graph/saved-pictures.component';
import { ItemTicketsComponent } from './item-tickets.component';
import { RelationshipsPanelComponent } from './relationships-panel.component';

const HISTORY_STEP = 10;

/** One item (design 5.2): who has it, its value, its links and its history. */
@Component({
  selector: 'app-item-record',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, MatIconModule, MatMenuModule, RouterLink, TranslatePipe, DependencyMapComponent, ItemTicketsComponent, RelationshipsPanelComponent, SavedPicturesComponent],
  template: `
    <a [routerLink]="base()" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All items' | t }}</a>

    @if (error()) {
      <p class="card error mt-3 p-5" role="alert" data-testid="item-error">{{ error() }}</p>
    } @else if (ci(); as item) {
      <section class="card mt-3 p-4 sm:p-5" data-testid="item-record">
        <div class="flex flex-wrap items-start gap-3">
          <mat-icon aria-hidden="true" class="mt-0.5 text-brand">{{ icons[item.class] }}</mat-icon>
          <div class="min-w-0 flex-1">
            <h2 class="m-0 text-lg font-semibold break-words text-navy">{{ item.name }}</h2>
            <p class="m-0 text-sm text-slate-600">
              @if (item.tag) { <strong data-testid="item-tag">{{ item.tag }}</strong> · }{{ inventory.label(item.typeName) }}@if (item.serial) { · S/N {{ item.serial }} }@if (item.storeName) { · {{ item.storeName }} }
            </p>
            @if (item.lastSeen; as seen) {
              <p class="m-0 mt-1 text-xs text-slate-500">{{ 'Last seen {date} at {place} by {name}' | t: { date: (seen.at | date: 'mediumDate') || '', place: seen.storeName || '—', name: seen.byName } }}</p>
            }
          </div>
          <span class="pill" [class]="statusClasses[status()]" data-testid="item-status">{{ statusLabels[status()] | t }}</span>
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          @for (action of actions(); track action) {
            <button type="button" class="btn btn-small" (click)="act(action)" [attr.data-testid]="'act-' + action"><mat-icon>{{ moveIcons[action] }}</mat-icon>{{ moveLabels[action] | t }}</button>
          }
          @if (item.tag) {
            <button type="button" class="btn btn-small" (click)="print('reprint')" data-testid="act-print"><mat-icon>qr_code_2</mat-icon>{{ 'Print tag' | t }}</button>
          }
          @if (inventory.isManager()) {
            <button type="button" class="btn btn-small" (click)="edit()" data-testid="act-edit"><mat-icon>edit</mat-icon>{{ 'Edit' | t }}</button>
          }
          <button type="button" class="btn btn-small" (click)="report()" data-testid="act-report"><mat-icon>report_problem</mat-icon>{{ 'Report a problem' | t }}</button>
          @if (item.rel.dependents > 0 || rareActions().length || serviceable() || (item.tag && inventory.isManager())) {
            <button type="button" class="btn btn-small" [matMenuTriggerFor]="menu" [attr.aria-label]="'More actions' | t" data-testid="act-more"><mat-icon>more_horiz</mat-icon></button>
            <mat-menu #menu="matMenu">
              @if (item.rel.dependents > 0) {
                <button mat-menu-item type="button" (click)="impact()" data-testid="act-impact"><mat-icon>warning_amber</mat-icon>{{ 'What is affected' | t }}</button>
              }
              @if (serviceable()) {
                <button mat-menu-item type="button" (click)="act('service')" data-testid="act-service"><mat-icon>handyman</mat-icon>{{ 'Record a service' | t }}</button>
              }
              @if (item.tag && inventory.isManager()) {
                <button mat-menu-item type="button" (click)="print('replace')"><mat-icon>published_with_changes</mat-icon>{{ 'Replace damaged tag' | t }}</button>
              }
              @for (action of rareActions(); track action) {
                <button mat-menu-item type="button" (click)="act(action)"><mat-icon>{{ moveIcons[action] }}</mat-icon>{{ moveLabels[action] | t }}</button>
              }
            </mat-menu>
          }
        </div>
      </section>

      <nav class="mt-4 flex gap-1 border-b border-slate-200" [attr.aria-label]="'Parts of the record' | t">
        @for (part of tabs; track part.id) {
          <a [routerLink]="[]" [queryParams]="{ tab: part.id || null }" replaceUrl class="-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold" [class]="tab() === part.id ? 'border-brand text-brand' : 'border-transparent text-slate-600 hover:text-brand'" [attr.aria-current]="tab() === part.id ? 'page' : null" [attr.data-testid]="'tab-' + (part.id || 'details')">
            {{ part.label | t }}
            @if (part.id === 'tickets' && item.tickets.open) { <span class="rounded-full bg-red-600 px-1.5 text-[11px] font-bold text-white">{{ item.tickets.open }}</span> }
          </a>
        }
      </nav>

      @if (tab() === 'map') {
        <div class="mt-4"><app-dependency-map [ci]="item" />@if (inventory.isManager()) { <app-saved-pictures [ci]="item" /> }</div>
      } @else if (tab() === 'tickets') {
        <div class="mt-4"><app-item-tickets [ci]="item" (report)="report()" /></div>
      } @else {
      <div class="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        @if (item.assignee; as holder) {
          <section class="card p-4 sm:p-5" data-testid="item-assignee">
            <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Held by' | t }}</h3>
            <p class="m-0 mt-2 text-sm"><strong>{{ holder.name }}</strong>&ngsp;<span class="text-slate-500">{{ 'since {date}' | t: { date: (holder.since | date: 'mediumDate') || '' } }}</span></p>
            <p class="m-0 mt-1 text-sm" [class.text-emerald-700]="holder.confirmedAt" [class.text-amber-700]="!holder.confirmedAt">
              @if (holder.confirmedAt) {
                {{ 'Receipt confirmed by {name} on {date}' | t: { name: holder.confirmedBy, date: (holder.confirmedAt | date: 'mediumDate') || '' } }}
              } @else {
                {{ 'Receipt not confirmed yet' | t }}
              }
            </p>
            @if (item.returnDue) {
              <p class="m-0 mt-1 text-sm text-slate-600">
                @if (item.returnDue === 'employment_end') { {{ 'Return due when employment ends' | t }} } @else { {{ 'Return due {date}' | t: { date: (item.returnDue | date: 'mediumDate') || '' } }} }
              </p>
            }
            <div class="mt-3 flex flex-wrap items-center gap-2">
              @if (!holder.confirmedAt && !holder.userId && inventory.isManager()) {
                <button type="button" class="btn btn-small" (click)="act('confirm')"><mat-icon>task_alt</mat-icon>{{ 'Confirm receipt for them' | t }}</button>
              }
              @if (holder.photoPath) {
                <button type="button" class="btn btn-small" (click)="showPhoto(holder.photoPath)"><mat-icon>photo</mat-icon>{{ 'Condition photo' | t }}</button>
              }
            </div>
          </section>
        }
        @if (item.repair; as repair) {
          <section class="card p-4 sm:p-5">
            <h3 class="m-0 text-sm font-semibold text-navy">{{ 'In repair' | t }}</h3>
            <p class="m-0 mt-2 text-sm">{{ repair.supplier || '—' }}</p>
            @if (repair.expectedAt) {
              <p class="m-0 mt-1 text-sm text-slate-600">{{ 'Expected back {date}' | t: { date: (repair.expectedAt | date: 'mediumDate') || '' } }}</p>
            }
            @if (repair.ticketId) {
              <p class="m-0 mt-1 text-sm"><a [routerLink]="['/support/tickets', repair.ticketId]" class="font-semibold text-brand hover:underline">{{ 'Ticket {number}' | t: { number: repair.ticketNo } }}</a></p>
            }
          </section>
        }

        <section class="card p-4 sm:p-5">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ (item.class === 'equipment' ? 'Value and care' : 'Details') | t }}</h3>
          <dl class="m-0 mt-2 grid grid-cols-2 gap-3 text-sm">
            @for (line of details(); track line.label) {
              <div class="min-w-0">
                <dt class="text-xs text-slate-500">{{ line.label | t }}</dt>
                <dd class="m-0 font-semibold break-words" [class.text-red-700]="line.due === 'past'" [class.text-amber-700]="line.due === 'soon'" [attr.data-testid]="line.id">{{ line.text }}</dd>
              </div>
            } @empty {
              <p class="col-span-2 m-0 text-slate-500">{{ 'Nothing written yet.' | t }}</p>
            }
          </dl>
          @if (item.poId && inventory.isManager()) {
            <a class="mt-3 inline-block text-sm font-semibold text-brand hover:underline" [routerLink]="[base(), 'orders', item.poId]" data-testid="item-order">{{ 'Purchase order {number}' | t: { number: item.poNumber } }}</a>
          }
          @if (value() !== null) {
            <p class="hint mt-2">{{ 'The book value is a management estimate, not tax depreciation.' | t }}</p>
          }
          @if (item.notes) {
            <p class="m-0 mt-3 border-t border-slate-100 pt-3 text-sm whitespace-pre-line">{{ item.notes }}</p>
          }
        </section>

        <app-relationships-panel [ci]="item" (changed)="load()" />

        <section class="card p-4 sm:p-5 lg:col-span-2" data-testid="item-history">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'History' | t }}</h3>
          <ol class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
            @for (line of history(); track line.id) {
              <li class="flex flex-wrap items-baseline gap-x-2 py-2">
                <span class="w-32 shrink-0 text-xs text-slate-500">{{ line.at | date: 'medium' }}</span>
                <span class="min-w-0 flex-1">
                  <strong>{{ eventTitle(line) | t }}</strong>
                  @if (line.text) { <span class="ml-1">{{ line.text }}</span> }
                  @if (line.cost !== null) { <span class="ml-1">{{ price(line.cost) }}</span> }
                  <span class="text-slate-500"> · {{ line.byName }}</span>
                  @if (line.note) { <span class="block text-xs text-slate-600">{{ line.note }}</span> }
                  @if (line.ticketId) { <a [routerLink]="['/support/tickets', line.ticketId]" class="block text-xs font-semibold text-brand hover:underline">{{ 'Ticket {number}' | t: { number: line.ticketNo || '' } }}</a> }
                  @if (line.impactSeen) { <span class="block text-xs text-slate-500">{{ 'The warning about what is affected was seen first.' | t }}</span> }
                </span>
                @if (line.photo) {
                  <button type="button" class="text-xs font-semibold text-brand hover:underline" (click)="showPhoto(line.photo)">{{ 'Photo' | t }}</button>
                }
              </li>
            }
          </ol>
          @if (historyMore()) {
            <button type="button" class="btn btn-small mt-2" (click)="loadHistory(true)">{{ 'Show more' | t }}</button>
          }
        </section>
      </div>
      }
    } @else {
      <div class="mt-3 h-48 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }

    @if (photo(); as address) {
      <div class="fixed inset-0 z-[1000] grid place-items-center bg-black/80 p-4" role="dialog" aria-modal="true" [attr.aria-label]="'Condition photo' | t" (click)="closePhoto()" (keydown.escape)="closePhoto()" tabindex="-1">
        <img [src]="address" class="max-h-full max-w-full rounded-lg" [alt]="'Condition photo' | t" />
        <button type="button" class="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ItemRecordComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap);
  private readonly query = toSignal(this.route.queryParamMap);

  protected readonly tabs = [
    { id: '', label: 'Details' },
    { id: 'map', label: 'Map' },
    { id: 'tickets', label: 'Tickets' },
  ];
  protected readonly tab = computed(() => this.query()?.get('tab') ?? '');

  protected readonly icons = CLASS_ICONS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusClasses = STATUS_CLASSES;
  protected readonly moveLabels = MOVE_LABELS as Record<string, string>;
  protected readonly moveIcons = MOVE_ICONS as Record<string, string>;

  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly ci = signal<Ci | null>(null);
  protected readonly error = signal('');
  protected readonly photo = signal('');
  private readonly events = signal<CiEvent[]>([]);
  private readonly historySize = signal(HISTORY_STEP);
  protected readonly historyMore = computed(() => this.events().length >= this.historySize());

  protected readonly status = computed(() => (this.ci() ? shownStatus(this.ci()!) : ''));
  protected readonly value = computed(() => (this.ci()?.class === 'equipment' ? bookValue(this.ci()!, this.inventory.typeOf(this.ci()!.typeId)) : null));

  protected readonly actions = computed<ItemAction[]>(() => {
    const ci = this.ci();
    if (!ci) return [];
    const common = movesFor(ci, this.inventory.moveRank()).filter((move) => !['retire', 'dispose', 'lose'].includes(move));
    const open = !FINAL_STATUSES.includes(ci.status);
    return [
      ...common,
      ...(open && (ci.class === 'equipment' || ci.class === 'network') ? (['relocate'] as const) : []),
      ...(open && ci.class !== 'equipment' && this.inventory.isManager() ? (['status'] as const) : []),
    ];
  });
  protected readonly rareActions = computed<ItemAction[]>(() => (this.ci() ? movesFor(this.ci()!, this.inventory.moveRank()).filter((move) => ['retire', 'dispose', 'lose'].includes(move)) : []));

  protected readonly serviceable = computed(() => this.ci()?.class === 'equipment' && this.inventory.isManager() && !FINAL_STATUSES.includes(this.ci()!.status));

  protected readonly details = computed(() => {
    const ci = this.ci();
    if (!ci) return [];
    const language = this.i18n.language();
    const date = (text: string) => (text ? new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${text}T00:00:00Z`)) : '');
    const line = (id: string, label: string, text: string, due: '' | 'soon' | 'past' = '') => ({ id, label, text, due });
    const lines = [
      line('cost', 'Cost', money(ci.cost, ci.currency, language)),
      line('book-value', 'Book value today', money(this.value(), ci.currency, language)),
      line('bought', 'Bought on', date(ci.purchasedAt)),
      line('supplier', 'Supplier', ci.supplier),
      line('warranty', 'Warranty ends', date(ci.warrantyEnd), dueState(ci.warrantyEnd)),
      line('insurance', 'Insurance ends', date(ci.insuranceEnd), dueState(ci.insuranceEnd)),
      line('service', 'Next service', date(ci.nextServiceAt), dueState(ci.nextServiceAt)),
      line('service-every', 'Service every (months)', ci.serviceEveryMonths ? String(ci.serviceEveryMonths) : ''),
      line('last-service', 'Last service', date(ci.lastServiceAt)),
      line('vendor', 'Vendor', ci.vendor),
      line('version', 'Version', ci.version),
      line('seats', 'Seats used', ci.class === 'licence' ? (ci.seats === null ? String(ci.seatsUsed) : this.i18n.t('{used} of {total}', { used: ci.seatsUsed, total: ci.seats })) : '', ci.seats !== null && ci.seatsUsed > ci.seats ? 'past' : ''),
      line('key', 'Last 4 characters of the key', ci.keyLast4),
      line('importance', 'Importance', ci.importance ? this.i18n.t(IMPORTANCE_LABELS[ci.importance] ?? '') : ''),
      line('hours', 'Hours when it must work', ci.hours),
      line('provider', 'Internet provider', ci.provider),
      line('reference', 'Reference', ci.reference),
      line('responsible', 'Person responsible', ci.owner?.name ?? ''),
      line('starts', 'Starts', date(ci.startDate)),
      line('ends', 'Ends', date(ci.endDate), dueState(ci.endDate)),
    ];
    for (const field of this.inventory.typeOf(ci.typeId)?.fields ?? []) {
      const value = ci.custom[field.key];
      if (value === undefined) continue;
      lines.push(line(field.key, this.inventory.label(field.label), field.type === 'date' ? date(String(value)) : field.type === 'yesno' ? this.i18n.t(value ? 'Yes' : 'No') : String(value)));
    }
    return lines.filter((item) => item.text);
  });

  protected readonly history = computed(() => {
    const types = this.inventory.relationshipTypes();
    return this.events().map((event) => {
      if (event.type.startsWith('link_')) {
        const label = this.inventory.label(types.find((type) => type.id === event.photoPath)?.label) || event.photoPath;
        return { ...event, text: `${event.from} ${label} ${event.to}`, photo: '' };
      }
      if (event.type === 'edited') {
        return { ...event, text: event.note.split(', ').map((key) => this.i18n.t(FIELD_NAMES[key] ?? key)).join(', '), note: '', photo: '' };
      }
      if (event.type === 'serviced') {
        const day = (value: string) => new Intl.DateTimeFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
        return { ...event, text: event.to ? this.i18n.t('on {date}, next on {next}', { date: day(event.from), next: day(event.to) }) : this.i18n.t('on {date}', { date: day(event.from) }), photo: '' };
      }
      const name = (value: string) => (event.type === 'status' ? this.i18n.t(STATUS_LABELS[value] ?? value) : value);
      const text = event.from && event.to ? `${name(event.from)} → ${name(event.to)}` : name(event.to || event.from);
      return { ...event, text, photo: event.photoPath };
    });
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.closePhoto());
    effect(() => {
      const id = this.params()?.get('ciId') ?? '';
      untracked(() => {
        this.ci.set(null);
        this.events.set([]);
        this.historySize.set(HISTORY_STEP);
        void this.load(id);
      });
    });
    this.inventory.loadLists().catch(() => undefined);
    this.inventory.loadRelationshipTypes().catch(() => undefined);
  }

  protected eventTitle(line: CiEvent): string {
    if (line.type === 'link_linked') return 'Link added:';
    if (line.type === 'link_ended') return 'Link ended:';
    if (line.type === 'link_edited') return 'Note on a link changed:';
    return EVENT_LABELS[line.type] ?? line.type;
  }

  protected price(cost: number): string {
    return money(cost, this.ci()?.currency ?? 'XAF', this.i18n.language());
  }

  protected async load(id = this.params()?.get('ciId') ?? ''): Promise<void> {
    this.error.set('');
    try {
      const [item] = await Promise.all([this.inventory.item(id), this.loadHistory(false, id)]);
      if (id !== this.params()?.get('ciId')) return;
      this.ci.set(item);
      if (!item) this.error.set(this.inventory.message('ZINV-AST-005', 'This item no longer exists. Reload the page.'));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async loadHistory(more: boolean, id = this.params()?.get('ciId') ?? ''): Promise<void> {
    if (more) this.historySize.update((size) => size + 4 * HISTORY_STEP);
    try {
      this.events.set(await this.inventory.history(id, this.historySize()));
    } catch (error) {
      // The record is useful without it (and says itself when it may not be read).
      console.info('[Inventory] History not read.', error);
    }
  }

  protected async act(action: ItemAction): Promise<void> {
    const ci = this.ci();
    if (ci && (await this.dialogs.move(ci, action))) {
      this.toast.success(this.i18n.t('Saved.'));
      await this.load();
    }
  }

  protected async impact(): Promise<void> {
    const ci = this.ci();
    if (ci) await this.dialogs.impact(ci);
  }

  protected async report(): Promise<void> {
    const ci = this.ci();
    if (ci && (await this.dialogs.report(ci))) await this.load();
  }

  protected async edit(): Promise<void> {
    const ci = this.ci();
    if (ci && (await this.dialogs.item({ ci }))) await this.load();
  }

  protected async print(reason: 'reprint' | 'replace'): Promise<void> {
    const ci = this.ci();
    if (ci && (await this.dialogs.print([ci], reason))) await this.loadHistory(false);
  }

  protected async showPhoto(path: string): Promise<void> {
    try {
      this.photo.set(await this.inventory.photo(path));
    } catch {
      this.toast.error(this.i18n.t('The photo could not be opened.'));
    }
  }

  protected closePhoto(): void {
    if (this.photo()) URL.revokeObjectURL(this.photo());
    this.photo.set('');
  }
}

/** The names of changed fields, as the form shows them. */
const FIELD_NAMES: Record<string, string> = {
  name: 'Name',
  serial: 'Serial number',
  cost: 'Cost',
  currency: 'Currency',
  supplier: 'Supplier',
  notes: 'Notes',
  custom: 'Other fields',
  purchasedAt: 'Bought on',
  warrantyEnd: 'Warranty ends',
  insuranceEnd: 'Insurance ends',
  nextServiceAt: 'Next service',
  serviceEveryMonths: 'Service every (months)',
  lifeYears: 'Useful life in years',
  residualPct: 'Value left at the end (%)',
  vendor: 'Vendor',
  version: 'Version',
  seats: 'Seats',
  keyLast4: 'Last 4 characters of the key',
  startDate: 'Starts',
  endDate: 'Ends',
  importance: 'Importance',
  hours: 'Hours when it must work',
  provider: 'Internet provider',
  reference: 'Reference',
  owner: 'Person responsible',
};
