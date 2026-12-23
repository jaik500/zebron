import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ImportCheck, checkImport, importTemplate } from '../inventory-csv';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';

const BATCH = 50;

interface ImportResult {
  added: { ciId: string; tag: string; line: number }[];
  failed: { line: number; id: string; template: string; params: Record<string, string | number> }[];
}

/** Import (design 5.11): a spreadsheet saved as CSV, checked here first, sent 50 rows at a time. */
@Component({
  selector: 'app-inventory-import',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="base()" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All items' | t }}</a>
    @if (!inventory.isManager()) {
      <p class="card m-0 mt-3 p-5 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <section class="card mt-3 grid grid-cols-1 gap-4 p-4 sm:p-5" data-testid="import">
        <div>
          <h2 class="m-0 text-base font-semibold text-navy">{{ 'Import a spreadsheet' | t }}</h2>
          <ol class="m-0 mt-2 grid list-decimal gap-1 pl-5 text-sm text-slate-600">
            <li>{{ 'Download the template and open it in Excel or Google Sheets.' | t }}</li>
            <li>{{ 'Fill in one line per item. Type and name are required; write a tag only if a sticker is already on the item.' | t }}</li>
            <li>{{ 'Save it as CSV (UTF-8) and choose the file here. Nothing is added before you press Import.' | t }}</li>
          </ol>
        </div>
        <div class="flex flex-wrap items-end gap-3">
          <button type="button" class="btn" (click)="template()" [disabled]="!ready()"><mat-icon>download</mat-icon>{{ 'Download the template' | t }}</button>
          <label class="field">{{ 'Location when a line has none' | t }}
            <select [(ngModel)]="storeId" (ngModelChange)="check()">
              @for (item of inventory.locations(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
            </select>
          </label>
          <label class="btn btn-line cursor-pointer" [class.opacity-60]="!ready()">
            <mat-icon>upload_file</mat-icon>{{ 'Choose the file' | t }}
            <input type="file" accept=".csv,text/csv,text/plain" class="sr-only" (change)="pick($event)" [disabled]="!ready() || busy()" data-testid="import-file" />
          </label>
        </div>
        @if (fileName()) { <p class="m-0 text-sm font-semibold">{{ fileName() }}</p> }
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

        @if (checked(); as result) {
          <div class="grid grid-cols-1 gap-2 text-sm" data-testid="import-check">
            <p class="m-0">{{ '{count} lines ready to import.' | t: { count: result.rows.length } }}</p>
            @if (result.ignored.length) { <p class="m-0 text-slate-600">{{ 'Columns left out: {names}' | t: { names: result.ignored.join(', ') } }}</p> }
            @if (result.problems.length) {
              <p class="m-0 font-semibold text-red-700">{{ 'These lines have a problem and are left out:' | t }}</p>
              <ul class="m-0 max-h-60 list-none overflow-y-auto p-0">
                @for (problem of result.problems; track $index) {
                  <li>{{ 'Line {line}' | t: { line: problem.line } }}: {{ problem.text | t: problem.params }}</li>
                }
              </ul>
            }
            <button type="button" class="btn btn-main justify-self-start" (click)="run()" [disabled]="busy() || !result.rows.length" data-testid="import-run">
              {{ (busy() ? 'Importing {done} of {total}…' : 'Import {total} items') | t: { done: sent(), total: result.rows.length } }}
            </button>
          </div>
        }
        @if (done(); as result) {
          <div class="grid grid-cols-1 gap-2 text-sm" role="status" data-testid="import-done">
            <p class="m-0 font-semibold text-emerald-700">{{ '{count} items imported.' | t: { count: result.added.length } }}</p>
            @if (result.failed.length) {
              <ul class="m-0 list-none p-0 text-red-700">
                @for (item of result.failed; track item.line) { <li>{{ 'Line {line}' | t: { line: item.line } }}: {{ inventory.message(item.id, item.template, item.params) }}</li> }
              </ul>
            }
            <div class="flex flex-wrap gap-2">
              @if (tagged().length) { <button type="button" class="btn" (click)="print()"><mat-icon>qr_code_2</mat-icon>{{ 'Print the tags' | t }}</button> }
              <a class="btn" [routerLink]="base()">{{ 'Open the list' | t }}</a>
            </div>
          </div>
        }
      </section>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ImportComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly i18n = inject(I18nService);

  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly ready = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly fileName = signal('');
  protected readonly checked = signal<ImportCheck | null>(null);
  protected readonly done = signal<ImportResult | null>(null);
  protected readonly sent = signal(0);
  protected storeId = '';
  private text = '';
  private rows: ImportCheck['rows'] = [];
  /** The same file sent again (after a lost connection) adds nothing twice. */
  private importId = '';

  protected readonly tagged = computed(() => this.done()?.added.filter((item) => item.tag) ?? []);

  constructor() {
    if (!this.inventory.isManager()) return;
    this.inventory.loadLists().then(
      () => {
        this.storeId = this.inventory.locations()[0]?.id ?? '';
        this.ready.set(true);
      },
      (error) => this.error.set(this.inventory.explain(error)),
    );
  }

  protected template(): void {
    const address = URL.createObjectURL(new Blob([importTemplate(this.i18n.language(), this.inventory.types(), this.inventory.locations())], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = address;
    link.download = this.i18n.language() === 'fr' ? 'modele-import.csv' : 'import-template.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(address), 1000);
  }

  protected async pick(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.error.set('');
    this.done.set(null);
    if (file.size > 3_000_000) {
      this.error.set(this.inventory.message('ZINV-AST-008', 'This file is too large. Split it into files of at most {max} rows.', { max: 2000 }));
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
    this.importId = requestId();
    this.check();
  }

  protected check(): void {
    if (!this.text) return;
    this.checked.set(checkImport(this.text, this.inventory.types(), this.inventory.locations(), this.storeId));
  }

  protected async run(): Promise<void> {
    const checked = this.checked();
    if (!checked || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.sent.set(0);
    const result: ImportResult = { added: [], failed: [] };
    this.rows = checked.rows;
    try {
      for (let index = 0; index < this.rows.length; index += BATCH) {
        const rows = this.rows.slice(index, index + BATCH);
        const part = await this.inventory.call<ImportResult>('importCis', { importId: this.importId, rows, last: index + BATCH >= this.rows.length });
        result.added.push(...part.added);
        result.failed.push(...part.failed);
        this.sent.set(index + rows.length);
      }
      this.done.set(result);
      this.checked.set(null);
    } catch (error) {
      this.error.set(`${this.inventory.explain(error)} ${this.i18n.t('Press Import again: lines already added are not added twice.')}`);
    } finally {
      this.busy.set(false);
    }
  }

  protected print(): void {
    const byLine = new Map(this.rows.map((row) => [row.line, row]));
    const items = this.tagged().map((item) => ({ tag: item.tag, name: String(byLine.get(item.line)?.name ?? ''), serial: String(byLine.get(item.line)?.['serial'] ?? '') }));
    // 500 at a time; the rest can be selected in the list.
    void this.dialogs.print(items.slice(0, 500), 'new');
  }
}
