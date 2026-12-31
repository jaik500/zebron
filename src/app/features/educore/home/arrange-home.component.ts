import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, HostListener, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ROLES, ROLE_LABELS, Role } from '../educore-model';
import { shrinkPhoto } from '../../inventory/photo';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService, requestId } from '../educore.service';
import { HomeGridComponent } from './home-grid.component';
import { HOME_LIMITS, HomeWidget, OWN_WIDGETS, SIZE_LABELS, STARTING_LAYOUTS, TEXT_LIMITS, WIDGET_INFO, WIDGET_LINES, WIDGET_ROLES, WIDGET_SIZES, WIDGET_TYPES, WidgetType, newTypes, newWidget, savedWidgets, startingWidgets } from './home-model';
import { SchoolDrawingComponent } from './school-drawing.component';

/** The owner and the head choose the blocks of the school home, their order, size and who sees them. */
@Component({
  selector: 'app-arrange-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkDrag, CdkDragHandle, CdkDropList, FormsModule, MatIconModule, RouterLink, TranslatePipe, HomeGridComponent, SchoolDrawingComponent],
  template: `
    @if (!educore.may('settings')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <a [routerLink]="educore.base()" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">arrow_back</mat-icon>{{ 'Home of the school' | t }}</a>
      <h2 class="mt-2 !text-lg text-navy">{{ 'Arrange this page' | t }}</h2>
      <p class="m-0 mt-1 max-w-2xl text-sm text-slate-600">{{ 'Choose what your school sees first. A block never shows anybody more than their role allows.' | t }}</p>

      <section class="card mt-4 flex flex-col gap-3 p-3 sm:flex-row sm:items-center" data-testid="arrange-image">
        <div class="h-28 w-full shrink-0 overflow-hidden rounded-xl sm:w-56">
          @if (picture()) { <img class="h-full w-full object-cover" [src]="picture()" [alt]="'Photo of the school' | t" /> } @else { <app-school-drawing class="h-full" [name]="educore.school()?.name ?? ''" /> }
        </div>
        <div class="min-w-0">
          <h2 class="text-navy">{{ 'Image of the school' | t }}</h2>
          <p class="hint m-0 mt-1">{{ 'A wide photo of the building or the gate is best. Do not use a photo that shows pupils. It is saved at once, for everyone.' | t }}</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <label class="btn btn-small cursor-pointer" [class.opacity-60]="sending()"><mat-icon aria-hidden="true">image</mat-icon>{{ (sending() ? 'Sending…' : 'Choose a picture') | t }}<input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" (change)="choose($event)" [disabled]="sending()" data-testid="image-choose" /></label>
            @if (educore.school()?.image) { <button type="button" class="btn btn-small btn-risk" (click)="sendImage('')" [disabled]="sending()" data-testid="image-remove">{{ 'Remove' | t }}</button> }
          </div>
          @if (imageError()) { <p class="error mt-2" role="alert">{{ imageError() }}</p> }
        </div>
      </section>

      <fieldset class="m-0 mt-4 border-0 p-0">
        <legend class="mb-2 text-sm font-semibold">{{ 'Start again from a ready-made page' | t }}</legend>
        <div class="flex flex-wrap gap-2">
          @for (layout of layouts; track layout.id) { <button type="button" class="btn btn-small" (click)="start(layout.id)" [title]="layout.text | t" [attr.data-testid]="'start-' + layout.id">{{ layout.label | t }}</button> }
        </div>
      </fieldset>

      <div class="mt-4 grid gap-4 lg:grid-cols-2">
        <section>
          <h2 class="mb-2 text-navy">{{ 'On the page ({count} of {max})' | t: { count: draft().length, max: limits.widgets } }}</h2>
          <ol class="m-0 grid list-none gap-2 p-0" cdkDropList (cdkDropListDropped)="drop($event)" data-testid="arrange-list">
            @for (widget of draft(); track widget.id; let index = $index, first = $first, last = $last) {
              <li class="card p-2 sm:p-3" cdkDrag cdkDragLockAxis="y" [attr.data-testid]="'arrange-' + widget.type">
                <div class="flex items-center gap-1">
                  <mat-icon cdkDragHandle class="!hidden shrink-0 cursor-grab text-slate-400 md:!inline-block" aria-hidden="true">drag_indicator</mat-icon>
                  <button type="button" class="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold" (click)="toggle(widget.id)" [attr.aria-expanded]="openId() === widget.id">
                    <mat-icon class="shrink-0 text-brand" aria-hidden="true">{{ info[widget.type].icon }}</mat-icon><span class="min-w-0 flex-1">{{ educore.name(widget.title) || (info[widget.type].label | t) }}</span>
                    <mat-icon class="shrink-0 text-slate-400" aria-hidden="true">{{ openId() === widget.id ? 'expand_less' : 'tune' }}</mat-icon>
                  </button>
                  <button type="button" class="grid h-11 w-9 place-items-center disabled:opacity-30" (click)="move(index, -1)" [disabled]="first" [attr.aria-label]="'Move up' | t"><mat-icon>arrow_upward</mat-icon></button>
                  <button type="button" class="grid h-11 w-9 place-items-center disabled:opacity-30" (click)="move(index, 1)" [disabled]="last" [attr.aria-label]="'Move down' | t"><mat-icon>arrow_downward</mat-icon></button>
                  <button type="button" class="grid h-11 w-9 place-items-center text-red-700" (click)="remove(widget.id)" [attr.aria-label]="'Take off the page' | t" [attr.data-testid]="'remove-' + widget.type"><mat-icon>close</mat-icon></button>
                </div>
                @if (openId() === widget.id) {
                  <div class="mt-2 grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                    <label class="field">{{ 'Title in English' | t }}<input type="text" [ngModel]="widget.title.en" (ngModelChange)="change(widget.id, { title: { en: $event, fr: widget.title.fr } })" [maxlength]="limits.title" /></label>
                    <label class="field">{{ 'Title in French' | t }}<input type="text" [ngModel]="widget.title.fr" (ngModelChange)="change(widget.id, { title: { en: widget.title.en, fr: $event } })" [maxlength]="limits.title" /></label>
                    <label class="field">{{ 'Size on a computer' | t }}<select [ngModel]="widget.size" (ngModelChange)="change(widget.id, { size: $event })">@for (size of sizes; track size) { <option [value]="size">{{ sizeLabels[size] | t }}</option> }</select></label>
                    @if (info[widget.type].lines) {
                      <label class="field">{{ 'Lines to show' | t }}<select [ngModel]="widget.lines" (ngModelChange)="change(widget.id, { lines: +$event })">@for (count of lines; track count) { <option [value]="count">{{ count || ('All of them' | t) }}</option> }</select></label>
                    }
                    @if (textLimits[widget.type]; as longest) {
                      <label class="field sm:col-span-2">{{ words(widget.type).en | t }}<textarea [rows]="longest > 100 ? 3 : 1" [ngModel]="widget.text.en" (ngModelChange)="change(widget.id, { text: { en: $event, fr: widget.text.fr } })" [maxlength]="longest" [attr.data-testid]="widget.type + '-en'"></textarea></label>
                      <label class="field sm:col-span-2">{{ words(widget.type).fr | t }}<textarea [rows]="longest > 100 ? 3 : 1" [ngModel]="widget.text.fr" (ngModelChange)="change(widget.id, { text: { en: widget.text.en, fr: $event } })" [maxlength]="longest" [attr.data-testid]="widget.type + '-fr'"></textarea></label>
                      <p class="hint m-0 sm:col-span-2">{{ 'One language is enough. Never write about a pupil here: everyone with a role in the school could read it.' | t }}</p>
                    }
                    <fieldset class="m-0 border-0 p-0 sm:col-span-2"><legend class="mb-1 text-[13px] font-semibold">{{ 'Who sees it' | t }}</legend>
                      <div class="flex flex-wrap gap-x-4">
                        @for (role of allowed[widget.type]; track role) { <label class="inline-flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" [checked]="widget.roles.includes(role)" (change)="toggleRole(widget, role)" [attr.data-testid]="'role-' + role" />{{ roleLabels[role] | t }}</label> }
                      </div>
                    </fieldset>
                  </div>
                }
              </li>
            } @empty { <li class="card p-4 text-sm text-slate-600">{{ 'The page is empty. Add a block.' | t }}</li> }
          </ol>
        </section>

        <section>
          <h2 class="mb-2 text-navy">{{ 'Blocks you can add' | t }}</h2>
          <ul class="card lines overflow-hidden" data-testid="arrange-add">
            @for (type of addable(); track type) {
              <li class="flex items-center gap-3 px-3 py-2">
                <mat-icon class="shrink-0 text-brand" aria-hidden="true">{{ info[type].icon }}</mat-icon>
                <span class="min-w-0 flex-1 text-sm"><strong class="block">{{ info[type].label | t }} @if (info[type].soon) { <span class="pill shrink-0 bg-amber-100 text-amber-900">{{ 'Coming soon' | t }}</span> } @if (fresh.includes(type)) { <span class="pill bg-brand-soft text-brand">{{ 'New' | t }}</span> }</strong><span class="text-xs text-slate-600">{{ info[type].text | t }}</span></span>
                <button type="button" class="btn btn-small shrink-0" (click)="add(type)" [disabled]="draft().length >= limits.widgets" [attr.data-testid]="'add-' + type">{{ 'Add' | t }}</button>
              </li>
            }
          </ul>
        </section>
      </div>

      <section class="mt-6">
        <label class="field max-w-xs">{{ 'See the page as' | t }}
          <select [ngModel]="shownAs()" (ngModelChange)="shownAs.set($event)" data-testid="see-as"><option value="">{{ 'Choose a role' | t }}</option>@for (role of roles; track role) { <option [value]="role">{{ roleLabels[role] | t }}</option> }</select>
        </label>
        @if (shownAs(); as role) { <div class="mt-3 rounded-2xl border-2 border-dashed border-slate-300 p-2 sm:p-4" data-testid="preview"><app-home-grid [widgets]="draft()" [roles]="[role]" /></div> }
      </section>

      <div class="sticky z-10 mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-gray-50 py-3" [style.bottom]="'var(--zb-app-nav-offset, 0px)'">
        <button type="button" class="btn btn-main" (click)="save()" [disabled]="busy() || !dirty()" data-testid="arrange-save">{{ 'Save' | t }}</button>
        <a class="btn" [routerLink]="educore.base()">{{ 'Cancel' | t }}</a>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      </div>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class ArrangeHomeComponent {
  protected readonly educore = inject(EducoreService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  protected readonly info = WIDGET_INFO;
  protected readonly layouts = STARTING_LAYOUTS;
  protected readonly sizes = WIDGET_SIZES;
  protected readonly sizeLabels = SIZE_LABELS;
  protected readonly lines = WIDGET_LINES;
  protected readonly textLimits = TEXT_LIMITS;
  protected readonly limits = HOME_LIMITS;
  protected readonly roles = ROLES;
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly allowed: Record<WidgetType, readonly Role[]> = WIDGET_ROLES;
  protected readonly fresh = newTypes(this.educore.school()?.home ?? null);

  private readonly before = structuredClone(savedWidgets(this.educore.school()?.home ?? null));
  protected readonly draft = signal<HomeWidget[]>(structuredClone(this.before));
  protected readonly openId = signal('');
  protected readonly shownAs = signal<Role | ''>('');
  protected readonly picture = signal('');
  protected readonly sending = signal(false);
  protected readonly imageError = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  private readonly saved = signal(false);
  protected readonly dirty = computed(() => !this.saved() && JSON.stringify(this.draft()) !== JSON.stringify(this.before));
  protected readonly addable = computed(() => WIDGET_TYPES.filter((type) => OWN_WIDGETS.includes(type) || !this.draft().some((widget) => widget.type === type)));

  constructor() {
    void this.showImage();
  }

  /** What the words of a block are for. */
  protected words(type: WidgetType): { en: string; fr: string } {
    if (type === 'today') return { en: 'Hours of the school, in English', fr: 'Hours of the school, in French' };
    if (type === 'rules') return { en: 'One rule on each line, in English', fr: 'One rule on each line, in French' };
    return { en: 'Text in English', fr: 'Text in French' };
  }

  private async showImage(): Promise<void> {
    this.picture.set(await this.educore.schoolImage().catch(() => ''));
  }
  protected async choose(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    let photo: string;
    this.sending.set(true);
    try {
      photo = await shrinkPhoto(file);
    } catch {
      this.sending.set(false);
      this.imageError.set(this.i18n.t('This picture cannot be read. Choose another one.'));
      return;
    }
    await this.sendImage(photo);
  }
  /** Not part of the draft: an image is saved when it is chosen. */
  protected async sendImage(photo: string): Promise<void> {
    if (!photo && !confirm(this.i18n.t('Remove the image of the school? The drawing takes its place.'))) return;
    this.sending.set(true);
    this.imageError.set('');
    try {
      await this.educore.call('saveImage', { photo });
      await this.educore.refresh();
      await this.showImage();
    } catch (error) {
      this.imageError.set(this.educore.explain(error));
    } finally {
      this.sending.set(false);
    }
  }

  protected start(id: string): void {
    // The school's own words would be lost.
    if (this.draft().some((widget) => widget.text.en || widget.text.fr) && !confirm(this.i18n.t('The texts your school wrote go from the page. Continue?'))) return;
    this.draft.set(startingWidgets(id));
    this.openId.set('');
  }
  protected toggle(id: string): void {
    this.openId.set(this.openId() === id ? '' : id);
  }
  protected add(type: WidgetType): void {
    const widget = newWidget(type, OWN_WIDGETS.includes(type) ? requestId() : type);
    this.draft.update((all) => [...all, widget]);
    if (OWN_WIDGETS.includes(type)) this.openId.set(widget.id);
  }
  protected remove(id: string): void {
    this.draft.update((all) => all.filter((widget) => widget.id !== id));
  }
  protected move(index: number, step: -1 | 1): void {
    this.reorder(index, index + step);
  }
  protected drop(event: CdkDragDrop<unknown>): void {
    this.reorder(event.previousIndex, event.currentIndex);
  }
  private reorder(from: number, to: number): void {
    const all = [...this.draft()];
    moveItemInArray(all, from, to);
    this.draft.set(all);
  }
  protected change(id: string, values: Partial<HomeWidget>): void {
    this.error.set('');
    this.draft.update((all) => all.map((widget) => (widget.id === id ? { ...widget, ...values } : widget)));
  }
  protected toggleRole(widget: HomeWidget, role: Role): void {
    this.change(widget.id, { roles: this.allowed[widget.type].filter((item) => (item === role ? !widget.roles.includes(role) : widget.roles.includes(item))) });
  }
  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.educore.call('saveHome', { home: { widgets: this.draft() } });
      this.saved.set(true);
      await this.educore.refresh();
      await this.router.navigate([this.educore.base()]);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** Used by the route's canDeactivate. */
  canLeave(): boolean {
    return !this.dirty() || confirm(this.i18n.t('The page is not saved. Leave without saving it?'));
  }
  @HostListener('window:beforeunload', ['$event'])
  protected warn(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }
}
