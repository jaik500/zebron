import { ChangeDetectionStrategy, Component, computed, effect, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import type { Pupil } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { requestId } from '../educore.service';
import { LifePage } from '../life/life-page';
import { FamilyLink, LINK_LABELS, PORTAL_LIMITS, RELATIONS, RELATION_LABELS, Relation } from './portal-model';

interface Invitation { code: string; until: string; number: string; name: string; pupil: boolean }

/** Who may open the portal for this pupil: adding, inviting on paper, confirming, limiting and stopping. */
@Component({
  selector: 'app-family-links',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <section class="card p-4 sm:p-5" data-testid="family-links">
      <h2 class="text-navy">{{ 'Family portal' | t }}</h2>
      @if (!educore.portals().parents && !educore.portals().pupils) { <p class="hint m-0 mt-1">{{ 'The portals are switched off. You can prepare the invitations; they open once the head switches a portal on.' | t }}</p> }
      @if (error()) { <p class="error !mt-2" role="alert" data-testid="links-error">{{ error() }}</p> }
      @if (done()) { <p class="m-0 mt-2 text-sm font-semibold text-emerald-700" role="status">{{ done() }}</p> }
      @if (paper(); as at) {
        <div class="invitation my-3 rounded-xl border-2 border-dashed border-slate-400 bg-always-white p-4 text-sm text-always-navy" data-testid="invitation">
          <p class="m-0 text-base font-bold" translate="no">{{ educore.school()?.name }}</p>
          <p class="m-0 mt-1">{{ (at.pupil ? 'Invitation to the student portal' : 'Invitation to the parent portal') | t }} @if (at.name) { · <span translate="no">{{ at.name }}</span> }</p>
          <ol class="my-2 list-decimal pl-5"><li>{{ 'Open {address} and sign in, or create an account.' | t: { address: address } }}</li><li>{{ 'Type this code and the pupil’s number.' | t }}</li><li>{{ 'The school confirms your account. Then the page opens.' | t }}</li></ol>
          <p class="m-0">{{ 'Code:' | t }} <strong class="text-lg tracking-wider" translate="no" data-testid="invitation-code">{{ at.code }}</strong></p>
          <p class="m-0">{{ 'Pupil number:' | t }} <strong translate="no">{{ at.number }}</strong></p>
          <p class="m-0 mt-1 text-xs">{{ 'Works once, until {day}. Give it in person and keep it to yourself.' | t: { day: educore.day(at.until) } }}</p>
        </div>
        <div class="mb-3 flex flex-wrap gap-2"><button type="button" class="btn btn-main" (click)="print()"><mat-icon>print</mat-icon>{{ 'Print' | t }}</button><button type="button" class="btn" (click)="paper.set(null)">{{ 'Close' | t }}</button></div>
        <p class="hint m-0">{{ 'The code is shown only now. If the paper is lost, make a new one.' | t }}</p>
      }
      @if (loading()) { <div class="mt-3 h-16 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div> } @else {
        <ul class="lines mt-2 text-sm">
          @for (link of links(); track link.id) {
            <li class="py-2" data-testid="family-link">
              <p class="m-0"><strong translate="no">{{ link.kind === 'pupil' ? '' : link.name }}</strong> {{ (link.kind === 'pupil' ? 'The pupil’s own account' : relations[link.relation || 'guardian']) | t }} <span class="pill" [class]="link.state === 'active' ? 'bg-emerald-100 text-emerald-900' : link.state === 'waiting' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'" data-testid="link-state">{{ states[link.state] | t }}</span></p>
              @if (link.accountEmail) { <p class="m-0 break-all text-xs text-slate-600" translate="no">{{ link.accountName }} · {{ link.accountEmail }}</p> }
              @if (link.state === 'waiting' && !link.accountVerified) { <p class="m-0 text-xs text-amber-900">{{ 'This email address was never confirmed. Check with the person.' | t }}</p> }
              @if (link.state === 'active') { <p class="m-0 text-xs text-slate-600">{{ link.lastVisit ? ('Last visit: {day}' | t: { day: educore.day(link.lastVisit) }) : ('Never opened yet' | t) }}</p> }
              @if (link.state === 'active' && link.kind === 'parent' && educore.may('settings')) {
                <div class="flex flex-wrap gap-x-4">
                  <label class="flex min-h-9 items-center gap-2"><input type="checkbox" [checked]="link.rights.cards" (change)="limit(link, { cards: $any($event.target).checked })" [disabled]="busy()" />{{ 'Report cards' | t }}</label>
                  <label class="flex min-h-9 items-center gap-2"><input type="checkbox" [checked]="link.rights.fees" (change)="limit(link, { fees: $any($event.target).checked })" [disabled]="busy()" />{{ 'Fees' | t }}</label>
                </div>
              }
              @if (link.kind === 'pupil' && link.state !== 'stopped') {
                <label class="flex min-h-9 items-center gap-2"><input type="checkbox" [checked]="!!link.agreedOn" (change)="agreement(link, $any($event.target).checked)" [disabled]="busy()" data-testid="link-agreed" />{{ 'A parent or guardian agreed (signed paper)' | t }} @if (link.agreedOn) { <span class="text-xs text-slate-600">{{ educore.day(link.agreedOn) }}</span> }</label>
              }
              <div class="mt-1 flex flex-wrap gap-2">
                @if (link.state === 'waiting') { <button type="button" class="btn btn-small btn-main" (click)="confirmOne(link)" [disabled]="busy()" data-testid="link-confirm">{{ 'Confirm' | t }}</button> }
                @if (link.state !== 'active' && link.state !== 'waiting' && (link.state !== 'stopped' || educore.may('settings'))) { <button type="button" class="btn btn-small" (click)="invite(link)" [disabled]="busy()" data-testid="link-invite">{{ (link.codeUntil ? 'New invitation' : 'Make the invitation') | t }}</button> }
                @if (link.state !== 'stopped' && (link.state !== 'active' || educore.may('settings'))) { <button type="button" class="btn btn-small btn-risk" (click)="stop(link)" [disabled]="busy()" data-testid="link-stop">{{ (link.state === 'active' ? 'Stop access' : 'Cancel') | t }}</button> }
              </div>
            </li>
          } @empty { <li class="py-2 text-slate-600">{{ 'Nobody has access yet.' | t }}</li> }
        </ul>
        @if (pupil().status === 'active') {
          @if (adding(); as kind) {
            <form class="mt-2 grid gap-3" (ngSubmit)="add(kind)" data-testid="guardian-form">
              @if (kind === 'parent') {
                <label class="field">{{ 'Name' | t }}<input name="name" [(ngModel)]="form.name" maxlength="120" autocomplete="off" required data-testid="guardian-name" /></label>
                <label class="field">{{ 'Relation' | t }}<select name="relation" [(ngModel)]="form.relation">@for (item of relationList; track item) { <option [value]="item">{{ relations[item] | t }}</option> }</select></label>
                <label class="field">{{ 'Telephone' | t }}<input name="phone" type="tel" [(ngModel)]="form.phone" maxlength="24" autocomplete="off" /></label>
              } @else { <p class="m-0 text-sm">{{ 'From 16 years, once a parent or guardian has agreed. The pupil sees results, dates, clubs and books, never the fees.' | t }}</p> }
              <div class="flex gap-2"><button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="guardian-save">{{ 'Add' | t }}</button><button type="button" class="btn" (click)="adding.set(null)">{{ 'Cancel' | t }}</button></div>
            </form>
          } @else {
            <div class="mt-2 flex flex-wrap gap-2">
              @if (parents() < most) { <button type="button" class="btn btn-small" (click)="start('parent')" data-testid="guardian-add"><mat-icon>person_add</mat-icon>{{ 'Add a parent or guardian' | t }}</button> }
              @if (!hasPupil() && educore.portals().pupils) { <button type="button" class="btn btn-small" (click)="start('pupil')" data-testid="pupil-account-add">{{ 'Give the pupil an account' | t }}</button> }
            </div>
          }
        }
      }
      @if (educore.may('settings')) { <a class="mt-3 inline-block text-sm font-semibold text-brand hover:underline" [routerLink]="[educore.base(), 'portal']" [queryParams]="{ pupil: pupil().id }" data-testid="parent-sees">{{ 'What the parent sees' | t }}</a> }
    </section>
  `,
  styles: [EDUCORE_STYLES, `
    @media print {
      ::ng-deep body:has(.invitation) *:not(:has(.invitation)):not(.invitation):not(.invitation *) { display: none !important; }
      ::ng-deep body:has(.invitation), ::ng-deep body:has(.invitation) *:has(.invitation) { display: block !important; position: static !important; margin: 0 !important; padding: 0 !important; border: 0 !important; background: #fff !important; min-height: 0 !important; transform: none !important; }
    }
  `],
})
export class FamilyLinksComponent extends LifePage {
  readonly pupil = input.required<Pupil>();
  /** The contact on the pupil's form: offered for the first parent. */
  readonly guardian = input<{ name: string; phone: string }>({ name: '', phone: '' });
  protected readonly relations = RELATION_LABELS;
  protected readonly relationList = RELATIONS;
  protected readonly states = LINK_LABELS;
  protected readonly address = typeof location === 'undefined' ? '' : `${location.host}/my-school`;
  protected readonly links = signal<FamilyLink[]>([]);
  protected readonly adding = signal<'parent' | 'pupil' | null>(null);
  protected readonly paper = signal<Invitation | null>(null);
  protected form: { name: string; relation: Relation; phone: string } = { name: '', relation: 'mother', phone: '' };
  private request = requestId();
  private readonly open = computed(() => this.links().filter((link) => link.state !== 'stopped'));
  protected readonly parents = computed(() => this.open().filter((link) => link.kind === 'parent').length);
  protected readonly hasPupil = computed(() => this.open().some((link) => link.kind === 'pupil'));
  protected readonly most = PORTAL_LIMITS.parents;

  constructor() {
    super();
    effect(() => {
      this.pupil().id;
      untracked(() => {
        this.paper.set(null);
        this.adding.set(null);
        void this.load(() => this.read());
      });
    });
  }
  private async read(): Promise<void> {
    const pupilId = this.pupil().id;
    const { links } = await this.educore.call<{ links: FamilyLink[] }>('pupilLinks', { pupilId });
    if (pupilId !== this.pupil().id) return;
    const order = ['waiting', 'active', 'invited', 'stopped'];
    this.links.set(links.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state)));
  }
  private change(op: string, data: Record<string, unknown>, text: string): Promise<boolean> {
    return this.run(async () => {
      await this.educore.call(op, data);
      await this.read();
      return text;
    });
  }

  protected start(kind: 'parent' | 'pupil'): void {
    this.form = { name: this.parents() ? '' : this.guardian().name, relation: 'mother', phone: this.parents() ? '' : this.guardian().phone };
    this.adding.set(kind);
  }
  protected async add(kind: 'parent' | 'pupil'): Promise<void> {
    if (await this.change('saveGuardian', { requestId: this.request, pupilId: this.pupil().id, guardian: { kind, ...this.form } }, 'Added. Now make the invitation.')) {
      this.request = requestId();
      this.adding.set(null);
    }
  }
  protected invite(link: FamilyLink): Promise<boolean> {
    return this.run(async () => {
      const made = await this.educore.call<{ code: string; until: string; number: string }>('inviteGuardian', { guardianId: link.id });
      this.paper.set({ ...made, name: link.name, pupil: link.kind === 'pupil' });
      await this.read();
    });
  }
  protected confirmOne(link: FamilyLink): Promise<boolean> {
    return this.change('confirmLinks', { guardianIds: [link.id] }, 'Confirmed.');
  }
  protected limit(link: FamilyLink, part: Partial<FamilyLink['rights']>): Promise<boolean> {
    return this.change('limitLink', { guardianId: link.id, rights: { ...link.rights, ...part } }, 'Saved.');
  }
  protected agreement(link: FamilyLink, agreed: boolean): Promise<boolean> {
    return this.change('recordAgreement', { guardianId: link.id, agreed }, 'Saved.');
  }
  protected async stop(link: FamilyLink): Promise<void> {
    if (this.sure('Stop this access? It ends at once. To open it again you give a new invitation.')) await this.change('limitLink', { guardianId: link.id, stop: true }, 'Stopped.');
  }
  protected print(): void {
    window.print();
  }
}
