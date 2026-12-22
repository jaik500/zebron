import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { ChatConversation } from '../../models/chat-conversation.model';
import { ChatParticipant } from '../../models/chat-participant.model';
import { TranslatePipe } from '../../../../../core/i18n/translate.pipe';

export const MAX_FORWARD_TARGETS = 5;

export interface ForwardMessageDialogData {
  /** Your other conversations on this Messages page (public Community, or the same organization). */
  conversations: ChatConversation[];
  currentUserId: string;
  /** What is being forwarded, shown at the top. */
  preview: string;
}

/**
 * Forward: choose up to five of your other conversations.
 * Closes with the chosen conversation ids, or nothing when cancelled.
 */
@Component({
  selector: 'app-forward-message-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title class="!flex items-center gap-2">
      <mat-icon class="text-brand" aria-hidden="true">shortcut</mat-icon>
      {{ 'Forward message' | t }}
    </h2>

    <mat-dialog-content class="!pt-1">
      <p class="mb-3 line-clamp-2 rounded-lg bg-brand-soft px-3 py-2 text-sm text-slate-700">{{ data.preview }}</p>

      <label class="relative block">
        <span class="sr-only">{{ 'Search your conversations' | t }}</span>
        <mat-icon class="pointer-events-none absolute left-2.5 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-slate-400" aria-hidden="true">search</mat-icon>
        <input
          type="search"
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
          [placeholder]="'Search your conversations' | t"
          autocomplete="off"
          class="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          cdkFocusInitial
        />
      </label>

      <p class="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {{ 'Send to (up to {0}) · {1} chosen' | t: [max, selected().size] }}
      </p>

      @if (!rows().length) {
        <p class="py-6 text-center text-sm text-slate-500">
          {{ (search().trim() ? 'No conversations match.' : 'You have no other conversations here yet.') | t }}
        </p>
      } @else {
        <ul class="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
          @for (row of rows(); track row.id) {
            <li>
              <mat-checkbox
                class="w-full px-2 py-1"
                [checked]="selected().has(row.id)"
                [disabled]="!selected().has(row.id) && selected().size >= max"
                (change)="toggle(row.id)"
              >
                <span class="flex items-center gap-3">
                  <span class="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                    @if (row.photoUrl) {
                      <img loading="lazy" decoding="async" [src]="row.photoUrl" alt="" class="h-full w-full object-cover" />
                    } @else {
                      {{ initials(row.name) }}
                    }
                  </span>
                  <span class="truncate text-sm font-medium text-slate-900">{{ row.name }}</span>
                </span>
              </mat-checkbox>
            </li>
          }
        </ul>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'Cancel' | t }}</button>
      <button mat-flat-button type="button" [disabled]="!selected().size" (click)="forward()">
        {{ 'Forward{0}' | t: [(selected().size > 1 ? ' to ' + selected().size : '')] }}
      </button>
    </mat-dialog-actions>
  `,
})
export class ForwardMessageDialogComponent {
  protected readonly data = inject<ForwardMessageDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ForwardMessageDialogComponent, string[]>);

  protected readonly max = MAX_FORWARD_TARGETS;
  protected readonly search = signal('');
  protected readonly selected = signal<Set<string>>(new Set());

  private readonly all = this.data.conversations.map((conversation) => {
    const others = conversation.participantInfo.filter((person: ChatParticipant) => person.userId !== this.data.currentUserId);
    return {
      id: conversation.id,
      name: others.map((person) => person.displayName || 'Member').join(', ') || 'Conversation',
      photoUrl: others[0]?.photoUrl ?? null,
    };
  });

  protected readonly rows = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/).filter(Boolean);
    return this.all.filter((row) => words.every((word) => row.name.toLowerCase().includes(word)));
  });

  protected toggle(id: string): void {
    const next = new Set(this.selected());
    if (next.has(id)) next.delete(id);
    else if (next.size < this.max) next.add(id);
    this.selected.set(next);
  }

  protected forward(): void {
    this.dialogRef.close([...this.selected()]);
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }
}
