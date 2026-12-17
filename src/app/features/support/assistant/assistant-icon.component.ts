import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The help assistant's own icon, a small robot with a gold spark, so it
 * is never confused with the speech bubbles of Messages. Made for dark or
 * teal backgrounds. Size it with classes on the host (h-8 w-8).
 */
@Component({
  selector: 'app-assistant-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 32 32" fill="none" class="block h-full w-full" focusable="false">
      <path d="M16 10.5V8" stroke="#fff" stroke-width="2" stroke-linecap="round" />
      <path d="M16 .8c.55 2.5 1.55 3.5 4.05 4.05-2.5.55-3.5 1.55-4.05 4.05-.55-2.5-1.55-3.5-4.05-4.05 2.5-.55 3.5-1.55 4.05-4.05Z" fill="#FFCB4D" />
      <rect x="1.5" y="16" width="4" height="7.5" rx="2" fill="#BFE9E4" />
      <rect x="26.5" y="16" width="4" height="7.5" rx="2" fill="#BFE9E4" />
      <rect x="4" y="10.5" width="24" height="18.5" rx="7.5" fill="#fff" />
      <rect x="7" y="13.5" width="18" height="12.5" rx="5" fill="#06394A" />
      <circle cx="12" cy="18.3" r="1.9" fill="#5FF0DC" />
      <circle cx="20" cy="18.3" r="1.9" fill="#5FF0DC" />
      <path d="M13 22.2c1.7 1.5 4.3 1.5 6 0" stroke="#5FF0DC" stroke-width="1.5" stroke-linecap="round" />
    </svg>
  `,
})
export class AssistantIconComponent {}
