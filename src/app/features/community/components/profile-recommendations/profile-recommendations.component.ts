import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import {
  MAX_RECOMMENDATION,
  MIN_RECOMMENDATION,
  RELATIONSHIP_OPTIONS,
  Recommendation,
  RecommendationAction,
  Relationship,
  groupRecommendations,
  relationshipLine,
} from '../../models/recommendations';
import { RecommendationService } from '../../services/recommendation.service';
import { connectionErrorMessage } from '../../services/connection.service';

/**
 * Recommendations on a RondConnect profile. Everyone signed in sees the
 * accepted ones; the member also sees those waiting for them (Accept,
 * Delete) and the ones they hid; a connection can write one (or change or
 * delete theirs), which waits for the member's acceptance.
 */
@Component({
  selector: 'app-profile-recommendations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgTemplateOutlet, RouterLink, MatIconModule, MatMenuModule, TranslatePipe],
  template: `
    @let groups = grouped();
    @if (loaded() && (groups.shown.length || own() || connected() || mine())) {
      <section id="recommendations" class="mt-4 border-t border-gray-200 pt-3" aria-labelledby="pp-recommendations" data-testid="profile-recommendations">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 id="pp-recommendations" class="text-base font-semibold text-[#032D42]">
            {{ 'Recommendations' | t }}
            @if (groups.shown.length) {<span class="ml-1 text-sm font-normal text-gray-500">{{ groups.shown.length }}</span>}
          </h2>
          @if (connected() && !own() && !editing()) {
            <button type="button" (click)="startWriting()" data-testid="recommend-write"
              class="inline-flex items-center gap-1.5 rounded-lg border border-[#B8D1D3] px-3 py-1.5 text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4]">
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">{{ mine() ? 'edit' : 'rate_review' }}</mat-icon>
              {{ (mine() ? 'Edit your recommendation' : 'Write a recommendation') | t }}
            </button>
          }
        </div>

        <!-- The viewer's own recommendation, when not shown yet. -->
        @if (!own() && mine(); as written) {
          @if (written.status !== 'shown' && !editing()) {
            <p class="mt-2 rounded-lg bg-[#F2FAFA] px-3 py-2 text-sm text-[#475D66]">
              {{ (written.status === 'pending' ? 'Your recommendation is waiting for {name} to accept it.' : 'Your recommendation is not shown on this profile.') | t: { name: name() } }}
              <button type="button" class="ml-1 font-semibold text-rose-700 hover:underline" (click)="confirmDelete(written)">{{ 'Delete' | t }}</button>
            </p>
          }
        }

        @if (editing()) {
          <form class="mt-3 rounded-xl border border-[#D6E6E7] bg-white p-3 sm:p-4" (ngSubmit)="send()" data-testid="recommend-form">
            <label class="block text-sm font-semibold text-[#032D42]" for="rec-relationship">{{ 'How do you know {name}?' | t: { name: name() } }}</label>
            <select id="rec-relationship" name="relationship" [(ngModel)]="relationship" required
              class="mt-1 h-10 w-full rounded-lg border border-[#B8D1D3] bg-white px-3 text-sm text-[#032D42] focus:border-[#007979] focus:outline-none">
              <option value="" disabled>{{ 'Choose' | t }}</option>
              @for (option of relationships; track option.value) {
                <option [value]="option.value">{{ option.choice | t }}</option>
              }
            </select>
            <label class="mt-3 block text-sm font-semibold text-[#032D42]" for="rec-text">{{ 'Your recommendation' | t }}</label>
            <textarea id="rec-text" name="text" rows="6" [maxlength]="max" [(ngModel)]="text" required
              class="mt-1 w-full rounded-lg border border-[#B8D1D3] p-3 text-sm text-[#032D42] focus:border-[#007979] focus:outline-none"
              [placeholder]="'What is it like to work or study with them? What are they good at?' | t"></textarea>
            <div class="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <span>{{ '{name} must accept it before it shows on their profile.' | t: { name: name() } }}</span>
              <span [class.text-rose-700]="text.trim().length > max">{{ text.trim().length }} / {{ max }}</span>
            </div>
            <div class="mt-3 flex justify-end gap-2">
              <button type="button" class="h-9 rounded-xl px-3 text-sm font-semibold text-[#475D66] hover:bg-[#F1F6F6]" (click)="editing.set(false)">{{ 'Cancel' | t }}</button>
              <button type="submit" [disabled]="busy() || !relationship || text.trim().length < min" data-testid="recommend-send"
                class="h-9 rounded-xl bg-[#032D42] px-4 text-sm font-semibold text-white hover:bg-[#04425f] disabled:opacity-50">{{ 'Send' | t }}</button>
            </div>
          </form>
        }

        @if (own() && groups.pending.length) {
          <h3 class="mt-3 text-xs font-semibold uppercase tracking-wide text-[#B26A00]">{{ 'Waiting for you' | t }}</h3>
          @for (item of groups.pending; track item.authorId) {
            <ng-container *ngTemplateOutlet="card; context: { $implicit: item }" />
          }
        }

        @for (item of groups.shown; track item.authorId) {
          <ng-container *ngTemplateOutlet="card; context: { $implicit: item }" />
        } @empty {
          @if (!editing() && !groups.pending.length) {
            <p class="mt-2 text-sm text-gray-500">
              {{ (own() ? 'No recommendations yet. Your connections can write one from your profile.' : 'No recommendations yet.') | t }}
            </p>
          }
        }

        @if (own() && groups.hidden.length) {
          <button type="button" class="mt-3 text-sm font-semibold text-[#007979] hover:underline" [attr.aria-expanded]="showHidden()" (click)="showHidden.set(!showHidden())">
            {{ 'Hidden ({n})' | t: { n: groups.hidden.length } }}
          </button>
          @if (showHidden()) {
            @for (item of groups.hidden; track item.authorId) {
              <ng-container *ngTemplateOutlet="card; context: { $implicit: item }" />
            }
          }
        }
      </section>
    }

    <ng-template #card let-item>
      <article class="mt-3 rounded-xl border p-3" [class]="item.status === 'pending' ? 'border-[#F0D9A8] bg-[#FFF8EC]' : 'border-[#E3EEEE] bg-white'" [attr.data-testid]="'recommendation-' + item.authorId">
        <div class="flex items-start gap-3">
          <a [routerLink]="['/community/users', item.authorId]" class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E5F4F4] text-sm font-semibold text-[#007979]">
            @if (item.authorPhotoUrl) {
              <img [src]="item.authorPhotoUrl" alt="" loading="lazy" class="h-full w-full object-cover" />
            } @else {
              {{ initials(item.authorName) }}
            }
          </a>
          <div class="min-w-0 flex-1">
            <a [routerLink]="['/community/users', item.authorId]" class="font-semibold text-[#032D42] hover:text-[#007979]">{{ item.authorName }}</a>
            @if (item.authorHeadline) {<p class="truncate text-xs text-[#475D66]">{{ item.authorHeadline }}</p>}
            @if (line(item); as relation) {<p class="text-xs text-gray-500">{{ relation | t: { name: name() } }}</p>}
          </div>
          @if (own()) {
            @if (item.status === 'pending') {
              <div class="flex shrink-0 gap-1">
                <button type="button" [disabled]="busy()" (click)="confirmDelete(item)" class="h-8 rounded-lg px-2 text-xs font-semibold text-[#475D66] hover:bg-white">{{ 'Delete' | t }}</button>
                <button type="button" [disabled]="busy()" (click)="decide('accept', item)" [attr.data-testid]="'recommendation-accept-' + item.authorId"
                  class="h-8 rounded-lg bg-[#032D42] px-3 text-xs font-semibold text-white hover:bg-[#04425f]">{{ 'Accept' | t }}</button>
              </div>
            } @else {
              <button type="button" [matMenuTriggerFor]="menu" [attr.aria-label]="'More options' | t" class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#475D66] hover:bg-[#F1F6F6]">
                <mat-icon aria-hidden="true">more_vert</mat-icon>
              </button>
              <mat-menu #menu="matMenu" xPosition="before">
                @if (item.status === 'shown') {
                  <button mat-menu-item type="button" (click)="decide('hide', item)"><mat-icon aria-hidden="true">visibility_off</mat-icon><span>{{ 'Hide from my profile' | t }}</span></button>
                } @else {
                  <button mat-menu-item type="button" (click)="decide('show', item)"><mat-icon aria-hidden="true">visibility</mat-icon><span>{{ 'Show on my profile' | t }}</span></button>
                }
                <button mat-menu-item type="button" class="!text-rose-700" (click)="confirmDelete(item)"><mat-icon aria-hidden="true">delete</mat-icon><span>{{ 'Delete' | t }}</span></button>
              </mat-menu>
            }
          }
        </div>
        <p class="mt-2 whitespace-pre-line text-sm text-[#1F3A44]">{{ item.text }}</p>
      </article>
    </ng-template>
  `,
})
export class ProfileRecommendationsComponent {
  private readonly service = inject(RecommendationService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  readonly userId = input.required<string>();
  /** The member's display name. */
  readonly name = input('');
  /** The viewer's own profile. */
  readonly own = input(false);
  /** The viewer is connected with the member (may write one). */
  readonly connected = input(false);

  protected readonly relationships = RELATIONSHIP_OPTIONS;
  protected readonly min = MIN_RECOMMENDATION;
  protected readonly max = MAX_RECOMMENDATION;

  protected readonly items = signal<Recommendation[]>([]);
  protected readonly mine = signal<Recommendation | null>(null);
  protected readonly loaded = signal(false);
  protected readonly busy = signal(false);
  protected readonly editing = signal(false);
  protected readonly showHidden = signal(false);
  protected relationship: Relationship | '' = '';
  protected text = '';

  protected readonly grouped = computed(() => groupRecommendations(this.items()));

  constructor() {
    effect(() => {
      const userId = this.userId();
      const own = this.own();
      untracked(() => void this.load(userId, own));
    });
  }

  private async load(userId: string, own: boolean): Promise<void> {
    this.loaded.set(false);
    this.editing.set(false);
    try {
      const [list, mine] = await Promise.all([this.service.list(userId, own), own ? Promise.resolve(null) : this.service.mine(userId)]);
      if (userId !== this.userId()) return;
      this.items.set(list);
      this.mine.set(mine);
    } catch (error) {
      // A profile still works without them.
      console.error('[Recommendations] Load failed:', error);
      this.items.set([]);
    } finally {
      this.loaded.set(true);
    }
  }

  protected line(item: Recommendation): string {
    return relationshipLine(item.relationship);
  }

  protected startWriting(): void {
    const mine = this.mine();
    this.relationship = mine?.relationship ?? '';
    this.text = mine?.text ?? '';
    this.editing.set(true);
  }

  protected async send(): Promise<void> {
    if (!this.relationship || this.busy()) return;
    this.busy.set(true);
    try {
      await this.service.write(this.userId(), this.relationship, this.text);
      this.toast.success(this.i18n.t('Recommendation sent. {name} will see it once they accept it.', { name: this.name() }));
      await this.load(this.userId(), this.own());
    } catch (error) {
      console.error('[Recommendations] Send failed:', error);
      this.toast.error(this.i18n.t(connectionErrorMessage(error)));
    } finally {
      this.busy.set(false);
    }
  }

  protected confirmDelete(item: Recommendation): void {
    this.dialog.open(ConfirmationDialogComponent, {
      data: {
        title: this.i18n.t('Delete recommendation'),
        message: this.i18n.t('Delete this recommendation? This cannot be undone.'),
        icon: 'delete',
        confirmText: 'Delete',
        destructive: true,
      },
    }).afterClosed().subscribe((yes: boolean) => {
      if (yes) void this.decide('delete', item);
    });
  }

  protected async decide(action: Exclude<RecommendationAction, 'write'>, item: Recommendation): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.service.decide(action, this.userId(), item.authorId);
      const done = { accept: 'Recommendation added to your profile.', hide: 'Recommendation hidden.', show: 'Recommendation shown on your profile.', delete: 'Recommendation deleted.' }[action];
      this.toast.success(this.i18n.t(done));
      await this.load(this.userId(), this.own());
    } catch (error) {
      console.error('[Recommendations] Action failed:', error);
      this.toast.error(this.i18n.t(connectionErrorMessage(error)));
    } finally {
      this.busy.set(false);
    }
  }

  protected initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
}
