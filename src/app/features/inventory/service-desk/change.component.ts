import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { firebaseAuth } from '../../../core/services/firebase-config';
import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { PictureComparison } from '../graph/saved-pictures.component';
import { PictureResultComponent } from '../graph/picture-result.component';
import { InventoryBar } from '../inventory-bar.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { ItemFindComponent } from './item-find.component';
import { APPROVER_LABELS, AffectedSummary, CHANGE_DECISIONS, CHANGE_LABELS, CHANGE_PILLS, MAX_CHANGE_ITEMS, PlannedChange, momentText, readMoment, startsEarly } from './service-desk-model';
import { ServiceDeskService } from './service-desk.service';
import { Work } from './work';

interface Form {
  title: string;
  reason: string;
  plan: string;
  fallback: string;
  start: string;
  end: string;
  items: { id: string; name: string }[];
}

/** One planned change: what is affected first, then the approval, the work and a picture of before and after. */
@Component({
  selector: 'app-planned-change',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe, ItemFindComponent, PictureResultComponent],
  template: `
    <a [routerLink]="[base(), 'desk']" [queryParams]="{ section: 'changes' }" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All planned changes' | t }}</a>

    @if (form(); as f) {
      <form class="card mt-3 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" (ngSubmit)="save(true)" data-testid="change-form">
        <h2 class="m-0 text-lg font-semibold text-navy sm:col-span-2">{{ change()?.number || ('Plan a change' | t) }}</h2>
        @if (lastNote(); as line) { <p class="m-0 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2">{{ line.byName }}: {{ line.note }}</p> }
        <label class="field sm:col-span-2">{{ 'What will change' | t }}<input name="title" maxlength="120" required [(ngModel)]="f.title" [placeholder]="'For example: replace the internet router' | t" data-testid="change-title" /></label>
        <div class="sm:col-span-2">
          @for (item of f.items; track item.id) {
            <p class="m-0 mb-1.5 flex items-center gap-2 text-sm"><strong class="min-w-0 break-words">{{ item.name }}</strong><button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="remove(item.id)" [attr.aria-label]="'Remove' | t"><mat-icon class="!h-5 !w-5 !text-[20px]">close</mat-icon></button></p>
          }
          @if (f.items.length < max) { <app-item-find [label]="(f.items.length ? 'Another item that will change' : 'Item that will change') | t" [without]="chosen()" (picked)="add($event.id, $event.tag ? $event.name + ' (' + $event.tag + ')' : $event.name)" /> }
        </div>
        @if (f.items.length) {
          <section class="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-sm sm:col-span-2" aria-live="polite" data-testid="change-impact">
            @if (impact(); as affected) {
              <strong>{{ (affected.count ? 'Affected while you work: {count}' : 'Nothing else is affected.') | t: { count: affected.count } }}</strong>
              @if (affected.people) { <span> · {{ 'People: {count}' | t: { count: affected.people } }}</span> }
              @if (affected.items.length) { <p class="m-0 mt-1 break-words text-slate-700">{{ names(affected) }}</p> }
            } @else { <span class="text-slate-600">{{ 'Working out what is affected…' | t }}</span> }
          </section>
        }
        <label class="field">{{ 'Starts' | t }}<input name="start" type="datetime-local" [(ngModel)]="f.start" data-testid="change-start" /></label>
        <label class="field">{{ 'Ends' | t }}<input name="end" type="datetime-local" [(ngModel)]="f.end" data-testid="change-end" /></label>
        <label class="field sm:col-span-2">{{ 'Why (optional)' | t }}<textarea name="reason" rows="2" maxlength="1000" [(ngModel)]="f.reason"></textarea></label>
        <label class="field">{{ 'What will be done' | t }}<textarea name="plan" rows="4" maxlength="2000" [(ngModel)]="f.plan" data-testid="change-plan"></textarea></label>
        <label class="field">{{ 'What you do if it goes wrong' | t }}<textarea name="fallback" rows="4" maxlength="1000" [(ngModel)]="f.fallback" data-testid="change-fallback"></textarea></label>
        @if (work.error()) { <p class="error sm:col-span-2" role="alert">{{ work.error() }}</p> }
        <div class="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" class="btn btn-main" [disabled]="work.busy()" data-testid="change-send">{{ (work.busy() ? 'Saving…' : 'Send for approval') | t }}</button>
          <button type="button" class="btn" [disabled]="work.busy()" (click)="save(false)" data-testid="change-draft">{{ 'Save as a draft' | t }}</button>
          @if (change()) { <button type="button" class="btn btn-risk" [disabled]="work.busy()" (click)="cancel()">{{ (change()!.status === 'draft' ? 'Delete the draft' : 'Cancel the change') | t }}</button> }
        </div>
      </form>
    } @else if (change(); as c) {
      <section class="card mt-3 p-4 text-sm">
        <div class="flex items-start gap-2">
          <h2 class="m-0 min-w-0 flex-1 text-lg font-semibold break-words text-navy">{{ c.title }}</h2>
          <span class="pill shrink-0" [class]="pills[c.status]" data-testid="change-status">{{ labels[c.status] | t }}</span>
        </div>
        <p class="m-0 mt-1 text-slate-600">{{ c.number }} · {{ c.requesterName }} · {{ c.startAt | date: 'medium' }} → {{ c.endAt | date: 'medium' }}</p>
        <dl class="m-0 mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
          <div class="sm:col-span-2"><dt class="font-semibold">{{ 'What will change' | t }}</dt><dd class="m-0">@for (item of c.items; track item.id; let last = $last) { <a class="text-brand hover:underline" [routerLink]="[base(), 'item', item.id]">{{ item.name }}</a>@if (!last) {, } }</dd></div>
          @if (c.affected; as affected) {
            <div class="sm:col-span-2" data-testid="change-affected"><dt class="font-semibold">{{ (affected.count ? 'Affected while you work: {count}' : 'Nothing else is affected.') | t: { count: affected.count } }}</dt><dd class="m-0 break-words">{{ names(affected) }}@if (affected.people) { <span class="block text-slate-600">{{ 'People: {count}' | t: { count: affected.people } }}</span> }</dd></div>
          }
          @if (c.reason) { <div class="sm:col-span-2"><dt class="font-semibold">{{ 'Why' | t }}</dt><dd class="m-0 break-words whitespace-pre-line">{{ c.reason }}</dd></div> }
          <div><dt class="font-semibold">{{ 'What will be done' | t }}</dt><dd class="m-0 break-words whitespace-pre-line">{{ c.plan }}</dd></div>
          <div><dt class="font-semibold">{{ 'If it goes wrong' | t }}</dt><dd class="m-0 break-words whitespace-pre-line">{{ c.fallback }}</dd></div>
          @if (c.result) { <div class="sm:col-span-2"><dt class="font-semibold">{{ 'How it went' | t }}</dt><dd class="m-0 break-words whitespace-pre-line">{{ c.result }}</dd></div> }
        </dl>
        <ul class="m-0 mt-3 grid list-none gap-1 border-t border-slate-100 p-0 pt-2" data-testid="change-decisions">
          @if (c.status === 'submitted' && c.step) { <li>{{ 'Waits for: {who}' | t: { who: (approvers[c.step.role] | t) } }}</li> }
          @if (c.alone) { <li>{{ 'Approved automatically: nobody else in your organization can approve it.' | t }}</li> }
          @else if (!c.step && !c.decisions.length && c.status !== 'draft') { <li>{{ 'No approval was needed.' | t }}</li> }
          @for (item of c.decisions; track $index) { <li>{{ decisions[item.decision] | t }} · {{ item.byName }} · <span class="text-slate-500">{{ item.at | date: 'short' }}</span>@if (item.note) { <span class="block break-words text-slate-600">{{ item.note }}</span> }</li> }
          @if (c.startedAt) { <li>{{ 'Work started' | t }} · {{ c.startedByName }} · <span class="text-slate-500">{{ c.startedAt | date: 'short' }}</span></li> }
          @if (c.finishedAt) { <li>{{ 'Finished' | t }} · {{ c.finishedByName }} · <span class="text-slate-500">{{ c.finishedAt | date: 'short' }}</span></li> }
        </ul>
      </section>
      @if (work.error()) { <p class="error mt-3" role="alert">{{ work.error() }}</p> }

      @if (canDecide()) {
        <section class="card mt-3 grid grid-cols-1 gap-3 p-4" data-testid="change-decide">
          <label class="field">{{ 'Note (needed to send back or reject)' | t }}<textarea rows="2" maxlength="500" [ngModel]="note()" (ngModelChange)="note.set($event)" data-testid="change-note"></textarea></label>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-main" [disabled]="work.busy()" (click)="decide('approve')" data-testid="change-approve">{{ 'Approve' | t }}</button>
            <button type="button" class="btn" [disabled]="work.busy()" (click)="decide('change')">{{ 'Send back' | t }}</button>
            <button type="button" class="btn btn-risk" [disabled]="work.busy()" (click)="decide('reject')">{{ 'Reject' | t }}</button>
          </div>
        </section>
      } @else if (c.status === 'approved') {
        <section class="card mt-3 p-4 text-sm">
          <p class="m-0">{{ 'When you begin, press Start: Zebron keeps a picture of how everything is connected now.' | t }}</p>
          @if (early()) {
            <div class="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900" role="alert" data-testid="change-early">
              <p class="m-0">{{ 'This change is planned for {when}. Start it now?' | t: { when: plannedFor(c) } }}</p>
              <div class="mt-2 flex flex-wrap gap-2"><button type="button" class="btn btn-main" [disabled]="work.busy()" (click)="start(true)" data-testid="change-begin-now">{{ 'Start now' | t }}</button><button type="button" class="btn" (click)="early.set(false)">{{ 'No' | t }}</button></div>
            </div>
          } @else { <button type="button" class="btn btn-main mt-3" [disabled]="work.busy()" (click)="start()" data-testid="change-begin"><mat-icon>play_arrow</mat-icon>{{ 'Start' | t }}</button> }
        </section>
      } @else if (c.status === 'started') {
        <section class="card mt-3 grid grid-cols-1 gap-3 p-4" data-testid="change-finish">
          <label class="field">{{ 'How did it go? (needed if you undid it)' | t }}<textarea rows="2" maxlength="1000" [ngModel]="note()" (ngModelChange)="note.set($event)" data-testid="change-result"></textarea></label>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-main" [disabled]="work.busy()" (click)="finish('done')" data-testid="change-done">{{ 'Finished as planned' | t }}</button>
            <button type="button" class="btn" [disabled]="work.busy()" (click)="finish('undone')" data-testid="change-undone">{{ 'It went wrong: all is as before' | t }}</button>
          </div>
        </section>
      }
      @if (compared()) {
        <section class="card mt-3 p-4 text-sm" data-testid="change-pictures">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Before and after' | t }}</h3>
          @for (picture of c.pictures; track picture.ciId) {
            <div class="mt-2">
              <span class="flex flex-wrap items-center gap-2"><strong class="min-w-0 flex-1 break-words">{{ nameOf(c, picture.ciId) }}</strong>
                @if (picture.before && picture.after) { <button type="button" class="btn btn-small" [disabled]="work.busy()" (click)="compare(picture.ciId, picture.before, picture.after)" data-testid="change-compare">{{ 'See what changed' | t }}</button> } @else { <span class="hint">{{ 'A picture is missing.' | t }}</span> }
              </span>
              @if (results()[picture.ciId]; as result) { <app-picture-result [result]="result" /> }
            </div>
          }
        </section>
      }
      @if (cancellable()) {
        <div class="mt-3 flex flex-wrap gap-2">
          @if (asking()) {
            <button type="button" class="btn btn-risk" [disabled]="work.busy()" (click)="cancel()">{{ 'Yes, cancel it' | t }}</button><button type="button" class="btn" (click)="asking.set(false)">{{ 'No' | t }}</button>
          } @else { <button type="button" class="btn" (click)="asking.set(true)" data-testid="change-cancel">{{ 'Cancel the change' | t }}</button> }
        </div>
      }
    } @else if (work.error()) {
      <p class="card error mt-3 p-4" role="alert">{{ work.error() }}</p>
    } @else {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class PlannedChangeComponent {
  private readonly inventory = inject(InventoryService);
  private readonly desk = inject(ServiceDeskService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap);
  protected readonly work = new Work();
  protected readonly labels = CHANGE_LABELS;
  protected readonly pills = CHANGE_PILLS;
  protected readonly approvers = APPROVER_LABELS;
  protected readonly decisions = CHANGE_DECISIONS;
  protected readonly max = MAX_CHANGE_ITEMS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly change = signal<PlannedChange | null>(null);
  protected readonly form = signal<Form | null>(null);
  protected readonly impact = signal<AffectedSummary | null>(null);
  protected readonly note = signal('');
  protected readonly asking = signal(false);
  protected readonly early = signal(false);
  protected readonly results = signal<Record<string, PictureComparison>>({});
  private newId = requestId();
  private asked = 0;

  private readonly uid = firebaseAuth.currentUser?.uid ?? '';
  protected readonly chosen = computed(() => this.form()?.items.map((item) => item.id) ?? []);
  protected readonly canDecide = computed(() => this.change()?.status === 'submitted' && this.change()!.waitingFor.includes(this.uid));
  protected readonly cancellable = computed(() => {
    const change = this.change();
    return Boolean(change && (change.status === 'approved' || (change.status === 'submitted' && change.requesterUid === this.uid)));
  });
  protected readonly compared = computed(() => ['done', 'undone'].includes(this.change()?.status ?? '') && this.change()!.pictures.length > 0);
  protected readonly lastNote = computed(() => (this.change()?.status === 'changes_requested' ? (this.change()!.decisions.at(-1) ?? null) : null));

  constructor() {
    inject(InventoryBar).use({});
    effect(() => {
      const id = this.params()?.get('changeId') ?? '';
      untracked(() => void this.work.run(() => this.load(id)));
    });
  }

  private async load(id: string): Promise<void> {
    this.asking.set(false);
    this.early.set(false);
    this.note.set('');
    if (id === 'new') {
      this.change.set(null);
      this.newId = requestId();
      this.form.set({ title: '', reason: '', plan: '', fallback: '', start: '', end: '', items: [] });
      const item = this.route.snapshot.queryParamMap.get('item');
      const ci = item ? await this.inventory.item(item) : null;
      if (ci) this.add(ci.id, ci.tag ? `${ci.name} (${ci.tag})` : ci.name);
      return;
    }
    const change = await this.desk.change(id);
    if (!change) throw new Error(this.inventory.message('ZINV-CHG-002', 'This change was updated since you opened it. Reload the page.'));
    this.change.set(change);
    const editable = change.requesterUid === this.uid && ['draft', 'changes_requested'].includes(change.status);
    this.form.set(editable ? { title: change.title, reason: change.reason, plan: change.plan, fallback: change.fallback, start: momentText(change.startAt), end: momentText(change.endAt), items: change.items } : null);
    if (editable) void this.workOut();
  }

  protected names(affected: AffectedSummary): string {
    const rest = affected.count - affected.items.length;
    return affected.items.map((item) => item.name).join(', ') + (rest > 0 || affected.capped ? ` ${this.i18n.t('and more')}` : '');
  }
  protected nameOf(change: PlannedChange, ciId: string): string {
    return change.items.find((item) => item.id === ciId)?.name ?? '';
  }

  protected add(id: string, name: string): void {
    this.form.update((form) => form && { ...form, items: [...form.items, { id, name }] });
    void this.workOut();
  }
  protected remove(id: string): void {
    this.form.update((form) => form && { ...form, items: form.items.filter((item) => item.id !== id) });
    void this.workOut();
  }
  /** What the change affects, before anything is saved. */
  private async workOut(): Promise<void> {
    const asked = ++this.asked;
    this.impact.set(null);
    if (!this.chosen().length) return;
    try {
      const impact = await this.inventory.call<AffectedSummary>('changeImpact', { ciIds: this.chosen() });
      if (asked === this.asked) this.impact.set(impact);
    } catch (error) {
      if (asked === this.asked) this.work.error.set(this.inventory.explain(error));
    }
  }

  protected async save(submit: boolean): Promise<void> {
    const { title, reason, plan, fallback, start, end } = this.form()!;
    const id = this.change()?.id ?? this.newId;
    const isNew = !this.change();
    const done = await this.work.run(async () => {
      await this.inventory.call('saveChange', { changeId: id, submit, ciIds: this.chosen(), change: { title, reason, plan, fallback, startAt: readMoment(start), endAt: readMoment(end) } });
      this.toast.success(this.i18n.t('Saved.'));
      if (!isNew) await this.load(id);
    });
    if (done && isNew) void this.router.navigate([this.base(), 'desk', 'changes', id], { replaceUrl: true });
  }

  protected async decide(decision: 'approve' | 'change' | 'reject'): Promise<void> {
    if (decision !== 'approve' && !this.note().trim()) return this.work.error.set(this.inventory.message('ZINV-CHG-001', 'Write why, so the person knows what to do.'));
    const { id, round } = this.change()!;
    if (await this.act('decideChange', { decision, note: this.note(), round })) return;
    // What is affected may have changed: show the list as it is now, and keep the message.
    this.change.set((await this.desk.change(id).catch(() => null)) ?? this.change());
  }
  protected plannedFor(change: PlannedChange): string {
    return new Date(change.startAt).toLocaleString(this.i18n.language() === 'fr' ? 'fr' : 'en', { dateStyle: 'full', timeStyle: 'short' });
  }
  protected start(sure = false): void {
    if (!sure && startsEarly(this.change()!.startAt, Date.now())) return this.early.set(true);
    void this.act('startChange', {});
  }
  protected finish(result: 'done' | 'undone'): void {
    if (result === 'undone' && !this.note().trim()) return this.work.error.set(this.inventory.message('ZINV-CHG-001', 'Write what went wrong.'));
    void this.act('finishChange', { result, note: this.note() });
  }
  protected cancel(): void {
    const { id } = this.change()!;
    void this.work.run(async () => {
      const { deleted } = await this.inventory.call<{ deleted?: boolean }>('cancelChange', { changeId: id });
      if (deleted) await this.router.navigate([this.base(), 'desk'], { queryParams: { section: 'changes' }, replaceUrl: true });
      else await this.load(id);
    });
  }
  private act(op: string, data: Record<string, unknown>): Promise<boolean> {
    const { id } = this.change()!;
    return this.work.run(async () => {
      await this.inventory.call(op, { changeId: id, ...data });
      this.toast.success(this.i18n.t('Saved.'));
      await this.load(id);
    });
  }

  protected compare(ciId: string, baselineId: string, withId: string): void {
    void this.work.run(async () => {
      const result = await this.inventory.call<PictureComparison>('compareBaseline', { baselineId, withId });
      this.results.update((all) => ({ ...all, [ciId]: result }));
    });
  }
}
