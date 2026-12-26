import { describe, expect, it } from 'vitest';
import {
  blockOfPage,
  openMenuBlocks,
  parseMenuBlocks,
} from '../../src/app/shared/components/zebron-header/header-menu-blocks';

const ROUTES = ['/', '/apps', '/jobs', '/admin'];

describe('Blocks of the ☰ menu', () => {
  it('opens the organization first, or the Zebron pages without one', () => {
    expect(openMenuBlocks({}, true, null)).toEqual({ organization: true, zebron: false, account: false });
    expect(openMenuBlocks({}, false, null).zebron).toBe(true);
  });

  it('keeps what the person chose', () => {
    expect(openMenuBlocks({ organization: false, zebron: true }, true, null)).toEqual({
      organization: false,
      zebron: true,
      account: false,
    });
  });

  it('opens the block of the page being viewed', () => {
    expect(openMenuBlocks({ zebron: false }, true, 'zebron').zebron).toBe(true);
  });

  it('knows the block of a page; the home page has none', () => {
    expect(blockOfPage('/partner/org/a/community?x=1', ROUTES)).toBe('organization');
    expect(blockOfPage('/jobs/123', ROUTES)).toBe('zebron');
    expect(blockOfPage('/jobseekers', ROUTES)).toBeNull();
    expect(blockOfPage('/rewards', ROUTES)).toBe('account');
    expect(blockOfPage('/#top', ROUTES)).toBeNull();
  });

  it('ignores damaged saved choices', () => {
    for (const saved of [null, '', '{', 'null', '[1]', '{"zebron":"yes","other":true}']) {
      expect(parseMenuBlocks(saved)).toEqual({});
    }
    expect(parseMenuBlocks('{"zebron":true}')).toEqual({ zebron: true });
  });
});
