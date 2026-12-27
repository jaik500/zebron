import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { PartnerMemberService } from '../partner/services/partner-member.service';
import { EditorPage, LIMITS } from './about-model';
import { AboutService } from './about.service';

/** Owners and administrators name others who may write the page, for example the head. */
@Component({
  selector: 'app-about-editors',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    <section class="card p-4" data-testid="about-editors">
      <h2 class="m-0 text-base font-bold text-navy">{{ 'Who may edit this page' | t }}</h2>
      <p class="mb-3 mt-1 text-sm text-slate-600">{{ 'Owners and administrators always may. Name others here, for example the head. They can write and publish, but not name anyone.' | t }}</p>
      @for (editor of editors(); track editor.uid) {
        <p class="m-0 flex items-center gap-2 border-t border-slate-100 py-1.5 text-sm"><span class="min-w-0 flex-1 truncate" translate="no">{{ editor.name }}</span><button type="button" class="btn btn-small" [disabled]="busy()" (click)="save(remaining(editor.uid))">{{ 'Remove' | t }}</button></p>
      }
      @if (people(); as list) {
        <label class="field mt-2">{{ 'Add a person' | t }}
          <select #person [disabled]="busy()" (change)="add(person)" data-testid="editor-pick">
            <option value="">{{ 'Choose a person' | t }}</option>
            @for (item of free(); track item.uid) { <option [value]="item.uid" translate="no">{{ item.name }}</option> }
          </select>
        </label>
        @if (!list.length) { <p class="hint mt-1">{{ 'Nobody else belongs to your organization yet.' | t }}</p> }
      } @else if (editors().length < limits.editors) {
        <button type="button" class="btn btn-small mt-2" [disabled]="busy()" (click)="open()" data-testid="editor-add"><mat-icon aria-hidden="true">person_add</mat-icon>{{ 'Name a person' | t }}</button>
      }
      @if (error()) { <p class="error mt-2" role="alert">{{ error() }}</p> }
    </section>
  `,
  styles: [FIELD_STYLES],
})
export class AboutEditorsComponent {
  readonly organizationId = input.required<string>();
  readonly editors = input.required<{ uid: string; name: string }[]>();
  readonly pageChange = output<EditorPage>();

  private readonly about = inject(AboutService);
  private readonly members = inject(PartnerMemberService);
  protected readonly limits = LIMITS;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly people = signal<{ uid: string; name: string }[] | null>(null);
  protected readonly free = computed(() => (this.people() ?? []).filter((person) => !this.editors().some((editor) => editor.uid === person.uid)));

  protected remaining(uid: string): string[] {
    return this.editors().map((editor) => editor.uid).filter((item) => item !== uid);
  }

  protected async open(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      const members = await this.members.getActiveMembers(this.organizationId());
      this.people.set(members.filter((member) => !['org_owner', 'org_admin'].includes(member.role)).map((member) => ({ uid: member.userId, name: member.displayName || member.email || member.userId })));
    } catch (error) {
      this.error.set(this.about.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected add(picker: HTMLSelectElement): void {
    if (picker.value) void this.save([...this.editors().map((editor) => editor.uid), picker.value]);
    picker.value = '';
  }

  protected async save(uids: string[]): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      this.pageChange.emit(await this.about.call<EditorPage>(this.organizationId(), 'setEditors', { uids }));
    } catch (error) {
      this.error.set(this.about.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
