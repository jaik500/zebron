import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { schoolDay } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { PortalPages, PortalSource, inventedPortal } from './portal-model';
import { PortalViewComponent } from './portal-view.component';

/**
 * The portal as a family would see it, for the owner and the head: an invented
 * child, or one pupil (?pupil=), which is written in the audit log.
 */
@Component({
  selector: 'app-portal-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe, PortalViewComponent],
  template: `
    @if (!educore.may('settings')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <div class="mx-auto max-w-2xl">
        <div class="mb-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 print:hidden" role="note" data-testid="portal-preview">
          <strong>{{ 'Preview' | t }}.</strong> {{ (pupilId() ? 'This is what the family of this pupil sees. Opening it is written in the audit log.' : 'This child is invented. Buttons change nothing.') | t }}
          <nav class="mt-2 flex flex-wrap gap-2">
            <a class="btn btn-small" [class.btn-main]="kind() === 'parent'" [routerLink]="[]" [queryParams]="{ kind: 'parent' }" queryParamsHandling="merge">{{ 'As a parent' | t }}</a>
            <a class="btn btn-small" [class.btn-main]="kind() === 'pupil'" [routerLink]="[]" [queryParams]="{ kind: 'pupil' }" queryParamsHandling="merge">{{ 'As a pupil' | t }}</a>
            <a class="btn btn-small" [routerLink]="pupilId() ? [educore.base(), 'pupil', pupilId()] : [educore.base(), 'settings', 'portals']">{{ 'Close' | t }}</a>
          </nav>
        </div>
        <app-portal-view [source]="source()" />
      </div>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class PortalPreviewComponent {
  protected readonly educore = inject(EducoreService);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly pupilId = computed(() => this.query()?.get('pupil') ?? '');
  protected readonly kind = computed(() => (this.query()?.get('kind') === 'pupil' ? 'pupil' as const : 'parent' as const));
  protected readonly source = computed<PortalSource>(() => {
    const [pupilId, kind, school] = [this.pupilId(), this.kind(), this.educore.school()];
    if (!pupilId) return inventedPortal(kind, this.educore.portals(), { name: school?.name ?? '', town: school?.town ?? '', language: school?.language ?? 'fr' }, schoolDay(), this.educore.year()?.name ?? '');
    return <P extends keyof PortalPages>(page: P, data = {}) => this.educore.call<PortalPages[P]>('previewPortal', { ...data, page, pupilId, kind });
  });
}
