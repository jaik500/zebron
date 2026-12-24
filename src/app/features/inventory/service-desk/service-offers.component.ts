import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { readPrice } from '../purchasing/purchase-model';
import { ItemFindComponent } from './item-find.component';
import { MAX_QUESTIONS, ServiceOffer } from './service-desk-model';
import { ServiceDeskService } from './service-desk.service';
import { Work } from './work';

type Entry = Pick<ServiceOffer, 'id' | 'name' | 'description' | 'approval' | 'days' | 'ciId' | 'ciName' | 'active'> & { cost: string; doerUid: string; questions: { text: string }[] };

/** The services people can ask for, kept by managers. */
@Component({
  selector: 'app-service-offers',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe, ItemFindComponent],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <p class="m-0 min-w-0 flex-1 basis-64 text-sm text-slate-600">{{ 'What people of your organization can ask for: a new laptop, an email account, access to a room. They find it under Requests, “Ask for a service”.' | t }}</p>
      @if (!entry()) { <button type="button" class="btn btn-small btn-main" (click)="edit(null)" data-testid="offer-new"><mat-icon>add</mat-icon>{{ 'Add a service' | t }}</button> }
    </div>
    @if (entry(); as e) {
      <form class="card mt-3 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" (ngSubmit)="save()" data-testid="offer-form">
        <label class="field">{{ 'Name of the service' | t }}<input name="name" maxlength="80" required [(ngModel)]="e.name" data-testid="offer-name" /></label>
        <label class="field">{{ 'Who does it' | t }}
          <select name="doer" [(ngModel)]="e.doerUid" data-testid="offer-doer"><option value="">{{ 'Any manager' | t }}</option>@for (person of people(); track person.uid) { <option [value]="person.uid">{{ person.name }}</option> }</select>
        </label>
        <label class="field sm:col-span-2">{{ 'What the person gets (optional)' | t }}<textarea name="description" rows="2" maxlength="500" [(ngModel)]="e.description"></textarea></label>
        <label class="field">{{ 'Cost (optional)' | t }} ({{ currency() }})<input name="cost" inputmode="decimal" [(ngModel)]="e.cost" data-testid="offer-cost" /><span class="hint">{{ 'Used to choose who approves, as for a purchase.' | t }}</span></label>
        <label class="field">{{ 'Usual number of days (optional)' | t }}<input name="days" type="number" min="0" max="365" step="1" [(ngModel)]="e.days" /></label>
        <fieldset class="m-0 grid gap-2 border-0 p-0 sm:col-span-2">
          <legend class="mb-1 p-0 text-[0.8125rem] font-semibold">{{ 'Questions to ask (up to 5)' | t }}</legend>
          @for (question of e.questions; track $index) {
            <div class="flex items-center gap-2"><input class="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm" [name]="'q' + $index" maxlength="120" [(ngModel)]="question.text" [placeholder]="'For example: for which software?' | t" [attr.aria-label]="'Question {number}' | t: { number: $index + 1 }" data-testid="offer-question" /><button type="button" class="text-red-700" (click)="e.questions.splice($index, 1)" [attr.aria-label]="'Remove' | t"><mat-icon>delete</mat-icon></button></div>
          }
          @if (e.questions.length < max) { <button type="button" class="btn btn-small justify-self-start" (click)="e.questions.push({ text: '' })" data-testid="offer-question-add"><mat-icon>add</mat-icon>{{ 'Add a question' | t }}</button> }
        </fieldset>
        <div class="sm:col-span-2">
          @if (e.ciId) {
            <p class="m-0 flex items-center gap-2 text-sm">{{ 'Item it is about' | t }}: <strong class="min-w-0 break-words">{{ e.ciName }}</strong><button type="button" class="btn btn-small" (click)="about('', '')">{{ 'Choose another' | t }}</button></p>
          } @else { <app-item-find [label]="'Item it is about (optional)' | t" (picked)="about($event.id, $event.name)" /> }
        </div>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="approval" [(ngModel)]="e.approval" data-testid="offer-approval" />{{ 'Needs approval' | t }}</label>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="active" [(ngModel)]="e.active" />{{ 'People can ask for it' | t }}</label>
        @if (work.error()) { <p class="error sm:col-span-2" role="alert">{{ work.error() }}</p> }
        <div class="flex gap-2 sm:col-span-2"><button type="submit" class="btn btn-main" [disabled]="work.busy()" data-testid="offer-save">{{ (work.busy() ? 'Saving…' : 'Save') | t }}</button><button type="button" class="btn" (click)="entry.set(null)">{{ 'Cancel' | t }}</button></div>
      </form>
    } @else if (work.error()) { <p class="error mt-3" role="alert">{{ work.error() }}</p> }
    @if (offers(); as list) {
      <ul class="card m-0 mt-3 list-none divide-y divide-slate-100 overflow-hidden p-0 text-sm" data-testid="offers">
        @for (offer of list; track offer.id) {
          <li class="flex items-start gap-3 px-3 py-2.5" [class.opacity-60]="!offer.active">
            <span class="min-w-0 flex-1"><strong class="block break-words text-navy">{{ offer.name }}</strong><span class="block text-xs text-slate-500">{{ offer.doer?.name || ('Any manager' | t) }} · {{ (offer.approval ? 'Needs approval' : 'No approval') | t }}@if (offer.cost) { · {{ price(offer.cost) }} }@if (!offer.active) { · {{ 'Switched off' | t }} }</span></span>
            <button type="button" class="btn btn-small" (click)="edit(offer)">{{ 'Edit' | t }}</button>
          </li>
        } @empty { <li class="p-8 text-center text-slate-600">{{ 'No services yet.' | t }}</li> }
      </ul>
    } @else if (!work.error()) { <div class="mt-3 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> }
  `,
  styles: [FIELD_STYLES],
})
export class ServiceOffersComponent {
  private readonly inventory = inject(InventoryService);
  private readonly desk = inject(ServiceDeskService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  protected readonly work = new Work();
  protected readonly max = MAX_QUESTIONS;
  protected readonly offers = signal<ServiceOffer[] | null>(null);
  protected readonly people = signal<{ uid: string; name: string }[]>([]);
  protected readonly entry = signal<Entry | null>(null);

  constructor() {
    void this.work.run(async () => this.offers.set(await this.desk.offers(true)));
  }

  protected currency(): string {
    const currency = this.inventory.settings()?.currency ?? 'XAF';
    return currency === 'XAF' ? 'FCFA' : currency;
  }
  protected price(value: number): string {
    return money(value, this.inventory.settings()?.currency ?? 'XAF', this.i18n.language());
  }
  protected about(ciId: string, ciName: string): void {
    this.entry.update((entry) => entry && { ...entry, ciId, ciName });
  }

  protected edit(offer: ServiceOffer | null): void {
    void this.work.run(async () => {
      // The names are read once, when somebody adds or changes a service.
      if (!this.people().length) this.people.set((await this.inventory.call<{ people: { uid: string; name: string }[] }>('deskPeople')).people);
      const doer = offer?.doer;
      if (doer && !this.people().some((person) => person.uid === doer.uid)) this.people.update((list) => [...list, doer]);
      this.entry.set({
        id: offer?.id ?? requestId(), name: offer?.name ?? '', description: offer?.description ?? '', approval: offer?.approval ?? true, days: offer?.days ?? null, ciId: offer?.ciId ?? '', ciName: offer?.ciName ?? '',
        active: offer?.active ?? true, cost: offer?.cost ? String(offer.cost) : '', doerUid: doer?.uid ?? '', questions: (offer?.questions ?? []).map((text) => ({ text })),
      });
    });
  }

  protected save(): void {
    const { id, cost, doerUid, ciId, questions, ...offer } = this.entry()!;
    void this.work.run(async () => {
      await this.inventory.call('saveOffer', { offerId: id, ciId, doerUid, offer: { ...offer, cost: readPrice(cost) ?? 0, questions: questions.map((item) => item.text) } });
      this.offers.set(await this.desk.offers(true));
      this.entry.set(null);
      this.toast.success(this.i18n.t('Saved.'));
    });
  }
}
