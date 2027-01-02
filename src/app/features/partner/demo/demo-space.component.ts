import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { DEMO_APPLICATIONS, DemoStatus, demoAction } from '../../../core/demo/demo-space';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

const MAIN = 'rounded-lg bg-[color:var(--zb-accent,#007979)] px-4 py-2 font-semibold text-white disabled:opacity-50';
const PLAIN = 'rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-800 disabled:opacity-50';

/** Administration → Demo: switch the organization's demo on and off, start it again, let staff in. */
@Component({
  selector: 'app-demo-space',
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="border-t border-gray-100 p-5 text-sm text-gray-700 sm:p-6">
      <p class="m-0">{{ 'A second organization with invented data. You can try everything in it: your own data never changes, nothing is sent to anyone, and it is free.' | t }}</p>

      @if (demo(); as now) {
        @if (!now.available && now.status !== 'on') {
          <p class="mt-4 rounded-lg bg-gray-100 p-3" data-testid="demo-unavailable">{{ 'The demo is not available yet.' | t }}</p>
        } @else {
          <p class="mt-4 flex items-center gap-2 font-semibold text-gray-900" role="status" data-testid="demo-status">
            <mat-icon aria-hidden="true" [class]="now.status === 'on' ? 'text-green-700' : 'text-gray-500'">{{ now.status === 'on' ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
            {{ line() | t: { applications: names(included()) } }}
          </p>
          <p class="mt-2" data-testid="demo-applications">
            {{ (now.status === 'on' ? 'With examples in:' : 'It comes with examples in:') | t }}
            @for (application of included(); track application.id; let last = $last) {
              @if (now.status === 'on' && !busy() && application.link) {
                <a class="font-semibold text-brand underline" [href]="application.link" [attr.data-testid]="'demo-go-' + application.id">{{ application.name | t }}</a>
              } @else {
                <span class="font-semibold text-gray-900">{{ application.name | t }}</span>
              }{{ last ? '.' : ', ' }}
            }
            {{ 'The other applications have no examples yet.' | t }}
          </p>
          @if (added(); as names) {
            <p class="mt-2 rounded-lg bg-amber-50 p-3 text-amber-900" data-testid="demo-added">{{ 'New examples: {applications}. To get them, press Start again; what you did in the demo is then deleted.' | t: { applications: names } }}</p>
          }
          @if (now.status === 'off' && now.deleteAfter) {
            <p class="mt-1">{{ 'What you did in it is kept until {date}, then deleted.' | t: { date: day(now.deleteAfter) } }}</p>
          }

          @if (asking()) {
            <div class="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3" role="alertdialog" aria-labelledby="demo-again">
              <p id="demo-again" class="m-0 font-semibold text-gray-900">{{ 'Start the demo again?' | t }}</p>
              <p class="mt-1">{{ 'Everything you did in the demo is deleted and the examples come back. Your own data does not change.' | t }}</p>
              <div class="mt-3 flex flex-wrap gap-3">
                <button type="button" [class]="main" (click)="asking.set(false); run('restart')" data-testid="demo-restart-yes">{{ 'Start again' | t }}</button>
                <button type="button" [class]="plain" (click)="asking.set(false)">{{ 'Cancel' | t }}</button>
              </div>
            </div>
          } @else {
            <div class="mt-4 flex flex-wrap gap-3">
              @if (now.status === 'on') {
                @if (!busy()) {
                  <!-- A full page load: the role in the demo must be read first. -->
                  <a [class]="main" [href]="'/partner/org/' + now.demoId + '/dashboard'" data-testid="demo-open">{{ 'Open the demo' | t }}</a>
                }
                <button type="button" [class]="plain" [disabled]="busy()" (click)="asking.set(true)" data-testid="demo-restart">{{ 'Start again' | t }}</button>
                <button type="button" [class]="plain" [disabled]="busy()" (click)="run('off')" data-testid="demo-off">{{ 'Switch off' | t }}</button>
              } @else {
                <button type="button" [class]="main" [disabled]="busy()" (click)="run('on')" data-testid="demo-on">{{ 'Switch on' | t }}</button>
              }
            </div>
          }

          <label class="mt-5 flex items-start gap-2">
            <input type="checkbox" class="mt-0.5 h-4 w-4" [checked]="now.allowStaff" [disabled]="busy()" (change)="run('allowStaff', { allow: $any($event.target).checked })" data-testid="demo-staff" />
            <span><span class="font-semibold text-gray-900">{{ 'Staff may use the demo too' | t }}</span><br />{{ 'Otherwise only managers, administrators and owners see it.' | t }}</span>
          </label>
          <p class="mt-4 text-gray-600">{{ 'A demo nobody opens for {days} days is switched off. {keep} days after it is switched off, it is deleted.' | t: { days: now.unusedDays, keep: now.keepDays } }}</p>
        }
      } @else if (!error()) {
        <div class="mt-4 h-16 animate-pulse rounded-lg bg-gray-100" aria-hidden="true"></div>
      }
      @if (error()) {
        <p class="mt-3 text-red-700" role="alert">{{ error() }}</p>
      }
    </div>
  `,
})
export class DemoSpaceComponent {
  readonly organizationId = input.required<string>();
  private readonly i18n = inject(I18nService);

  protected readonly main = MAIN;
  protected readonly plain = PLAIN;
  protected readonly demo = signal<DemoStatus | null>(null);
  protected readonly asking = signal(false);
  protected readonly error = signal('');
  /** The action the server is working on. */
  private readonly doing = signal('');
  protected readonly busy = computed(() => this.doing() !== '');

  protected readonly line = computed(() => {
    if (['on', 'restart'].includes(this.doing())) return 'Preparing your demo with {applications}. This can take a minute.';
    if (this.busy()) return 'Saving...';
    const status = this.demo()?.status;
    if (status === 'on') return 'Your demo is on.';
    return status === 'filling' || status === 'deleting' ? 'The demo is being prepared. Wait a moment and try again.' : 'Your demo is off.';
  });

  private readonly list = (ids: readonly string[]) =>
    ids.map((id) => {
      const { name = id, path, address } = DEMO_APPLICATIONS[id] ?? {};
      const demoId = this.demo()?.demoId ?? '';
      return { id, name, link: address ? address(demoId) : path ? `/partner/org/${demoId}/${path}` : '' };
    });
  protected readonly included = computed(() => {
    const now = this.demo();
    // Starting (again) fills everything that is offered now.
    return this.list((['on', 'restart'].includes(this.doing()) ? now?.applications : (now?.included ?? now?.applications)) ?? []);
  });
  /** Examples offered since this demo was filled; '' when there are none. */
  protected readonly added = computed(() => {
    const now = this.demo();
    if (now?.status !== 'on' || this.busy() || !now.included) return '';
    return this.names(this.list(now.applications.filter((id) => !now.included?.includes(id))));
  });

  protected names(applications: readonly { name: string }[]): string {
    return applications.map((application) => this.i18n.t(application.name)).join(', ');
  }

  constructor() {
    effect(() => {
      const organizationId = this.organizationId();
      untracked(() => void this.run('status', {}, organizationId));
    });
  }

  protected async run(op: string, more: Record<string, unknown> = {}, organizationId = this.organizationId()): Promise<void> {
    if (op !== 'status') this.doing.set(op);
    this.error.set('');
    try {
      this.demo.set(await demoAction({ ...more, op, organizationId }));
    } catch (error) {
      this.error.set(this.i18n.t(error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.'));
    } finally {
      this.doing.set('');
    }
  }

  protected day(iso: string): string {
    return new Date(iso).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'long' });
  }
}
