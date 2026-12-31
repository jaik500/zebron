import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** A drawn school with the school's name on it, until the school uploads its own image. Costs no download. */
@Component({
  selector: 'app-school-drawing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMax slice" class="block h-full w-full" aria-hidden="true">
      <defs><linearGradient id="zb-school-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4aa3df" /><stop offset="1" stop-color="#d9f0fb" /></linearGradient></defs>
      <rect width="480" height="240" fill="url(#zb-school-sky)" />
      <g fill="#fff" opacity=".85"><ellipse cx="330" cy="42" rx="42" ry="12" /><ellipse cx="358" cy="34" rx="28" ry="12" /><ellipse cx="120" cy="30" rx="32" ry="9" /></g>
      <path d="M0 176 Q120 140 250 168 T480 160 V240 H0Z" fill="#6fae5c" />
      <rect x="60" y="104" width="360" height="92" fill="#f3dfb6" />
      <path d="M48 104 L78 82 H402 L432 104Z" fill="#b5532f" />
      <rect x="60" y="148" width="360" height="5" fill="#d9bf8a" />
      <g fill="#2f6f8f">
        @for (x of windows; track x) { <rect [attr.x]="x" y="114" width="24" height="24" rx="2" /><rect [attr.x]="x" y="160" width="24" height="24" rx="2" /> }
      </g>
      <rect x="180" y="92" width="120" height="104" fill="#fbeccb" />
      <path d="M170 92 L240 58 L310 92Z" fill="#c8623a" />
      <rect x="222" y="154" width="36" height="42" rx="2" fill="#7a4326" /><path d="M240 154 V196" stroke="#5a2f19" stroke-width="2" />
      <rect x="152" y="108" width="176" height="28" rx="4" fill="#fff" stroke="#0b2a40" stroke-width="2" />
      <text x="240" y="127" text-anchor="middle" font-weight="700" fill="#0b2a40" [attr.font-size]="size()">{{ shown() }}</text>
      <path d="M205 196 H275 L310 240 H170Z" fill="#e6d3a3" /><rect y="196" width="480" height="4" fill="#5b9549" />
      @for (x of palms; track x) {
        <g [attr.transform]="'translate(' + x + ' 0)'">
          <path d="M0 214 Q5 150 -2 92" stroke="#8a6238" stroke-width="8" fill="none" stroke-linecap="round" />
          <g fill="none" stroke="#2f8f4e" stroke-width="8" stroke-linecap="round"><path d="M-2 92 Q-26 68 -44 92" /><path d="M-2 92 Q22 68 40 92" /><path d="M-2 92 Q-18 52 -38 60" /><path d="M-2 92 Q14 52 34 60" /><path d="M-2 92 Q-2 60 2 46" /></g>
        </g>
      }
    </svg>
  `,
  styles: [':host { display: block; }'],
})
export class SchoolDrawingComponent {
  readonly name = input.required<string>();
  protected readonly windows = [74, 108, 142, 314, 348, 382];
  protected readonly palms = [34, 446];
  protected readonly shown = computed(() => (this.name().length > 30 ? `${this.name().slice(0, 29)}…` : this.name()));
  protected readonly size = computed(() => Math.min(17, Math.floor(290 / Math.max(1, this.shown().length))));
}
