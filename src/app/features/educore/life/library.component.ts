import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { EDUCORE_STYLES } from '../educore-ui';
import { requestId } from '../educore.service';
import { LifePage } from './life-page';
import { Book, LIFE_LIMITS, SHELF_LOOKS, SHELVES, Shelf } from './life-model';

const empty = () => ({ en: '', fr: '', shelf: 'textbook' as Shelf, author: '', link: '', where: '', copies: null as number | null, classIds: [] as string[], families: false });
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** The books and documents of the school: on a shelf, behind a link, or as a PDF. Lending is not kept here. */
@Component({
  selector: 'app-school-library',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert" data-testid="book-error">{{ error() }}</p> }
    @if (done()) { <p class="m-0 mb-3 text-sm font-semibold text-emerald-700" role="status">{{ done() }}</p> }
    @if (educore.may('news')) {
      @if (!editing()) {
        <button type="button" class="btn btn-main mb-4" (click)="edit()" data-testid="book-add"><mat-icon>add</mat-icon>{{ 'Add a book or document' | t }}</button>
      } @else {
        <form class="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5" (ngSubmit)="save()" data-testid="book-form">
          <h2 class="text-navy sm:col-span-2">{{ (bookId() ? 'Change' : 'Add a book or document') | t }}</h2>
          <label class="field">{{ 'Title in French' | t }}<input name="fr" [(ngModel)]="form.fr" [maxlength]="limits.name" lang="fr" data-testid="book-fr" /></label>
          <label class="field">{{ 'Title in English' | t }}<input name="en" [(ngModel)]="form.en" [maxlength]="limits.name" lang="en" data-testid="book-en" /></label>
          <label class="field">{{ 'Shelf' | t }}<select name="shelf" [(ngModel)]="form.shelf">@for (shelf of shelves; track shelf) { <option [value]="shelf">{{ looks[shelf].label | t }}</option> }</select></label>
          <label class="field">{{ 'Author' | t }}<input name="author" [(ngModel)]="form.author" [maxlength]="limits.author" /></label>
          <label class="field">{{ 'Where it stands in the school' | t }}<input name="where" [(ngModel)]="form.where" [maxlength]="limits.place" /></label>
          <label class="field">{{ 'Copies' | t }}<input name="copies" type="number" min="0" max="10000" step="1" inputmode="numeric" [(ngModel)]="form.copies" /></label>
          <label class="field">{{ 'Internet address' | t }}<input name="link" type="url" [(ngModel)]="form.link" maxlength="500" placeholder="https://" /></label>
          <label class="field">{{ 'PDF, at most 5 MB' | t }}<input #picker type="file" accept="application/pdf" (change)="choose(picker)" data-testid="book-file" />
            @if (kept() && !removeFile) { <button type="button" class="self-start text-sm font-semibold text-brand hover:underline" (click)="removeFile = true">{{ 'Remove the file kept now' | t }}</button> }
          </label>
          <p class="hint m-0 sm:col-span-2">{{ 'Put only what your school may share. Scanned textbooks belong to their publisher.' | t }}</p>
          <label class="flex min-h-10 items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="families" [(ngModel)]="form.families" data-testid="book-families" />{{ 'Parents and pupils see it too' | t }}</label>
          <fieldset class="m-0 border-0 p-0 sm:col-span-2">
            <legend class="p-0 text-[13px] font-semibold">{{ 'Classes' | t }}</legend>
            <p class="hint m-0">{{ 'None chosen: for every class.' | t }}</p>
            <div class="flex flex-wrap gap-x-4">
              @for (item of educore.classes(); track item.id) {
                <label class="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" [name]="'class-' + item.id" [ngModel]="form.classIds.includes(item.id)" (ngModelChange)="form.classIds = toggle(form.classIds, item.id, $event)" /><span translate="no">{{ item.name }}</span></label>
              }
            </div>
          </fieldset>
          <div class="flex gap-2 sm:col-span-2">
            <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="book-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            <button type="button" class="btn" (click)="editing.set(false)">{{ 'Cancel' | t }}</button>
          </div>
        </form>
      }
    }
    @if (loading()) { <div class="h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> } @else if (!books().length) {
      <p class="card m-0 p-5 text-sm text-slate-600" data-testid="books-none">{{ 'The library is still empty.' | t }}</p>
    } @else {
      <label class="field mb-3 max-w-md">{{ 'Find a title' | t }}<input type="search" [ngModel]="search()" (ngModelChange)="search.set($event)" maxlength="60" data-testid="book-search" /></label>
      @for (group of groups(); track group.shelf) {
        <h2 class="mb-1 mt-4 flex items-center gap-2 text-navy"><mat-icon class="text-brand" aria-hidden="true">{{ looks[group.shelf].icon }}</mat-icon>{{ looks[group.shelf].label | t }} <span class="font-normal text-slate-600">{{ group.books.length }}</span></h2>
        <ul class="card lines" data-testid="books">
          @for (book of group.books; track book.id) {
            <li class="flex items-center gap-2 px-4 py-2 text-sm">
              <span class="min-w-0 flex-1"><strong class="block" translate="no">{{ either(book) }}</strong><span class="block text-xs text-slate-600" translate="no">{{ about(book) }}</span></span>
              @if (book.file) { <button type="button" class="btn btn-small" (click)="openFile(book)" [disabled]="busy()">PDF</button> }
              @if (book.link) { <a class="btn btn-small" [href]="book.link" target="_blank" rel="noopener noreferrer">{{ 'Open' | t }}</a> }
              @if (educore.may('news')) {
                <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="edit(book)" [attr.aria-label]="'Change {name}' | t: { name: either(book) }"><mat-icon>edit</mat-icon></button>
                <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="remove(book)" [disabled]="busy()" [attr.aria-label]="'Delete {name}' | t: { name: either(book) }"><mat-icon>delete</mat-icon></button>
              }
            </li>
          }
        </ul>
      } @empty { <p class="card m-0 p-5 text-sm text-slate-600">{{ 'No title was found.' | t }}</p> }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class LibraryComponent extends LifePage {
  protected readonly limits = LIFE_LIMITS;
  protected readonly shelves = SHELVES;
  protected readonly looks = SHELF_LOOKS;
  protected readonly books = signal<Book[]>([]);
  protected readonly search = signal('');
  protected readonly editing = signal(false);
  protected readonly bookId = signal('');
  protected readonly kept = signal('');
  protected form = empty();
  protected removeFile = false;
  private file = '';
  private request = requestId();
  protected readonly groups = computed(() => {
    const words = plain(this.search()).split(/\s+/).filter(Boolean);
    const found = this.books().filter((book) => words.every((word) => plain(`${book.en} ${book.fr} ${book.author}`).includes(word)));
    return SHELVES.map((shelf) => ({ shelf, books: found.filter((book) => book.shelf === shelf) })).filter((group) => group.books.length);
  });

  constructor() {
    super();
    void this.load(async () => this.books.set(await this.educore.library()));
  }
  protected about(book: Book): string {
    const classes = book.classIds.map((id) => this.educore.classes().find((item) => item.id === id)?.name ?? '').filter(Boolean).join(', ');
    return [book.author, book.where, book.copies === null ? '' : this.i18n.t('Copies: {count}', { count: book.copies }), classes, book.families ? this.i18n.t('Families see it') : ''].filter(Boolean).join(' · ');
  }
  private async again(): Promise<void> {
    this.educore.forgetLife();
    this.books.set(await this.educore.library());
  }

  protected edit(book?: Book): void {
    this.bookId.set(book?.id ?? '');
    this.kept.set(book?.file ?? '');
    this.form = book ? { en: book.en, fr: book.fr, shelf: book.shelf, author: book.author, link: book.link, where: book.where, copies: book.copies, classIds: [...book.classIds], families: book.families } : empty();
    this.file = '';
    this.removeFile = false;
    this.editing.set(true);
    this.top();
  }
  protected choose(picker: HTMLInputElement): void {
    const chosen = picker.files?.[0];
    this.file = '';
    this.error.set('');
    if (!chosen) return;
    if (chosen.type !== 'application/pdf' || chosen.size > LIFE_LIMITS.fileBytes) {
      picker.value = '';
      this.error.set(this.educore.message('ZEDU-NEW-004', 'The file could not be saved. Use a PDF of at most 5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => (this.file = String(reader.result));
    reader.readAsDataURL(chosen);
  }
  protected async save(): Promise<void> {
    const id = this.bookId();
    if (await this.run(async () => {
      await this.educore.call('saveBook', { ...(id ? { bookId: id } : { requestId: this.request }), book: this.form, ...(this.file ? { file: this.file } : this.removeFile ? { removeFile: true } : {}) });
      this.request = requestId();
      await this.again();
      return 'Saved.';
    })) this.editing.set(false);
  }
  protected async remove(book: Book): Promise<void> {
    if (!this.sure('Delete “{name}”? It cannot be brought back.', { name: this.either(book) })) return;
    await this.run(async () => {
      await this.educore.call('deleteBook', { bookId: book.id });
      await this.again();
      return 'Deleted.';
    });
  }
  protected async openFile(book: Book): Promise<void> {
    // Opened at once, or the browser blocks the new tab.
    const tab = window.open('', '_blank');
    await this.run(async () => {
      try {
        const url = await this.educore.libraryFile(book.file);
        if (tab) tab.location.href = url;
      } catch (error) {
        tab?.close();
        throw error;
      }
    });
  }
}
