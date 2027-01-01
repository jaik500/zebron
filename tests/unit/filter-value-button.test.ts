import '@angular/compiler';
import { ElementRef, Injector, Renderer2, runInInjectionContext } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';

import { I18nService } from '../../src/app/core/i18n/i18n.service';
import { FilterValueDirective } from '../../src/app/shared/list-filter/filter-value.directive';
import { ListFilter } from '../../src/app/shared/list-filter/list-filter';
import { ListFilterMenuService } from '../../src/app/shared/list-filter/list-filter-menu';

const BUTTON = 'zb-filter-value__button';

/** One element with what the directive uses of it. */
const element = (className = '') => ({
  className,
  children: [] as unknown[],
  classList: { contains: (name: string) => name === className },
});

function start(host: ReturnType<typeof element>) {
  const renderer = {
    createElement: vi.fn(() => element(BUTTON)),
    setAttribute: vi.fn(),
    setProperty: vi.fn(),
    appendChild: (parent: ReturnType<typeof element>, child: unknown) => parent.children.push(child),
    removeChild: vi.fn(),
    listen: vi.fn(() => () => undefined),
  };
  const injector = Injector.create({
    providers: [
      { provide: ListFilter, useValue: {} },
      { provide: ListFilterMenuService, useValue: {} },
      { provide: ElementRef, useValue: { nativeElement: host } },
      { provide: Renderer2, useValue: renderer },
      { provide: I18nService, useValue: { t: (text: string) => text } },
    ],
  });
  const directive = runInInjectionContext(injector, () => new FilterValueDirective());
  Object.assign(directive, { zbFilterValue: () => ({ field: 'city', fieldLabel: 'City', value: 'Douala' }) });
  directive.ngOnInit();
  return renderer;
}

describe('the filter button after a value in a list', () => {
  it('is added once in the browser', () => {
    const host = element();
    start(host);
    expect(host.children).toHaveLength(1);
  });

  it('takes over the button of a page drawn by the server, without adding a second', () => {
    const host = element();
    const drawn = element(BUTTON);
    host.children.push(drawn);
    const renderer = start(host);
    expect(host.children).toEqual([drawn]);
    expect(renderer.createElement).not.toHaveBeenCalled();
    expect(renderer.listen).toHaveBeenCalledWith(drawn, 'click', expect.any(Function));
  });
});
