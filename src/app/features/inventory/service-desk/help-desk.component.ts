import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { ChangeListComponent } from './change-list.component';
import { ProblemListComponent } from './problem-list.component';
import { ResponseTimesComponent } from './response-times.component';
import { ServiceOffersComponent } from './service-offers.component';

/** Help desk (design 15.9), for managers: response times, problems, planned changes and the services people can ask for. */
@Component({
  selector: 'app-help-desk',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe, ChangeListComponent, ProblemListComponent, ResponseTimesComponent, ServiceOffersComponent],
  template: `
    @if (!inventory.isManager()) {
      <p class="card m-0 p-5 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <nav class="mb-4 flex flex-wrap gap-2" [attr.aria-label]="'Help desk' | t">
        @for (item of sections; track item.id) {
          <a class="btn btn-small" [class.btn-main]="section() === item.id" [attr.aria-current]="section() === item.id ? 'page' : null" [routerLink]="[]" [queryParams]="{ section: item.id }" [attr.data-testid]="'desk-' + item.id">{{ item.label | t }}</a>
        }
      </nav>
      @switch (section()) {
        @case ('problems') { <app-problem-list /> }
        @case ('changes') { <app-change-list /> }
        @case ('services') { <app-service-offers /> }
        @default { <app-response-times /> }
      }
    }
  `,
  styles: [FIELD_STYLES],
})
export class HelpDeskComponent {
  protected readonly inventory = inject(InventoryService);
  protected readonly sections = [
    { id: 'times', label: 'Response times' },
    { id: 'problems', label: 'Problems' },
    { id: 'changes', label: 'Planned changes' },
    { id: 'services', label: 'Services' },
  ];
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly section = computed(() => this.sections.find((item) => item.id === this.query()?.get('section'))?.id ?? 'times');

  constructor() {
    inject(InventoryBar).use({});
  }
}
