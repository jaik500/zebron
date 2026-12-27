import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { PhotoEditorData, PhotoEditorDialogComponent, PhotoEditorResult } from '../community/components/post-attachments/photo-editor-dialog.component';
import { PhotoEdits, noEdits } from '../community/components/post-attachments/photo-edit';
import { POST_IMAGE_MAX_STORED_BYTES, imageFileProblem } from '../community/components/post-attachments/post-attachments';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { shrinkPhoto } from '../inventory/photo';
import { AboutPhotoComponent } from './about-photo.component';
import { LIMITS, Language, Photo, noNames } from './about-model';
import { AboutService } from './about.service';

/** A photo being sent, or that could not be sent: it stays on the screen. */
interface Waiting {
  id: number;
  source: File;
  picture: string;
  width: number;
  height: number;
  error: string;
  /** Takes the place of this file (cropped or turned again). */
  replaces: string;
}

/**
 * Photos of a section, or the one photo of a person: taken with the phone or
 * chosen. They are redrawn small on the device, which also leaves out the
 * place they were taken, and sent at once.
 */
@Component({
  selector: 'app-about-photos-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AboutPhotoComponent, MatIconModule, TranslatePipe],
  template: `
    @if (photos().length || waiting().length) {
      <ul class="m-0 mb-2 grid list-none gap-3 p-0" [class.sm:grid-cols-2]="!single()">
        @for (photo of photos(); track photo.file; let index = $index) {
          <li class="flex gap-3 rounded-xl border border-slate-200 p-2" data-testid="photo-item">
            <app-about-photo class="h-24 w-24 shrink-0 rounded-lg" [organizationId]="organizationId()" [photo]="photo" [label]="label()" />
            <div class="flex min-w-0 flex-1 flex-col gap-1.5">
              @if (!single()) {
                <input type="text" class="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm" [attr.lang]="language()" [attr.maxlength]="limits.caption" [value]="photo.caption[language()]" (change)="describe(index, $event)"
                  [placeholder]="'What does the photo show?' | t" [attr.aria-label]="'What does the photo show?' | t" data-testid="photo-caption" />
              }
              <div class="flex flex-wrap gap-1">
                @if (sources.has(photo.file)) {
                  <button type="button" class="tool" (click)="edit(photo)" [attr.aria-label]="'Turn or cut the photo' | t" [title]="'Turn or cut the photo' | t" data-testid="photo-edit"><mat-icon aria-hidden="true">crop_rotate</mat-icon></button>
                }
                @if (!single() && photos().length > 1) {
                  <button type="button" class="tool" [disabled]="index === 0" (click)="move(index, -1)" [attr.aria-label]="'Move up' | t" [title]="'Move up' | t"><mat-icon aria-hidden="true">arrow_upward</mat-icon></button>
                  <button type="button" class="tool" [disabled]="index === photos().length - 1" (click)="move(index, 1)" [attr.aria-label]="'Move down' | t" [title]="'Move down' | t"><mat-icon aria-hidden="true">arrow_downward</mat-icon></button>
                }
                <button type="button" class="tool" (click)="remove(photo)" [attr.aria-label]="'Remove the photo' | t" [title]="'Remove the photo' | t" data-testid="photo-remove"><mat-icon aria-hidden="true">delete</mat-icon></button>
              </div>
            </div>
          </li>
        }
        @for (item of waiting(); track item.id) {
          <li class="flex gap-3 rounded-xl border border-slate-200 p-2" data-testid="photo-waiting">
            <img [src]="item.picture" alt="" class="h-24 w-24 shrink-0 rounded-lg object-cover opacity-70" />
            <div class="min-w-0 flex-1 text-sm" aria-live="polite">
              @if (item.error) {
                <p class="error">{{ item.error }}</p>
                <button type="button" class="btn btn-small mt-1" (click)="send(item)">{{ 'Try again' | t }}</button>
                <button type="button" class="btn btn-small mt-1" (click)="drop(item)">{{ 'Remove' | t }}</button>
              } @else {
                <p class="m-0 text-slate-600">{{ 'Sending the photo…' | t }}</p>
              }
            </div>
          </li>
        }
      </ul>
    }
    @if (error()) { <p class="error mb-2" role="alert">{{ error() }}</p> }
    @if (room() > 0) {
      <div class="flex flex-wrap gap-2">
        <label class="btn btn-small camera cursor-pointer focus-within:ring-2 focus-within:ring-brand">
          <mat-icon aria-hidden="true">photo_camera</mat-icon>{{ 'Take a photo' | t }}
          <input type="file" accept="image/*" capture="environment" class="sr-only" (change)="add($event)" data-testid="photo-take" />
        </label>
        <label class="btn btn-small cursor-pointer focus-within:ring-2 focus-within:ring-brand">
          <mat-icon aria-hidden="true">add_photo_alternate</mat-icon>{{ (single() ? 'Choose a photo' : 'Choose photos') | t }}
          <input type="file" accept="image/jpeg,image/png,image/webp" [multiple]="!single()" class="sr-only" (change)="add($event)" data-testid="photo-choose" />
        </label>
      </div>
    }
  `,
  styles: [FIELD_STYLES, `
    :host { display: block; }
    .tool { display: inline-flex; height: 2.25rem; width: 2.25rem; align-items: center; justify-content: center; border-radius: 0.5rem; color: var(--text-color-slate-600); }
    .tool:hover:not(:disabled) { background: var(--background-color-slate-100); }
    .tool:disabled { opacity: 0.35; }
    .tool mat-icon { width: 1.25rem; height: 1.25rem; font-size: 20px; line-height: 1; }
    /* A computer has no camera button to press. */
    @media (hover: hover) and (pointer: fine) { .camera { display: none; } }
  `],
})
export class AboutPhotosFieldComponent {
  readonly organizationId = input.required<string>();
  readonly sectionId = input.required<string>();
  readonly photos = input.required<Photo[]>();
  readonly language = input.required<Language>();
  /** One photo, of a person: no text under it. */
  readonly single = input(false);
  readonly label = input('');
  readonly photosChange = output<Photo[]>();
  /** True while a photo is on its way. */
  readonly sending = output<boolean>();

