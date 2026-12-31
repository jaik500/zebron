import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

import { Role } from '../educore-model';
import { HomeBlockComponent } from './home-block.component';
import { HomeWidget, WidgetSize, visibleWidgets } from './home-model';

/** On phones every block has the full width. */
const SPAN: Record<WidgetSize, string> = { s: 'md:col-span-3 lg:col-span-4', m: 'md:col-span-6 lg:col-span-6', l: 'md:col-span-6 lg:col-span-8', f: 'md:col-span-6 lg:col-span-12' };

/** The blocks of the school home for some roles, each read only when it comes into view. */
@Component({
  selector: 'app-home-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HomeBlockComponent],
  template: `
    <div class="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-6 md:gap-4 lg:grid-cols-12" data-testid="home-grid">
      @for (widget of shown(); track widget.id) {
        <div class="min-w-0" [class]="span[widget.size]" [class.hidden]="gone().has(widget.id)">
          @defer (on viewport) {
            <app-home-block [widget]="widget" [roles]="roles()" (empty)="hide(widget.id, $event)" />
          } @placeholder {
            <div class="card h-24 rounded-2xl border border-slate-200 bg-white" aria-hidden="true"></div>
          }
        </div>
      }
    </div>
  `,
})
export class HomeGridComponent {
  readonly widgets = input.required<readonly HomeWidget[]>();
  readonly roles = input.required<readonly Role[]>();
  protected readonly span = SPAN;
  protected readonly shown = computed(() => visibleWidgets(this.widgets(), this.roles()));
  protected readonly gone = signal<ReadonlySet<string>>(new Set());

  protected hide(id: string, empty: boolean): void {
    if (this.gone().has(id) === empty) return;
    this.gone.update((before) => new Set(empty ? [...before, id] : [...before].filter((item) => item !== id)));
  }
}
