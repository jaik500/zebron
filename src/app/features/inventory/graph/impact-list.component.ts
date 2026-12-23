import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Ci, STATUS_CLASSES, STATUS_LABELS } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { GraphNode, IMPACT_ITEMS, IMPACT_LEVELS, Impact, findImpact, isItem, isTroubled, statusOf } from './graph-model';

/** What is affected when an item is unavailable (design 5.7 and 7.4), grouped. Read when it is shown. */
@Component({
  selector: 'app-impact-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe],
  template: `
    <div class="text-sm" aria-live="polite" data-testid="impact-list">
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      } @else if (impact(); as found) {
        @if (found.total === 0 && !found.locations.length) {
          <p class="m-0 text-slate-600">{{ 'Nothing else is affected.' | t }}</p>
        } @else {
          <p class="m-0 text-slate-600" data-testid="impact-summary">
            {{ (found.levels > 1 ? 'Affected: {count}, up to {levels} steps away.' : 'Affected: {count}.') | t: { count: found.total, levels: found.levels } }}
            @if (found.openTickets) { {{ 'Open tickets on them: {count}.' | t: { count: found.openTickets } }} }
          </p>
          @for (group of groups(); track group.title) {
            <h4 class="m-0 mt-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">{{ group.title | t }} ({{ group.nodes.length }})</h4>
            <ul class="m-0 mt-1 list-none p-0">
              @for (node of group.nodes; track node.key) {
                <li class="flex flex-wrap items-center gap-x-2 gap-y-1 py-1">
                  @if (isItem(node.key) && links()) {
                    <a [routerLink]="[base(), 'item', node.id]" class="font-semibold break-words text-brand hover:underline">{{ node.name }}</a>
                  } @else {
                    <strong class="break-words">{{ node.name }}</strong>
                  }
                  @if (node.ci?.importance === 'high') { <span class="pill bg-red-100 text-red-800">{{ 'High importance' | t }}</span> }
                  @if (isTroubled(node)) { <span class="pill" [class]="statusClasses[statusOf(node)]">{{ statusLabels[statusOf(node)] | t }}</span> }
                  @if (node.ci?.tickets?.open; as open) {
                    <span class="inline-flex items-center gap-0.5 text-xs text-slate-600"><mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">confirmation_number</mat-icon>{{ 'Open tickets: {count}' | t: { count: open } }}</span>
                  }
                </li>
              }
            </ul>
          }
          @if (found.locations.length) {
            <h4 class="m-0 mt-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">{{ 'Locations' | t }} ({{ found.locations.length }})</h4>
            <p class="m-0 mt-1">{{ found.locations.join(', ') }}</p>
          }
        }
        @if (found.capped) {
          <p class="m-0 mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900" data-testid="impact-capped">
            {{ (found.more ? 'More is affected: +{more} links were not followed. This list stops at {levels} steps and {items} items.' : 'More may be affected. This list stops at {levels} steps and {items} items.') | t: { more: found.more, levels: maxLevels, items: maxItems } }}
          </p>
        }
        @if (!inventory.isManager()) {
          <p class="hint mt-2">{{ 'People are shown to managers only.' | t }}</p>
        }
      } @else {
        <div class="h-16 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div>
      }
    </div>
  `,
  styles: [FIELD_STYLES],
})
export class ImpactListComponent {
  readonly ci = input.required<Ci>();
  /** Names open the record (not from inside a dialog). */
  readonly links = input(true);
  protected readonly inventory = inject(InventoryService);

  protected readonly isItem = isItem;
  protected readonly isTroubled = isTroubled;
  protected readonly statusOf = statusOf;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusClasses = STATUS_CLASSES;
  protected readonly maxLevels = IMPACT_LEVELS;
  protected readonly maxItems = IMPACT_ITEMS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly impact = signal<Impact | null>(null);
  protected readonly error = signal('');
  protected readonly groups = computed(() => {
    const impact = this.impact();
    const all: { title: string; nodes: GraphNode[] }[] = impact
      ? [
          { title: 'Services', nodes: impact.services },
          { title: 'People and teams', nodes: impact.people },
          { title: 'Other items', nodes: impact.others },
        ]
      : [];
    return all.filter((group) => group.nodes.length);
  });

  constructor() {
    effect(() => {
      const ci = this.ci();
      untracked(() => void this.load(ci));
    });
  }

  private async load(ci: Ci): Promise<void> {
    this.impact.set(null);
    this.error.set('');
    try {
      await this.inventory.loadRelationshipTypes();
      const impact = await findImpact(this.inventory.graph, ci, this.inventory.relationshipTypes());
      if (ci === this.ci()) this.impact.set(impact);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }
}