  private readonly about = inject(AboutService);
  private readonly i18n = inject(I18nService);
  private readonly dialog = inject(MatDialog);
  protected readonly limits = LIMITS;
  protected readonly waiting = signal<Waiting[]>([]);
  protected readonly error = signal('');
  protected readonly room = computed(() => (this.single() ? 1 : LIMITS.photos) - this.photos().length - this.waiting().length);
  /** The picked file of each photo added now: it can still be turned or cut. */
  protected readonly sources = new Map<string, { file: File; edits: PhotoEdits }>();
  /** The list as it is now: two photos can arrive before the page passes the first back. */
  private current: Photo[] | null = null;
  private next = 0;

  private list(): Photo[] {
    return this.current ?? this.photos();
  }
  private give(photos: Photo[]): void {
    this.current = photos;
    this.photosChange.emit(photos);
    queueMicrotask(() => (this.current = null));
  }

  protected async add(event: Event): Promise<void> {
    const box = event.target as HTMLInputElement;
    const picked = [...(box.files ?? [])];
    box.value = '';
    this.error.set('');
    const files = picked.slice(0, this.room());
    if (files.length < picked.length) this.error.set(this.i18n.t('A section holds at most {max} photos.', { max: LIMITS.photos }));
    for (const file of files) await this.prepare(file, file, noEdits(), '');
  }

  /** Makes the photo small, shows it, and sends it. */
  private async prepare(source: File, drawn: File, edits: PhotoEdits, replaces: string): Promise<void> {
    const problem = imageFileProblem(source);
    if (problem) {
      this.error.set(this.i18n.t(problem));
      return;
    }
    try {
      const picture = await shrinkPhoto(drawn);
      const size = await createImageBitmap(await (await fetch(picture)).blob());
      const item: Waiting = { id: ++this.next, source, picture, width: size.width, height: size.height, error: '', replaces };
      size.close();
      this.edits.set(item.id, edits);
      this.waiting.update((list) => [...list, item]);
      await this.send(item);
    } catch {
      this.error.set(this.i18n.t('This photo could not be opened. Try another one.'));
    }
  }
  private readonly edits = new Map<number, PhotoEdits>();

  protected async send(item: Waiting): Promise<void> {
    const mark = (error: string) => this.waiting.update((list) => list.map((other) => (other.id === item.id ? { ...other, error } : other)));
    mark('');
    this.sending.emit(true);
    try {
      const { file } = await this.about.call<{ file: string }>(this.organizationId(), 'addPhoto', { sectionId: this.sectionId(), photo: item.picture });
      this.sources.set(file, { file: item.source, edits: this.edits.get(item.id) ?? noEdits() });
      const old = this.list().find((photo) => photo.file === item.replaces);
      const photo: Photo = { file, width: item.width, height: item.height, caption: old?.caption ?? noNames() };
      this.waiting.update((list) => list.filter((other) => other.id !== item.id));
      this.give(old ? this.list().map((other) => (other === old ? photo : other)) : [...this.list(), photo]);
    } catch (error) {
      mark(this.about.explain(error));
    } finally {
      this.sending.emit(this.waiting().some((other) => !other.error));
    }
  }

  protected drop(item: Waiting): void {
    this.waiting.update((list) => list.filter((other) => other.id !== item.id));
  }

  protected async edit(photo: Photo): Promise<void> {
    const source = this.sources.get(photo.file);
    if (!source) return;
    const { PhotoEditorDialogComponent: Editor } = await import('../community/components/post-attachments/photo-editor-dialog.component');
    const result = await firstValueFrom(
      this.dialog
        .open<PhotoEditorDialogComponent, PhotoEditorData, PhotoEditorResult>(Editor, { width: '40rem', maxWidth: '100vw', data: { file: source.file, edits: source.edits, maxBytes: POST_IMAGE_MAX_STORED_BYTES } })
        .afterClosed(),
    );
    if (!result) return;
    URL.revokeObjectURL(result.previewUrl);
    await this.prepare(source.file, new File([result.blob], 'photo', { type: result.blob.type }), result.edits, photo.file);
  }

  protected describe(index: number, event: Event): void {
    const words = (event.target as HTMLInputElement).value;
    this.give(this.list().map((photo, at) => (at === index ? { ...photo, caption: { ...photo.caption, [this.language()]: words } } : photo)));
  }
  protected move(index: number, by: number): void {
    const list = [...this.list()];
    [list[index], list[index + by]] = [list[index + by], list[index]];
    this.give(list);
  }
  protected remove(photo: Photo): void {
    this.give(this.list().filter((item) => item.file !== photo.file));
  }
}
