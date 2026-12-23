import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { InsightsComparison, InsightsMonth, InsightsReport } from '../../../../core/insights/insights';
import { DashboardContext, WidgetData } from '../../../../shared/dashboards/data-source.registry';
import { DashboardWidget } from '../../../../shared/dashboards/dashboard.model';
import { InsightsWidgetComponent, InsightsWidgetView } from './insights-widget.component';
import { insightsScope, insightsShortType } from './insights-widgets';

/**
 * A Management dashboard widget inside the engine's widget card
 * (shared/dashboards/widget-card.component.ts): it receives the engine's
 * widget, context and data, and hands the report (or months) to
 * InsightsWidgetComponent, which draws.
 */
@Component({
  selector: 'zb-insights-engine-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InsightsWidgetComponent],
  template: `<zb-insights-widget [widget]="view()" [report]="report()" [months]="months()" [comparison]="comparison()" [country]="country()" />`,
})
export class InsightsEngineWidgetComponent {
  readonly widget = input.required<DashboardWidget>();
  readonly context = input.required<DashboardContext>();
  readonly data = input<WidgetData | null>(null);

  protected readonly view = computed<InsightsWidgetView>(() => {
    const widget = this.widget();
    const options: Record<string, string> = {};
    for (const [key, value] of Object.entries(widget.config)) if (typeof value === 'string') options[key] = value;
    return { type: insightsShortType(widget.type), options };
  });

  protected readonly country = computed(() => insightsScope(this.widget().type, this.widget().config, this.context()).country);

  private readonly value = computed(() => {
    const data = this.data();
    return data?.kind === 'custom' ? data.value : null;
  });

  protected readonly report = computed(() => (this.view().type === 'monthly' || this.view().type === 'compare' ? null : ((this.value() as InsightsReport | null) ?? null)));
  protected readonly comparison = computed(() => (this.view().type === 'compare' ? ((this.value() as InsightsComparison | null) ?? null) : null));
  protected readonly months = computed(() => (this.view().type === 'monthly' ? ((this.value() as InsightsMonth[] | null) ?? null) : null));
}
