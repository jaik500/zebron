import { inject } from '@angular/core';

import { InsightsCountryFilter, InsightsRange } from '../../../../core/insights/insights';
import { CustomData, DashboardDataSourceRegistry, DataSourceDefinition } from '../../../../shared/dashboards/data-source.registry';
import { DashboardWidgetRegistry } from '../../../../shared/dashboards/widget.registry';
import { InsightsReportService } from './insights-report.service';
import { INSIGHTS_WIDGETS, insightsScope } from './insights-widgets';

/** Data sources: the report for a period and country, and 6 months for a country. */
export const INSIGHTS_DATA_SOURCES: DataSourceDefinition[] = [
  {
    key: 'insights.report',
    name: 'Management dashboard report',
    appId: 'platform',
    shape: 'custom',
    shareKey: (config, context) => insightsScope('report', config, context),
    async load(_context, shared, fresh): Promise<CustomData> {
      const reports = inject(InsightsReportService);
      const { range, country } = shared as { range: InsightsRange; country: InsightsCountryFilter };
      return { kind: 'custom', value: await reports.load(range, country, { fresh }) };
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
      const { range } = shared as { range: InsightsRange };
      return { kind: 'custom', value: await reports.load(range, 'all', { fresh }) };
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
];

/** Puts the Management dashboard's widgets and sources in the engine's registries (call in an injection context; repeat calls change nothing). */
export function registerInsightsDashboards(): void {
  inject(DashboardDataSourceRegistry).register(...INSIGHTS_DATA_SOURCES);
  inject(DashboardWidgetRegistry).register(...INSIGHTS_WIDGETS);
}
