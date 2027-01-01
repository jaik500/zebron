import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { EditedQuestion, QuizLimits } from './quiz-admin.model';
import { QuizFile, isWritten, questionTemplate, readQuestions, readText, withImported } from './quiz-import';

export interface QuizImportData { current: EditedQuestion[]; limits: QuizLimits }
export interface QuizImportResult { questions: EditedQuestion[]; added: number; skipped: number }

const LARGEST = 1_000_000;

/** Import questions into the draft of a weekly quiz. It changes only the form: nothing is saved here. */
@Component({
  selector: 'app-quiz-import-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>Import questions</h2>
    <mat-dialog-content>
      <div class="space-y-4 py-4 text-sm text-gray-700">
        <ol class="list-decimal space-y-1 pl-5">
          <li>Download the model file and open it in Excel or Google Sheets.</li>
          <li>Write one question on each line, in English and in French. <b>Right answer</b> is the number of the choice.</li>
          <li>Save it as <b>CSV</b> (in Excel: <b>CSV UTF-8</b>) and choose it here.</li>
        </ol>
        <div class="flex flex-wrap gap-2">
          <button mat-stroked-button type="button" (click)="download()"><mat-icon>download</mat-icon>Model file</button>
          <button mat-stroked-button type="button" (click)="picker.click()"><mat-icon>upload_file</mat-icon>Choose a file</button>
          <input #picker type="file" accept=".csv,text/csv" class="hidden" aria-label="File with questions" (change)="choose(picker)" />
        </div>

        @if (file(); as f) {
          <p class="break-words text-xs text-gray-500">{{ name() }}</p>
          @if (f.error) {
            <p class="rounded-lg bg-red-50 p-3 text-red-900" role="alert">{{ f.error }}</p>
          } @else {
            <section data-testid="quiz-import-found">
              <h3 class="font-semibold text-[#032D42]">{{ f.questions.length === 1 ? '1 question found' : f.questions.length + ' questions found' }}</h3>
              <ol class="mt-1 max-h-60 divide-y divide-gray-200 overflow-y-auto rounded-lg border border-gray-200">
                @for (question of f.questions; track question.line) {
                  <li class="px-3 py-2">
                    <span class="block font-semibold text-[#032D42]">{{ question.text.en || question.text.fr || '(no question)' }}</span>
                    <span class="block text-xs" [class]="question.answer < 0 ? 'text-amber-800' : 'text-gray-600'">Line {{ question.line }} · {{ question.answer < 0 ? 'No right answer' : 'Right answer: ' + (question.choices[question.answer].en || question.choices[question.answer].fr) }}</span>
                  </li>
                }
              </ol>
            </section>
            @if (f.notes.length) {
              <section class="rounded-lg bg-amber-50 p-3 text-amber-950" data-testid="quiz-import-notes">
                <h3 class="font-semibold">To complete or check</h3>
                <ul class="mt-1 max-h-40 list-disc overflow-y-auto pl-5">
                  @for (note of f.notes; track $index) {
                    <li>Line {{ note.line }}: {{ note.text }}</li>
                  }
                </ul>
                <p class="mt-1 text-xs">You can import them now and complete them on the page.</p>
              </section>
            }
            @if (f.ignored.length) {
              <p class="text-xs text-gray-600">Columns left out: {{ f.ignored.join(', ') }}.</p>
            }
            @if (written) {
              <fieldset class="space-y-1">
                <legend class="font-semibold text-[#032D42]">This draft already has {{ written === 1 ? '1 question' : written + ' questions' }}</legend>
                <label class="flex items-center gap-2"><input type="radio" name="quiz-import-mode" class="h-5 w-5" [checked]="!replace()" (change)="replace.set(false)" />Add the new ones after them</label>
                <label class="flex items-center gap-2"><input type="radio" name="quiz-import-mode" class="h-5 w-5" [checked]="replace()" (change)="replace.set(true)" />Replace them</label>
              </fieldset>
            }
            @if (result(); as r) {
              @if (r.tooMany) {
                <p class="rounded-lg bg-red-50 p-3 text-red-900" role="alert">That makes {{ r.questions.length }} questions. A quiz has {{ data.limits.questions.max }} at most.</p>
              } @else if (r.skipped) {
                <p class="text-xs text-gray-600">{{ r.skipped === 1 ? '1 question is' : r.skipped + ' questions are' }} already there and will not be added twice.</p>
              }
            }
            <p class="text-xs text-gray-600">Nothing is saved until you press <b>Save draft</b>. A teacher must still check the questions, so <b>Checked by</b> is emptied.</p>
          }
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
      <button mat-flat-button type="button" (click)="finish()" [disabled]="!ready()">Import</button>
    </mat-dialog-actions>
  `,
})
export class QuizImportDialogComponent {
  protected readonly data = inject<QuizImportData>(MAT_DIALOG_DATA);
  private readonly dialog = inject<MatDialogRef<QuizImportDialogComponent, QuizImportResult>>(MatDialogRef);

  protected readonly written = this.data.current.filter(isWritten).length;
  protected readonly name = signal('');
  protected readonly file = signal<QuizFile | null>(null);
  protected readonly replace = signal(false);
  protected readonly result = computed(() => {
    const file = this.file();
    return file && !file.error ? withImported(this.data.current, file.questions, this.replace(), this.data.limits) : null;
  });
  protected readonly ready = computed(() => {
    const result = this.result();
    return !!result && !result.tooMany && result.added > 0;
  });

  protected download(): void {
    const address = URL.createObjectURL(new Blob([questionTemplate(this.data.limits)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = address;
    link.download = 'zebron-quiz-questions.csv';
    link.click();
    URL.revokeObjectURL(address);
  }

  protected async choose(picker: HTMLInputElement): Promise<void> {
    const file = picker.files?.[0];
    if (!file) return;
    this.name.set(file.name);
    const failed = (error: string) => this.file.set({ questions: [], error, notes: [], ignored: [] });
    try {
      if (file.size > LARGEST) failed('This file is too large for a quiz.');
      else this.file.set(readQuestions(readText(await file.arrayBuffer()), this.data.limits));
    } catch {
      failed('This file could not be read. Choose it again.');
    } finally {
      // So that the same file, once corrected, can be chosen again.
      picker.value = '';
    }
  }

  protected finish(): void {
    const result = this.result();
    if (result && this.ready()) this.dialog.close({ questions: result.questions, added: result.added, skipped: result.skipped });
  }
}
