import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HotToastService } from '@ngxpert/hot-toast';

import { CommunityGroup, groupInviteLink, isPrivateGroup } from '../../models/community-group.model';
import { CommunityGroupService } from '../../services/community-group.service';
import { ConnectionService } from '../../services/connection.service';
import { whatsappShareUrl } from '../../../../shared/whatsapp/whatsapp-share';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

export interface GroupInviteData {
  group: CommunityGroup;
  /** The viewer moderates the group (a private group's link and invitations). */
  moderator: boolean;
}

/**
 * Invite to a group: the link to share (WhatsApp, copy) and Invite
 * connections. A private group's link carries its invite code and lets the
 * person join at once; only its moderators see it, and only they invite.
 */
@Component({
  selector: 'app-group-invite-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'Invite to {name}' | t: { name: data.group.name } }}</h2>
    <div mat-dialog-content class="grid gap-4 text-sm text-[#32505A]">
      @if (canShareLink) {
        <section class="grid gap-2">
          <h3 class="font-semibold text-[#032D42]">{{ 'Share a link' | t }}</h3>
          <p>{{ (isPrivate ? 'Anyone with this link joins the group at once. Share it only with people you want in.' : 'Anyone with this link can open the group and join.') | t }}</p>
          @if (loadingLink()) {
            <mat-spinner diameter="24" />
          } @else if (link()) {
            <input class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs" readonly [value]="link()" [attr.aria-label]="'Invite link' | t" />
            <div class="flex flex-wrap gap-2">
              <a mat-flat-button [href]="whatsapp()" target="_blank" rel="noopener">
                <mat-icon>chat</mat-icon>{{ 'Share on WhatsApp' | t }}
              </a>
              <button mat-stroked-button type="button" (click)="copy()"><mat-icon>content_copy</mat-icon>{{ 'Copy link' | t }}</button>
              @if (isPrivate) {
                <button mat-button type="button" [disabled]="loadingLink()" (click)="resetLink()">{{ 'New link' | t }}</button>
              }
            </div>
          }
        </section>
      } @else {
        <p>{{ 'Only the moderators of a private group can invite people.' | t }}</p>
      }

      @if (canShareLink) {
        <section class="grid gap-2">
          <h3 class="font-semibold text-[#032D42]">{{ 'Invite connections' | t }}</h3>
          @if (!connections.connectionsLoaded()) {
            <mat-spinner diameter="24" />
          } @else if (!connections.connections().length) {
            <p class="text-slate-500">{{ 'You have no connections yet.' | t }}</p>
          } @else {
            <input type="search" class="w-full rounded-lg border border-slate-300 px-3 py-2" [placeholder]="'Search your connections' | t"
              [ngModel]="search()" (ngModelChange)="search.set($event)" [attr.aria-label]="'Search your connections' | t" />
            <ul class="max-h-60 overflow-y-auto rounded-lg border border-slate-200">
              @for (connection of shown(); track connection.id) {
                <li>
                  <label class="flex cursor-pointer items-center gap-3 border-b border-slate-100 px-3 py-2 last:border-b-0">
                    <input type="checkbox" [checked]="chosen().has(connection.other.id)" (change)="toggle(connection.other.id)" />
                    <span class="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#007979] text-xs font-bold text-white">
                      @if (connection.other.photoUrl) { <img [src]="connection.other.photoUrl" alt="" class="h-full w-full object-cover" /> } @else { {{ connection.other.displayName.slice(0, 1) }} }
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="block truncate font-medium text-[#032D42]">{{ connection.other.displayName }}</span>
                      <span class="block truncate text-xs text-slate-500">{{ connection.other.headline }}</span>
                    </span>
                  </label>
                </li>
              }
            </ul>
            <p class="text-xs text-slate-500">{{ 'Up to 20 at a time. They get a notification.' | t }}</p>
          }
        </section>
      }
    </div>
    <div mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'Close' | t }}</button>
      @if (canShareLink && connections.connections().length) {
        <button mat-flat-button type="button" [disabled]="!chosen().size || chosen().size > 20 || sending()" (click)="invite()">
          {{ (chosen().size ? 'Invite {n}' : 'Invite') | t: { n: chosen().size } }}
        </button>
      }
    </div>
  `,
})
export class GroupInviteDialogComponent implements OnInit {
  protected readonly data = inject<GroupInviteData>(MAT_DIALOG_DATA);
  private readonly groups = inject(CommunityGroupService);
  protected readonly connections = inject(ConnectionService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly dialogRef = inject(MatDialogRef<GroupInviteDialogComponent>);

  protected readonly isPrivate = isPrivateGroup(this.data.group);
  protected readonly canShareLink = !this.isPrivate || this.data.moderator;
  protected readonly loadingLink = signal(false);
  protected readonly link = signal('');
  protected readonly search = signal('');
  protected readonly chosen = signal(new Set<string>());
  protected readonly sending = signal(false);
  protected readonly shown = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    return this.connections.connections()
      .filter((c) => words.every((w) => `${c.other.displayName} ${c.other.headline}`.toLowerCase().includes(w)));
  });
  protected readonly whatsapp = computed(() =>
    whatsappShareUrl(this.i18n.t('Join my group {name} on Zebron RondConnect: {link}', { name: this.data.group.name, link: this.link() })));

  ngOnInit(): void {
    if (!this.canShareLink) return;
    void this.loadLink(false);
    if (!this.connections.connectionsLoaded()) void this.connections.loadConnections().catch(() => undefined);
  }

  private async loadLink(reset: boolean): Promise<void> {
    this.loadingLink.set(true);
    try {
      const code = this.isPrivate ? await this.groups.inviteCode(this.data.group.id, reset) : '';
      this.link.set(groupInviteLink(location.origin, this.data.group.id, code));
    } catch (error) {
      this.toast.error(this.i18n.t((error as { message?: string })?.message || 'Something went wrong. Please try again.'));
    } finally {
      this.loadingLink.set(false);
    }
  }

  protected resetLink(): void {
    if (confirm(this.i18n.t('Make a new link? The old link will stop working.'))) void this.loadLink(true);
  }

  protected async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.link()).catch(() => undefined);
    this.toast.success(this.i18n.t('Link copied.'));
  }

  protected toggle(id: string): void {
    this.chosen.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected async invite(): Promise<void> {
    this.sending.set(true);
    try {
      const result = await this.groups.inviteConnections(this.data.group.id, [...this.chosen()]);
      this.toast.success(this.i18n.t(result.invited === 1 ? '{n} person invited.' : '{n} people invited.', { n: result.invited }));
      this.dialogRef.close();
    } catch (error) {
      this.toast.error(this.i18n.t((error as { message?: string })?.message || 'Something went wrong. Please try again.'));
    } finally {
      this.sending.set(false);
    }
  }
}
