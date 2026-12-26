import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ACTION_TYPES, CLASS_LABELS, Ci, CiClass, KIND_LABELS, LinkChoice, Relationship, groupLinks, linkChoices, other } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, Person } from '../inventory.service';
import { CameraViewComponent } from '../scan/camera-view.component';

interface Target {
  kind: string;
  id: string;
  name: string;
  detail: string;
}

/** Relationships (design 5.5): what the item uses, what depends on it, and adding or ending links. */
@Component({
  selector: 'app-relationships-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe, CameraViewComponent],
  template: `
    <section class="card p-4 sm:p-5" data-testid="relationships">
      <div class="flex flex-wrap items-center gap-2">
        <h3 class="m-0 flex-1 text-sm font-semibold text-navy">{{ 'Relationships' | t }}</h3>
        @if (ci().rel.dependents > 0) {
          <span class="pill bg-amber-100 text-amber-800">{{ 'Needed by {count}' | t: { count: ci().rel.dependents } }}</span>
        }
        @if (ci().rel.up + ci().rel.down > 0) {
          <a class="btn btn-small" [routerLink]="[]" [queryParams]="{ tab: 'map' }" data-testid="open-map"><mat-icon>account_tree</mat-icon>{{ 'Open map' | t }}</a>
        }
        @if (!adding()) {
          <button type="button" class="btn btn-small" (click)="startAdding()" data-testid="rel-add"><mat-icon>add_link</mat-icon>{{ 'Add relationship' | t }}</button>
        }
      </div>

      @if (adding()) {
        <form class="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3" (ngSubmit)="add()" data-testid="rel-form">
          <label class="field">{{ 'This item…' | t }}
            <select name="type" [ngModel]="choiceIndex()" (ngModelChange)="setChoice(+$event)" data-testid="rel-type">
              @for (item of choices(); track $index) {
                <option [value]="$index">{{ inventory.label(item.label) }}</option>
              }
            </select>
          </label>
          @if (kinds().length > 1) {
            <label class="field">{{ 'What to link' | t }}
              <select name="kind" [ngModel]="kind()" (ngModelChange)="setKind($event)">
                @for (item of kinds(); track item) {
                  <option [value]="item">{{ (item === 'ci' ? 'Another item' : kindLabels[item]) | t }}</option>
                }
              </select>
            </label>
          }
          @if (target(); as chosen) {
            <p class="m-0 flex items-center gap-2 rounded-lg bg-brand-soft px-3 py-2 text-sm">
              <span class="min-w-0 flex-1 truncate"><strong>{{ chosen.name }}</strong> {{ chosen.detail }}</span>
              <button type="button" class="shrink-0 font-semibold text-brand hover:underline" (click)="target.set(null)">{{ 'Change' | t }}</button>
            </p>
          } @else {
            <div class="flex items-end gap-2">
              <label class="field flex-1">{{ (kind() === 'ci' ? 'Search by name, tag or serial number' : 'Search by name') | t }}
                <input name="search" type="search" [ngModel]="search()" (ngModelChange)="find($event)" autocomplete="off" data-testid="rel-search" />
              </label>
              @if (kind() === 'ci') {
                <button type="button" class="btn" (click)="camera.set(!camera())" [attr.aria-pressed]="camera()" [attr.aria-label]="'Scan' | t"><mat-icon>qr_code_scanner</mat-icon></button>
              }
            </div>
            @if (camera()) {
              <app-camera-view (scanned)="scanned($event)" />
            }
            <ul class="m-0 max-h-48 list-none overflow-y-auto rounded-lg border border-slate-200 p-0 text-sm">
              @for (item of found(); track item.id) {
                <li><button type="button" class="w-full px-3 py-2 text-left hover:bg-brand-faint" (click)="target.set(item)" data-testid="rel-found"><strong>{{ item.name }}</strong>&ngsp;<span class="text-xs text-slate-500">{{ item.detail }}</span></button></li>
              } @empty {
                <li class="px-3 py-2 text-slate-500">{{ (searching() ? 'Loading…' : search().trim() || kind() !== 'ci' ? 'Nothing matches.' : 'Type at least 2 letters.') | t }}</li>
              }
            </ul>
          }
          <label class="field">{{ 'Note (optional)' | t }}<input name="note" [(ngModel)]="note" maxlength="300" /></label>
          @if (loop(); as names) {
            <div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert" data-testid="rel-loop">
              <p class="m-0">{{ 'This link makes a loop: {names}. A failure would then seem to affect everything in it.' | t: { names: names.join(' → ') } }} <span translate="no">(ZINV-REL-003)</span></p>
              <button type="button" class="btn btn-small mt-2" (click)="add(true)" [disabled]="busy()">{{ 'Add anyway' | t }}</button>
            </div>
          }
          @if (error()) {
            <p class="error" role="alert">{{ error() }}</p>
          }
          <div class="flex gap-2">
            <button type="submit" class="btn btn-small btn-main" [disabled]="busy() || !target()" data-testid="rel-save">{{ (busy() ? 'Saving…' : 'Add') | t }}</button>
            <button type="button" class="btn btn-small" (click)="adding.set(false)">{{ 'Cancel' | t }}</button>
          </div>
        </form>
      } @else if (error()) {
        <p class="error mt-2" role="alert">{{ error() }}</p>
      }

      @for (side of sides(); track side.title) {
        <h4 class="m-0 mt-4 text-xs font-semibold tracking-wide text-slate-500 uppercase">{{ side.title | t }}</h4>
        @for (group of side.groups; track $index) {
          <div class="mt-1.5 text-sm">
            <p class="m-0 text-slate-600 first-letter:uppercase">{{ inventory.label(group.label) }}</p>
            <ul class="m-0 list-none p-0">
              @for (link of group.links; track link.id) {
                <li class="flex flex-wrap items-center gap-x-2 py-1 pl-3">
                  @if (far(link).kind === 'ci') {
                    <a [routerLink]="[base(), 'item', far(link).id]" class="font-semibold text-brand hover:underline">{{ far(link).name }}</a>
                  } @else {
                    <strong>{{ far(link).name }}</strong>
                  }
                  @if (link.loop) { <span class="pill bg-amber-100 text-amber-800">{{ 'Loop' | t }}</span> }
                  <span class="text-xs text-slate-500" [title]="link.createdByName">
                    {{ link.startDate | date: 'mediumDate' }}@if (link.endDate) { → {{ link.endDate | date: 'mediumDate' }} }@if (link.createdByName) { · {{ link.createdByName }} }
                  </span>
                  @if (link.note) { <span class="w-full text-xs text-slate-600">{{ link.note }}</span> }
                  @if (link.active && canChange(link)) {
                    <span class="ml-auto flex gap-2">
                      <button type="button" class="text-xs font-semibold text-brand hover:underline" (click)="editNote(link)">{{ 'Note' | t }}</button>
                      <button type="button" class="text-xs font-semibold text-red-700 hover:underline" (click)="end(link)" data-testid="rel-end">{{ (ending() === link.id ? 'End this link?' : 'End') | t }}</button>
                    </span>
                  }
                  @if (editing() === link.id) {
                    <span class="flex w-full gap-2 py-1">
                      <input class="h-9 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm" [(ngModel)]="editedNote" maxlength="300" [attr.aria-label]="'Note' | t" />
                      <button type="button" class="btn btn-small" (click)="saveNote(link)" [disabled]="busy()">{{ 'Save' | t }}</button>
                    </span>
                  }
                </li>
              }
            </ul>
          </div>
        }
      } @empty {
        @if (!loading()) { <p class="m-0 mt-2 text-sm text-slate-500">{{ 'No links yet. Link what this item depends on, to see later what a failure affects.' | t }}</p> }
      }

      <button type="button" class="mt-3 text-xs font-semibold text-brand hover:underline" (click)="toggleEnded()" [attr.aria-expanded]="showEnded()">{{ (showEnded() ? 'Hide ended links' : 'Show ended links') | t }}</button>
    </section>
  `,
  styles: [FIELD_STYLES],
})
export class RelationshipsPanelComponent {
  readonly ci = input.required<Ci>();
  readonly changed = output<void>();
  protected readonly inventory = inject(InventoryService);

