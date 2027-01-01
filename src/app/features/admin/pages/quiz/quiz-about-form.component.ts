import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { HotToastService } from '@ngxpert/hot-toast';

import { QuizAbout, QuizAboutSponsor } from './quiz-admin.model';

const noSponsor = (): QuizAboutSponsor => ({ name: '', url: '', logo: '', agreement: '', allowed: false });

/** Draws a picture at most 320 × 160 pixels, and smaller again until it is light enough. */
async function smallLogo(file: File, max: number): Promise<string> {
  const address = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = address;
    await image.decode();
    for (let scale = Math.min(1, 320 / image.width, 160 / image.height); scale > 0.02; scale *= 0.7) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      // A browser that cannot write WebP gives a PNG instead.
      const logo = canvas.toDataURL('image/webp', 0.9);
      if (logo.length <= max) return logo;
    }
    return '';
  } finally {
    URL.revokeObjectURL(address);
  }
}

/** Title, hours and sponsor of a quiz that is not the Quiz of the Week. The buttons come from the page. */
@Component({
  selector: 'app-quiz-about-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule],
  template: `
    <div class="mt-3 space-y-4 text-sm" data-testid="quiz-about-form">
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="font-semibold text-[#032D42]">Title in English
          <input [(ngModel)]="form.title.en" maxlength="80" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3 font-normal" />
        </label>
        <label class="font-semibold text-[#032D42]">Title in French
          <input [(ngModel)]="form.title.fr" maxlength="80" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3 font-normal" />
        </label>
      </div>
      @if (draft()) {
        <label class="block font-semibold text-[#032D42]">Quiz stays open (hours)
          <input type="number" min="1" max="168" [(ngModel)]="form.openHours" class="mt-1 block h-10 w-32 rounded-lg border border-gray-300 px-3 font-normal" />
          <span class="text-xs font-normal text-gray-500">1 to 168 (7 days)</span>
        </label>
      }
      <label class="flex items-center gap-3 font-semibold text-[#032D42]">
        <input type="checkbox" [ngModel]="sponsored()" (ngModelChange)="sponsored.set($event)" class="h-5 w-5" />This quiz has a sponsor
      </label>
      @if (sponsored()) {
        <div class="space-y-3 rounded-lg border border-gray-200 p-3">
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="font-semibold text-[#032D42]">Name of the sponsor
              <input [(ngModel)]="sponsor.name" maxlength="80" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3 font-normal" />
            </label>
            <label class="font-semibold text-[#032D42]">Site of the sponsor (optional)
              <input type="url" [(ngModel)]="sponsor.url" maxlength="300" placeholder="https://" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3 font-normal" />
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            @if (logo()) {
              <img [src]="logo()" alt="Logo of the sponsor" class="h-12 max-w-40 rounded border border-gray-200 object-contain p-1" />
            }
            <button mat-stroked-button type="button" (click)="picture.click()">{{ logo() ? 'Change the logo' : 'Add the logo' }}</button>
            @if (logo()) {
              <button mat-button type="button" (click)="logo.set('')">Remove the logo</button>
            }
            <input #picture type="file" accept="image/*" class="hidden" aria-label="Logo of the sponsor" (change)="choose(picture)" />
          </div>
          <label class="block font-semibold text-[#032D42]">Reference of the signed agreement
            <input [(ngModel)]="sponsor.agreement" maxlength="120" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3 font-normal" />
            <span class="text-xs font-normal text-gray-500">The sponsor signs and pays before the quiz is scheduled. Members do not see the reference.</span>
          </label>
          <label class="flex items-start gap-3 text-[#032D42]">
            <input type="checkbox" [(ngModel)]="sponsor.allowed" class="mt-0.5 h-5 w-5 shrink-0" />
            <span>This sponsor does not sell alcohol, tobacco, betting or loans, and is not a political party. Zebron wrote the questions, and none of them advertises a product.</span>
          </label>
        </div>
      }
      <ng-content />
    </div>
  `,
})
export class QuizAboutFormComponent {
  private readonly toast = inject(HotToastService);

  /** What the form starts with: a new object fills it again. */
  readonly start = input.required<QuizAbout>();
  readonly draft = input(true);
  readonly logoMax = input.required<number>();

  protected form: Pick<QuizAbout, 'title' | 'openHours'> = { title: { en: '', fr: '' }, openHours: 24 };
  protected sponsor = noSponsor();
  protected readonly sponsored = signal(false);
  protected readonly logo = signal('');

  constructor() {
    effect(() => {
      const start = this.start();
      untracked(() => {
        this.form = { title: { ...start.title }, openHours: start.openHours };
        this.sponsor = { ...(start.sponsor ?? noSponsor()) };
        this.sponsored.set(!!start.sponsor);
        this.logo.set(start.sponsor?.logo ?? '');
      });
    });
  }

  /** What is typed now. */
  value(): Omit<QuizAbout, 'kind'> {
    return { ...this.form, sponsor: this.sponsored() ? { ...this.sponsor, logo: this.logo() } : null };
  }

  protected async choose(picture: HTMLInputElement): Promise<void> {
    const file = picture.files?.[0];
    picture.value = '';
    if (!file) return;
    const logo = await smallLogo(file, this.logoMax()).catch(() => '');
    if (logo) this.logo.set(logo);
    else this.toast.error('This picture cannot be used. Choose a PNG, JPEG or WebP picture.');
  }
}
