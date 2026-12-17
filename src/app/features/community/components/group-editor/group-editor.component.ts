import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { COMMUNITY_GROUP_LIMITS, CommunityGroup, GroupInput } from '../../models/community-group.model';
import { CommunityGroupService, GroupAllowance } from '../../services/community-group.service';
import { AuthService } from '../../../../core/services/auth.service';
import { WORLD_COUNTRY_CODES, countryName } from '../../../../core/country/world';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { shrinkGroupPhoto } from './group-photo';

/** Default rules of a new group. */
const DEFAULT_RULES = [
  'Follow the RondConnect Community Standards (/community/standards).',
  'Be respectful: no insults, harassment or discrimination.',
  'No spam, scams or repeated advertising.',
].join('\n');

/** Profile steps the server asks for (member-groups-policy.ts missingProfileSteps). */
const PROFILE_STEPS: Record<string, string> = {
  name: 'Your name',
  photo: 'A profile photo',
  headline: 'A headline',
  location: 'Your city and country',
};

/**
 * Create a group (members) or edit one (its moderators). Before the form,
 * a new group checks getGroupAllowance: a complete profile, 16 or older
 * (the date of birth is asked once, never shown) and under the member's
 * limit. Closes with the group's id once saved.
 */
@Component({
  selector: 'app-group-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ (editing ? 'Edit group' : 'Create group') | t }}</h2>
    @if (checking()) {
      <div mat-dialog-content class="flex justify-center py-10"><mat-spinner diameter="32" /></div>
    } @else if (blocked(); as allowance) {
      <div mat-dialog-content class="grid gap-3 text-sm text-ink">
        @switch (allowance.reason) {
          @case ('profile') {
            <p>{{ 'Complete your profile before you create a group. Still missing:' | t }}</p>
            <ul class="list-disc pl-5">
              @for (step of allowance.missing; track step) {
                <li>{{ stepLabel(step) | t }}</li>
              }
            </ul>
            <p class="flex flex-wrap gap-2">
              <a mat-stroked-button routerLink="/profile" mat-dialog-close>{{ 'My profile' | t }}</a>
              <a mat-stroked-button routerLink="/community/profile/edit" mat-dialog-close>{{ 'Edit headline' | t }}</a>
            </p>
          }
          @case ('age') {
            <p>{{ 'You must be at least 16 to create a group. You can still join groups.' | t }}</p>
          }
          @case ('limit') {
            <p>{{ 'You have created {created} groups, your limit. To create more, ask Zebron support.' | t: { created: allowance.created } }}</p>
          }
        }
      </div>
      <div mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>{{ 'Close' | t }}</button>
      </div>
    } @else {
      <form mat-dialog-content class="grid gap-4 !pt-2" (ngSubmit)="save()" id="group-form">
        <div class="flex items-center gap-3">
          <span class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand">
            @if (photoPreview()) {
              <img [src]="photoPreview()" alt="" class="h-full w-full object-cover" />
            } @else {
              <mat-icon aria-hidden="true">groups</mat-icon>
            }
          </span>
          <div class="flex flex-wrap gap-2">
            <label class="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-brand hover:bg-teal-50">
              <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px]">photo_camera</mat-icon>
              {{ (photoPreview() ? 'Change photo' : 'Add a photo') | t }}
              <input type="file" accept="image/*" class="sr-only" (change)="pickPhoto($event)" />
            </label>
            @if (photoPreview()) {
              <button mat-button type="button" (click)="removePhoto()">{{ 'Remove' | t }}</button>
            }
          </div>
        </div>
        <label class="grid gap-1 text-sm font-medium text-navy">
          {{ 'Name' | t }}
          <input class="zb-field" name="name" required [maxlength]="limits.name" [(ngModel)]="form.name"
            [placeholder]="'For example: Lycée Joss class of 2010' | t" />
        </label>
        <label class="grid gap-1 text-sm font-medium text-navy">
          {{ 'Description' | t }}
          <textarea class="zb-field min-h-20" name="description" [maxlength]="limits.description" [(ngModel)]="form.description"
            [placeholder]="'Who it is for and what members share.' | t"></textarea>
        </label>
        @if (!editing) {
          <fieldset class="grid gap-2">
            <legend class="mb-1 text-sm font-medium text-navy">{{ 'Who can see the posts' | t }}</legend>
            <label class="flex items-start gap-2 text-sm">
              <input type="radio" name="visibility" value="public" [(ngModel)]="visibility" class="mt-1" />
              <span><strong>{{ 'Public' | t }}</strong> · {{ 'anyone sees the posts and members join at once.' | t }}</span>
            </label>
            <label class="flex items-start gap-2 text-sm">
              <input type="radio" name="visibility" value="private" [(ngModel)]="visibility" class="mt-1" />
              <span><strong>{{ 'Private' | t }}</strong> · {{ 'anyone can find the group; only members see its posts and members. People ask to join or use your invite link.' | t }}</span>
            </label>
            <span class="text-xs text-slate-500">{{ 'This cannot be changed later.' | t }}</span>
          </fieldset>
        }
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="grid gap-1 text-sm font-medium text-navy">
            {{ 'Country' | t }}
            <select class="zb-field" name="country" required [(ngModel)]="form.country">
              @for (choice of countries(); track choice.code) {
                <option [value]="choice.code">{{ choice.name }}</option>
              }
            </select>
          </label>
          <label class="grid gap-1 text-sm font-medium text-navy">
            {{ 'City (optional)' | t }}
            <input class="zb-field" name="city" [maxlength]="limits.city" [(ngModel)]="form.city" />
          </label>
        </div>
        <label class="grid gap-1 text-sm font-medium text-navy">
          {{ 'Rules' | t }}
          <textarea class="zb-field min-h-24" name="rules" [maxlength]="limits.rules" [(ngModel)]="form.rules"></textarea>
          <span class="text-xs font-normal text-slate-500">{{ 'One rule per line.' | t }}</span>
        </label>
        @if (askBirthDate()) {
          <label class="grid gap-1 text-sm font-medium text-navy">
            {{ 'Date of birth' | t }}
            <input class="zb-field" type="date" name="birthDate" required [(ngModel)]="birthDate" />
            <span class="text-xs font-normal text-slate-500">{{ 'Asked once to check you are 16 or older. It is never shown.' | t }}</span>
          </label>
        }
        @if (error()) {
          <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{{ error() }}</p>
        }
      </form>
      <div mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>{{ 'Cancel' | t }}</button>
        <button mat-flat-button type="submit" form="group-form" [disabled]="saving()">
          {{ (saving() ? 'Saving…' : editing ? 'Save' : 'Create group') | t }}
        </button>
      </div>
    }
  `,
  styles: `
    .zb-field { width: 100%; border: 1px solid var(--color-brand-line); border-radius: 10px; padding: 8px 10px; font-weight: 400; background: var(--color-card); }
    .zb-field:focus { outline: 2px solid var(--border-color-brand); outline-offset: 0; border-color: var(--border-color-brand); }
  `,
})
export class GroupEditorComponent implements OnInit {
  private readonly groups = inject(CommunityGroupService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly dialogRef = inject(MatDialogRef<GroupEditorComponent, string>);
  private readonly group = inject<CommunityGroup | null>(MAT_DIALOG_DATA, { optional: true });

  protected readonly limits = COMMUNITY_GROUP_LIMITS;
  protected readonly editing = !!this.group;
  protected readonly checking = signal(!this.group);
  protected readonly allowance = signal<GroupAllowance | null>(null);
  protected readonly blocked = computed(() => {
    const allowance = this.allowance();
    return allowance && !allowance.canCreate && allowance.reason !== 'birth-date' ? allowance : null;
  });
  protected readonly askBirthDate = computed(() => this.allowance()?.reason === 'birth-date');
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly photoPreview = signal(this.group?.photoUrl ?? '');
  /** A new photo (data URL), null to remove it, undefined to keep it. */
  private photo: string | null | undefined;
  protected visibility: 'public' | 'private' = 'public';
  protected birthDate = '';
  protected readonly form: GroupInput = {
    name: this.group?.name ?? '',
    description: this.group?.description ?? '',
    country: this.group?.country || this.auth.user()?.currentCountry || 'CM',
    city: this.group?.city ?? this.auth.user()?.city ?? '',
    rules: this.group?.rules ?? DEFAULT_RULES,
  };

  protected readonly countries = computed(() => {
    const language = this.i18n.language();
    return WORLD_COUNTRY_CODES.map((code) => ({ code, name: countryName(code, language) }))
      .sort((a, b) => a.name.localeCompare(b.name, language));
  });

  ngOnInit(): void {
    if (this.editing) return;
    this.groups.allowance()
      .then((allowance) => this.allowance.set(allowance))
      .catch((error) => this.error.set(this.message(error)))
      .finally(() => this.checking.set(false));
  }

  protected stepLabel(step: string): string {
    return PROFILE_STEPS[step] ?? step;
  }

  protected async pickPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const dataUrl = await shrinkGroupPhoto(file);
      this.photo = dataUrl;
      this.photoPreview.set(dataUrl);
    } catch {
      this.error.set(this.i18n.t('Choose a JPEG, PNG or WebP photo.'));
    }
  }

  protected removePhoto(): void {
    this.photo = this.group?.photoUrl ? null : undefined;
    this.photoPreview.set('');
  }

  private message(error: unknown): string {
    const text = (error as { message?: string })?.message;
    return text ? this.i18n.t(text) : this.i18n.t('The group could not be saved. Please try again.');
  }

  protected async save(): Promise<void> {
    if (this.form.name.trim().length < 3) {
      this.error.set(this.i18n.t('Give the group a name (3 to 80 characters).'));
      return;
    }
    if (this.askBirthDate() && !this.birthDate) {
      this.error.set(this.i18n.t('Enter your date of birth.'));
      return;
    }
    this.saving.set(true);
    this.error.set('');
    try {
      const id = await this.groups.saveGroup(this.form, {
        groupId: this.group?.id,
        visibility: this.visibility,
        photo: this.photo,
        birthDate: this.askBirthDate() ? this.birthDate : undefined,
      });
      this.dialogRef.close(id);
    } catch (error) {
      const reason = (error as { details?: { reason?: string } })?.details?.reason;
      if (reason === 'age' || reason === 'limit' || reason === 'profile') {
        // The date of birth (now saved) or the limit stops this group.
        this.allowance.set(await this.groups.allowance().catch(() => null));
      }
      this.error.set(this.message(error));
    } finally {
      this.saving.set(false);
    }
  }
}
