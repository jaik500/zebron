import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, effect, inject, input, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Language, Photo, inLanguage } from './about-model';
import { AboutService } from './about.service';

/** A photo of the About page, opened when it comes into view: it is not public, so it has no address of its own. */
@Component({
  selector: 'app-about-photo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    @if (source(); as address) {
      <img [src]="address" [alt]="alt()" class="h-full w-full object-cover" />
    } @else {
      <span class="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
        @if (failed()) {
          <button type="button" class="p-2 text-xs font-semibold text-slate-600 underline print:hidden" (click)="open()">{{ 'Show the photo again' | t }}</button>
        } @else {
          <mat-icon aria-hidden="true">image</mat-icon>
        }
      </span>
    }
  `,
  styles: `:host { display: block; overflow: hidden; }`,
})
export class AboutPhotoComponent {
  readonly organizationId = input.required<string>();
  readonly photo = input.required<Photo>();
  /** For a person: their name. */
  readonly label = input('');

  private readonly about = inject(AboutService);
  private readonly i18n = inject(I18nService);
  protected readonly source = signal('');
  protected readonly failed = signal(false);
  private readonly near = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      const watch = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watch.disconnect();
        this.near.set(true);
      }, { rootMargin: '300px' });
      watch.observe(host);
      // Printing shows photos nobody scrolled to.
      const print = () => this.near.set(true);
      window.addEventListener('about-print', print);
      destroyed.onDestroy(() => {
        watch.disconnect();
        window.removeEventListener('about-print', print);
      });
    });
    effect(() => {
      this.photo();
      if (this.near()) untracked(() => void this.open());
    });
  }

  protected alt(): string {
    return this.label() || inLanguage(this.photo().caption, this.i18n.language() as Language);
  }

  protected async open(): Promise<void> {
    const { file } = this.photo();
    this.failed.set(false);
    try {
      const address = await this.about.photo(this.organizationId(), file);
      if (file === this.photo().file) this.source.set(address);
    } catch {
      this.failed.set(true);
    }
  }
}
