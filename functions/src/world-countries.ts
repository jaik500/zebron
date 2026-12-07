/**
 * Every country (ISO 3166-1 alpha-2, plus XK for Kosovo). Same list as
 * src/app/core/country/world.ts (tests/unit/world-countries.test.ts).
 * Names come from Node's Intl.DisplayNames, in English and French.
 */
export const WORLD_COUNTRY_CODES: readonly string[] = (
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO " +
  "JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR " +
  "MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO " +
  "RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV " +
  "TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW"
).split(" ");

/**
 * A country name as the directory compares it: no accents, lower case,
 * curly apostrophes made straight, single spaces.
 * @param {unknown} value A typed name.
 * @return {string} The comparable name.
 */
export function countryKey(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’ʼ]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.$/, "");
}

let byName: Map<string, string> | null = null;

/**
 * The country code for a name in English or French ("Canada", "Côte
 * d'Ivoire", "Allemagne"), or "" when it is not a country name.
 * @param {unknown} value A typed name.
 * @return {string} The code, or "".
 */
export function worldCountryCode(value: unknown): string {
  if (!byName) {
    byName = new Map();
    for (const lang of ["en", "fr"]) {
      const names = new Intl.DisplayNames([lang], {type: "region"});
      for (const code of WORLD_COUNTRY_CODES) {
        const name = names.of(code);
        if (name && name !== code) byName.set(countryKey(name), code);
      }
    }
  }
  return byName.get(countryKey(value)) ?? "";
}
