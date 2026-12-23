import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Ci, STATUS_LABELS } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';

interface Picture {
  id: string;
  name: string;
  byName: string;
  count: number;
  capped: boolean;
  at: number | null;
}
interface Node {
  key: string;
  name: string;
}
interface NamedLink {
  from: string;
  type: string;
  to: string;
  fromName: string;
  toName: string;
}
export interface PictureComparison {
  added: Node[];
  removed: Node[];
  changed: { key: string; name: string; before: string; after: string }[];
  linksAdded: NamedLink[];
  linksRemoved: NamedLink[];
  capped: boolean;
}

/** Under the map (design 7.5): keep what surrounds an item today, and see later what has changed. */
@Component({
  selector: 'app-saved-pictures',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, MatIconModule, TranslatePipe],
  template: `
    <section class="card mt-4 p-4 sm:p-5" data-testid="pictures">
      <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Saved pictures' | t }}</h3>
      <p class="hint m-0 mt-1">{{ 'A saved picture keeps what this item needs and what needs it, as it is today. Compare it later to see what has changed. People are not in it. Kept 3 years.' | t }}</p>
      <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
        @for (picture of pictures(); track picture.id) {
          <li class="py-2.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="min-w-0 flex-1 basis-48 break-words"><strong>{{ picture.name }}</strong><span class="block text-xs text-slate-500">{{ picture.at | date: 'medium' }} · {{ picture.byName }} · {{ (picture.count === 1 ? '1 item' : '{count} items') | t: { count: picture.count } }}</span></span>
              <button type="button" class="btn btn-small" [disabled]="busy()" (click)="compare(picture)" data-testid="picture-compare">{{ 'Compare with today' | t }}</button>
              @if (inventory.isAdmin()) { <button type="button" class="text-red-700" [disabled]="busy()" (click)="deleting.set(picture.id)" [attr.aria-label]="'Delete this picture' | t"><mat-icon>delete</mat-icon></button> }
            </div>
            @if (deleting() === picture.id) {
              <div class="mt-2 flex flex-wrap items-center gap-2"><span>{{ 'Delete this picture? This cannot be undone.' | t }}</span><button type="button" class="btn btn-small btn-risk" (click)="remove(picture)">{{ 'Yes, delete it' | t }}</button><button type="button" class="btn btn-small" (click)="deleting.set('')">{{ 'No' | t }}</button></div>
            }
            @if (result()?.id === picture.id) {
              <div class="mt-2 rounded-xl bg-slate-50 p-3" data-testid="picture-result">
                @for (group of groups(); track group.title) {
                  <strong class="mt-1 block text-navy">{{ group.title | t }}</strong>
                  <ul class="m-0 list-disc pl-5">@for (line of group.lines; track $index) { <li class="break-words">{{ line }}</li> }</ul>
                } @empty { <p class="m-0">{{ 'Nothing has changed.' | t }}</p> }
                @if (result()!.capped) { <p class="hint mt-2">{{ 'There were more than 300 items or 600 links: some are not compared.' | t }}</p> }
              </div>
            }
          </li>
        } @empty { @if (loaded()) { <li class="py-2 text-slate-500">{{ 'No saved pictures yet.' | t }}</li> } }
      </ul>
      @if (inventory.isAdmin()) {
        <form class="mt-2 flex flex-wrap items-end gap-2" (ngSubmit)="save()">
          <label class="field min-w-0 flex-1">{{ 'Name' | t }}<input name="name" maxlength="80" required [(ngModel)]="name" [placeholder]="'For example Before the move' | t" data-testid="picture-name" /></label>
          <button type="submit" class="btn" [disabled]="busy()" data-testid="picture-save"><mat-icon>photo_camera_back</mat-icon>{{ (busy() ? 'Saving…' : 'Save a picture') | t }}</button>
        </form>
      }
      @if (error()) { <p class="error mt-2" role="alert">{{ error() }}</p> }
    </section>
  `,
  styles: [FIELD_STYLES],
})
export class SavedPicturesComponent {
  readonly ci = input.required<Ci>();
  protected readonly inventory = inject(InventoryService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly pictures = signal<Picture[]>([]);
  protected readonly loaded = signal(false);
  protected readonly result = signal<(PictureComparison & { id: string }) | null>(null);
  protected readonly deleting = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected name = '';

  protected readonly groups = computed(() => {
    const result = this.result();
    if (!result) return [];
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

  constructor() {
    effect(() => {
      const id = this.ci().id;
      untracked(() => void this.load(id));
    });
  }

  private async load(ciId: string): Promise<void> {
    try {
      const found = await getDocs(query(collection(this.inventory.database(), 'tenants', this.inventory.organizationId(), 'baselines'), where('ciId', '==', ciId), orderBy('at', 'desc'), limit(20)));
      this.pictures.set(found.docs.map((item) => ({ id: item.id, name: item.get('name') ?? '', byName: item.get('byName') ?? '', count: item.get('count') ?? 0, capped: item.get('capped') === true, at: item.get('at')?.toMillis?.() ?? null })));
      this.loaded.set(true);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected save(): void {
    void this.run(async () => {
      await this.inventory.call('saveBaseline', { ciId: this.ci().id, name: this.name });
      this.name = '';
      await this.load(this.ci().id);
      this.toast.success(this.i18n.t('Saved.'));
    });
  }
  protected compare(picture: Picture): void {
    void this.run(async () => this.result.set({ ...(await this.inventory.call<PictureComparison>('compareBaseline', { baselineId: picture.id })), id: picture.id }));
  }
  protected remove(picture: Picture): void {
    void this.run(async () => {
      await this.inventory.call('deleteBaseline', { baselineId: picture.id });
      this.pictures.update((list) => list.filter((item) => item.id !== picture.id));
      this.deleting.set('');
    });
  }

  private async run(work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
