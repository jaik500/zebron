import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { ActivatedRoute, Router } from '@angular/router';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { PartnerOrganizationContextService } from '../../core/services/partner-organization-context.service';
import { AboutEditorsComponent } from './about-editors.component';
import { EditorPage, KIND_LABELS, Kind, LIMITS, Language, Names, RESTORE_DAYS, Section, State, Tab, hasContent, inLanguage, inOrder, noNames, previewOf, stateOf, waits } from './about-model';
import { AboutSectionEditorComponent } from './about-section-editor.component';
import { AboutTabsComponent } from './about-tabs.component';
import { AboutService } from './about.service';

const STATES: Record<State, { label: string; style: string }> = {
  empty: { label: 'Empty', style: 'bg-slate-100 text-slate-600' },
  draft: { label: 'Draft only', style: 'bg-amber-100 text-amber-900' },
  changed: { label: 'Changes not published', style: 'bg-amber-100 text-amber-900' },
  published: { label: 'Published', style: 'bg-green-100 text-green-900' },
};

/** /partner/org/:organizationId/about/edit: tabs, sections, preview, and who may edit. ?section= opens one to write. */
@Component({
  selector: 'app-about-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AboutEditorsComponent, AboutSectionEditorComponent, AboutTabsComponent, MatIconModule, MatMenuModule, PageBarComponent, TranslatePipe],
  template: `
    <div class="mt-16 min-h-screen bg-gray-50 pb-24">
      <app-page-bar icon="edit_note" [title]="'Edit the About page' | t" [text]="'Edit the About page' | t" [back]="base()">
        @if (page()?.setup && !writing()) {
          <button type="button" class="zb-bar-action" (click)="preview.set(!preview())" [attr.aria-pressed]="preview()" data-testid="about-preview"><mat-icon aria-hidden="true">{{ preview() ? 'edit' : 'visibility' }}</mat-icon>{{ (preview() ? 'Write' : 'Preview') | t }}</button>
          @if (ready().length) {
            <button type="button" class="zb-bar-action-primary" [disabled]="busy()" (click)="run('publish')" data-testid="about-publish">{{ 'Publish all' | t }} ({{ ready().length }})</button>
          }
        }
      </app-page-bar>
      <main class="mx-auto w-full max-w-4xl px-3 py-4 sm:px-6">
        @if (error()) { <p class="error mb-3 rounded-xl border border-red-200 bg-red-50 p-3" role="alert" data-testid="about-error">{{ error() }}</p> }
        @if (!page()) {
          @if (error()) {
            <button type="button" class="btn btn-main" (click)="load()">{{ 'Try again' | t }}</button>
          } @else {
            <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
          }
        } @else if (!setup()) {
          <section class="card p-5" data-testid="about-start">
            <h2 class="m-0 text-lg font-bold text-navy">{{ 'Start your page' | t }}</h2>
            <p class="mb-4 mt-1 text-sm text-slate-600">{{ 'It starts with ready-made sections: mission, vision, values, team, rules. Fill in what you need; empty sections are not shown.' | t }}</p>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="btn" [class.btn-main]="school()" [disabled]="busy()" (click)="run('start', { template: 'school' })" data-testid="start-school"><mat-icon aria-hidden="true">school</mat-icon>{{ 'For a school' | t }}</button>
              <button type="button" class="btn" [class.btn-main]="!school()" [disabled]="busy()" (click)="run('start', { template: 'organization' })" data-testid="start-organization"><mat-icon aria-hidden="true">business</mat-icon>{{ 'For another organization' | t }}</button>
            </div>
          </section>
        } @else if (writing(); as section) {
          <app-about-section-editor [organizationId]="organizationId()" [section]="section" (pageChange)="page.set($event)" (done)="write(null)" />
        } @else if (preview()) {
          <p class="mb-3 mt-0 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="note">{{ 'This is how staff will see the page once everything is published.' | t }}</p>
          @if (previewTabs().length) {
            <app-about-tabs [organizationId]="organizationId()" [organization]="organization()?.name ?? ''" [heading]="'Preview' | t" [tabs]="previewTabs()" />
          } @else {
            <p class="card m-0 p-5 text-sm text-slate-600">{{ 'Nothing to preview yet.' | t }}</p>
          }
        } @else {
          @if (setup()!.off) {
            <p class="mb-3 mt-0 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="note">{{ 'This page is switched off: staff do not see it. What you publish waits until an owner or administrator switches it on.' | t }}</p>
          }
          @for (tab of tabs(); track tab.id; let first = $first; let last = $last) {
            <section class="card mb-4 p-3 sm:p-4" [attr.data-testid]="'edit-tab-' + tab.id">
              <div class="mb-2 flex items-center gap-1">
                @if (renaming() === tab.id) {
                  <form class="flex min-w-0 flex-1 flex-wrap items-end gap-2" (submit)="$event.preventDefault(); rename(tab, tabFr.value, tabEn.value)">
                    <label class="field min-w-36 flex-1"><span translate="no">Français</span><input #tabFr type="text" lang="fr" [value]="tab.title.fr" [attr.maxlength]="limits.title" /></label>
                    <label class="field min-w-36 flex-1"><span translate="no">English</span><input #tabEn type="text" lang="en" [value]="tab.title.en" [attr.maxlength]="limits.title" /></label>
                    <button type="submit" class="btn btn-main btn-small" [disabled]="busy()">{{ 'Save' | t }}</button>
                    <button type="button" class="btn btn-small" (click)="renaming.set('')">{{ 'Cancel' | t }}</button>
                  </form>
                } @else {
                  <h2 class="m-0 min-w-0 flex-1 truncate text-base font-bold text-navy">{{ say(tab.title) }} @if (tab.hidden) { <span class="pill bg-slate-200 text-slate-700">{{ 'Hidden' | t }}</span> }</h2>
                  <button type="button" class="tool" [matMenuTriggerFor]="tabMenu" [attr.aria-label]="'Options for {name}' | t: { name: say(tab.title) }" data-testid="tab-menu"><mat-icon aria-hidden="true">more_vert</mat-icon></button>
                  <mat-menu #tabMenu="matMenu">
                    <button mat-menu-item (click)="renaming.set(tab.id)">{{ 'Rename' | t }}</button>
                    <button mat-menu-item [disabled]="first" (click)="run('changeTab', { tabId: tab.id, move: 'up' })">{{ 'Move up' | t }}</button>
                    <button mat-menu-item [disabled]="last" (click)="run('changeTab', { tabId: tab.id, move: 'down' })">{{ 'Move down' | t }}</button>
                    <button mat-menu-item (click)="run('changeTab', { tabId: tab.id, hidden: !tab.hidden })">{{ (tab.hidden ? 'Show the tab' : 'Hide the tab') | t }}</button>
                    <button mat-menu-item [disabled]="sectionsOf(tab).length > 0 || tabs().length === 1" (click)="run('deleteTab', { tabId: tab.id })" data-testid="tab-delete">{{ 'Delete the tab (when empty)' | t }}</button>
                  </mat-menu>
                }
              </div>
              <ul class="m-0 list-none p-0">
                @for (section of sectionsOf(tab); track section.id; let top = $first; let bottom = $last) {
                  <li class="flex items-center gap-1 border-t border-slate-100" [attr.data-testid]="'edit-section-' + section.id">
                    <button type="button" class="flex min-h-12 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 py-2 text-left hover:text-brand" (click)="write(section)">
                      <span class="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{{ say(section.draft.title) }}</span>
                      <span class="pill" [class]="states[state(section)].style">{{ states[state(section)].label | t }}</span>
                      @if (section.audience === 'editors') { <span class="pill bg-blue-100 text-blue-900">{{ 'Editors only' | t }}</span> }
                      @if (section.hidden) { <span class="pill bg-slate-200 text-slate-700">{{ 'Hidden' | t }}</span> }
                    </button>
                    <button type="button" class="tool" (click)="write(section)" [attr.aria-label]="'Write {name}' | t: { name: say(section.draft.title) }"><mat-icon aria-hidden="true">edit</mat-icon></button>
                    <button type="button" class="tool" [matMenuTriggerFor]="sectionMenu" [attr.aria-label]="'Options for {name}' | t: { name: say(section.draft.title) }" data-testid="section-menu"><mat-icon aria-hidden="true">more_vert</mat-icon></button>
                    <mat-menu #sectionMenu="matMenu">
                      <button mat-menu-item [disabled]="top" (click)="arrange(section, { move: 'up' })">{{ 'Move up' | t }}</button>
                      <button mat-menu-item [disabled]="bottom" (click)="arrange(section, { move: 'down' })">{{ 'Move down' | t }}</button>
                      <button mat-menu-item [matMenuTriggerFor]="moveMenu" [disabled]="tabs().length < 2">{{ 'Move to another tab' | t }}</button>
                      <button mat-menu-item (click)="arrange(section, { hidden: !section.hidden })">{{ (section.hidden ? 'Show the section' : 'Hide the section') | t }}</button>
                      <button mat-menu-item (click)="audience(section)" data-testid="section-audience">{{ (section.audience === 'staff' ? 'For the editors only' : 'For all staff') | t }}</button>
                      <button mat-menu-item (click)="remove(section)" data-testid="section-delete">{{ 'Delete the section' | t }}</button>
                    </mat-menu>
                    <mat-menu #moveMenu="matMenu">
                      @for (target of tabs(); track target.id) {
                        @if (target.id !== tab.id) { <button mat-menu-item (click)="arrange(section, { tabId: target.id })">{{ say(target.title) }}</button> }
                      }
                    </mat-menu>
                  </li>
                }
              </ul>
              @if (adding() === tab.id) {
                <form class="mt-2 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2" (submit)="$event.preventDefault(); addSection(tab, nameFr.value, nameEn.value, kind.value, rules.checked)" data-testid="section-form">
                  <label class="field">{{ 'Name in French' | t }}<input #nameFr type="text" lang="fr" [attr.maxlength]="limits.title" data-testid="new-name-fr" /></label>
                  <label class="field">{{ 'Name in English' | t }}<input #nameEn type="text" lang="en" [attr.maxlength]="limits.title" data-testid="new-name-en" /></label>
                  <label class="field">{{ 'Kind of section' | t }}
                    <select #kind>@for (item of kinds; track item) { <option [value]="item">{{ kindLabels[item] | t }}</option> }</select>
                  </label>
                  <label class="flex min-h-10 items-center gap-2 self-end text-sm"><input #rules type="checkbox" class="h-5 w-5" />{{ 'These are rules: keep every published version' | t }}</label>
                  <div class="flex gap-2 sm:col-span-2">
                    <button type="submit" class="btn btn-main btn-small" [disabled]="busy()" data-testid="new-save">{{ 'Add the section' | t }}</button>
                    <button type="button" class="btn btn-small" (click)="adding.set('')">{{ 'Cancel' | t }}</button>
                  </div>
                </form>
              } @else if (sectionsOf(tab).length < limits.sections) {
                <button type="button" class="btn btn-small mt-2" (click)="adding.set(tab.id)" data-testid="section-add"><mat-icon aria-hidden="true">add</mat-icon>{{ 'Add a section' | t }}</button>
              }
            </section>
          }
          @if (addingTab()) {
            <form class="card mb-4 flex flex-wrap items-end gap-3 p-4" (submit)="$event.preventDefault(); addTab(fr.value, en.value)">
              <label class="field min-w-40 flex-1">{{ 'Name in French' | t }}<input #fr type="text" lang="fr" [attr.maxlength]="limits.title" data-testid="tab-name-fr" /></label>
              <label class="field min-w-40 flex-1">{{ 'Name in English' | t }}<input #en type="text" lang="en" [attr.maxlength]="limits.title" data-testid="tab-name-en" /></label>
              <button type="submit" class="btn btn-main btn-small" [disabled]="busy()" data-testid="tab-save">{{ 'Add the tab' | t }}</button>
              <button type="button" class="btn btn-small" (click)="addingTab.set(false)">{{ 'Cancel' | t }}</button>
            </form>
          } @else if (tabs().length < limits.tabs) {
            <button type="button" class="btn mb-4" (click)="addingTab.set(true)" data-testid="tab-add"><mat-icon aria-hidden="true">add</mat-icon>{{ 'Add a tab' | t }}</button>
          }
          @if (deleted().length) {
            <details class="card mb-4 p-4" data-testid="about-deleted">
              <summary class="cursor-pointer text-sm font-semibold">{{ 'Deleted sections' | t }} ({{ deleted().length }})</summary>
              <p class="mb-2 mt-1 text-xs text-slate-500">{{ 'They can be brought back for {days} days, then they are gone for good, with their photos and versions.' | t: { days: restoreDays } }}</p>
              @for (section of deleted(); track section.id) {
                <p class="m-0 flex items-center gap-2 border-t border-slate-100 py-1.5 text-sm"><span class="min-w-0 flex-1 truncate">{{ say(section.draft.title) }}</span><button type="button" class="btn btn-small" [disabled]="busy()" (click)="run('restoreSection', { sectionId: section.id })" data-testid="section-restore">{{ 'Bring back' | t }}</button></p>
              }
            </details>
          }
          @if (page()?.mayNameEditors) {
            <section class="card mb-4 p-4" data-testid="about-switch">
              <label class="flex min-h-11 cursor-pointer items-center gap-3 text-base font-bold text-navy">
                <input type="checkbox" class="h-5 w-5" [checked]="!setup()!.off" [disabled]="busy()" (change)="switchPage($event)" data-testid="about-switch-box" />{{ 'Show this page to staff' | t }}
              </label>
              <p class="mb-0 mt-1 text-sm text-slate-600">{{ 'Switched off, the page disappears for staff at once. Nothing is lost: you can go on writing and switch it on again. To hide only a tab or a section, use its menu.' | t }}</p>
            </section>
            <app-about-editors [organizationId]="organizationId()" [editors]="setup()!.editors" (pageChange)="page.set($event)" />
          }
        }
      </main>
    </div>
  `,
  styles: [FIELD_STYLES, `
    .tool { display: inline-flex; height: 2.5rem; width: 2.5rem; flex-shrink: 0; align-items: center; justify-content: center; border-radius: 9999px; color: var(--text-color-slate-600); }
    .tool:hover { background: var(--background-color-slate-100); }
  `],
})
export class AboutEditorComponent {
  protected readonly organization = inject(PartnerOrganizationContextService).organization;
  private readonly about = inject(AboutService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap);
  private readonly query = toSignal(this.route.queryParamMap);
  private readonly editor = viewChild(AboutSectionEditorComponent);

