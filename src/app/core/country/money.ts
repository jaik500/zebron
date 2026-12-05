/**
 * Money on screen, for every currency Zebron shows (USD, XAF…).
 *
 * `amount` is in whole currency units (dollars, francs). FCFA (XAF) has no
 * cents: it always shows whole francs, e.g. "10 000 FCFA" in French and
 * "FCFA 10,000" in English. Other currencies show cents only when there are
 * some.
 */
export function formatMoney(amount: number, currency: string, language: string): string {
  const code = (currency || 'USD').toUpperCase();
  const whole = code === 'XAF' || code === 'XOF' || Number.isInteger(amount);
  try {
    return new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(whole ? Math.round(amount) : amount);
  } catch {
    return `${whole ? Math.round(amount) : amount.toFixed(2)} ${code}`;
  }
}

/** The usual currency for a time zone (new prices start with it). */
export function currencyForTimeZone(timeZone: string | null | undefined): string {
  const zone = timeZone ?? '';
  if (zone === 'Africa/Douala') return 'XAF';
  if (/^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns)$/.test(zone)) return 'CAD';
  return 'USD';
}
