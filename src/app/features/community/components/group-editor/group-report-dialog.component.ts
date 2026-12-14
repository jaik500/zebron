import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { HotToastService } from '@ngxpert/hot-toast';

import { CommunityGroup, GROUP_REPORT_REASONS } from '../../models/community-group.model';
import { CommunityGroupService } from '../../services/community-group.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

/**
 * Report this group (reportGroup): a reason and optional details. Three
 * open reports, or one about a young person's safety, hide the group until
 * Zebron reviews it. Closes with true once sent.
 */
@Component({
  selector: 'app-group-report-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatButtonModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'Report this group' | t }}</h2>
    <form mat-dialog-content class="grid gap-3 text-sm" id="group-report-form" (ngSubmit)="send()">
      <fieldset class="grid gap-2">
        <legend class="mb-1 font-medium text-[#032D42]">{{ 'What is wrong?' | t }}</legend>
        @for (choice of reasons; track choice.value) {
          <label class="flex items-center gap-2">
            <input type="radio" name="reason" [value]="choice.value" [(ngModel)]="reason" />
            {{ choice.label | t }}
          </label>
        }
      </fieldset>
      <label class="grid gap-1 font-medium text-[#032D42]">
        {{ 'Details (optional)' | t }}
        <textarea name="details" maxlength="1000" class="min-h-20 rounded-lg border border-slate-300 px-3 py-2 font-normal" [(ngModel)]="details"></textarea>
      </label>
      <p class="text-xs text-slate-500">{{ 'Zebron reviews reports. The group does not see who reported it.' | t }}</p>
    </form>
    <div mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'Cancel' | t }}</button>
      <button mat-flat-button type="submit" form="group-report-form" [disabled]="!reason || sending()">{{ 'Send report' | t }}</button>
    </div>
  `,
})
export class GroupReportDialogComponent {
  private readonly group = inject<CommunityGroup>(MAT_DIALOG_DATA);
  private readonly groups = inject(CommunityGroupService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly dialogRef = inject(MatDialogRef<GroupReportDialogComponent, boolean>);

  protected readonly reasons = GROUP_REPORT_REASONS;
  protected reason = '';
  protected details = '';
  protected readonly sending = signal(false);

  protected async send(): Promise<void> {
    if (!this.reason) return;
    this.sending.set(true);
    try {
      await this.groups.report(this.group.id, this.reason, this.details);
      this.toast.success(this.i18n.t('Thank you. Zebron will review this group.'));
      this.dialogRef.close(true);
    } catch (error) {
      this.toast.error(this.i18n.t((error as { message?: string })?.message || 'Something went wrong. Please try again.'));
    } finally {
      this.sending.set(false);
    }
  }
}
