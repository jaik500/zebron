import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { PageNoteComponent } from '../page-note.component';

interface FoundReport {
  id: string;
  tag: string;
  name: string;
  contact: string;
  message: string;
  status: string;
  note: string;
  handledByName: string;
  at: number | null;
}

/** What people wrote on the public "Found this item?" page (design 8.7), and its switch for the owner. */
@Component({
  selector: 'app-found-reports',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, PageNoteComponent, RouterLink, TranslatePipe],
  template: `
    @if (!inventory.isManager()) {
      <p class="card m-0 p-5 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <section class="card p-4 sm:p-5">
        <app-page-note noteId="found-note" [small]="true" heading="Found this item?" note="When somebody outside your organization scans a tag, they see your public name and logo and can write you a message. They never see what the item is or who has it." />
        @if (inventory.rank() >= 5) {
          <label class="mt-3 flex cursor-pointer items-center gap-2 text-sm font-semibold"><input type="checkbox" class="h-4 w-4" [checked]="inventory.settings()?.foundPage" [disabled]="busy()" (change)="toggle($event)" data-testid="found-switch" />{{ 'Show this page to people who scan a tag' | t }}</label>
        } @else {
          <p class="m-0 mt-2 text-sm">{{ (inventory.settings()?.foundPage ? 'The page is on.' : 'The page is off. Only the owner can switch it on.') | t }}</p>
        }
        @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
      </section>
      <ul class="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0" data-testid="found-reports">
        @for (report of reports(); track report.id) {
          <li class="card p-4 text-sm">
            <div class="flex flex-wrap items-center gap-2">
              @if (report.tag) { <a class="font-semibold text-brand hover:underline" [routerLink]="['/partner/org', inventory.organizationId(), 'inventory', 'scan']" [queryParams]="{ tag: report.tag }">{{ report.tag }}</a> }
              <span class="flex-1 text-xs text-slate-500">{{ report.at | date: 'medium' }}</span>
              <span class="pill" [class]="report.status === 'new' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'">{{ (report.status === 'new' ? 'New' : 'Done') | t }}</span>
            </div>
            <p class="m-0 mt-2 break-words whitespace-pre-line">{{ report.message }}</p>
            <p class="m-0 mt-1 break-words text-slate-600">{{ report.name }} · {{ report.contact }}</p>
            @if (report.status === 'new') {
              <div class="mt-2 flex flex-wrap items-end gap-2">
                <label class="field min-w-0 flex-1">{{ 'What was done (optional)' | t }}<input maxlength="300" [ngModel]="notes[report.id]" (ngModelChange)="notes[report.id] = $event" /></label>
                <button type="button" class="btn btn-small" [disabled]="busy()" (click)="done(report)" data-testid="found-done"><mat-icon>done</mat-icon>{{ 'Mark as done' | t }}</button>
              </div>
            } @else { <p class="m-0 mt-1 text-xs text-slate-500">{{ report.handledByName }}@if (report.note) { : {{ report.note }} }</p> }
          </li>
        } @empty { @if (loaded()) { <li class="card border-dashed p-6 text-center text-sm text-slate-600">{{ 'No messages yet.' | t }}</li> } }
      </ul>
    }
  `,
  styles: [FIELD_STYLES],
})
export class FoundReportsComponent {
  protected readonly inventory = inject(InventoryService);
  protected readonly reports = signal<FoundReport[]>([]);
  protected readonly loaded = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected notes: Record<string, string> = {};

  constructor() {
    inject(InventoryBar).use({});
    if (this.inventory.isManager()) void this.load();
  }

  private async load(): Promise<void> {
    try {
      const found = await getDocs(query(collection(this.inventory.database(), 'tenants', this.inventory.organizationId(), 'foundReports'), orderBy('at', 'desc'), limit(50)));
      this.reports.set(found.docs.map((item) => ({ ...(item.data() as FoundReport), note: item.get('note') ?? '', id: item.id, at: item.get('at')?.toMillis?.() ?? null })));
      this.loaded.set(true);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async toggle(event: Event): Promise<void> {
    const box = event.target as HTMLInputElement;
    const on = box.checked;
    if (!(await this.run(() => this.inventory.call('saveFoundPage', { on })))) {
      box.checked = !on;
      return;
    }
    this.inventory.settings.update((settings) => settings && { ...settings, foundPage: on });
  }
  protected async done(report: FoundReport): Promise<void> {
    if (await this.run(() => this.inventory.call('handleFound', { reportId: report.id, note: this.notes[report.id] ?? '' }))) await this.load();
  }

  private async run(work: () => Promise<unknown>): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      return true;
    } catch (error) {
      this.error.set(this.inventory.explain(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
