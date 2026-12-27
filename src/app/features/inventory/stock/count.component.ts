import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { firebaseAuth } from '../../../core/services/firebase-config';
import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { BarItem, InventoryBar } from '../inventory-bar.service';
import { money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { CameraViewComponent } from '../scan/camera-view.component';
import { SavedCount, countStorage, phoneId } from './count-storage';
import { COUNT_LABELS, COUNT_TYPE_LABELS, CountResult, PILLS, StockCount, StockUnit, answer, confirmPage, pageLines, quantity, readQuantity, round3, signed, unsentLines, Names, nameIn } from './stock-model';
import { StockService } from './stock.service';

const OPEN = ['open', 'recount'];
const SEND_AFTER_MS = 2500;
/** A page not confirmed in this time counts as "no connection"; it is sent again later. */
const SEND_WAIT_MS = 12_000;

/**
 * One count (design 8.6 and 11.4). While it is open: counting on a phone,
 * with or without a connection. Then, for managers: the differences, what to
 * count again, and the approval that corrects the stock.
 */
@Component({
  selector: 'app-count',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe, CameraViewComponent],
  template: `
    <a [routerLink]="[base(), 'counts']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All counts' | t }}</a>
    @if (error()) { <p class="card error mt-3 p-3" role="alert" data-testid="count-error">{{ error() }}</p> }

    @if (count(); as item) {
      <section class="mt-2 flex items-start gap-2">
        <div class="min-w-0 flex-1">
          <h2 class="m-0 text-base font-semibold text-navy">{{ item.number }} · {{ item.storeName }}</h2>
          <p class="m-0 text-xs text-slate-500">{{ typeLabels[item.type] | t }}@if (item.category) { ({{ item.category }}) }@if (item.note) { · {{ item.note }} }</p>
        </div>
        <span class="pill" [class]="pills[item.status]" data-testid="count-status">{{ labels[item.status] | t }}</span>
      </section>

      @if (counting() && saved()) {
        <p class="m-0 mt-2 flex items-center gap-1 text-sm" [class.text-amber-700]="unsent()" [class.text-emerald-700]="!unsent()" role="status" data-testid="count-sync">
          <mat-icon class="!h-5 !w-5 !text-[20px]">{{ unsent() ? 'cloud_off' : 'cloud_done' }}</mat-icon>
          {{ (unsent() ? '{count} answers are only on this phone. They are sent when it is online.' : 'Everything is saved and sent.') | t: { count: unsent() } }}
        </p>

        <section class="card mt-3 p-3">
          @if (camera()) {
            <app-camera-view (scanned)="read($event)" />
            <button type="button" class="btn mt-2 w-full" (click)="camera.set(false)"><mat-icon>videocam_off</mat-icon>{{ 'Close the camera' | t }}</button>
          }
          <form class="flex gap-2" [class.mt-2]="camera()" (ngSubmit)="read(find())">
            <input name="find" type="search" [ngModel]="find()" (ngModelChange)="find.set($event)" autocomplete="off" [placeholder]="(verify() ? 'Scan or type a tag' : 'Scan, or type a name or code') | t" [attr.aria-label]="(verify() ? 'Scan or type a tag' : 'Scan, or type a name or code') | t"
              class="h-11 min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 text-sm" data-testid="count-find" />
            @if (!camera()) { <button type="button" class="btn !min-h-11 !px-3" (click)="camera.set(true)" [attr.aria-label]="'Scan with the camera' | t"><mat-icon>photo_camera</mat-icon></button> }
          </form>
          @if (!verify()) {
            <label class="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" [ngModel]="oneByOne()" (ngModelChange)="oneByOne.set($event)" [ngModelOptions]="{ standalone: true }" />{{ 'Each scan counts one' | t }}</label>
          }
          @if (message()) { <p class="m-0 mt-2 text-sm font-semibold" [class.text-red-700]="!good()" [class.text-emerald-700]="good()" role="status" data-testid="count-message">{{ message() }}</p> }
        </section>

        @if (current(); as product) {
          <form class="card mt-3 p-3" (ngSubmit)="write(product, false)" data-testid="count-current">
            <p class="m-0 text-base font-semibold text-navy">{{ nameOf(product) }}</p>
            <p class="m-0 text-sm text-slate-600">
              @if (countedOf()[product.id]; as line) { {{ 'Counted so far: {qty}' | t: { qty: amount(line.counted ?? 0, product.unit) } }} }
              @if (!item.blind) { {{ 'In stock: {qty}' | t: { qty: amount(product.stock, product.unit) } }} }
            </p>
            <label class="field mt-2">{{ (product.unit === 'kg' ? 'Quantity (kg)' : 'Quantity') | t }}
              <input #amountField name="qty" inputmode="decimal" autocomplete="off" [(ngModel)]="typed" class="!min-h-12 !text-lg" data-testid="count-qty" />
            </label>
            <div class="mt-3 grid grid-cols-2 gap-2">
              <button type="submit" class="btn btn-main" [class.col-span-2]="!countedOf()[product.id]" data-testid="count-write">{{ (countedOf()[product.id] ? 'Replace' : 'Save') | t }}</button>
              @if (countedOf()[product.id]) { <button type="button" class="btn" (click)="write(product, true)" data-testid="count-more">{{ 'Add to it' | t }}</button> }
            </div>
          </form>
        }

        @if (verify()) {
          <p class="m-0 mt-4 text-sm font-semibold">{{ '{seen} of {all} items seen' | t: { seen: seenCount(), all: saved()?.assets?.length ?? 0 } }}</p>
          <ul class="card m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm" data-testid="count-list">
            @for (asset of assets(); track asset.tag) {
              <li class="flex items-center gap-2 px-3 py-2.5"><mat-icon [class.text-emerald-700]="tags().has(asset.tag)" [class.text-slate-300]="!tags().has(asset.tag)">{{ tags().has(asset.tag) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon><span class="min-w-0 flex-1 truncate">{{ asset.name }}</span><span class="text-xs text-slate-500">{{ asset.tag }}</span></li>
            }
          </ul>
        } @else {
          <div class="mt-4 flex items-center gap-2 text-sm">
            <strong class="flex-1">{{ '{done} of {all} counted' | t: { done: doneCount(), all: list().length } }}</strong>
            <button type="button" class="btn btn-small" (click)="left.set(!left())" [attr.aria-pressed]="left()">{{ (left() ? 'Show all' : 'Show what is left') | t }}</button>
          </div>
          <ul class="card m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm" data-testid="count-list">
            @for (product of shown(); track product.id) {
              <li><button type="button" class="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-brand-faint" (click)="choose(product)">
                <span class="min-w-0 flex-1 truncate">{{ nameOf(product) }}</span>
                @if (countedOf()[product.id]; as line) { <strong class="text-emerald-700">{{ amount(line.counted ?? 0, product.unit) }}</strong> } @else { <span class="text-slate-400">—</span> }
              </button></li>
            } @empty {
              <li class="p-6 text-center text-slate-600">{{ (left() && !find() ? 'Everything is counted.' : 'Nothing matches.') | t }}</li>
            }
          </ul>
          @if (matching().length > shown().length) { <p class="hint m-0 mt-2 text-center">{{ '{count} more. Type a name to find them.' | t: { count: matching().length - shown().length } }}</p> }
        }
        <div class="sticky bottom-[var(--zb-app-nav-offset,0px)] z-10 -mx-2 mt-3 border-t border-slate-200 bg-white py-3 pl-2 pr-20 transition-[bottom] duration-300 motion-reduce:transition-none sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
          <button type="button" class="btn btn-main w-full sm:w-auto" (click)="finish()" [disabled]="busy() || !saved()?.draft?.lines?.length" data-testid="count-finish">{{ (busy() ? 'Sending…' : 'Finish counting') | t }}</button>
        </div>
      } @else if (counting() && !error()) {
        <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else if (!counting() && !inventory.isManager()) {
        <p class="card m-0 mt-3 p-4 text-sm">{{ 'This count is finished. A manager checks the result.' | t }}</p>
      } @else if (result(); as found) {
        @if (item.summary; as sum) {
          <dl class="m-0 mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="count-summary">
            @for (tile of tiles(sum); track tile.label) {
              <div class="card px-3 py-2"><dt class="text-xs text-slate-500">{{ tile.label | t }}</dt><dd class="m-0 text-base font-semibold text-navy">{{ tile.text }}</dd></div>
            }
          </dl>
        }
        @if (item.type === 'verify') {
          @for (group of verified(); track group.title) {
            <section class="card mt-3 p-3 text-sm">
              <h3 class="m-0 text-sm font-semibold text-navy">{{ group.title | t }} ({{ group.lines.length }})</h3>
              <ul class="m-0 mt-1 list-none divide-y divide-slate-100 p-0">
                @for (line of group.lines; track line.tag) {
                  <li class="flex gap-2 py-2"><span class="min-w-0 flex-1">@if (line.ciId) { <a class="font-semibold text-brand hover:underline" [routerLink]="[base(), 'item', line.ciId]">{{ line.name }}</a> } @else { {{ line.name }} }@if (line.place) { <span class="block text-xs text-slate-500">{{ 'Recorded at {place}' | t: { place: line.place } }}</span> }</span><span class="text-xs text-slate-500">{{ line.tag }}</span></li>
                } @empty { <li class="py-2 text-slate-500">{{ 'None.' | t }}</li> }
              </ul>
            </section>
          }
        } @else {
          @if (item.status !== 'approved' && item.status !== 'cancelled') {
            <p class="m-0 mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{{ 'Before approving: every till that sold without a connection must be online again, then choose “Work it out again”. Sales that arrive after the approval are not in the correction.' | t }}</p>
          }
          <section class="card mt-3 p-3 text-sm" data-testid="count-differences">
            <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Differences' | t }}</h3>
            <ul class="m-0 mt-1 list-none divide-y divide-slate-100 p-0">
              @for (line of found.lines; track line.productId) {
                <li class="flex items-start gap-2 py-2">
                  @if (item.status === 'submitted' && line.diff !== 0) { <input type="checkbox" class="mt-1" [checked]="!unticked().has(line.productId)" (change)="tick(line.productId)" [attr.aria-label]="'Correct {name}' | t: { name: line.name }" /> }
                  <span class="min-w-0 flex-1"><strong class="block text-navy">{{ line.name }}</strong>
                    <span class="text-xs text-slate-500">{{ 'Counted {counted}, expected {expected}' | t: { counted: amount(line.counted, line.unit), expected: amount(line.expected, line.unit) } }}@if (line.value) { · {{ price(line.value) }} }</span>
                    @if (line.people.length > 1) { <span class="block text-xs text-amber-700">{{ 'Added up from several phones: {names}' | t: { names: people(line.people, line.unit) } }}</span> }
                  </span>
                  <strong [class.text-red-700]="line.diff < 0" [class.text-emerald-700]="line.diff > 0">{{ difference(line.diff, line.unit) }}</strong>
                </li>
              } @empty { <li class="py-2 text-slate-500">{{ 'No differences.' | t }}</li> }
            </ul>
            @if (item.status === 'submitted' && unticked().size) { <p class="hint m-0 mt-1">{{ 'Items without a tick keep their stock as it is.' | t }}</p> }
          </section>
          @if (found.uncounted.length) {
            <details class="card mt-3 p-3 text-sm"><summary class="cursor-pointer font-semibold text-navy">{{ 'Not counted, not changed ({count})' | t: { count: item.summary?.['uncounted'] ?? found.uncounted.length } }}</summary>
              <ul class="m-0 mt-1 list-none divide-y divide-slate-100 p-0">@for (line of found.uncounted; track line.productId) { <li class="flex gap-2 py-1.5"><span class="flex-1">{{ line.name }}</span><span>{{ amount(line.stock, 'unit') }}</span></li> }</ul>
            </details>
          }
        }
        @if (item.status === 'submitted' || item.status === 'approving') {
          <div class="mt-3 grid grid-cols-1 gap-2 sm:flex">
            <button type="button" class="btn btn-main" (click)="approve()" [disabled]="busy()" data-testid="count-approve"><mat-icon>task_alt</mat-icon>{{ (busy() ? 'Saving…' : item.type === 'verify' ? 'Close the verification' : 'Approve and correct the stock') | t }}</button>
            @if (item.type !== 'verify' && item.status === 'submitted' && unticked().size) {
              <button type="button" class="btn" (click)="again()" [disabled]="busy()" data-testid="count-again"><mat-icon>replay</mat-icon>{{ 'Count those without a tick again ({count})' | t: { count: unticked().size } }}</button>
            }
          </div>
        }
        @if (item.approvedAt) { <p class="hint m-0 mt-3">{{ 'Approved on {date} by {name}' | t: { date: (item.approvedAt | date: 'short') || '', name: item.approvedByName } }}</p> }
      }
    } @else if (!error()) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class CountComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly stock = inject(StockService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly bar = inject(InventoryBar);
  private readonly amountField = viewChild<ElementRef<HTMLInputElement>>('amountField');

  protected readonly labels = COUNT_LABELS;
  protected readonly typeLabels = COUNT_TYPE_LABELS;
  protected readonly pills = PILLS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  private readonly countId = inject(ActivatedRoute).snapshot.paramMap.get('countId') ?? '';
  private readonly uid = firebaseAuth.currentUser?.uid ?? '';
  private readonly key = `${this.uid} ${this.inventory.organizationId()} ${this.countId}`;

  protected readonly count = signal<StockCount | null>(null);
  protected readonly saved = signal<SavedCount | null>(null);
  protected readonly result = signal<CountResult | null>(null);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly good = signal(true);
  protected readonly busy = signal(false);
  protected readonly camera = signal(false);
  protected readonly oneByOne = signal(false);
  protected readonly left = signal(false);
  protected readonly find = signal('');
  protected readonly currentId = signal('');
  protected readonly unticked = signal<ReadonlySet<string>>(new Set());
  protected typed = '';

  protected readonly counting = computed(() => OPEN.includes(this.count()?.status ?? ''));
  protected readonly verify = computed(() => this.count()?.type === 'verify');
  protected readonly unsent = computed(() => (this.saved() ? unsentLines(this.saved()!.draft) : 0));
  /** What this phone counted; answers older than "count again" no longer count. */
  protected readonly countedOf = computed(() => {
    const recount = this.count()?.recount ?? {};
    return Object.fromEntries((this.saved()?.draft.lines ?? []).filter((line) => line.productId && line.at > (recount[line.productId] ?? 0)).map((line) => [line.productId!, line]));
  });
  /** All products to count, or only those a manager sent back. */
  protected readonly list = computed(() => {
    const again = this.count()?.status === 'recount' ? Object.keys(this.count()?.recount ?? {}) : [];
    const products = this.saved()?.products ?? [];
    return again.length ? products.filter((product) => again.includes(product.id)) : products;
  });
  protected readonly doneCount = computed(() => this.list().filter((product) => this.countedOf()[product.id]).length);
  protected readonly matching = computed(() => {
    const text = this.find().trim().toLowerCase();
    return this.list().filter((product) => (!this.left() || !this.countedOf()[product.id]) && (!text || [product.name, product.nameFr, product.nameEn].some((name) => name?.toLowerCase().includes(text)) || product.codes.some((code) => code.toLowerCase().includes(text))));
  });
  protected readonly shown = computed(() => this.matching().slice(0, 100));
  protected readonly current = computed(() => this.saved()?.products.find((product) => product.id === this.currentId()) ?? null);
  protected readonly tags = computed(() => new Set((this.saved()?.draft.lines ?? []).flatMap((line) => (line.tag ? [line.tag] : []))));
  protected readonly assets = computed(() => [...(this.saved()?.assets ?? [])].sort((a, b) => Number(this.tags().has(a.tag)) - Number(this.tags().has(b.tag)) || a.name.localeCompare(b.name)));
  protected readonly seenCount = computed(() => (this.saved()?.assets ?? []).filter((asset) => this.tags().has(asset.tag)).length);

  private timer: ReturnType<typeof setTimeout> | undefined;
  private sending: Promise<void> | null = null;
  private storing: Promise<unknown> = Promise.resolve();

  constructor() {
    this.bar.use({});
    const online = () => void this.send();
    window.addEventListener('online', online);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('online', online);
      clearTimeout(this.timer);
      // Leaving the page: what is left goes now, without waiting.
      void this.send();
    });
    effect(() => {
      const scan = this.inventory.scanned();
      if (!scan) return;
      untracked(() => {
        this.inventory.scanned.set(null);
        if (this.counting()) this.read(scan.code);
      });
    });
    void this.load();
  }

  private async load(): Promise<void> {
    this.error.set('');
    const kept = (await countStorage.get(this.key).catch(() => undefined)) ?? null;
    try {
      if (this.inventory.offline() || !navigator.onLine) {
        if (!kept) throw new Error(this.i18n.t('This count was not opened on this phone before. Connect to the internet once to open it.'));
        this.count.set(kept.count);
        this.saved.set(kept);
        return;
      }
      const count = await this.stock.count(this.countId);
      if (!count) throw new Error(this.inventory.message('ZINV-AST-005', 'This item no longer exists. Reload the page.'));
      this.count.set(count);
      this.menu(count);
      if (OPEN.includes(count.status)) await this.prepare(count, kept);
      else {
        this.saved.set(null);
        if (kept) await countStorage.remove(this.key).catch(() => undefined);
        if (this.inventory.isManager()) this.result.set(await this.stock.result(this.countId));
      }
    } catch (error) {
      // The connection went away while opening: go on with what the phone has.
      if (kept && OPEN.includes(kept.count.status)) {
        this.count.set(kept.count);
        this.saved.set(kept);
      } else this.error.set(this.inventory.explain(error));
    }
  }

  /** Brings the products or the equipment list to the phone, and sets its clock. */
  private async prepare(count: StockCount, kept: SavedCount | null): Promise<void> {
    const device = kept?.draft.device ?? `${this.uid}_${phoneId()}`;
    const before = Date.now();
    const [clock, products, assets, sent] = await Promise.all([
      this.inventory.call<{ now: number }>('clock', {}).then(({ now }) => now - (before + Date.now()) / 2),
      count.type === 'verify' ? [] : count.productIds.length ? this.stock.productsById(count.storeId, count.productIds) : this.stock.wholeLocation(count.storeId),
      count.type === 'verify' ? this.inventory.call<{ assets: SavedCount['assets'] }>('verifyPack', { countId: count.id }).then((pack) => pack.assets) : [],
      kept ? [] : this.stock.sentLines(count.id, device),
    ]);
    const record: SavedCount = {
      key: this.key,
      count,
      products: products
        .filter((product) => (!count.category || product.category === count.category) && (product.active || product.stock !== 0))
        .map(({ id, name, nameFr, nameEn, unit, stock, codes, barcode }) => ({ id, name, nameFr, nameEn, unit, stock, codes, barcode })),
      assets,
      offset: Math.round(clock),
      // The phone's own copy wins; without one, what it sent before.
      draft: kept?.draft ?? { countId: count.id, device, lines: sent, unsent: [] },
      savedAt: Date.now(),
    };
    this.saved.set(record);
    this.store(record);
    if (record.draft.unsent.length) void this.send();
  }

  private menu(count: StockCount): void {
    if (!this.inventory.isManager()) return;
    const items: BarItem[] = [];
    if (count.status === 'submitted' && count.type !== 'verify') {
      items.push({ label: 'Work it out again', icon: 'refresh', run: () => void this.review({}), id: 'count-refresh' });
      items.push({ label: 'Go on counting', icon: 'edit', run: () => void this.review({ reopen: true }), id: 'count-reopen' });
    }
    if ([...OPEN, 'submitted'].includes(count.status)) items.push({ label: 'Cancel this count', icon: 'cancel', run: () => void this.cancel(), id: 'count-cancel' });
    this.bar.items.set(items);
  }

  // ---------------------------------------------------------- counting

  private store(record: SavedCount): void {
    this.storing = this.storing
      .then(() => countStorage.put(record))
      .catch(() => this.error.set(this.i18n.t('This phone does not keep the answers (private window or full storage). Stay connected until you have finished.')));
  }

  private say(text: string, good = true): void {
    this.message.set(text);
    this.good.set(good);
  }

  private keep(line: { productId: string; counted: number } | { tag: string }): void {
    const saved = this.saved();
    if (!saved) return;
    const record = { ...saved, draft: answer(saved.draft, { ...line, at: Date.now() + saved.offset }), savedAt: Date.now() };
    this.saved.set(record);
    this.store(record);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.send(), SEND_AFTER_MS);
  }

  protected read(code: string): void {
    const value = code.trim();
    if (!value) return;
    const tag = this.stock.tagOf(value);
    if (this.verify()) {
      this.find.set('');
      if (!tag) return this.say(this.i18n.t('This is not a tag of this organization: {code}', { code: value }), false);
      const known = this.saved()?.assets.find((asset) => asset.tag === tag);
      if (!this.tags().has(tag)) this.keep({ tag });
      return this.say(known ? this.i18n.t('Seen: {name}', { name: known.name }) : this.i18n.t('{tag} is not expected here. It is noted.', { tag }), Boolean(known));
    }
    const products = this.saved()?.products ?? [];
    const matches = this.matching();
    const product = products.find((item) => item.codes.includes(value) || (tag && item.codes.includes(tag))) ?? (matches.length === 1 && this.find().trim() === value ? matches[0] : undefined);
    if (!product) {
      if (matches.length && this.find().trim() === value) return this.say(this.i18n.t('Choose the item in the list below.'));
      return this.say(this.i18n.t('Not in this count: {code}', { code: value }), false);
    }
    if (this.oneByOne() && product.unit === 'unit') {
      this.find.set('');
      const counted = round3((this.countedOf()[product.id]?.counted ?? 0) + 1);
      this.keep({ productId: product.id, counted });
      return this.say(`${this.nameOf(product)}: ${this.amount(counted, product.unit)}`);
    }
    this.choose(product);
  }

  protected nameOf(product: Names): string {
    return nameIn(product, this.i18n.language());
  }

  protected choose(product: { id: string }): void {
    this.find.set('');
    this.message.set('');
    this.typed = '';
    this.camera.set(false);
    this.currentId.set(product.id);
    setTimeout(() => {
      this.amountField()?.nativeElement.focus();
      this.amountField()?.nativeElement.scrollIntoView({ block: 'center' });
    });
  }

  protected write(product: Names & { id: string; unit: StockUnit }, more: boolean): void {
    const value = readQuantity(this.typed, product.unit, true);
    if (value === null) return this.say(this.i18n.t(product.unit === 'kg' ? 'Enter a quantity, 0 if there is none.' : 'Enter a whole quantity, 0 if there is none.'), false);
    const counted = more ? round3((this.countedOf()[product.id]?.counted ?? 0) + value) : value;
    this.keep({ productId: product.id, counted });
    this.currentId.set('');
    this.say(`${this.nameOf(product)}: ${this.amount(counted, product.unit)}`);
  }

  /** Sends the pages the server does not have yet, one after the other. */
  private send(): Promise<void> {
    this.sending ??= this.sendAll().finally(() => (this.sending = null));
    return this.sending;
  }

  private async sendAll(): Promise<void> {
    while (navigator.onLine) {
      const saved = this.saved();
      const page = saved?.draft.unsent[0];
      if (!saved || page === undefined) return;
      const lines = pageLines(saved.draft, page);
      try {
        await Promise.race([this.stock.sendPage(this.countId, saved.draft.device, page, lines), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), SEND_WAIT_MS))]);
      } catch (error) {
        // Refused: the count was closed meanwhile. No connection: tried again with the next answer.
        if ((error as { code?: string }).code === 'permission-denied') this.error.set(this.inventory.message('ZINV-CNT-001', 'This count is closed. Reload the page.'));
        return;
      }
      const now = this.saved();
      if (!now) return;
      const record = { ...now, draft: confirmPage(now.draft, page, lines) };
      this.saved.set(record);
      this.store(record);
    }
  }

  protected async finish(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      clearTimeout(this.timer);
      await this.sending;
      await this.send();
      const draft = this.saved()?.draft;
      if (!draft || draft.unsent.length) {
        if (!this.error()) this.error.set(this.inventory.message('ZINV-CNT-002', 'Some counted lines are still on this phone. Connect to the internet and try again.'));
        return;
      }
      await this.inventory.call('submitCount', { countId: this.countId, device: draft.device, lines: draft.lines.length });
      this.toast.success(this.i18n.t('The count is finished.'));
      await this.load();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  // ---------------------------------------------------------- checking

  protected tick(productId: string): void {
    const next = new Set(this.unticked());
    if (!next.delete(productId)) next.add(productId);
    this.unticked.set(next);
  }

  private async act(op: string, data: Record<string, unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.inventory.call(op, { countId: this.countId, ...data });
      this.unticked.set(new Set());
      this.toast.success(this.i18n.t('Saved.'));
      await this.load();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  private review(data: Record<string, unknown>): Promise<void> {
    return this.act('reviewCount', data);
  }
  protected again(): Promise<void> {
    return this.act('reviewCount', { productIds: [...this.unticked()] });
  }
  protected approve(): Promise<void> {
    return this.act('approveCount', { skip: [...this.unticked()] });
  }
  private async cancel(): Promise<void> {
    if (window.confirm(this.i18n.t('Cancel this count? The stock does not change.'))) await this.act('cancelCount', {});
  }

  protected tiles(sum: Record<string, number>): { label: string; text: string }[] {
    if (this.verify()) {
      return [
        { label: 'Seen', text: String(sum['found']) },
        { label: 'Missing', text: String(sum['missing']) },
        { label: 'Belongs elsewhere', text: String(sum['elsewhere']) },
        { label: 'Unknown tags', text: String(sum['unknown']) },
      ];
    }
    return [
      { label: 'Items counted', text: String(sum['counted']) },
      { label: 'Differences', text: String(sum['differences']) },
      { label: 'Value of the differences', text: this.price(sum['value']) },
      { label: 'Not counted', text: String(sum['uncounted']) },
    ];
  }
  protected readonly verified = computed(() => {
    const found = this.result();
    if (!found) return [];
    return [
      { title: 'Missing', lines: found.missing.map((item) => ({ ...item, place: '' })) },
      { title: 'Belongs elsewhere', lines: found.elsewhere.map((item) => ({ ...item, place: item.storeName })) },
      { title: 'Unknown tags', lines: found.unknownTags.map((tag) => ({ ciId: '', tag, name: '—', place: '' })) },
    ];
  });

  protected amount(value: number, unit: StockUnit): string {
    return quantity(value, unit, this.i18n.language());
  }
  protected difference(value: number, unit: StockUnit): string {
    return signed(value, unit, this.i18n.language());
  }
  protected people(list: { name: string; counted: number }[], unit: StockUnit): string {
    return list.map((person) => `${person.name} ${this.amount(person.counted, unit)}`).join(' + ');
  }
  protected price(value: number): string {
    return money(value, this.inventory.settings()?.currency ?? 'XAF', this.i18n.language());
  }
}
