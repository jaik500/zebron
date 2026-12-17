import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { COMMUNITY_GROUP_LIMITS, CommunityGroup, CommunityGroupInput } from '../../models/community-group.model';
import { CommunityGroupService } from '../../services/community-group.service';
import { WORLD_COUNTRY_CODES, countryName } from '../../../../core/country/world';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

/** Default rules of a new community (the same as functions/src/communities-policy.ts). */
const DEFAULT_RULES = [
  'Follow the RondConnect Community Standards (/community/standards).',
  "Stay on the community's subject.",
  'Be respectful: no insults, harassment or discrimination.',
  'No spam, scams or repeated advertising.',
].join('\n');

/**
 * Create a community (platform administrators) or edit one (its moderators):
 * network plan 1d. Closes with the community's id once saved.
 */
@Component({
  selector: 'app-community-group-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatIconModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ (editing ? 'Edit community' : 'New community') | t }}</h2>
    <form mat-dialog-content class="grid gap-4 !pt-2" (ngSubmit)="save()" id="community-group-form">
      <label class="grid gap-1 text-sm font-medium text-navy">
        {{ 'Name' | t }}
        <input class="zb-field" name="name" required [maxlength]="limits.name" [(ngModel)]="form.name" />
      </label>
      <label class="grid gap-1 text-sm font-medium text-navy">
        {{ 'Description' | t }}
        <textarea class="zb-field min-h-24" name="description" [maxlength]="limits.description" [(ngModel)]="form.description"
          [placeholder]="'Who it is for and what members share.' | t"></textarea>
      </label>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="grid gap-1 text-sm font-medium text-navy">
          {{ 'Country' | t }}
          <select class="zb-field" name="country" [(ngModel)]="form.country">
            <option value="">{{ 'Every country' | t }}</option>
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
      <fieldset class="grid gap-2">
        <legend class="mb-1 text-sm font-medium text-navy">{{ 'Who can join' | t }}</legend>
        <label class="flex items-start gap-2 text-sm">
          <input type="radio" name="visibility" value="public" [(ngModel)]="form.visibility" class="mt-1" />
          <span><strong>{{ 'Anyone' | t }}</strong> · {{ 'members join at once.' | t }}</span>
        </label>
        <label class="flex items-start gap-2 text-sm">
          <input type="radio" name="visibility" value="approval" [(ngModel)]="form.visibility" class="mt-1" />
          <span><strong>{{ 'With approval' | t }}</strong> · {{ 'a moderator approves each request.' | t }}</span>
        </label>
      </fieldset>
      <label class="grid gap-1 text-sm font-medium text-navy">
        {{ 'Rules' | t }}
        <textarea class="zb-field min-h-28" name="rules" [maxlength]="limits.rules" [(ngModel)]="form.rules"></textarea>
        <span class="text-xs font-normal text-slate-500">{{ 'One rule per line.' | t }}</span>
      </label>
      @if (editing) {
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" [(ngModel)]="form.active" />
          {{ 'Open: listed, and new members can join' | t }}
        </label>
      }
      @if (error()) {
        <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{{ error() }}</p>
      }
    </form>
    <div mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'Cancel' | t }}</button>
      <button mat-flat-button type="submit" form="community-group-form" [disabled]="saving()">
        {{ (saving() ? 'Saving…' : 'Save') | t }}
      </button>
    </div>
  `,
  styles: `
    .zb-field { width: 100%; border: 1px solid var(--color-brand-line); border-radius: 10px; padding: 8px 10px; font-weight: 400; background: var(--color-card); }
    .zb-field:focus { outline: 2px solid var(--border-color-brand); outline-offset: 0; border-color: var(--border-color-brand); }
  `,
})
export class CommunityGroupEditorComponent {
  private readonly groups = inject(CommunityGroupService);
  private readonly i18n = inject(I18nService);
  private readonly dialogRef = inject(MatDialogRef<CommunityGroupEditorComponent, string>);
  private readonly group = inject<CommunityGroup | null>(MAT_DIALOG_DATA, { optional: true });

  protected readonly limits = COMMUNITY_GROUP_LIMITS;
  protected readonly editing = !!this.group;
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form: CommunityGroupInput = {
    name: this.group?.name ?? '',
    description: this.group?.description ?? '',
    country: this.group?.country ?? 'CM',
    city: this.group?.city ?? '',
    rules: this.group?.rules ?? DEFAULT_RULES,
    visibility: this.group?.visibility ?? 'public',
    active: this.group?.active ?? true,
  };

  protected readonly countries = computed(() => {
    const language = this.i18n.language();
    return WORLD_COUNTRY_CODES.map((code) => ({ code, name: countryName(code, language) }))
      .sort((a, b) => a.name.localeCompare(b.name, language));
  });

  protected async save(): Promise<void> {
    if (this.form.name.trim().length < 3) {
      this.error.set(this.i18n.t('Give the community a name (3 to 80 characters).'));
      return;
    }
    this.saving.set(true);
    this.error.set('');
    try {
      const id = await this.groups.save(this.form, this.group?.id);
      this.dialogRef.close(id);
    } catch (error) {
      this.error.set((error as { message?: string })?.message || this.i18n.t('The community could not be saved. Please try again.'));
    } finally {
      this.saving.set(false);
    }
  }
}
