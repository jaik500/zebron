import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { todayText } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { PurchaseService } from '../purchasing/purchase.service';
import { ServiceOffer } from './service-desk-model';
import { ServiceDeskService } from './service-desk.service';
import { Work } from './work';

/** Everyone: choose a service, answer its questions, send. With ?request= a request that was sent back is changed. */
@Component({
  selector: 'app-ask-service',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[base(), 'requests']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All requests' | t }}</a>
    <h2 class="m-0 mt-3 text-lg font-semibold text-navy">{{ 'Ask for a service' | t }}</h2>
    @if (chosen(); as offer) {
      <form class="card mt-3 grid grid-cols-1 gap-3 p-4" (ngSubmit)="send()" data-testid="ask-form">
        <div class="flex flex-wrap items-start gap-2">
          <p class="m-0 min-w-0 flex-1 text-sm"><strong class="block text-navy">{{ offer.name }}</strong>{{ offer.description }}</p>
          @if (!existing) { <button type="button" class="btn btn-small" (click)="chosen.set(null)">{{ 'Choose another' | t }}</button> }
        </div>
        @for (question of offer.questions; track $index; let index = $index) {
          <label class="field">{{ question }}<textarea rows="2" maxlength="500" required [name]="'answer' + index" [(ngModel)]="answers[index]" data-testid="ask-answer"></textarea></label>
        }
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="field">{{ 'Anything else? (optional)' | t }}<textarea name="reason" rows="2" maxlength="500" [(ngModel)]="reason"></textarea></label>
          <label class="field">{{ 'Needed by (optional)' | t }}<input name="neededBy" type="date" [min]="day" [(ngModel)]="neededBy" /></label>
        </div>
        @if (work.error()) { <p class="error" role="alert">{{ work.error() }}</p> }
        <button type="submit" class="btn btn-main justify-self-start" [disabled]="work.busy()" data-testid="ask-send">{{ (work.busy() ? 'Sending…' : 'Send') | t }}</button>
      </form>
    } @else if (offers(); as list) {
      <ul class="m-0 mt-3 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3" data-testid="ask-offers">
        @for (offer of list; track offer.id) {
          <li><button type="button" class="card h-full w-full p-4 text-left text-sm hover:border-brand" (click)="choose(offer)" data-testid="ask-offer">
            <strong class="block break-words text-navy">{{ offer.name }}</strong>
            @if (offer.description) { <span class="mt-1 block break-words text-slate-600">{{ offer.description }}</span> }
            <span class="mt-2 block text-xs text-slate-500">{{ (offer.approval ? 'Needs approval' : 'No approval') | t }}@if (offer.days !== null) { · {{ (offer.days === 1 ? 'Usually 1 day' : 'Usually {count} days') | t: { count: offer.days } }} }</span>
          </button></li>
        } @empty { <li class="card p-8 text-center text-sm text-slate-600 sm:col-span-2 lg:col-span-3">{{ 'Your organization has no services to ask for yet.' | t }}</li> }
      </ul>
    } @else if (work.error()) {
      <p class="card error mt-3 p-4" role="alert">{{ work.error() }}</p>
    } @else { <div class="mt-3 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> }
  `,
  styles: [FIELD_STYLES],
})
export class AskServiceComponent {
  private readonly inventory = inject(InventoryService);
  private readonly desk = inject(ServiceDeskService);
  private readonly purchases = inject(PurchaseService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  protected readonly existing = inject(ActivatedRoute).snapshot.queryParamMap.get('request') ?? '';
  protected readonly work = new Work();
  protected readonly day = todayText();
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly offers = signal<ServiceOffer[] | null>(null);
  protected readonly chosen = signal<ServiceOffer | null>(null);
  protected answers: string[] = [];
  protected reason = '';
  protected neededBy = '';
  private readonly id = this.existing || requestId();

  constructor() {
    inject(InventoryBar).use({});
    void this.work.run(async () => {
      const [offers, request] = await Promise.all([this.desk.offers(), this.existing ? this.purchases.request(this.existing) : null]);
      this.offers.set(offers);
      const offer = request && offers.find((item) => item.id === request.offerId);
      if (!offer) return;
      this.choose(offer);
      this.answers = offer.questions.map((question) => request.answers?.find((item) => item.question === question)?.answer ?? '');
      this.reason = request.reason;
      this.neededBy = request.neededBy;
    });
  }

  protected choose(offer: ServiceOffer): void {
    this.answers = offer.questions.map(() => '');
    this.work.error.set('');
    this.chosen.set(offer);
  }

  protected async send(): Promise<void> {
    const done = await this.work.run(() => this.inventory.call('askService', { requestId: this.id, offerId: this.chosen()!.id, answers: this.answers, reason: this.reason, neededBy: this.neededBy }));
    if (!done) return;
    this.toast.success(this.i18n.t('Your request was sent.'));
    void this.router.navigate([this.base(), 'requests', this.id], { replaceUrl: true });
  }
}
