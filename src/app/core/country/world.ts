/**
 * Every country (ISO 3166-1 alpha-2, plus XK for Kosovo), for the profile's
 * country picker and the people directory's country menu. Names come from
 * the browser (Intl.DisplayNames), in English or French. The same list is in
 * functions/src/world-countries.ts (tests/unit/world-countries.test.ts keeps
 * them equal).
 */
export const WORLD_COUNTRY_CODES: readonly string[] = (
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO ' +
  'JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR ' +
  'MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO ' +
  'RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV ' +
  'TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'
).split(' ');

const namers = new Map<string, Intl.DisplayNames>();

/** A country's name in a language ('en' or 'fr'); the code itself if unknown. */
export function countryName(code: string, language: string): string {
  if (!code) return '';
  const lang = language === 'fr' ? 'fr' : 'en';
  let namer = namers.get(lang);
  if (!namer) {
    namer = new Intl.DisplayNames([lang], { type: 'region' });
    namers.set(lang, namer);
  }
  try {
    return namer.of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * The profile's country picker: the English name is stored (as the free text
 * was), the label is in the reader's language, sorted by label.
 */
export function countryChoices(language: string): { value: string; label: string }[] {
  const collator = new Intl.Collator(language === 'fr' ? 'fr' : 'en');
  return WORLD_COUNTRY_CODES.map((code) => ({ value: countryName(code, 'en'), label: countryName(code, language) })).sort((a, b) =>
    collator.compare(a.label, b.label),
  );
}

/** A country name as compared: no accents, lower case, straight apostrophes, single spaces. */
function countryKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’ʼ]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.$/, '');
}

let byName: Map<string, string> | null = null;

/**
 * The country code for a name in English or French ("Canada", "Allemagne"),
 * as the profile's Current country saves it; '' when it is not a country.
 * Same as worldCountryCode in functions/src/world-countries.ts.
 */
export function worldCountryCode(value: string | null | undefined): string {
  if (!value) return '';
  if (!byName) {
    byName = new Map();
    for (const lang of ['en', 'fr']) {
      const names = new Intl.DisplayNames([lang], { type: 'region' });
      for (const code of WORLD_COUNTRY_CODES) {
        const name = names.of(code);
        if (name && name !== code) byName.set(countryKey(name), code);
      }
    }
  }
  return byName.get(countryKey(value)) ?? '';
}
