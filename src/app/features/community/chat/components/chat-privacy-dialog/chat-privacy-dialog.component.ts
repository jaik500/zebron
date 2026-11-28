import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { HotToastService } from '@ngxpert/hot-toast';

import { CommunityUserService } from '../../../services/community-user.service';
import { ALLOW_FROM_LABELS, ChatAllowFrom, ChatPrivacyService } from '../../services/chat-privacy.service';

/** Message settings: who can start a chat with you, and the people you blocked. */
@Component({
  selector: 'app-chat-privacy-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatIconModule, MatRadioModule],
  template: `
    <h2 mat-dialog-title class="!flex items-center gap-2">
      <mat-icon class="text-[#007979]" aria-hidden="true">shield_person</mat-icon>
      Message settings
    </h2>
    <mat-dialog-content class="!pt-1">
      <p id="allow-from-label" class="text-sm font-semibold text-slate-800">Who can start a chat with you</p>
      <mat-radio-group
        class="mt-1 flex flex-col"
        aria-labelledby="allow-from-label"
        [ngModel]="privacy.settings().allowFrom"
        (ngModelChange)="setAllowFrom($event)"
        [disabled]="saving()"
      >
        @for (option of options; track option.value) {
          <mat-radio-button [value]="option.value" class="!items-start">
            <span class="block text-sm font-medium text-slate-900">{{ option.label }}</span>
            <span class="block text-xs text-slate-500">{{ option.hint }}</span>
          </mat-radio-button>
        }
      </mat-radio-group>

      <p class="mt-4 text-sm font-semibold text-slate-800">Blocked</p>
      <p class="text-xs text-slate-500">Blocked people can't start a chat with you or send you messages. They aren't told.</p>
      @if (!privacy.settings().blocked.length) {
        <p class="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">You haven't blocked anyone. Block someone from the ⋮ menu in your chat with them.</p>
      } @else {
        <ul class="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
          @for (id of privacy.settings().blocked; track id) {
            <li class="flex items-center justify-between gap-2 px-3 py-2">
              <span class="min-w-0 truncate text-sm text-slate-800">{{ names().get(id) ?? 'Community member' }}</span>
              <button mat-button type="button" [disabled]="saving()" (click)="unblock(id)">Unblock</button>
            </li>
          }
        </ul>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button type="button" mat-dialog-close>Done</button>
    </mat-dialog-actions>
  `,
})
export class ChatPrivacyDialogComponent implements OnInit {
  protected readonly privacy = inject(ChatPrivacyService);
  private readonly users = inject(CommunityUserService);
  private readonly toast = inject(HotToastService);

  protected readonly options = (Object.keys(ALLOW_FROM_LABELS) as ChatAllowFrom[]).map((value) => ({ value, ...ALLOW_FROM_LABELS[value] }));
  protected readonly saving = signal(false);
  protected readonly names = signal<ReadonlyMap<string, string>>(new Map());

  async ngOnInit(): Promise<void> {
    const settings = await this.privacy.load();
    if (settings.blocked.length) {
      const profiles = await this.users.getUsersByIds(settings.blocked).catch(() => []);
      this.names.set(new Map(profiles.map((profile) => [profile.id, profile.displayName])));
    }
  }

  protected async setAllowFrom(value: ChatAllowFrom): Promise<void> {
    await this.run(() => this.privacy.setAllowFrom(value), 'Saved.');
  }

  protected async unblock(userId: string): Promise<void> {
    await this.run(() => this.privacy.unblock(userId), 'Unblocked.');
  }

  private async run(action: () => Promise<void>, done: string): Promise<void> {
    this.saving.set(true);
    try {
      await action();
      this.toast.success(done);
    } catch (error) {
      this.toast.error(error instanceof Error ? error.message : 'Could not save your settings.');
    } finally {
      this.saving.set(false);
    }
  }
}
