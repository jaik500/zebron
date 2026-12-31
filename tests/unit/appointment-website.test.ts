import { describe, expect, it } from 'vitest';

import { publicWebsite } from '../../functions/src/appointments/business-website';

describe('the website on a booking page', () => {
  it('keeps web addresses and adds https:// when it is missing', () => {
    expect(publicWebsite('https://example.com/shop')).toBe('https://example.com/shop');
    expect(publicWebsite(' www.example.cm ')).toBe('https://www.example.cm/');
    expect(publicWebsite('http://example.com')).toBe('http://example.com/');
    expect(publicWebsite('example.com:8080')).toBe('https://example.com:8080/');
  });

  it('shows nothing for anything else', () => {
    for (const value of [undefined, null, 5, '', 'none', 'N/A', 'not a site', 'javascript:alert(1)', 'data:text/html,x', 'mailto:a@example.com', 'https://a:b@example.com', 'https://192.168.1.1', 'http://localhost']) {
      expect(publicWebsite(value), String(value)).toBeNull();
    }
  });
});
