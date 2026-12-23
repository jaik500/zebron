import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CatalogueChoice } from './purchase-model';
import { PurchaseService } from './purchase.service';

/** A text field that proposes entries of the catalogue while a person types. What they type stays when they choose none. */
@Component({
  selector: 'app-catalogue-find',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    <input type="text" [ngModel]="value()" (ngModelChange)="typed($event)" [ngModelOptions]="{ standalone: true }" autocomplete="off" maxlength="160" [placeholder]="placeholder() | t" [attr.aria-label]="label() | t"
      class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" data-testid="catalogue-find" />
    @if (matches().length) {
      <ul class="m-0 mt-1 list-none divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white p-0 text-sm" data-testid="catalogue-matches">
        @for (item of matches(); track item.itemId) {
          <li><button type="button" class="w-full px-3 py-2.5 text-left hover:bg-brand-faint" (click)="choose(item)">{{ item.name }} <span class="text-xs text-slate-500">{{ (item.kind === 'stock' ? 'Stock' : 'Equipment and others') | t }}@if (item.detail) { · {{ item.detail }} }</span></button></li>
        }
      </ul>
    }
  `,
})
export class CatalogueFindComponent {
  private readonly purchases = inject(PurchaseService);
  readonly value = model('');
  readonly label = input('What do you need?');
  readonly placeholder = input('Name of the item');
  /** Members do not see the catalogue: they only type. */
  readonly search = input(true);
  readonly picked = output<CatalogueChoice>();

  protected readonly matches = signal<CatalogueChoice[]>([]);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected typed(value: string): void {
    this.value.set(value);
    clearTimeout(this.timer);
    if (!this.search() || value.trim().length < 2) return this.matches.set([]);
    this.timer = setTimeout(() => {
      this.purchases.catalogue(value).then(
        (found) => value === this.value() && this.matches.set(found),
        // Typing goes on without proposals.
        () => this.matches.set([]),
      );
    }, 400);
  }

  protected choose(item: CatalogueChoice): void {
    this.matches.set([]);
    this.value.set(item.name);
    this.picked.emit(item);
  }
}
