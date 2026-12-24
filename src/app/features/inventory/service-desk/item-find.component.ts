import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Ci } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';

/** Finds one item of the register by name, tag or serial number. */
@Component({
  selector: 'app-item-find',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    <label class="field">{{ label() }}
      <input type="search" [ngModel]="search()" (ngModelChange)="typed($event)" [ngModelOptions]="{ standalone: true }" [placeholder]="'Search by name, tag or serial number' | t" autocomplete="off" data-testid="item-find" />
    </label>
    @if (search().trim().length > 1) {
      <ul class="m-0 mt-1 max-h-48 list-none divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 p-0 text-sm">
        @for (item of found(); track item.id) {
          <li><button type="button" class="w-full px-3 py-2 text-left hover:bg-brand-faint" (click)="choose(item)" data-testid="item-found"><strong>{{ item.name }}</strong>&ngsp;<span class="text-xs text-slate-500">{{ item.tag }} {{ item.storeName }}</span></button></li>
        } @empty {
          <li class="px-3 py-2 text-slate-500">{{ (searching() ? 'Loading…' : 'Nothing matches.') | t }}</li>
        }
      </ul>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ItemFindComponent {
  private readonly inventory = inject(InventoryService);
  readonly label = input('Item');
  /** Items chosen already. */
  readonly without = input<string[]>([]);
  readonly picked = output<Ci>();
  protected readonly search = signal('');
  protected readonly searching = signal(false);
  protected readonly found = signal<Ci[]>([]);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected typed(value: string): void {
    this.search.set(value);
    this.found.set([]);
    clearTimeout(this.timer);
    if (value.trim().length < 2) return;
    this.searching.set(true);
    this.timer = setTimeout(() => {
      this.inventory.list({ search: value.trim(), typeId: '', status: '', storeId: '' }).then(
        ({ items }) => {
          if (value !== this.search()) return;
          this.found.set(items.filter((item) => !this.without().includes(item.id)));
          this.searching.set(false);
        },
        () => this.searching.set(false),
      );
    }, 450);
  }

  protected choose(item: Ci): void {
    this.typed('');
    this.picked.emit(item);
  }
}
