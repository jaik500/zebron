import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Administration -> Your data opens and closes like the other cards, without losing what is in it. */
const partner = 'src/app/features/partner/';
const page = readFileSync(partner + 'pages/organization-management/organization-management.component.ts', 'utf8');
const start = page.indexOf('<section id="organization-data"');
const card = page.slice(start, page.indexOf('</section>', start));
const exportPart = readFileSync(partner + 'data-export/organization-data-export.component.ts', 'utf8');

describe('the card Your data', () => {
  it('is closed at first and says whether it is open', () => {
    expect(page).toContain('readonly dataExpanded = signal(false)');
    expect(card).toContain('[attr.aria-expanded]="dataExpanded()"');
    expect(card).toContain('aria-controls="organization-data-panel"');
  });

  it('hides its content instead of removing it, so a running export is kept', () => {
    expect(card).toContain('<div id="organization-data-panel" [hidden]="!dataExpanded()">');
    expect(card).not.toContain('@if (dataExpanded()');
  });

  it('opens by itself for a deletion that is planned, running or failed', () => {
    expect(card).toContain('(deletionPending)="dataExpanded.set(true)"');
    expect(exportPart).toContain(
      "if (status === 'scheduled' || status === 'running' || status === 'failed') this.deletionPending.emit();",
    );
  });

  it('opens from Search this page', () => {
    expect(page).toContain("{ scroll: 'organization-data', expand: 'data' }");
    expect(page).toContain("if (target.expand === 'data') this.dataExpanded.set(true);");
  });
});
