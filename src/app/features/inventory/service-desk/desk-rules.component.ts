import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Ci } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { ItemFindComponent } from './item-find.component';
import { APPROVER_LABELS, ChangeApprover, DAY_LABELS, DeskSettings, MAX_SERVICE_TARGETS, PRIORITIES, PRIORITY_LABELS, Targets, clockMinutes, clockText } from './service-desk-model';
import { ServiceDeskService } from './service-desk.service';
import { Work } from './work';

/** Rules, Help desk: opening hours, response times, and who approves planned changes. */
@Component({
  selector: 'app-desk-rules',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe, ItemFindComponent],
  template: `
    <section class="card mt-4 p-4 sm:p-5">
      @if (desk(); as d) {
        <form class="grid grid-cols-1 gap-5" (ngSubmit)="save()" data-testid="desk-form">
          <div>
            <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Response times' | t }}</h3>
            <label class="mt-2 flex items-start gap-3 text-sm"><input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0" name="on" [(ngModel)]="d.on" data-testid="desk-on" /><span><strong>{{ 'Measure response times' | t }}</strong><span class="hint block">{{ 'For the tickets your organization answers itself. Managers get one notification a day for what is late. The people who ask do not see these times.' | t }}</span></span></label>
            <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              @for (label of dayLabels; track label; let index = $index) { <label class="flex items-center gap-1.5"><input type="checkbox" [name]="'day' + index" [ngModel]="d.hours.days.includes(index + 1)" (ngModelChange)="toggle(index + 1, $event)" />{{ label | t }}</label> }
            </div>
            <div class="mt-3 grid max-w-sm grid-cols-2 gap-3">
              <label class="field">{{ 'Open from' | t }}<input name="from" type="time" required [(ngModel)]="from" /></label>
              <label class="field">{{ 'Open until' | t }}<input name="to" type="time" required [(ngModel)]="to" /></label>
            </div>
          </div>
          @for (group of groups(); track group.id) {
            <div>
              <div class="flex flex-wrap items-center gap-2"><h4 class="m-0 min-w-0 flex-1 text-[0.8125rem] font-semibold break-words">{{ group.id ? group.name : ('Times for every ticket, in opening hours' | t) }}</h4>@if (group.id) { <button type="button" class="btn btn-small btn-risk" (click)="drop(group.id)">{{ 'Remove' | t }}</button> }</div>
              <table class="mt-2 w-full max-w-lg text-left text-sm">
                <thead><tr class="text-xs text-slate-500"><th class="py-1 pr-2 font-semibold">{{ 'Priority' | t }}</th><th class="px-2 py-1 font-semibold">{{ 'First answer' | t }}</th><th class="py-1 pl-2 font-semibold">{{ 'Solved' | t }}</th></tr></thead>
                <tbody>
                  @for (priority of priorities; track priority) {
                    <tr><td class="py-1 pr-2">{{ priorityLabels[priority] | t }}</td>
                      <td class="px-2 py-1"><input class="h-9 w-24 rounded-lg border border-slate-300 bg-white px-2" type="number" min="0.25" max="1000" step="any" required [name]="'a' + group.id + priority" [(ngModel)]="group.targets[priority].answer" [attr.aria-label]="('First answer' | t) + ', ' + (priorityLabels[priority] | t)" [attr.data-testid]="group.id ? null : 'answer-' + priority" /></td>
                      <td class="py-1 pl-2"><input class="h-9 w-24 rounded-lg border border-slate-300 bg-white px-2" type="number" min="0.25" max="2000" step="any" required [name]="'s' + group.id + priority" [(ngModel)]="group.targets[priority].solve" [attr.aria-label]="('Solved' | t) + ', ' + (priorityLabels[priority] | t)" /></td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
          @if (groups().length <= max) {
            <div class="max-w-lg"><app-item-find [label]="'A service with its own times (optional)' | t" [without]="ids()" (picked)="own($event)" /><p class="hint m-0 mt-1">{{ 'For tickets linked to that service. Choose a service, a line, software, a licence or a contract, not equipment.' | t }}</p></div>
          }
          <div class="border-t border-slate-100 pt-4">
            <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Who approves planned changes' | t }}</h3>
            <p class="hint m-0 mt-1">{{ 'Nobody approves their own change, except an owner who works alone.' | t }}</p>
            <div class="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label class="field">{{ 'Nothing else is affected' | t }}<select name="nothing" [(ngModel)]="d.changes.nothing">@for (item of approvers; track item) { <option [value]="item">{{ approverLabels[item] | t }}</option> }</select></label>
              <label class="field">{{ 'Something else is affected' | t }}<select name="some" [(ngModel)]="d.changes.some">@for (item of approvers; track item) { <option [value]="item">{{ approverLabels[item] | t }}</option> }</select></label>
              <label class="field">{{ 'Much is affected' | t }}<select name="many" [(ngModel)]="d.changes.many">@for (item of approvers; track item) { <option [value]="item">{{ approverLabels[item] | t }}</option> }</select></label>
              <label class="field">{{ '“Much” starts at (items)' | t }}<input name="manyFrom" type="number" min="2" max="300" step="1" required [(ngModel)]="d.changes.manyFrom" /></label>
            </div>
          </div>
          <button type="submit" class="btn btn-small btn-main justify-self-start" [disabled]="work.busy()" data-testid="desk-save">{{ (work.busy() ? 'Saving…' : 'Save') | t }}</button>
        </form>
      } @else if (!work.error()) { <div class="h-32 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div> }
      @if (work.error()) { <p class="error mt-3" role="alert">{{ work.error() }}</p> }
    </section>
  `,
  styles: [FIELD_STYLES],
})
export class DeskRulesComponent {
  private readonly inventory = inject(InventoryService);
  private readonly service = inject(ServiceDeskService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  protected readonly work = new Work();
  protected readonly dayLabels = DAY_LABELS;
  protected readonly priorities = PRIORITIES;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly approvers: ChangeApprover[] = ['none', 'manager', 'admin', 'owner'];
  protected readonly approverLabels = APPROVER_LABELS;
  protected readonly max = MAX_SERVICE_TARGETS;
  protected readonly desk = signal<DeskSettings | null>(null);
  protected readonly groups = signal<{ id: string; name: string; targets: Targets }[]>([]);
  protected readonly ids = signal<string[]>([]);
  protected from = '';
  protected to = '';

  constructor() {
    void this.work.run(async () => this.show(await this.service.settings()));
  }

  private show(settings: DeskSettings): void {
    const desk = structuredClone(settings);
    this.from = clockText(desk.hours.from);
    this.to = clockText(desk.hours.to);
    this.desk.set(desk);
    this.regroup([{ id: '', name: '', targets: desk.targets }, ...Object.entries(desk.services).map(([id, item]) => ({ id, ...item }))]);
  }
  private regroup(groups: { id: string; name: string; targets: Targets }[]): void {
    this.groups.set(groups);
    this.ids.set(groups.map((item) => item.id));
  }

  protected toggle(day: number, on: boolean): void {
    const hours = this.desk()!.hours;
    hours.days = on ? [...hours.days, day].sort() : hours.days.filter((item) => item !== day);
  }
  protected own(item: Ci): void {
    this.work.error.set(item.class === 'equipment' ? this.i18n.t('Choose a service, a line, software, a licence or a contract, not equipment.') : '');
    if (item.class !== 'equipment') this.regroup([...this.groups(), { id: item.id, name: item.name, targets: structuredClone(this.groups()[0].targets) }]);
  }
  protected drop(id: string): void {
    this.regroup(this.groups().filter((item) => item.id !== id));
  }

  protected save(): void {
    const desk = this.desk()!;
    const [all, ...own] = this.groups();
    void this.work.run(async () => {
      const saved = await this.inventory.call<{ desk: DeskSettings }>('saveDesk', {
        desk: { ...desk, hours: { days: desk.hours.days, from: clockMinutes(this.from), to: clockMinutes(this.to) }, targets: all.targets, services: Object.fromEntries(own.map(({ id, name, targets }) => [id, { name, targets }])) },
      });
      this.show(saved.desk);
      this.toast.success(this.i18n.t('Saved.'));
    });
  }
}
