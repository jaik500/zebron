import { ChangeDetectionStrategy, Component, ElementRef, input, model, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * The search box in the dark header of Zebron Kids and Zebron Stories. On a
 * phone the line has no room for it: a magnifier opens it over the title, which
 * the page hides while `searching`. The page filters its own list with `query`.
 */
@Component({
  selector: 'app-header-search',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <button
      #openSearch
      type="button"
      (click)="start()"
      class="ml-auto h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 text-white hover:bg-always-white/10 sm:hidden"
      [class]="searching() ? 'hidden' : 'inline-flex'"
      [attr.aria-label]="label()"
      aria-expanded="false"
      [attr.data-testid]="testId() + '-open'"
    >
      <mat-icon aria-hidden="true">search</mat-icon>
    </button>
    <form
      role="search"
      (submit)="$event.preventDefault(); box.blur()"
      class="relative min-w-0 flex-1 sm:ml-auto sm:block sm:max-w-72"
      [class.hidden]="!searching()"
    >
      <mat-icon aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-white/85">search</mat-icon>
      <input
        #box
        type="text"
        inputmode="search"
        enterkeyhint="search"
        autocomplete="off"
        maxlength="60"
        [value]="query()"
        (input)="query.set(box.value)"
        (keydown.escape)="end()"
        [placeholder]="label()"
        [attr.aria-label]="label()"
        class="h-11 w-full rounded-full border border-white/25 bg-always-white/10 pl-10 pr-11 text-base text-white placeholder:text-white/75 focus:border-white focus:outline-none focus:ring-1 focus:ring-white"
        [attr.data-testid]="testId()"
      />
      <button
        type="button"
        (click)="end()"
        class="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-always-white/10"
        [class]="query() ? '' : 'sm:hidden'"
        [attr.aria-label]="closeLabel()"
        [attr.data-testid]="testId() + '-close'"
      >
        <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">close</mat-icon>
      </button>
    </form>
  `,
})
export class HeaderSearchComponent {
  readonly label = input.required<string>();
  readonly closeLabel = input.required<string>();
  readonly testId = input.required<string>();
  readonly query = model('');
  /** The box is open over the title (phones only). */
  readonly searching = model(false);

  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private readonly openSearch = viewChild.required<ElementRef<HTMLButtonElement>>('openSearch');

  protected start(): void {
    this.searching.set(true);
    // Once the box is shown.
    setTimeout(() => this.box().nativeElement.focus());
  }

  /** Empties the box; on a phone, closes it too. */
  protected end(): void {
    const phone = this.searching();
    this.query.set('');
    this.searching.set(false);
    setTimeout(() => (phone ? this.openSearch() : this.box()).nativeElement.focus());
  }
}
