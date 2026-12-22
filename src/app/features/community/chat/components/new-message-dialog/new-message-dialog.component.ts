import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { collection, endAt, getDocs, limit, orderBy, query, startAt } from 'firebase/firestore';

import { firebaseAuth, firestore } from '../../../../../core/services/firebase-config';
import { CommunityUser } from '../../../models/community-user.model';
import { CommunityFollowService } from '../../../services/community-follow.service';
import { CommunityUserService } from '../../../services/community-user.service';
import { ChatParticipant } from '../../models/chat-participant.model';
import { OrganizationMessagingService, callableMessage } from '../../services/organization-messaging.service';
import { TranslatePipe } from '../../../../../core/i18n/translate.pipe';

/** organizationId: an organization's Messages (its members only); none: the public Community. */
export interface NewMessageDialogData {
  organizationId: string | null;
}

/**
 * New message: pick someone to chat with.
 * Public Community: the people you follow first; typing searches every
 * community profile by name.
 * Organization Messages: the members the organization's setting lets you
 * message (from getOrganizationMessaging), filtered as you type.
 * Closes with the chosen ChatParticipant.
 */
@Component({
  selector: 'app-new-message-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title class="!flex items-center gap-2">
      <mat-icon class="text-brand" aria-hidden="true">edit_square</mat-icon>
      {{ 'New message' | t }}
    </h2>

    <mat-dialog-content class="!pt-1">
      <label class="relative block">
        <span class="sr-only">{{ 'Search members by name' | t }}</span>
        <mat-icon class="pointer-events-none absolute left-2.5 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-slate-400" aria-hidden="true">search</mat-icon>
        <input
          type="search"
          [ngModel]="search()"
          (ngModelChange)="onSearch($event)"
          [placeholder]="'Search members by name' | t"
          autocomplete="off"
          class="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          cdkFocusInitial
        />
      </label>

      @if (notice(); as note) {
        <p class="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">{{ note }}</p>
      }

      <p class="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {{ (organizationId ? 'Members of your organization' : search().trim() ? 'Members' : 'People you follow') | t }}
      </p>

      @if (loading()) {
        <p class="py-6 text-center text-sm text-slate-500" role="status">{{ 'Searching…' | t }}</p>
      } @else if (!people().length) {
        <p class="py-6 text-center text-sm text-slate-500">
          {{ (organizationId
              ? (search().trim() ? 'No members match.' : 'No one to show.')
              : search().trim()
                ? 'No members found. Names are matched from the start, e.g. "Ama" finds "Amara".'
                : 'Follow people to see them here, or search by name.') | t }}
        </p>
      } @else {
        <ul class="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
          @for (person of people(); track person.id) {
            <li>
              <button
                type="button"
                (click)="choose(person)"
                class="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-brand-soft focus:bg-brand-soft focus:outline-none"
              >
                <span class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                  @if (person.photoUrl) {
                    <img loading="lazy" decoding="async" [src]="person.photoUrl" alt="" class="h-full w-full object-cover" />
                  } @else {
                    {{ initials(person.displayName) }}
                  }
                </span>
                <span class="min-w-0">
                  <span class="block truncate text-sm font-semibold text-slate-900">{{ person.displayName }}</span>
                  @if (place(person); as where) {
                    <span class="block truncate text-xs text-slate-500">{{ where }}</span>
                  }
                </span>
              </button>
            </li>
          }
        </ul>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'Cancel' | t }}</button>
    </mat-dialog-actions>
  `,
})
export class NewMessageDialogComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<NewMessageDialogComponent, ChatParticipant>);
  private readonly followService = inject(CommunityFollowService);
  private readonly userService = inject(CommunityUserService);
  private readonly organizationMessaging = inject(OrganizationMessagingService);
  protected readonly organizationId = inject<NewMessageDialogData | null>(MAT_DIALOG_DATA, { optional: true })?.organizationId ?? null;
  /** Organization Messages: why the list is empty or limited. */
  protected readonly notice = signal<string | null>(null);
  private readonly organizationPeople = signal<CommunityUser[]>([]);

  protected readonly search = signal('');
  protected readonly loading = signal(true);
  private readonly following = signal<CommunityUser[]>([]);
  private readonly results = signal<CommunityUser[]>([]);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private searchRun = 0;

  protected readonly people = computed(() => {
    if (this.organizationId) {
      const words = this.search().trim().toLowerCase().split(/\s+/).filter(Boolean);
      return this.organizationPeople().filter((person) => words.every((word) => person.displayName.toLowerCase().includes(word)));
    }
    return this.search().trim() ? this.results() : this.following();
  });

  async ngOnInit(): Promise<void> {
    if (this.organizationId) {
      await this.loadOrganization(this.organizationId);
      return;
    }
    const uid = firebaseAuth.currentUser?.uid;
    try {
      if (uid) {
        const follows = await this.followService.getFollowing(uid);
        const users = await this.userService.getUsersByIds(follows.map((follow) => follow.followingId).slice(0, 50));
        const unreachable = await this.userService.unreachableIds(users.map((user) => user.id)).catch(() => new Set<string>());
        this.following.set(
          users.filter((user) => user.id !== uid && !unreachable.has(user.id)).sort((a, b) => a.displayName.localeCompare(b.displayName)),
        );
      }
    } catch {
      this.following.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private async loadOrganization(organizationId: string): Promise<void> {
    try {
      const messaging = await this.organizationMessaging.get(organizationId);
      this.organizationPeople.set(
        messaging.people.map((person) => ({ id: person.userId, displayName: person.displayName, photoUrl: person.photoUrl ?? undefined })),
      );
      if (!messaging.canStart) {
        this.notice.set(
          messaging.mode === 'off'
            ? 'New messages are turned off in this organization. Your existing conversations stay open.'
            : 'In this organization, staff and managers start conversations. You can reply to theirs.',
        );
      }
    } catch (error) {
      this.notice.set(callableMessage(error, 'Members could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    if (this.organizationId) return; // Filtered in people().
    if (this.searchTimer) clearTimeout(this.searchTimer);
    const text = value.trim();
    if (!text) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.searchTimer = setTimeout(() => void this.runSearch(text), 250);
  }

  /** Names starting with the text, as typed and Capitalized (Firestore matches case exactly). */
  private async runSearch(text: string): Promise<void> {
    const run = ++this.searchRun;
    const uid = firebaseAuth.currentUser?.uid;
    const variants = [...new Set([text, text.charAt(0).toUpperCase() + text.slice(1), text.toLowerCase()])];
    const restriction = await this.userService.restrictionFilter();
    try {
      const snapshots = await Promise.all(
        variants.map((prefix) =>
          getDocs(
            query(collection(firestore, 'communityProfiles'), ...restriction, orderBy('displayName'), startAt(prefix), endAt(prefix + ''), limit(20)),
          ),
        ),
      );
      if (run !== this.searchRun) return;
      const seen = new Map<string, CommunityUser>();
      for (const snapshot of snapshots) {
        for (const item of snapshot.docs) {
          if (item.id === uid || seen.has(item.id)) continue;
          const data = item.data();
          seen.set(item.id, {
            id: item.id,
            displayName: typeof data['displayName'] === 'string' && data['displayName'] ? data['displayName'] : 'Community member',
            photoUrl: typeof data['photoUrl'] === 'string' ? data['photoUrl'] : undefined,
            city: typeof data['city'] === 'string' ? data['city'] : undefined,
            state: typeof data['state'] === 'string' ? data['state'] : undefined,
            currentCountry: typeof data['currentCountry'] === 'string' ? data['currentCountry'] : undefined,
          });
        }
      }
      // Separated members: restricted members do not find each other.
      const unreachable = await this.userService.unreachableIds([...seen.keys()]).catch(() => new Set<string>());
      if (run !== this.searchRun) return;
      unreachable.forEach((id) => seen.delete(id));
      // People you follow who match come first.
      const followed = new Set(this.following().map((user) => user.id));
      const words = text.toLowerCase();
      const fromFollowing = this.following().filter((user) => user.displayName.toLowerCase().includes(words));
      fromFollowing.forEach((user) => seen.set(user.id, user));
      this.results.set(
        [...seen.values()].sort(
          (a, b) => Number(followed.has(b.id)) - Number(followed.has(a.id)) || a.displayName.localeCompare(b.displayName),
        ),
      );
    } catch {
      if (run === this.searchRun) this.results.set([]);
    } finally {
      if (run === this.searchRun) this.loading.set(false);
    }
  }

  protected choose(person: CommunityUser): void {
    this.dialogRef.close({
      userId: person.id,
      displayName: person.displayName,
      ...(person.photoUrl ? { photoUrl: person.photoUrl } : {}),
    });
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  protected place(person: CommunityUser): string {
    return [person.city, person.state || person.currentCountry].filter(Boolean).join(', ');
  }
}
