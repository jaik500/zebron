import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SupportService } from '../../support/support.service';
import type { Ci } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';

export interface ReportProblemData {
  ci: Pick<Ci, 'id' | 'name' | 'tag'>;
}

/** Report a problem: a support ticket to the organization's managers, already linked to the item (design 5.10). */
@Component({
  selector: 'app-report-problem-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <form (ngSubmit)="send()" class="flex max-h-[90vh] flex-col" data-testid="report-dialog">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
        <mat-icon class="!text-brand" aria-hidden="true">report_problem</mat-icon>
        <h2 class="m-0 min-w-0 flex-1 text-base font-semibold text-navy">{{ 'Report a problem' | t }}<span class="block truncate text-xs font-normal text-slate-500">{{ data.ci.name }} {{ data.ci.tag }}</span></h2>
        <button type="button" (click)="ref.close(sent() !== null)" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>

      @if (sent(); as ticket) {
        <div class="p-5 text-sm" role="status" data-testid="report-sent">
          <p class="m-0 flex items-center gap-2 font-semibold text-emerald-700"><mat-icon>task_alt</mat-icon>{{ 'Sent. Your ticket number is {number}.' | t: { number: ticket.number } }}</p>
          <p class="m-0 mt-2 text-slate-600">{{ 'The managers of your organization answer it. Follow it under Help & Support, My tickets.' | t }}</p>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
          <button type="button" class="btn" (click)="ref.close(true)">{{ 'Close' | t }}</button>
          <a class="btn btn-main" [routerLink]="['/support/tickets', ticket.id]" (click)="ref.close(true)" data-testid="report-open">{{ 'Open ticket' | t }}</a>
        </div>
      } @else {
        <div class="grid min-h-0 flex-1 grid-cols-1 content-start gap-4 overflow-y-auto p-5">
          <label class="field">{{ 'What is wrong?' | t }}
            <textarea name="text" rows="5" maxlength="5000" [(ngModel)]="text" required [placeholder]="'What happens, since when, and what you already tried.' | t" data-testid="report-text"></textarea>
          </label>
          <label class="field">{{ 'Can it still be used?' | t }}
            <select name="usable" [(ngModel)]="usable" data-testid="report-usable">
              <option value="normal">{{ 'Yes, but not well' | t }}</option>
              <option value="high">{{ 'No, it stops my work' | t }}</option>
              <option value="low">{{ 'Yes, it is a small thing' | t }}</option>
            </select>
          </label>
          <p class="hint">{{ 'Please don’t write passwords or private matters here.' | t }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 px-5 py-3">
          @if (error()) {
            <p class="error w-full" role="alert">{{ error() }}</p>
          }
          <span class="flex-1"></span>
          <button type="button" class="btn" (click)="ref.close()">{{ 'Cancel' | t }}</button>
          <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="report-send">{{ (busy() ? 'Sending…' : 'Send') | t }}</button>
        </div>
      }
    </form>
  `,
  styles: [FIELD_STYLES],
})
export class ReportProblemDialogComponent {
  protected readonly data = inject<ReportProblemData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<ReportProblemDialogComponent, boolean>);
  private readonly inventory = inject(InventoryService);
  private readonly support = inject(SupportService);
  private readonly i18n = inject(I18nService);

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly sent = signal<{ id: string; number: string } | null>(null);
  protected text = '';
  protected usable: 'low' | 'normal' | 'high' = 'normal';

  protected async send(): Promise<void> {
    if (this.busy()) return;
    this.error.set('');
    const description = this.text.trim();
    if (description.length < 10) {
      this.error.set(this.i18n.t('Describe the problem in a few words (at least 10 letters).'));
      return;
    }
    this.busy.set(true);
    const { id, name, tag } = this.data.ci;
    try {
      const { ticketId, ticketNumber } = await this.support.createTicket({
        subject: this.i18n.t('Problem with {name}', { name: tag ? `${name} (${tag})` : name }),
        description,
        category: 'technical_issue',
        priority: this.usable,
        organizationId: this.inventory.organizationId(),
        handledBy: 'organization',
        ciIds: [id],
        userAgent: navigator.userAgent,
      });
      this.sent.set({ id: ticketId ?? '', number: ticketNumber ?? '' });
    } catch (error) {
      this.error.set(this.inventory.explain(this.inventory.failure(error)));
    } finally {
      this.busy.set(false);
    }
  }
}
