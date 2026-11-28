import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** Which steps to show: the browser has no install prompt to open for us. */
export type InstallHelpKind = 'ios' | 'safari-mac' | 'firefox' | 'menu' | 'installed';

export interface InstallHelpData {
  name: string;
  kind: InstallHelpKind;
}

/** How to install the app in this browser (AppInstallService.install() opens it). */
@Component({
  selector: 'zb-install-help-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="!flex items-center gap-2">
      <mat-icon class="text-[#007979]" aria-hidden="true">install_mobile</mat-icon>
      {{ 'Install {0}' | t: [data.name] }}
    </h2>
    <mat-dialog-content class="!text-sm !leading-6 !text-slate-700">
      @switch (data.kind) {
        @case ('ios') {
          <ol class="list-decimal space-y-2 pl-5">
            <li>{{ 'Open this page in Safari.' | t }}</li>
            <li>
              {{ 'Tap Share' | t }}
              <mat-icon class="!h-4 !w-4 align-[-3px] !text-[16px]" aria-hidden="true">ios_share</mat-icon>
              {{ 'at the bottom (or top) of the screen.' | t }}
            </li>
            <li>{{ 'Choose Add to Home Screen, then Add.' | t }}</li>
          </ol>
        }
        @case ('safari-mac') {
          <p>{{ 'In Safari, open the File menu and choose Add to Dock.' | t }}</p>
        }
        @case ('firefox') {
          <p>{{ 'Firefox on computers can’t install apps. Open this page in Chrome or Edge to install it, or bookmark it.' | t }}</p>
          <p class="mt-2">{{ 'On Android, Firefox can: open its menu (⋮) and choose Install or Add to Home screen.' | t }}</p>
        }
        @case ('installed') {
          <p>{{ 'You’re already using the installed app.' | t }}</p>
        }
        @default {
          <p>{{ 'Open the browser’s menu (⋮ or …) and choose Install app, Install this site as an app, or Add to Home screen.' | t }}</p>
          <p class="mt-2 text-slate-500">{{ 'If it isn’t there, the app may already be installed on this device.' | t }}</p>
        }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button mat-dialog-close cdkFocusInitial>{{ 'Got it' | t }}</button>
    </mat-dialog-actions>
  `,
})
export class InstallHelpDialogComponent {
  protected readonly data = inject<InstallHelpData>(MAT_DIALOG_DATA);
}
