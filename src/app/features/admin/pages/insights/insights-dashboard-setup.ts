import { inject } from '@angular/core';

import { CompareMetric, InsightsCountryFilter, comparableKind } from '../../../../core/insights/insights';
import { CustomData, DashboardDataSourceRegistry, DataSourceDefinition } from '../../../../shared/dashboards/data-source.registry';
import { DashboardWidgetRegistry } from '../../../../shared/dashboards/widget.registry';
import { InsightsReportService } from './insights-report.service';
import { INSIGHTS_WIDGETS, comparePeriods, insightsScope } from './insights-widgets';

/** Data sources: the report for a period and country, 6 months for a country, and 2 or 3 periods compared. */
export const INSIGHTS_DATA_SOURCES: DataSourceDefinition[] = [
  {
    key: 'insights.report',
    name: 'Management dashboard report',
    appId: 'platform',
    shape: 'custom',
    shareKey: (config, context) => insightsScope('report', config, context),
    async load(_context, shared, fresh): Promise<CustomData> {
      const reports = inject(InsightsReportService);
      const { period, country } = shared as { period: string; country: InsightsCountryFilter };
      return { kind: 'custom', value: await reports.load(period, country, { fresh }) };
    },
  },
  {
    key: 'insights.reportAll',
    name: 'Management dashboard report (all countries)',
    appId: 'platform',
    shape: 'custom',
    shareKey: (config, context) => insightsScope('countries', config, context),
    async load(_context, shared, fresh): Promise<CustomData> {
      const reports = inject(InsightsReportService);
      const { period } = shared as { period: string };
      return { kind: 'custom', value: await reports.load(period, 'all', { fresh }) };
    },
  },
  {
    key: 'insights.monthly',
    name: 'Management dashboard months',
    appId: 'platform',
    shape: 'custom',
    shareKey: (config, context) => ({ country: insightsScope('monthly', config, context).country }),
    async load(_context, shared, fresh): Promise<CustomData> {
      const reports = inject(InsightsReportService);
      return { kind: 'custom', value: await reports.monthly((shared as { country: InsightsCountryFilter }).country, fresh) };
    },
  },
  {
    key: 'insights.compare',
    name: 'Management dashboard periods compared',
    appId: 'platform',
    shape: 'custom',
    shareKey: (config, context) => ({ metric: String(config['metric'] ?? 'visits'), country: insightsScope('compare', config, context).country, periods: comparePeriods(config).join() }),
    async load(_context, shared, fresh): Promise<CustomData> {
      const reports = inject(InsightsReportService);
      const { metric, country, periods } = shared as { metric: CompareMetric; country: InsightsCountryFilter; periods: string };
      const list = periods.split(',');
      // The widget says what to change; no request for periods that cannot share a graph.
      if (!comparableKind(list)) return { kind: 'custom', value: null };
      return { kind: 'custom', value: await reports.compare(metric, country, list, fresh) };
    },
  },
];

/** Puts the Management dashboard's widgets and sources in the engine's registries (call in an injection context; repeat calls change nothing). */
export function registerInsightsDashboards(): void {
  inject(DashboardDataSourceRegistry).register(...INSIGHTS_DATA_SOURCES);
  inject(DashboardWidgetRegistry).register(...INSIGHTS_WIDGETS);
}