  protected readonly kindLabels = KIND_LABELS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  private readonly key = computed(() => `ci_${this.ci().id}`);
  private readonly links = signal<Relationship[]>([]);
  private readonly ended = signal<Relationship[]>([]);
  protected readonly loading = signal(true);
  protected readonly showEnded = signal(false);
  protected readonly adding = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly loop = signal<string[] | null>(null);
  protected readonly ending = signal('');
  protected readonly editing = signal('');
  protected readonly camera = signal(false);
  protected editedNote = '';
  protected note = '';

  protected readonly choices = computed<LinkChoice[]>(() => linkChoices(this.inventory.relationshipTypes(), this.ci().class));
  protected readonly choiceIndex = signal(0);
  private readonly choice = computed(() => this.choices()[this.choiceIndex()] ?? this.choices()[0]);
  /** 'ci' for other items, and person, team, … when the type allows them. */
  protected readonly kinds = computed(() => {
    const others = this.choice()?.others ?? [];
    const ends = others.filter((kind) => !(kind in CLASS_LABELS) && (kind !== 'person' || this.inventory.isManager()));
    return [...(others.some((kind) => kind in CLASS_LABELS) ? ['ci'] : []), ...ends];
  });
  protected readonly kind = signal('ci');
  protected readonly search = signal('');
  protected readonly searching = signal(false);
  protected readonly found = signal<Target[]>([]);
  protected readonly target = signal<Target | null>(null);
  private people: Person[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected readonly sides = computed(() => {
    const types = this.inventory.relationshipTypes();
    const { up, down } = groupLinks(this.links(), this.key(), types);
    const past = this.showEnded() ? groupLinks(this.ended(), this.key(), types) : { up: [], down: [] };
    return [
      { title: 'This item depends on or uses', groups: up },
      { title: 'Depends on this item', groups: down },
      { title: 'Ended links', groups: [...past.up, ...past.down] },
    ].filter((side) => side.groups.length);
  });

  constructor() {
    // Read again when the item was changed (assigned, moved, …).
    effect(() => {
      this.ci();
      untracked(() => void this.load());
    });
    this.inventory.loadRelationshipTypes().catch(() => undefined);
  }

  private async load(): Promise<void> {
    try {
      this.links.set(await this.inventory.links(this.key()));
      if (this.showEnded()) this.ended.set(await this.inventory.links(this.key(), false));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected far(link: Relationship) {
    return other(link, this.key());
  }

  protected canChange(link: Relationship): boolean {
    return !ACTION_TYPES.includes(link.type) && (!link.personal || this.inventory.isManager());
  }

  protected async toggleEnded(): Promise<void> {
    this.showEnded.update((shown) => !shown);
    if (this.showEnded()) await this.load();
  }

  protected startAdding(): void {
    this.adding.set(true);
    this.error.set('');
    this.note = '';
    this.setChoice(0);
  }

  protected setChoice(index: number): void {
    this.choiceIndex.set(index);
    this.setKind(this.kinds()[0] ?? 'ci');
  }

  protected setKind(kind: string): void {
    this.kind.set(kind);
    this.target.set(null);
    this.loop.set(null);
    this.camera.set(false);
    this.search.set('');
    this.found.set([]);
    if (kind !== 'ci') void this.findNow();
  }

  protected find(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.findNow(), this.kind() === 'ci' ? 450 : 0);
  }

  private async findNow(): Promise<void> {
    const kind = this.kind();
    const wanted = this.search().trim().toLowerCase();
    this.searching.set(true);
    try {
      let found: Target[] = [];
      if (kind === 'ci') {
        if (wanted.length > 1) {
          const { items } = await this.inventory.list({ search: wanted, typeId: '', status: '', storeId: '' });
          const allowed = this.choice()?.others ?? [];
          found = items.filter((item) => item.id !== this.ci().id && allowed.includes(item.class)).map((item) => this.asTarget(item));
        }
      } else {
        let all: { id: string; name: string; jobTitle?: string }[] = [];
        if (kind === 'person') all = this.people.length ? this.people : (this.people = await this.inventory.people());
        else if (kind === 'team') all = this.inventory.settings()?.teams ?? [];
        else if (kind === 'project') all = this.inventory.settings()?.projects ?? [];
        else {
          await this.inventory.loadLists();
          all = this.inventory.locations();
        }
        found = all.filter((item) => item.name.toLowerCase().includes(wanted)).map((item) => ({ kind, id: item.id, name: item.name, detail: item.jobTitle ?? '' }));
      }
      if (kind === this.kind() && wanted === this.search().trim().toLowerCase()) this.found.set(found.slice(0, 50));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.searching.set(false);
    }
  }

  private asTarget(item: Ci): Target {
    return { kind: 'ci', id: item.id, name: item.name, detail: [item.tag, item.serial, item.storeName].filter(Boolean).join(' · ') };
  }

  protected async scanned(code: string): Promise<void> {
    this.error.set('');
    try {
      const found = await this.inventory.lookup(code);
      if (found.kind === 'ci') {
        const allowed = this.choice()?.others ?? [];
        if (!allowed.includes(found.ci.class as CiClass)) {
          this.error.set(this.inventory.message('ZINV-REL-004', 'This relationship type cannot join these two items.'));
          return;
        }
        this.target.set(this.asTarget(found.ci));
        this.camera.set(false);
      } else this.error.set(this.inventory.message('ZINV-TAG-002', 'Not found in this organization: {tag}', { tag: code }));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async add(confirmLoop = false): Promise<void> {
    const choice = this.choice();
    const target = this.target();
    if (this.busy() || !choice || !target) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const result = await this.inventory.call<{ loop?: string[] }>('link', {
        ciId: this.ci().id,
        typeId: choice.typeId,
        reverse: choice.reverse,
        target: { kind: target.kind, id: target.id },
        note: this.note.trim(),
        confirmLoop,
      });
      this.loop.set(result.loop ?? null);
      if (!result.loop) {
        this.adding.set(false);
        this.changed.emit();
      }
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** The first press asks, the second ends the link. */
  protected async end(link: Relationship): Promise<void> {
    if (this.ending() !== link.id) {
      this.ending.set(link.id);
      return;
    }
    await this.change(() => this.inventory.call('unlink', { relId: link.id }));
    this.ending.set('');
  }

  protected editNote(link: Relationship): void {
    this.editing.set(this.editing() === link.id ? '' : link.id);
    this.editedNote = link.note;
  }

  protected async saveNote(link: Relationship): Promise<void> {
    await this.change(() => this.inventory.call('linkNote', { relId: link.id, note: this.editedNote.trim() }));
    this.editing.set('');
  }

  private async change(work: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      this.changed.emit();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
