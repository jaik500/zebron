import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { addMonths } from '../care/care-model';
import { Ci, FINAL_STATUSES, MOVE_ICONS, MOVE_LABELS, MoveKind, STATUSES, STATUS_LABELS, todayText } from '../inventory-model';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, Person } from '../inventory.service';
import { shrinkPhoto } from '../photo';

export type ItemAction = MoveKind | 'relocate' | 'status' | 'confirm' | 'service';

export interface MoveDialogData {
  ci: Ci;
  action: ItemAction;
  /** The support ticket a repair is for. */
  ticket?: { id: string; number: string };
  /** The person was shown what depends on the item. */
  impactSeen?: boolean;
}

const EXPLAIN: Partial<Record<ItemAction, string>> = {
  return: 'The item comes back. Check it, then choose “Checked, back in stock”.',
  check_in: 'The item was checked and can be given to someone again.',
  retire: 'The item is no longer used. Its record, tag and history stay. This cannot be undone.',
  dispose: 'The item was sold, given away or destroyed. Its record, tag and history stay. This cannot be undone.',
  lose: 'The item is missing. If it turns up, choose “Found again”.',
  service: 'Maintenance that was done, by you or by a supplier. It goes in the history of the item.',
  confirm: 'You confirm that you received this item. A photo of its condition protects you when you give it back.',
};

