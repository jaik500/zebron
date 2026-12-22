import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { CommunityGroup, GROUP_REPORT_REASONS } from '../../../community/models/community-group.model';
import { CommunityGroupService, GroupReport, MemberGroupLimit } from '../../../community/services/community-group.service';

/**
 * Admin → Groups (/admin/groups, platform administrators): member-made
 * groups, newest or most reported; their reports; Close or Reopen (reopen
 * also shows a group hidden after reports and dismisses its reports); and
 * a member's group limit (3 by default, 10 when verified, or a custom
 * number), through the callable adminGroupAction.
 */
@Component({
  selector: 'app-group-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 min-h-8 py-1">
          <div>
            <h1 class="sr-only">Groups</h1>
            <p class="truncate text-[13px] font-medium text-white">Groups members made in RondConnect: reports, closing and reopening, and members' group limits.</p>
          </div>
          <a mat-stroked-button class="zb-back-nav !border-white/40 !text-white" routerLink="/admin">
            <mat-icon>arrow_back</mat-icon>
            Admin
          </a>
        </div>
      </header>

      <main class="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <section class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 class="font-semibold text-[#032D42]">A member's group limit</h2>
          <p class="mt-1 text-sm text-gray-600">Members may create 3 groups, verified members 10. Set a custom limit for church leaders, teachers or associations (0 to 200; empty goes back to the default).</p>
          <form class="mt-3 flex flex-wrap items-end gap-2" (ngSubmit)="findMember()">
            <label class="grid min-w-0 flex-1 basis-64 gap-1 text-sm">
              Email or user id
              <input class="rounded-lg border border-gray-300 px-3 py-2" name="user" [(ngModel)]="user" data-testid="group-limit-user" />
            </label>
            <button mat-stroked-button type="submit" [disabled]="busy() || !user.trim()">Find</button>
          </form>
          @if (member(); as m) {
            <div class="mt-3 grid gap-3 rounded-lg bg-gray-50 p-3 text-sm" data-testid="group-limit-member">
              <p><span class="font-semibold">{{ m.displayName || m.email || m.uid }}</span> · {{ m.email }} · created {{ m.created }} group{{ m.created === 1 ? '' : 's' }} · limit now <span class="font-semibold">{{ m.limit }}</span></p>
              <div class="flex flex-wrap items-end gap-3">
                <label class="flex items-center gap-2"><input type="checkbox" name="verified" [(ngModel)]="verified" /> Verified member (10 groups)</label>
                <label class="grid gap-1">
                  Custom limit
                  <input class="w-28 rounded-lg border border-gray-300 px-3 py-2" type="number" min="0" max="200" name="limit" [(ngModel)]="customLimit" placeholder="default" />
                </label>
                <button mat-flat-button type="button" [disabled]="busy()" (click)="saveLimit()">Save</button>
              </div>
            </div>
          }
        </section>

        <section>
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <button mat-stroked-button type="button" [class.!bg-teal-50]="view() === 'reported'" (click)="load('reported')">Reported</button>
            <button mat-stroked-button type="button" [class.!bg-teal-50]="view() === 'newest'" (click)="load('newest')">Newest</button>
          </div>
          @if (loading()) {
            <p class="text-sm text-gray-500">Loading…</p>
          } @else if (!groups().length) {
            <p class="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500" data-testid="groups-admin-empty">{{ view() === 'reported' ? 'No reported groups.' : 'No groups yet.' }}</p>
          } @else {
            <ul class="space-y-3" data-testid="groups-admin-list">
              @for (group of groups(); track group.id) {
                <li class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <div class="flex flex-wrap items-start justify-between gap-3">
                    <div class="min-w-0">
                      <a [routerLink]="['/community/groups', group.id]" class="font-semibold text-[#032D42] hover:underline">{{ group.name }}</a>
                      <p class="text-sm text-gray-500">{{ group.visibility }} · {{ group.city ? group.city + ', ' : '' }}{{ group.country }} · {{ group.memberCount }} member{{ group.memberCount === 1 ? '' : 's' }}</p>
                      <p class="mt-1 text-sm">
                        @if (!group.active) {
                          <span class="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">closed</span>
                        } @else if (group.hidden) {
                          <span class="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800">hidden after reports</span>
                        } @else {
                          <span class="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800">open</span>
                        }
                        <span class="ml-2 text-gray-600">{{ group.reportCount }} open report{{ group.reportCount === 1 ? '' : 's' }}</span>
                      </p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                      <button mat-stroked-button type="button" [disabled]="busy()" (click)="toggleReports(group.id)">{{ openId() === group.id ? 'Hide reports' : 'Reports' }}</button>
                      @if (!group.active || group.hidden) {
                        <button mat-flat-button type="button" [disabled]="busy()" (click)="act(group, 'reopen')">Reopen</button>
                      }
                      @if (group.active) {
                        <button mat-stroked-button type="button" class="!text-red-700" [disabled]="busy()" (click)="act(group, 'close')">Close</button>
                      }
                    </div>
                  </div>
                  @if (openId() === group.id) {
                    <ul class="mt-3 space-y-2 border-t border-gray-100 pt-3 text-sm">
                      @for (report of reports(); track $index) {
                        <li>
                          <span class="font-semibold">{{ reasonLabel(report.reason) }}</span>
                          <span class="text-gray-500"> · {{ report.status }} · {{ report.createdAt | date: 'medium' }}</span>
                          @if (report.details) { <p class="whitespace-pre-line text-gray-700">{{ report.details }}</p> }
                        </li>
                      } @empty {
                        <li class="text-gray-500">No reports.</li>
                      }
                    </ul>
                  }
                </li>
              }
            </ul>
          }
        </section>
      </main>
    </div>
  `,
})
export class GroupAdminComponent implements OnInit {
  private readonly service = inject(CommunityGroupService);
  private readonly toast = inject(HotToastService);

  protected readonly view = signal<'reported' | 'newest'>('reported');
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly groups = signal<CommunityGroup[]>([]);
  protected readonly openId = signal<string | null>(null);
  protected readonly reports = signal<GroupReport[]>([]);
  protected readonly member = signal<MemberGroupLimit | null>(null);
  protected user = '';
  protected verified = false;
  protected customLimit: number | null = null;

  ngOnInit(): void {
    void this.load('reported');
  }

  protected async load(view: 'reported' | 'newest'): Promise<void> {
    this.view.set(view);
    this.loading.set(true);
    try {
      this.groups.set(await this.service.adminGroups(view));
    } catch (error) {
      this.fail(error);
    } finally {
      this.loading.set(false);
    }
  }

  protected reasonLabel(reason: string): string {
    return GROUP_REPORT_REASONS.find((r) => r.value === reason)?.label ?? reason;
  }

  protected async toggleReports(groupId: string): Promise<void> {
    if (this.openId() === groupId) {
      this.openId.set(null);
      return;
    }
    this.busy.set(true);
    try {
      this.reports.set(await this.service.adminReports(groupId));
      this.openId.set(groupId);
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }

  protected async act(group: CommunityGroup, action: 'close' | 'reopen'): Promise<void> {
    const question = action === 'close'
      ? `Close ${group.name}? Nobody new can join, members see a notice, and its open reports are closed.`
      : `Reopen ${group.name}? It shows in lists again and its open reports are dismissed.`;
    if (!confirm(question)) return;
    this.busy.set(true);
    try {
      await this.service.adminAction(action, group.id);
      this.toast.success(action === 'close' ? 'Group closed.' : 'Group reopened.');
      await this.load(this.view());
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }

  protected async findMember(): Promise<void> {
    this.busy.set(true);
    try {
      this.show(await this.service.memberLimit(this.user.trim()));
    } catch (error) {
      this.member.set(null);
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }

  protected async saveLimit(): Promise<void> {
    const raw = this.customLimit as number | string | null;
    const limitValue = raw === null || raw === '' ? null : Number(raw);
    this.busy.set(true);
    try {
      this.show(await this.service.setMemberLimit(this.member()?.uid ?? this.user.trim(), limitValue, this.verified));
      this.toast.success('Group limit saved.');
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }

  private show(member: MemberGroupLimit): void {
    this.member.set(member);
    this.verified = member.verified;
    this.customLimit = member.customLimit;
  }

  private fail(error: unknown): void {
    this.toast.error((error as { message?: string })?.message || 'Something went wrong. Please try again.');
  }
}
