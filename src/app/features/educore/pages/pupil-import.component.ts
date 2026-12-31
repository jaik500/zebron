import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { PupilFile, pupilTemplate, readPupils } from '../educore-csv';
import { LIMITS } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService, requestId } from '../educore.service';

interface ServerProblem { line: number; id: string; template: string; params: Record<string, string | number>; warning: boolean }

/** A class list from a spreadsheet: read here, checked by the server, and saved only on Import. */
@Component({
  selector: 'app-educore-pupil-import',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[educore.base(), 'pupils']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'Pupils' | t }}</a>
    @if (!educore.may('pupils')) {
      <p class="card m-0 mt-3 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <section class="card mt-3 grid grid-cols-1 gap-4 p-4 sm:p-5" data-testid="pupil-import">
        <div>
          <h2 class="text-navy">{{ 'Import a list of pupils' | t }}</h2>
          <ol class="m-0 mt-2 grid list-decimal gap-1 pl-5 text-sm text-slate-600">
            <li>{{ 'Download the template and open it in Excel or Google Sheets.' | t }}</li>
            <li>{{ 'Fill in one line per pupil. Only the name is required.' | t }}</li>
            <li>{{ 'Save it as CSV (UTF-8) and choose the file here. Nothing is added before you press Import.' | t }}</li>
          </ol>
        </div>
        <div class="flex flex-wrap items-end gap-3">
          <button type="button" class="btn" (click)="template()"><mat-icon>download</mat-icon>{{ 'Download the template' | t }}</button>
          <label class="field">{{ 'Class when a line has none' | t }}
            <select [(ngModel)]="classId" (ngModelChange)="check()" [disabled]="busy()">
              <option value="">{{ 'None: the file says the class' | t }}</option>
              @for (item of educore.classes(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
            </select>
          </label>
          <label class="btn btn-line cursor-pointer" [class.opacity-60]="busy()">
            <mat-icon>upload_file</mat-icon>{{ 'Choose the file' | t }}
            <input type="file" accept=".csv,text/csv,text/plain" class="sr-only" (change)="pick($event)" [disabled]="busy()" data-testid="import-file" />
          </label>
        </div>
        @if (fileName()) { <p class="m-0 text-sm font-semibold" translate="no">{{ fileName() }}</p> }
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        @if (checking()) { <p class="m-0 text-sm text-slate-600" role="status">{{ 'Checking the file…' | t }}</p> }

        @if (file(); as result) {
          <div class="grid grid-cols-1 gap-2 text-sm" data-testid="import-check">
            <p class="m-0 font-semibold" data-testid="import-ready">{{ 'Pupils ready to import: {count}' | t: { count: result.rows.length } }}</p>
            @if (result.ignored.length) { <p class="m-0 text-slate-600">{{ 'Columns left out: {names}' | t: { names: result.ignored.join(', ') } }}</p> }
            @if (result.problems.length || refused().length) {
              <p class="m-0 font-semibold text-red-700">{{ 'These lines have a problem and are left out:' | t }}</p>
              <ul class="m-0 max-h-60 list-none overflow-y-auto p-0" data-testid="import-problems">
                @for (problem of result.problems; track $index) { <li>{{ 'Line {line}:' | t: { line: problem.line } }} {{ problem.text | t: problem.params }}</li> }
                @for (problem of refused(); track $index) { <li>{{ 'Line {line}:' | t: { line: problem.line } }} {{ educore.message(problem.id, problem.template, problem.params) }}</li> }
              </ul>
            }
            @if (warnings().length) {
              <p class="m-0 font-semibold text-amber-800">{{ 'Look at these lines. They are imported unless you take them out of the file:' | t }}</p>
              <ul class="m-0 max-h-60 list-none overflow-y-auto p-0" data-testid="import-warnings">
                @for (problem of warnings(); track $index) { <li>{{ 'Line {line}:' | t: { line: problem.line } }} {{ educore.message(problem.id, problem.template, problem.params) }}</li> }
              </ul>
            }
            <button type="button" class="btn btn-main justify-self-start" (click)="run()" [disabled]="busy() || !result.rows.length" data-testid="import-run">
              {{ (busy() ? 'Importing {done} of {total}…' : 'Import ({total})') | t: { done: sent(), total: result.rows.length } }}
            </button>
          </div>
        }
        @if (added() !== null) {
          <div class="grid grid-cols-1 gap-2 text-sm" role="status" data-testid="import-done">
            <p class="m-0 font-semibold text-emerald-700">{{ 'Pupils imported: {count}' | t: { count: added() ?? 0 } }}</p>
            @if (refused().length) {
              <ul class="m-0 list-none p-0 text-red-700">@for (problem of refused(); track $index) { <li>{{ 'Line {line}:' | t: { line: problem.line } }} {{ educore.message(problem.id, problem.template, problem.params) }}</li> }</ul>
            }
            <a class="btn justify-self-start" [routerLink]="[educore.base(), 'pupils']">{{ 'Open the list' | t }}</a>
          </div>
        }
      </section>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class PupilImportComponent {
  protected readonly educore = inject(EducoreService);
  private readonly i18n = inject(I18nService);
  protected readonly busy = signal(false);
  protected readonly checking = signal(false);
  protected readonly error = signal('');
  protected readonly fileName = signal('');
  protected readonly file = signal<PupilFile | null>(null);
  protected readonly refused = signal<ServerProblem[]>([]);
  protected readonly warnings = signal<ServerProblem[]>([]);
  protected readonly sent = signal(0);
  protected readonly added = signal<number | null>(null);
  protected classId = '';
  private text = '';
  private turn = 0;
  /** The same file sent again (after a lost connection) adds nobody twice. */
  private importId = '';

  protected template(): void {
    const french = this.i18n.language() === 'fr';
    const address = URL.createObjectURL(new Blob([pupilTemplate(this.i18n.language(), this.educore.classes())], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = address;
    link.download = french ? 'modele-eleves.csv' : 'pupils-template.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(address), 1000);
  }

  protected async pick(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 2_000_000) {
      this.error.set(this.educore.message('ZEDU-IMP-001', 'A file has 1 to {max} pupils.', { max: LIMITS.importRows }));
      return;
    }
    const bytes = await file.arrayBuffer();
    // Excel's plain "CSV" is not UTF-8: read it with the Windows letters instead of losing the accents.
    try {
      this.text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      this.text = new TextDecoder('windows-1252').decode(bytes);
    }
    this.fileName.set(file.name);
    await this.check();
  }

  /** Reads the file here, then asks the server about numbers and names the school already has. Saves nothing. */
  protected async check(): Promise<void> {
    if (!this.text) return;
    const turn = ++this.turn;
    this.importId = requestId();
    this.error.set('');
    this.added.set(null);
    this.file.set(null);
    this.refused.set([]);
    this.warnings.set([]);
    const file = readPupils(this.text, this.educore.classes(), this.classId);
    if (file.rows.length) {
      this.checking.set(true);
      try {
        const { problems } = await this.educore.call<{ problems: ServerProblem[] }>('checkPupils', { rows: file.rows });
        if (turn !== this.turn) return;
        const refused = problems.filter((problem) => !problem.warning);
        const lines = new Set(refused.map((problem) => problem.line));
        file.rows = file.rows.filter((row) => !lines.has(row.line));
        this.refused.set(refused);
        this.warnings.set(problems.filter((problem) => problem.warning && !lines.has(problem.line)));
      } catch (error) {
        if (turn === this.turn) this.error.set(this.educore.explain(error));
        return;
      } finally {
        if (turn === this.turn) this.checking.set(false);
      }
    }
    this.file.set(file);
  }

  protected async run(): Promise<void> {
    const rows = this.file()?.rows ?? [];
    if (!rows.length || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.sent.set(0);
    let added = 0;
    const refused: ServerProblem[] = [];
    try {
      for (let index = 0; index < rows.length; index += LIMITS.importBatch) {
        const part = rows.slice(index, index + LIMITS.importBatch);
        const result = await this.educore.call<{ added: number; problems: ServerProblem[] }>('importPupils', { importId: this.importId, rows: part });
        added += result.added;
        refused.push(...result.problems.filter((problem) => !problem.warning));
        this.sent.set(index + part.length);
      }
      this.file.set(null);
      this.text = '';
      this.refused.set(refused);
      this.added.set(added);
      await this.educore.loadClasses().catch(() => undefined);
    } catch (error) {
      this.error.set(`${this.educore.explain(error)} ${this.i18n.t('Press Import again: lines already added are not added twice.')}`);
    } finally {
      this.busy.set(false);
    }
  }
}