/** One dialog for every step in an item's life: Assign, Return, repair, Move, and so on. */
@Component({
  selector: 'app-move-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <form (ngSubmit)="submit()" class="flex max-h-[90vh] flex-col" data-testid="move-dialog">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
        <mat-icon class="!text-brand" aria-hidden="true">{{ icon }}</mat-icon>
        <h2 class="m-0 min-w-0 flex-1 text-base font-semibold text-navy">{{ title | t }}<span class="block truncate text-xs font-normal text-slate-500">{{ data.ci.name }} {{ data.ci.tag }}</span></h2>
        <button type="button" (click)="ref.close()" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>

      <div class="grid min-h-0 flex-1 auto-rows-max grid-cols-1 content-start gap-4 overflow-y-auto p-5">
        @if (explanation) {
          <p class="m-0 text-sm text-slate-600">{{ explanation | t }}</p>
        }

        @if (action === 'assign') {
          <label class="field">{{ 'Give it to' | t }}
            <select name="kind" [ngModel]="kind()" (ngModelChange)="setKind($event)" data-testid="assign-kind">
              <option value="person">{{ 'A person' | t }}</option>
              <option value="team">{{ 'A team' | t }}</option>
              <option value="project">{{ 'A project' | t }}</option>
              <option value="location">{{ 'A location (shared use)' | t }}</option>
            </select>
          </label>
          @if (kind() === 'person') {
            <label class="field">{{ 'Person' | t }}
              <input name="filter" type="search" [ngModel]="filter()" (ngModelChange)="filter.set($event)" [placeholder]="'Search by name or job title' | t" autocomplete="off" />
            </label>
            <div class="-mt-2 max-h-44 overflow-y-auto rounded-lg border border-slate-200" role="radiogroup" [attr.aria-label]="'Person' | t">
              @for (person of shownPeople(); track person.id) {
                <label class="flex cursor-pointer items-center gap-2 border-b border-slate-100 px-3 py-2 text-sm last:border-0 hover:bg-brand-faint">
                  <input type="radio" name="person" [value]="person.id" [ngModel]="targetId()" (ngModelChange)="targetId.set($event)" />
                  <span class="min-w-0"><span class="font-semibold">{{ person.name }}</span>&ngsp;<span class="text-xs text-slate-500">{{ person.jobTitle }}</span></span>
                </label>
              } @empty {
                <p class="m-0 p-3 text-sm text-slate-500">{{ (peopleLoading() ? 'Loading…' : 'No one matches. People come from the organization’s Employees page.') | t }}</p>
              }
            </div>
          } @else {
            <label class="field">{{ (kind() === 'team' ? 'Team' : kind() === 'project' ? 'Project' : 'Location') | t }}
              <select name="target" [ngModel]="targetId()" (ngModelChange)="targetId.set($event)">
                <option value="">{{ 'Choose…' | t }}</option>
                @for (item of targets(); track item.id) {
                  <option [value]="item.id">{{ item.name }}</option>
                }
              </select>
              @if (!targets().length) {
                <span class="hint">{{ 'None yet. An administrator adds them under Rules.' | t }}</span>
              }
            </label>
          }
          <label class="field">{{ 'Return due (optional)' | t }}
            <input name="due" type="date" [(ngModel)]="date" />
            @if (kind() === 'person') {
              <span class="hint">{{ 'Left empty: due when employment ends.' | t }}</span>
            }
          </label>
        }

        @if (action === 'return' || action === 'find' || action === 'relocate') {
          <label class="field">{{ 'Location' | t }}
            <select name="store" [(ngModel)]="storeId" data-testid="move-store">
              @for (item of inventory.locations(); track item.id) {
                <option [value]="item.id">{{ item.name }}</option>
              }
            </select>
          </label>
        }

        @if (data.ticket; as ticket) {
          <p class="m-0 rounded-lg bg-brand-soft px-3 py-2 text-sm">{{ 'For ticket {number}' | t: { number: ticket.number } }}</p>
        }

        @if (action === 'repair_out') {
          <label class="field">{{ 'Supplier or technician' | t }}<input name="supplier" [(ngModel)]="supplier" maxlength="120" /></label>
          <label class="field">{{ 'Expected back (optional)' | t }}<input name="expected" type="date" [(ngModel)]="date" /></label>
        }

        @if (action === 'service') {
          <label class="field">{{ 'Done on' | t }}<input name="doneOn" type="date" [max]="today" required [ngModel]="date" (ngModelChange)="setDone($event)" data-testid="service-done" /></label>
          <label class="field">{{ 'Next service (optional)' | t }}<input name="next" type="date" [(ngModel)]="nextDate" data-testid="service-next" />
            @if (data.ci.serviceEveryMonths; as months) { <span class="hint">{{ 'Serviced every {months} months.' | t: { months } }}</span> }
          </label>
        }

        @if (action === 'repair_in' || action === 'dispose' || action === 'service') {
          <label class="field">{{ (action === 'dispose' ? 'Value received (optional)' : action === 'service' ? 'Cost (optional)' : 'Cost of the repair (optional)') | t }} ({{ data.ci.currency === 'XAF' ? 'FCFA' : data.ci.currency }})
            <input name="cost" type="number" min="0" step="any" [(ngModel)]="cost" />
          </label>
        }

        @if (action === 'status') {
          <label class="field">{{ 'New status' | t }}
            <select name="status" [(ngModel)]="status">
              @for (item of statuses; track item) {
                <option [value]="item">{{ statusLabels[item] | t }}</option>
              }
            </select>
          </label>
        }

        @if (action === 'assign' || action === 'return' || action === 'confirm') {
          <div class="field">{{ 'Photo of its condition (optional)' | t }}
            <div class="flex items-center gap-3">
              <label class="btn btn-small cursor-pointer">
                <mat-icon>photo_camera</mat-icon>{{ (photo() ? 'Change the photo' : 'Take or choose a photo') | t }}
                <input type="file" accept="image/*" class="sr-only" (change)="pick($event)" />
              </label>
              @if (photo()) {
                <img [src]="photo()" class="h-14 w-14 rounded object-cover" [alt]="'The photo you chose' | t" />
                <button type="button" class="btn btn-small" (click)="photo.set('')">{{ 'Remove' | t }}</button>
              }
            </div>
          </div>
        }

        <label class="field">{{ (needsReason ? 'Reason' : 'Note (optional)') | t }}
          <textarea name="note" rows="2" maxlength="500" [(ngModel)]="note" [required]="needsReason" data-testid="move-note"></textarea>
        </label>
        @if (action === 'assign' || action === 'return' || action === 'repair_out') {
          <p class="hint -mt-2">{{ 'Do not write health or other private matters here.' | t }}</p>
        }
      </div>

      <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 px-5 py-3">
        @if (error()) {
          <p class="error w-full" role="alert">{{ error() }}</p>
        }
        <span class="flex-1"></span>
        <button type="button" class="btn" (click)="ref.close()">{{ 'Cancel' | t }}</button>
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="move-save">{{ (busy() ? 'Saving…' : title) | t }}</button>
      </div>
    </form>
  `,
  styles: [FIELD_STYLES],
})
export class MoveDialogComponent {
  protected readonly data = inject<MoveDialogData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<MoveDialogComponent, boolean>);
  protected readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);

  protected readonly action = this.data.action;
  protected readonly title = this.action === 'confirm' ? 'Confirm receipt' : this.action === 'service' ? 'Record a service' : MOVE_LABELS[this.action];
  protected readonly icon = this.action === 'confirm' ? 'task_alt' : this.action === 'service' ? 'handyman' : MOVE_ICONS[this.action];
  protected readonly explanation = EXPLAIN[this.action] ?? '';
  protected readonly needsReason = ['retire', 'dispose', 'lose'].includes(this.action);
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statuses = STATUSES[this.data.ci.class].filter((status) => status !== this.data.ci.status && (this.inventory.isAdmin() || !FINAL_STATUSES.includes(status)));

  protected readonly kind = signal<'person' | 'team' | 'project' | 'location'>('person');
  protected readonly targetId = signal('');
  protected readonly filter = signal('');
  private readonly people = signal<Person[]>([]);
  protected readonly peopleLoading = signal(false);
  protected readonly photo = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly today = todayText();
  protected date = this.action === 'service' ? this.today : '';
  protected nextDate = this.action === 'service' ? this.nextService(this.today) : '';
  protected storeId = this.data.ci.storeId;
  protected supplier = '';
  protected cost: number | null = null;
  protected status = this.statuses[0] ?? '';
  protected note = '';

  protected readonly shownPeople = computed(() => {
    const wanted = this.filter().trim().toLowerCase();
    return this.people().filter((person) => !wanted || person.name.toLowerCase().includes(wanted) || person.jobTitle.toLowerCase().includes(wanted));
  });

  protected readonly targets = computed<{ id: string; name: string }[]>(() => {
    const settings = this.inventory.settings();
    return this.kind() === 'team' ? (settings?.teams ?? []) : this.kind() === 'project' ? (settings?.projects ?? []) : this.inventory.locations();
  });

  constructor() {
    if (this.action === 'assign') void this.loadPeople();
    if (this.inventory.isStaff()) void this.inventory.loadLists().catch((error) => this.error.set(this.inventory.explain(error)));
  }

  private async loadPeople(): Promise<void> {
    this.peopleLoading.set(true);
    try {
      this.people.set(await this.inventory.people());
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.peopleLoading.set(false);
    }
  }

  protected setKind(kind: 'person' | 'team' | 'project' | 'location'): void {
    this.kind.set(kind);
    this.targetId.set('');
  }

  private nextService(done: string): string {
    const every = this.data.ci.serviceEveryMonths;
    return every && done ? addMonths(done, every) : '';
  }

  protected setDone(date: string): void {
    // The next date follows, unless the person wrote another one.
    if (this.nextDate === this.nextService(this.date)) this.nextDate = this.nextService(date);
    this.date = date;
  }

  protected async pick(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.error.set('');
    try {
      this.photo.set(await shrinkPhoto(file));
    } catch {
      this.error.set(this.inventory.message('ZINV-AST-002', 'The photo could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB.'));
    }
  }

  protected async submit(): Promise<void> {
    if (this.busy()) return;
    const { ci } = this.data;
    // Services, networks and the rest go down or out of use here: the same warning.
    let impactSeen = this.data.impactSeen === true;
    if (this.action === 'status' && ['down', ...FINAL_STATUSES].includes(this.status) && ci.rel.dependents > 0) {
      if (!(await this.dialogs.impact(ci, true))) return;
      impactSeen = true;
    }
    this.busy.set(true);
    this.error.set('');
    const note = this.note.trim();
    const photo = this.photo();
    try {
      switch (this.action) {
        case 'relocate':
          await this.inventory.call('relocate', { ciId: ci.id, storeId: this.storeId, note });
          break;
        case 'status':
          await this.inventory.call('setStatus', { ciId: ci.id, status: this.status, note, impactSeen });
          break;
        case 'confirm':
          await this.inventory.call('confirm', { ciId: ci.id, photo, note });
          break;
        case 'service':
          await this.inventory.call('recordService', { ciId: ci.id, doneOn: this.date, nextServiceAt: this.nextDate, cost: this.cost, note });
          break;
        case 'assign':
          await this.inventory.move(ci.id, 'assign', { target: { kind: this.kind(), id: this.targetId() }, returnDue: this.date, photo, note });
          break;
        case 'repair_out':
          await this.inventory.move(ci.id, 'repair_out', { supplier: this.supplier, expectedAt: this.date, note, impactSeen, ticketId: this.data.ticket?.id ?? '' });
          break;
        default:
          await this.inventory.move(ci.id, this.action, {
            note,
            impactSeen,
            ...(this.action === 'return' || this.action === 'find' ? { storeId: this.storeId } : {}),
            ...(this.action === 'return' ? { photo } : {}),
            ...(this.action === 'repair_in' || this.action === 'dispose' ? { cost: this.cost } : {}),
          });
      }
      this.ref.close(true);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
