import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { STATUS_LABELS } from '../inventory-model';
import { InventoryService } from '../inventory.service';
import type { NamedLink, PictureComparison } from './saved-pictures.component';

/** What changed between two saved pictures of an item, or since one. */
@Component({
  selector: 'app-picture-result',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    <div class="mt-2 rounded-xl bg-slate-50 p-3" data-testid="picture-result">
      @for (group of groups(); track group.title) {
        <strong class="mt-1 block text-navy">{{ group.title | t }}</strong>
        <ul class="m-0 list-disc pl-5">@for (line of group.lines; track $index) { <li class="break-words">{{ line }}</li> }</ul>
      } @empty { <p class="m-0">{{ 'Nothing has changed.' | t }}</p> }
      @if (result().capped) { <p class="mt-2 mb-0 text-xs text-slate-500">{{ 'There were more than 300 items or 600 links: some are not compared.' | t }}</p> }
    </div>
  `,
})
export class PictureResultComponent {
  readonly result = input.required<PictureComparison>();
  private readonly inventory = inject(InventoryService);
  private readonly i18n = inject(I18nService);

  protected readonly groups = computed(() => {
    const result = this.result();
    const status = (value: string) => this.i18n.t(STATUS_LABELS[value] ?? value);
    const link = (item: NamedLink) => `${item.fromName} ${this.inventory.label(this.inventory.relationshipTypes().find((type) => type.id === item.type)?.label) || item.type} ${item.toName}`;
    return [
      { title: 'New', lines: result.added.map((node) => node.name) },
      { title: 'No longer there', lines: result.removed.map((node) => node.name) },
      { title: 'Another status', lines: result.changed.map((node) => `${node.name}: ${status(node.before)} → ${status(node.after)}`) },
      { title: 'New links', lines: result.linksAdded.map(link) },
      { title: 'Links that ended', lines: result.linksRemoved.map(link) },
    ].filter((group) => group.lines.length);
  });
}
