import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { School } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService, requestId } from '../educore.service';

/** Name, town, language and pupil numbers of a school. Without `school`, opens a new one. */
@Component({
  selector: 'app-school-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    <form class="grid grid-cols-1 gap-4 sm:grid-cols-2" (ngSubmit)="save()" data-testid="school-form">
      <label class="field sm:col-span-2">{{ 'Name of the school' | t }}<input name="name" [(ngModel)]="form.name" maxlength="120" required data-testid="school-name" /></label>
      <label class="field">{{ 'Town' | t }}<input name="town" [(ngModel)]="form.town" maxlength="80" /></label>
      <label class="field">{{ 'Main language' | t }}
        <select name="language" [(ngModel)]="form.language">
          @for (item of languages; track item.code) { <option [value]="item.code" [lang]="item.code">{{ item.name }}</option> }
        </select>
        <span class="hint">{{ 'For the papers of the school. Each person reads Zebron in their own language.' | t }}</span>
      </label>
      <label class="field">{{ 'Start of the pupil numbers' | t }}<input name="prefix" [(ngModel)]="form.numberPrefix" maxlength="6" required autocapitalize="characters" class="uppercase" data-testid="school-prefix" />
        <span class="hint">{{ 'For example CDK gives CDK-0001, CDK-0002.' | t }}</span>
      </label>
      @if (error()) { <p class="error m-0 sm:col-span-2" role="alert">{{ error() }}</p> }
      @if (saved()) { <p class="m-0 text-sm font-semibold text-emerald-700 sm:col-span-2" role="status">{{ 'Saved.' | t }}</p> }
      <button type="submit" class="btn btn-main justify-self-start" [disabled]="busy()" data-testid="school-save">{{ (busy() ? 'Saving…' : school() ? 'Save' : 'Open the school') | t }}</button>
    </form>
  `,
  styles: [EDUCORE_STYLES],
})
export class SchoolFormComponent {
  readonly school = input<School | null>(null);
  private readonly educore = inject(EducoreService);
  /** Each language in its own words. */
  protected readonly languages = [{ code: 'fr', name: 'Français' }, { code: 'en', name: 'English' }];
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly saved = signal(false);
  /** Kept while the form is open, so a second press opens nothing twice. */
  private readonly id = requestId();
  protected form = { name: '', town: '', language: inject(I18nService).language() === 'en' ? 'en' : 'fr', numberPrefix: '' };

  ngOnInit(): void {
    const school = this.school();
    if (school) this.form = { name: school.name, town: school.town, language: school.language, numberPrefix: school.numberPrefix };
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.saved.set(false);
    try {
      if (this.school()) {
        await this.educore.call('saveSchool', { school: this.form });
        await this.educore.refresh();
        this.saved.set(true);
      } else await this.educore.createSchool(this.form, this.id);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