  protected readonly limits = LIMITS;
  protected readonly restoreDays = RESTORE_DAYS;
  protected readonly states = STATES;
  protected readonly state = stateOf;
  protected readonly kindLabels = KIND_LABELS;
  protected readonly kinds = Object.keys(KIND_LABELS) as Kind[];

  protected readonly organizationId = computed(() => this.params()?.get('organizationId') ?? '');
  protected readonly base = computed(() => `/partner/org/${this.organizationId()}/about`);
  protected readonly school = computed(() => this.organization()?.businessType === 'school');
  protected readonly page = signal<EditorPage | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly preview = signal(false);
  protected readonly adding = signal('');
  protected readonly addingTab = signal(false);
  protected readonly renaming = signal('');
  protected readonly setup = computed(() => this.page()?.setup ?? null);
  protected readonly tabs = computed(() => this.setup()?.tabs ?? []);
  protected readonly deleted = computed(() => (this.page()?.sections ?? []).filter((section) => section.deletedAt && (section.published || hasContent(section.draft))));
  protected readonly ready = computed(() => (this.page()?.sections ?? []).filter(waits));
  protected readonly previewTabs = computed(() => (this.page() ? previewOf(this.page()!) : []));
  protected readonly writing = computed(() => {
    const id = this.query()?.get('section');
    return (id && this.page()?.sections.find((section) => section.id === id && !section.deletedAt)) || null;
  });

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      if (this.organizationId()) untracked(() => void this.load());
    });
  }

  protected say(names: Names): string {
    return inLanguage(names, this.i18n.language() as Language);
  }
  protected sectionsOf(tab: Tab): Section[] {
    return inOrder(this.page()?.sections ?? [], tab.id);
  }

  protected async load(): Promise<void> {
    this.page.set(null);
    await this.run('load');
  }

  /** A change; the answer is the whole page as it is now. */
  protected async run(op: string, data: Record<string, unknown> = {}): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set('');
    try {
      this.page.set(await this.about.call<EditorPage>(this.organizationId(), op, data));
      return true;
    } catch (error) {
      this.error.set(this.about.explain(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  protected async switchPage(event: Event): Promise<void> {
    const box = event.target as HTMLInputElement;
    if (!(await this.run('switchPage', { on: box.checked }))) box.checked = !this.setup()?.off;
  }
  protected arrange(section: Section, data: Record<string, unknown>): void {
    void this.run('arrangeSection', { sectionId: section.id, ...data });
  }
  protected audience(section: Section): void {
    if (section.audience === 'editors' && section.published && !confirm(this.i18n.t('All staff will see “{name}” at once. Continue?', { name: this.say(section.draft.title) }))) return;
    this.arrange(section, { audience: section.audience === 'staff' ? 'editors' : 'staff' });
  }
  protected remove(section: Section): void {
    if (confirm(this.i18n.t('Delete “{name}”? You can bring it back for {days} days.', { name: this.say(section.draft.title), days: RESTORE_DAYS }))) void this.run('deleteSection', { sectionId: section.id });
  }
  protected async rename(tab: Tab, fr: string, en: string): Promise<void> {
    if (await this.run('changeTab', { tabId: tab.id, title: { fr, en } })) this.renaming.set('');
  }
  protected async addTab(fr: string, en: string): Promise<void> {
    if (await this.run('addTab', { title: { ...noNames(), fr, en } })) this.addingTab.set(false);
  }
  protected async addSection(tab: Tab, fr: string, en: string, kind: string, rules: boolean): Promise<void> {
    if (await this.run('addSection', { tabId: tab.id, title: { fr, en }, kind, rules })) this.adding.set('');
  }

  /** In the address, so the phone's Back button returns to the list. */
  protected write(section: Section | null): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { section: section?.id ?? null } });
    window.scrollTo({ top: 0 });
  }
  canLeave(): boolean {
    return this.editor()?.canLeave() ?? true;
  }
}
