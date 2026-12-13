import { ChangeDetectionStrategy, Component, computed, effect, inject, model, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { HotToastService } from '@ngxpert/hot-toast';

import { CommunityGroup, CommunityGroupMember } from '../../models/community-group.model';
import { CommunityGroupService } from '../../services/community-group.service';
import { CommunityGroupEditorComponent } from '../community-group-editor/community-group-editor.component';
import { AuthService } from '../../../../core/services/auth.service';
import { countryName } from '../../../../core/country/world';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

export type CommunityGroupTab = 'posts' | 'about' | 'members';

/**
 * The top of a community's page (/community/communities/:id, network plan
 * 1d): name, place, members, Join or Leave, Edit for moderators, and the
 * Posts, About and Members tabs. About and Members are shown here; Posts is
 * the page's feed.
 */
@Component({
  selector: 'app-community-group-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, MatButtonModule, MatIconModule, MatMenuModule, TranslatePipe],
  template: `
    @if (service.current(); as current) {
      <section class="mb-4 overflow-hidden rounded-2xl border border-[#D6E6E7] bg-white">
        <div class="h-2 bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f]" aria-hidden="true"></div>
        <div class="p-4">
          <div class="flex items-center gap-2">
            <a routerLink="/community/communities" class="inline-flex flex-1 items-center gap-1 text-xs font-semibold text-[#007979] hover:underline">
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-base !leading-none">arrow_back</mat-icon>{{ 'Communities' | t }}
            </a>
            <!-- Phones: Edit, Leave… as small round icons on this line. -->
            <div class="flex shrink-0 items-center gap-1.5 sm:hidden">
              @if (current.moderator) {
                <button type="button" [class]="iconButton" [attr.aria-label]="'Edit' | t" [title]="'Edit' | t" (click)="edit(current.group)">
                  <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px] !leading-none">edit</mat-icon>
                </button>
              }
              @switch (current.status) {
                @case ('member') {
                  <button type="button" [class]="iconButton" [disabled]="busy()" [attr.aria-label]="'Leave' | t" [title]="'Leave' | t" (click)="leave(current.group)">
                    <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px] !leading-none">logout</mat-icon>
                  </button>
                }
                @case ('pending') {
                  <button type="button" [class]="iconButton" [disabled]="busy()" [attr.aria-label]="'Withdraw request' | t" [title]="'Withdraw request' | t" (click)="leave(current.group)">
                    <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px] !leading-none">undo</mat-icon>
                  </button>
                }
                @default {
                  @if (current.group.active) {
                    <button type="button" class="h-8 rounded-full bg-[#007979] px-3 text-xs font-semibold text-white hover:bg-[#006b6b] disabled:opacity-60" [disabled]="busy()" (click)="join(current.group)">
                      {{ (current.group.visibility === 'approval' ? 'Ask to join' : 'Join') | t }}
                    </button>
                  }
                }
              }
            </div>
          </div>
          <div class="mt-2 flex flex-wrap items-start gap-3">
            <span aria-hidden="true" class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E5F4F4] text-lg font-bold text-[#007979]">{{ initials(current.group.name) }}</span>
            <div class="min-w-0 flex-1">
              <h1 class="text-lg font-semibold leading-tight text-[#032D42]">{{ current.group.name }}</h1>
              <p class="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                <span>{{ place(current.group) }}</span>
                <span aria-hidden="true">·</span>
                <span>{{ (current.group.memberCount === 1 ? '{n} member' : '{n} members') | t: { n: current.group.memberCount } }}</span>
                @if (current.group.visibility === 'approval') {
                  <span class="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                    <mat-icon aria-hidden="true" class="!h-3.5 !w-3.5 !text-[14px]">lock</mat-icon>{{ 'Approval to join' | t }}
                  </span>
                }
                @if (!current.group.active) {
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{{ 'Closed' | t }}</span>
                }
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-2 max-sm:hidden">
              @if (current.moderator) {
                <button mat-stroked-button type="button" class="!rounded-xl" (click)="edit(current.group)">
                  <mat-icon>edit</mat-icon>{{ 'Edit' | t }}
                </button>
              }
              @switch (current.status) {
                @case ('member') {
                  <button mat-stroked-button type="button" class="!rounded-xl" [disabled]="busy()" (click)="leave(current.group)">{{ 'Leave' | t }}</button>
                }
                @case ('pending') {
                  <button mat-stroked-button type="button" class="!rounded-xl" [disabled]="busy()" (click)="leave(current.group)">{{ 'Withdraw request' | t }}</button>
                }
                @default {
                  @if (current.group.active) {
                    <button mat-flat-button type="button" class="!rounded-xl" [disabled]="busy()" (click)="join(current.group)">
                      {{ (current.group.visibility === 'approval' ? 'Ask to join' : 'Join') | t }}
                    </button>
                  }
                }
              }
            </div>
          </div>
          @if (current.group.description) {
            <p class="mt-3 whitespace-pre-line text-sm text-[#32505A]">{{ current.group.description }}</p>
          }
        </div>
        <nav class="flex border-t border-[#E3EEEF] px-2" [attr.aria-label]="'Community sections' | t">
          @for (item of tabs; track item.key) {
            <button type="button" class="relative px-3 py-2.5 text-sm font-semibold"
              [class]="tab() === item.key ? 'text-[#007979]' : 'text-slate-500'"
              [attr.aria-current]="tab() === item.key ? 'page' : null" (click)="tab.set(item.key)">
              {{ item.label | t }}
              @if (item.key === 'members' && current.moderator && current.group.pendingCount > 0) {
                <span class="ml-1 rounded-full bg-amber-500 px-1.5 text-[11px] text-white">{{ current.group.pendingCount }}</span>
              }
              @if (tab() === item.key) {
                <span class="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#007979]" aria-hidden="true"></span>
              }
            </button>
          }
        </nav>
      </section>

      @if (tab() === 'posts' && current.status !== 'member') {
        <p class="mb-4 rounded-2xl border border-[#D6E6E7] bg-white px-4 py-3 text-sm text-[#32505A]">
          {{ (current.status === 'pending' ? 'Your request is waiting for a moderator. You can post once you are a member.' : 'Join this community to post in it.') | t }}
        </p>
      }

      @if (tab() === 'about') {
        <section class="mb-4 rounded-2xl border border-[#D6E6E7] bg-white p-4">
          <h2 class="text-sm font-semibold text-[#032D42]">{{ 'Rules' | t }}</h2>
          @if (rules(current.group).length) {
            <ol class="mt-2 list-decimal space-y-1 pl-5 text-sm text-[#32505A]">
              @for (rule of rules(current.group); track $index) {
                <li>{{ rule }}</li>
              }
            </ol>
          } @else {
            <p class="mt-2 text-sm text-slate-500">{{ 'The RondConnect Community Standards apply.' | t }}</p>
          }
          <p class="mt-3 text-xs text-slate-500">
            {{ 'The' | t }} <a routerLink="/community/standards" class="font-semibold text-[#007979] hover:underline">{{ 'RondConnect Community Standards' | t }}</a> {{ 'apply in every community.' | t }}
          </p>
          <h2 class="mt-4 text-sm font-semibold text-[#032D42]">{{ 'Moderators' | t }}</h2>
          <ul class="mt-2 flex flex-wrap gap-2">
            @for (member of moderators(); track member.userId) {
              <li>
                <a class="inline-flex items-center gap-2 rounded-full bg-[#F1F6F6] py-1 pl-1 pr-3 text-sm text-[#032D42] hover:bg-[#E5F4F4]" [routerLink]="['/community/users', member.userId]">
                  <span class="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-[#007979] text-[11px] font-bold text-white">
                    @if (member.photoUrl) { <img [src]="member.photoUrl" alt="" class="h-full w-full object-cover" /> } @else { {{ initials(member.displayName) }} }
                  </span>
                  {{ member.displayName }}
                </a>
              </li>
            } @empty {
              <li class="text-sm text-slate-500">{{ 'Zebron moderates this community.' | t }}</li>
            }
          </ul>
        </section>
      }

      @if (tab() === 'members') {
        <section class="mb-4 rounded-2xl border border-[#D6E6E7] bg-white">
          @if (current.moderator && pending().length) {
            <h2 class="border-b border-[#E3EEEF] px-4 py-2.5 text-sm font-semibold text-[#032D42]">{{ 'Requests to join' | t }}</h2>
            <ul>
              @for (member of pending(); track member.userId) {
                <li class="flex items-center gap-3 border-b border-[#E3EEEF] px-4 py-2.5">
                  <ng-container [ngTemplateOutlet]="person" [ngTemplateOutletContext]="{ $implicit: member }" />
                  <button mat-flat-button type="button" class="!rounded-xl" [disabled]="busy()" (click)="manage(current.group, member, 'approve')">{{ 'Approve' | t }}</button>
                  <button mat-button type="button" [disabled]="busy()" (click)="manage(current.group, member, 'decline')">{{ 'Decline' | t }}</button>
                </li>
              }
            </ul>
          }
          <h2 class="px-4 py-2.5 text-sm font-semibold text-[#032D42]">{{ 'Members' | t }}</h2>
          <ul>
            @for (member of joined(); track member.userId) {
              <li class="flex items-center gap-3 border-t border-[#E3EEEF] px-4 py-2.5">
                <ng-container [ngTemplateOutlet]="person" [ngTemplateOutletContext]="{ $implicit: member }" />
                @if (member.role === 'moderator') {
                  <span class="rounded-full bg-[#E5F4F4] px-2 py-0.5 text-xs font-semibold text-[#007979]">{{ 'Moderator' | t }}</span>
                }
                @if (current.moderator && member.userId !== viewerId) {
                  <button mat-icon-button type="button" [matMenuTriggerFor]="memberMenu" [attr.aria-label]="'Manage {name}' | t: { name: member.displayName }">
                    <mat-icon>more_vert</mat-icon>
                  </button>
                  <mat-menu #memberMenu="matMenu">
                    @if (member.role === 'moderator') {
                      <button mat-menu-item type="button" (click)="manage(current.group, member, 'member')">{{ 'Remove as moderator' | t }}</button>
                    } @else {
                      <button mat-menu-item type="button" (click)="manage(current.group, member, 'moderator')">{{ 'Make moderator' | t }}</button>
                    }
                    <button mat-menu-item type="button" (click)="manage(current.group, member, 'remove')">{{ 'Remove from community' | t }}</button>
                  </mat-menu>
                }
              </li>
            } @empty {
              <li class="border-t border-[#E3EEEF] px-4 py-6 text-center text-sm text-slate-500">{{ 'No members yet.' | t }}</li>
            }
          </ul>
        </section>
      }

      <ng-template #person let-member>
        <a class="flex min-w-0 flex-1 items-center gap-3" [routerLink]="['/community/users', member.userId]">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#007979] text-xs font-bold text-white">
            @if (member.photoUrl) { <img [src]="member.photoUrl" alt="" class="h-full w-full object-cover" /> } @else { {{ initials(member.displayName) }} }
          </span>
          <span class="truncate text-sm font-medium text-[#032D42]">{{ member.displayName }}</span>
        </a>
      </ng-template>
    }
  `,
})
export class CommunityGroupHeaderComponent {
  /** Phones: Edit / Leave / Withdraw as 32 px round outlined icon buttons. */
  protected readonly iconButton =
    'inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-teal-700 hover:bg-teal-50 disabled:opacity-50';

  protected readonly service = inject(CommunityGroupService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly dialog = inject(MatDialog);

  /** The section shown; the page shows its feed only on 'posts'. */
  readonly tab = model<CommunityGroupTab>('posts');

  protected readonly tabs: { key: CommunityGroupTab; label: string }[] = [
    { key: 'posts', label: 'Posts' },
    { key: 'about', label: 'About' },
    { key: 'members', label: 'Members' },
  ];
  protected readonly viewerId = this.auth.user()?.id ?? '';
  protected readonly busy = signal(false);
  protected readonly members = signal<CommunityGroupMember[]>([]);
  protected readonly joined = computed(() => this.members().filter((m) => m.status === 'member'));
  protected readonly pending = computed(() => this.members().filter((m) => m.status === 'pending'));
  protected readonly moderators = computed(() => this.joined().filter((m) => m.role === 'moderator'));

  constructor() {
    // Members load when a community opens, or after a change on the Members tab.
    effect(() => {
      const id = this.service.current()?.group.id;
      if (id) void this.loadMembers(id);
    });
  }

  private async loadMembers(id: string): Promise<void> {
    try {
      this.members.set(await this.service.members(id));
    } catch {
      this.members.set([]);
    }
  }

  protected initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  protected place(group: CommunityGroup): string {
    const country = group.country ? countryName(group.country, this.i18n.language()) : this.i18n.t('Every country');
    return group.city ? `${group.city}, ${country}` : country;
  }

  protected rules(group: CommunityGroup): string[] {
    return group.rules.split('\n').map((line) => line.trim()).filter(Boolean);
  }

  private async refresh(group: CommunityGroup): Promise<void> {
    await this.service.open(group.id);
  }

  private fail(error: unknown): void {
    this.toast.error((error as { message?: string })?.message || this.i18n.t('Something went wrong. Please try again.'));
  }

  protected async join(group: CommunityGroup): Promise<void> {
    this.busy.set(true);
    try {
      const status = await this.service.join(group.id);
      this.toast.success(status === 'member'
        ? this.i18n.t('You joined {name}.', { name: group.name })
        : this.i18n.t('Request sent. A moderator of {name} will answer it.', { name: group.name }));
      await this.refresh(group);
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }

  protected async leave(group: CommunityGroup): Promise<void> {
    const pending = this.service.current()?.status === 'pending';
    if (!pending && !confirm(this.i18n.t('Leave {name}?', { name: group.name }))) return;
    this.busy.set(true);
    try {
      await this.service.leave(group.id);
      await this.refresh(group);
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }

  protected async manage(
    group: CommunityGroup,
    member: CommunityGroupMember,
    action: 'approve' | 'decline' | 'remove' | 'moderator' | 'member',
  ): Promise<void> {
    if (action === 'remove' && !confirm(this.i18n.t('Remove {name} from {community}?', { name: member.displayName, community: group.name }))) return;
    this.busy.set(true);
    try {
      await this.service.manage(group.id, member.userId, action);
      await this.refresh(group);
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }

  protected edit(group: CommunityGroup): void {
    this.dialog.open(CommunityGroupEditorComponent, { width: '560px', maxWidth: '95vw', data: group })
      .afterClosed().subscribe((id?: string) => {
        if (id) void this.refresh(group);
      });
  }
}
