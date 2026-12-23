import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ImpactListComponent } from '../graph/impact-list.component';
import type { Ci } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';

export interface ImpactDialogData {
  ci: Ci;
  /** A warning before a repair and the like: Continue or Cancel. Else only to look at. */
  ask: boolean;
}

/** "If Akwa router is unavailable:" (design 5.7). Closes with true on Continue. */
@Component({
  selector: 'app-impact-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatIconModule, TranslatePipe, ImpactListComponent],
  template: `
    <div class="flex max-h-[90vh] flex-col" data-testid="impact-dialog">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
        <mat-icon class="!text-amber-600" aria-hidden="true">warning_amber</mat-icon>
        <h2 class="m-0 min-w-0 flex-1 text-base font-semibold break-words text-navy">{{ 'If {name} is unavailable' | t: { name: data.ci.tag ? data.ci.name + ' (' + data.ci.tag + ')' : data.ci.name } }}</h2>
        <button type="button" (click)="ref.close()" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto p-5">
        <app-impact-list [ci]="data.ci" [links]="false" />
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3">
        @if (data.ask) {
          <button type="button" class="btn" (click)="ref.close()" data-testid="impact-cancel">{{ 'Cancel' | t }}</button>
          <button type="button" class="btn btn-main" (click)="ref.close(true)" data-testid="impact-continue">{{ 'Continue' | t }}</button>
        } @else {
          <button type="button" class="btn" (click)="ref.close()">{{ 'Close' | t }}</button>
        }
      </div>
    </div>
  `,
  styles: [FIELD_STYLES],
})
export class ImpactDialogComponent {
  protected readonly data = inject<ImpactDialogData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<ImpactDialogComponent, boolean>);
}
