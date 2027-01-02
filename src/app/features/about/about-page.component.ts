import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { firebaseAuth } from '../../core/services/firebase-config';
import { PartnerAccessService } from '../../core/services/partner-access.service';
import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
import { PartnerOrganizationContextService } from '../../core/services/partner-organization-context.service';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { AboutTabsComponent } from './about-tabs.component';
import { View } from './about-model';
import { AboutService } from './about.service';

/** /partner/org/:organizationId/about: the page as staff read it (ZEB-PLT-ARC-008, phase 1). */
@Component({
  selector: 'app-about-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AboutTabsComponent, MatIconModule, NgTemplateOutlet, PageBarComponent, RouterLink, TranslatePipe],
  template: `
    <div class="mt-16 min-h-screen bg-gray-50 pb-24 print:mt-0 print:bg-white">
      <app-page-bar class="print:hidden" icon="info" [title]="heading() | t" [text]="heading() | t" [back]="'/partner/org/' + organizationId() + '/dashboard'">
        @if (view()?.tabs?.length) {
          <button type="button" class="zb-bar-action" (click)="print()" [disabled]="printing()" data-testid="about-print"><mat-icon aria-hidden="true">print</mat-icon>{{ 'Print' | t }}</button>
        }
        @if (mayEdit()) {
          <a class="zb-bar-action-primary" [routerLink]="['/partner/org', organizationId(), 'about', 'edit']" data-testid="about-edit"><mat-icon aria-hidden="true">edit</mat-icon>{{ 'Edit' | t }}</a>
        }
      </app-page-bar>
      <main class="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 print:p-0">
        @switch (state()) {
          @case ('loading') { <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> }
          @case ('failed') {
            <div class="card p-5 text-sm" role="alert">
              <p class="m-0">{{ error() }}</p>
              <button type="button" class="btn btn-main mt-3" (click)="load()">{{ 'Try again' | t }}</button>
            </div>
          }
          @default {
            @if (view()?.off) {
              <p class="mb-3 mt-0 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="note" data-testid="about-off">{{ (mayEdit() ? 'This page is switched off: staff do not see it. Press Edit to work on it or to switch it on.' : 'Your organization has switched this page off.') | t }}</p>
            } @else {
            @if (view()?.tabs; as tabs) {
              @if (tabs.length) {
                <app-about-tabs [organizationId]="organizationId()" [organization]="organization()?.name ?? ''" [heading]="heading() | t" [tabs]="tabs" [start]="start()" />
              } @else {
                <ng-container [ngTemplateOutlet]="empty" />
              }
            } @else {
              <ng-container [ngTemplateOutlet]="empty" />
            }
            }
          }
        }
      </main>
      <ng-template #empty>
        <div class="card p-6 text-center" data-testid="about-empty">
          <p class="m-0 text-base font-bold text-navy">{{ 'Nothing is published here yet.' | t }}</p>
          <p class="mx-auto mb-0 mt-1 max-w-md text-sm text-slate-600">{{ 'This page will show your mission, your vision, your team and your rules.' | t }}</p>
          @if (mayEdit()) {
            <a class="btn btn-main mt-4" [routerLink]="['/partner/org', organizationId(), 'about', 'edit']" data-testid="about-begin"><mat-icon aria-hidden="true">edit</mat-icon>{{ 'Write the page' | t }}</a>
          }
        </div>
      </ng-template>
    </div>
  `,
  styles: [FIELD_STYLES, `
    @media print {
      /* Only the open tab, over as many pages as it needs. */
      ::ng-deep body:has(.about-print) *:not(:has(.about-print)):not(.about-print):not(.about-print *) { display: none !important; }
      ::ng-deep body:has(.about-print), ::ng-deep body:has(.about-print) *:has(.about-print), ::ng-deep .about-print {
        display: block !important; position: static !important; width: auto !important; max-width: none !important; height: auto !important; min-height: 0 !important;
        margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: visible !important; background: #fff !important; transform: none !important;
      }
    }
  `],
})
export class AboutPageComponent {
  protected readonly organization = inject(PartnerOrganizationContextService).organization;
  private readonly access = inject(PartnerAccessService);
  private readonly about = inject(AboutService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap);
  private readonly fragment = toSignal(this.route.fragment);
  /** /about#about-schoolrules opens the tab with that section. */
  protected readonly start = computed(() => this.fragment()?.replace(/^about-/, '') ?? '');

  protected readonly organizationId = computed(() => this.params()?.get('organizationId') ?? '');
  protected readonly state = signal<'loading' | 'failed' | 'ready'>('loading');
  protected readonly error = signal('');
  protected readonly view = signal<View | null>(null);
  protected readonly printing = signal(false);
  protected readonly heading = computed(() => {
    const template = this.view()?.template;
    return template ? (template === 'school' ? 'About our school' : 'About us') : this.access.aboutPageName();
  });
  protected readonly mayEdit = computed(() => this.access.can('organization.configure') || (this.view()?.editors ?? []).includes(firebaseAuth.currentUser?.uid ?? '-'));

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      if (this.organizationId()) untracked(() => void this.load());
    });
  }

  protected async load(): Promise<void> {
    const id = this.organizationId();
    this.state.set('loading');
    try {
      const view = await this.about.read(id);
      if (id !== this.organizationId()) return;
      this.view.set(view);
      this.state.set('ready');
    } catch (error) {
      this.error.set(this.about.explain(error));
      this.state.set('failed');
    }
  }

  /** Photos further down open first, or the paper would show empty frames. */
  protected async print(): Promise<void> {
    this.printing.set(true);
    window.dispatchEvent(new Event('about-print'));
    const ready = () => [...this.host.querySelectorAll('app-about-photo')].every((photo) => photo.querySelector('button') || photo.querySelector('img')?.complete);
    for (let waited = 0; waited < 10_000 && !ready(); waited += 200) await new Promise((resolve) => setTimeout(resolve, 200));
    this.printing.set(false);
    window.print();
  }
}
