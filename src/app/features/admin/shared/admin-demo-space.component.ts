import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { EDUCORE_NAME } from '../../../core/config/educore-name';
import { demoAction } from '../../../core/demo/demo-space';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

interface PlatformDemo {
  on: boolean;
  applications: string[];
  /** The applications that have examples. */
  sets: string[];
  demosOn: number;
  demosOff: number;
}

const NAMES: Record<string, string> = { 'assets-inventory': 'Zebron Assets & Inventory', pos: 'Zebron POS', employees: 'Employees', work: 'My work', educore: EDUCORE_NAME };

/** Control Center → Applications: may customers use the demo space, and with which applications (platformConfig/demoSpace). */
@Component({
  selector: 'app-admin-demo-space',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700" data-testid="admin-demo">
      <h3 class="m-0 text-base font-semibold text-slate-900">{{ 'Demo space' | t }}</h3>
      <p class="mt-1">
        {{ 'Lets the owner and administrators of every organization switch on a demo with invented data, in Administration → Demo. Switched off here, nobody can start a demo; demos that are already on stay open.' | t }}
      </p>
      @if (state(); as now) {
        <label class="mt-3 flex items-center gap-2 font-semibold text-slate-900">
          <input type="checkbox" class="h-4 w-4" [checked]="now.on" [disabled]="busy()" (change)="save($any($event.target).checked, now.applications)" data-testid="admin-demo-on" />
          {{ 'Customers may use the demo space' | t }}
        </label>
        <p class="mt-3 font-semibold text-slate-900">{{ 'Applications with examples' | t }}</p>
        @for (id of now.sets; track id) {
          <label class="mt-1 flex items-center gap-2">
            <input type="checkbox" class="h-4 w-4" [checked]="now.applications.includes(id)" [disabled]="busy()" (change)="toggle(id, $any($event.target).checked)" [attr.data-testid]="'admin-demo-' + id" />
            {{ names[id] || id | t }}
          </label>
        }
        @if (now.on && !now.applications.length) {
          <p class="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 font-semibold text-amber-900" role="status" data-testid="admin-demo-none">
            {{ 'The demo is still closed: tick at least one application with examples.' | t }}
          </p>
        }
        <p class="mt-3">{{ 'Demos on: {on}. Switched off, waiting to be deleted: {off}.' | t: { on: now.demosOn, off: now.demosOff } }}</p>
      }
      @if (error()) {
        <p class="mt-3 text-red-700" role="alert">{{ error() }}</p>
      }
    </section>
  `,
})
export class AdminDemoSpaceComponent {
  protected readonly names = NAMES;
  protected readonly state = signal<PlatformDemo | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    void this.load({ op: 'platform' });
  }

  protected save(on: boolean, applications: string[]): void {
    void this.load({ op: 'savePlatform', on, applications });
  }

  protected toggle(id: string, on: boolean): void {
    const now = this.state();
    if (now) this.save(now.on, on ? [...now.applications, id] : now.applications.filter((item) => item !== id));
  }

  private async load(data: Record<string, unknown>): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      this.state.set(await demoAction<PlatformDemo>(data));
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'The demo space could not be loaded.');
    } finally {
      this.busy.set(false);
    }
  }
}
