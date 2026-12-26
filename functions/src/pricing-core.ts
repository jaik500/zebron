/* eslint-disable max-len */
/**
 * Prices of Zebron's applications and packages (/pricing, Admin → Prices).
 *
 * The same file lives in the website (src/app/core/pricing/pricing-core.ts)
 * and in Cloud Functions (functions/src/pricing-core.ts), because neither can
 * import the other; tests/unit/pricing.test.ts fails when they differ.
 *
 * Nothing here holds a price: every amount is typed by a platform
 * administrator, for each currency on its own (never converted).
 */

export const PRICE_CURRENCIES = ["XAF", "USD"] as const;
export type PriceCurrency = (typeof PRICE_CURRENCIES)[number];

/**
 * The applications an organization can request (Contract & Billing), with
 * their French names. Checked against the application registry and the
 * provisioning policies by tests/unit/pricing.test.ts.
 */
export const PRICED_APPLICATIONS: readonly { id: string; en: string; fr: string; icon: string }[] = [
  {id: "pos", en: "Zebron POS", fr: "Zebron POS", icon: "point_of_sale"},
  {id: "assets-inventory", en: "Assets & Inventory", fr: "Équipements et inventaire", icon: "inventory_2"},
  {id: "appointments", en: "Appointments", fr: "Rendez-vous", icon: "event_available"},
  {id: "mailbox", en: "Mailbox", fr: "Messagerie", icon: "mail"},
  {id: "learning", en: "Learning", fr: "Formation", icon: "school"},
  {id: "courses", en: "Courses", fr: "Cours", icon: "menu_book"},
  {id: "test-center", en: "Test Center", fr: "Test Center", icon: "quiz"},
  {id: "virtual-classroom", en: "Virtual Classroom", fr: "Classe virtuelle", icon: "video_camera_front"},
  {id: "training-groups", en: "Training Groups", fr: "Groupes de formation", icon: "groups"},
  {id: "community", en: "Community", fr: "Communauté", icon: "groups"},
  {id: "knowledge", en: "Knowledge Center", fr: "Centre de connaissances", icon: "menu_book"},
  {id: "blog", en: "Blog", fr: "Blog", icon: "article"},
  {id: "business-operations", en: "Business Operations", fr: "Opérations commerciales", icon: "business_center"},
];

export interface LocalText {
  en: string;
  fr: string;
}

/** One line per entry, the same entries in both languages. */
export interface LocalLines {
  en: string[];
  fr: string[];
}

/**
 * The prices for one country, in whole currency units (francs, dollars).
 * null = no such price; 0 = free. With no price and not on request, the item
 * is not offered in that country and visitors do not see it there.
 */
export interface PriceSet {
  monthly: number | null;
  yearly: number | null;
  setup: number | null;
  /** Add-ons only: a price that is not monthly or yearly; `unit` says for what (once, per message). */
  single: number | null;
  /** "On request" instead of an amount. */
  onRequest: boolean;
}

/** An add-on is optional and belongs to no application or package. */
export type PriceKind = "package" | "application" | "addon";

export interface PriceItem {
  id: string;
  kind: PriceKind;
  /** One for an application, one or more for a package, none for an add-on. */
  applications: string[];
  /** The name of a package or an add-on; for an application, the plan's name when it has several (optional). */
  name: LocalText;
  /** One line. */
  description: LocalText;
  /** What the price is for, such as "per till" (optional). */
  unit: LocalText;
  included: LocalLines;
  limits: LocalLines;
  free: LocalLines;
  prices: Record<PriceCurrency, PriceSet>;
  /** Kept in the draft, never published. */
  hidden: boolean;
  /** Shown as "Not available yet": announced, but nobody can have it today. */
  notYet: boolean;
}

export interface PricingContent {
  items: PriceItem[];
  /** What every package contains, said once instead of in each package. */
  basics: LocalLines;
  /** What costs nothing on Zebron, whatever the application. */
  free: LocalLines;
  /** What is said about tax beside each amount of a country, such as "VAT included" (optional). */
  tax: Record<PriceCurrency, LocalText>;
  /** A note under the prices (optional). */
  note: LocalText;
}

/** What visitors get from /api/pricing. */
export interface PublishedPricing {
  published: boolean;
  /** When it was published (ms). */
  publishedAt: number | null;
  content: PricingContent | null;
}

export const NO_PRICES: PublishedPricing = {published: false, publishedAt: null, content: null};

export const PRICING_LIMITS = {
  items: 40,
  name: 60,
  unit: 40,
  description: 200,
  tax: 60,
  note: 600,
  lines: 12,
  line: 160,
  amount: {XAF: 100_000_000, USD: 1_000_000},
} as const;

export const CURRENCY_LABEL: Record<PriceCurrency, string> = {XAF: "FCFA", USD: "US dollars"};

const LANGUAGES = [["en", "English"], ["fr", "French"]] as const;

export function emptyPricing(): PricingContent {
  return {items: [], basics: {en: [], fr: []}, free: {en: [], fr: []}, tax: {XAF: {en: "", fr: ""}, USD: {en: "", fr: ""}}, note: {en: "", fr: ""}};
}

export function emptyPriceSets(): Record<PriceCurrency, PriceSet> {
  return {
    XAF: {monthly: null, yearly: null, setup: null, single: null, onRequest: false},
    USD: {monthly: null, yearly: null, setup: null, single: null, onRequest: false},
  };
}

export function pricedApplicationName(id: string, language: string): string {
  const application = PRICED_APPLICATIONS.find((item) => item.id === id);
  return application ? application[language === "fr" ? "fr" : "en"] : id;
}

/** "Starter pack", "Zebron POS" or "Zebron POS: Large shop". */
export function priceItemTitle(item: PriceItem, language: string): string {
  const name = item.name[language === "fr" ? "fr" : "en"];
  if (item.kind !== "application") return name;
  const application = pricedApplicationName(item.applications[0] ?? "", language);
  return name ? `${application}${language === "fr" ? "\u00a0:" : ":"} ${name}` : application;
}

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};

/**
 * Reads anything as pricing content, in a fixed shape and order, and lists
 * what is not acceptable (wrong type, too long, unknown application, bad
 * amount). A draft may be incomplete; see publishProblems.
 */
export function parsePricing(value: unknown): { content: PricingContent; errors: string[] } {
  const errors: string[] = [];
  const data = record(value);

  const text = (source: unknown, label: string, max: number): LocalText => {
    const both = record(source);
    const read = (key: "en" | "fr", language: string): string => {
      const raw = both[key];
      if (raw === undefined || raw === null) return "";
      if (typeof raw !== "string") {
        errors.push(`${label} (${language}): text expected.`);
        return "";
      }
      const clean = raw.trim();
      if (clean.length > max) errors.push(`${label} (${language}): at most ${max} characters.`);
      return clean;
    };
    return {en: read("en", "English"), fr: read("fr", "French")};
  };

  const lines = (source: unknown, label: string): LocalLines => {
    const both = record(source);
    const read = (key: "en" | "fr", language: string): string[] => {
      const raw = both[key];
      if (raw === undefined || raw === null) return [];
      if (!Array.isArray(raw) || raw.some((line) => typeof line !== "string")) {
        errors.push(`${label} (${language}): a list of lines expected.`);
        return [];
      }
      const clean = (raw as string[]).map((line) => line.trim()).filter(Boolean);
      if (clean.length > PRICING_LIMITS.lines) errors.push(`${label} (${language}): at most ${PRICING_LIMITS.lines} lines.`);
      if (clean.some((line) => line.length > PRICING_LIMITS.line)) errors.push(`${label} (${language}): at most ${PRICING_LIMITS.line} characters a line.`);
      return clean;
    };
    return {en: read("en", "English"), fr: read("fr", "French")};
  };

  const amount = (raw: unknown, currency: PriceCurrency, label: string): number | null => {
    if (raw === undefined || raw === null || raw === "") return null;
    if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) {
      errors.push(`${label}: use a number, 0 or more.`);
      return null;
    }
    if (raw > PRICING_LIMITS.amount[currency]) errors.push(`${label}: this amount is too large.`);
    if (currency === "XAF" && !Number.isInteger(raw)) errors.push(`${label}: use whole francs, without cents.`);
    if (currency === "USD" && Math.abs(raw * 100 - Math.round(raw * 100)) > 1e-6) errors.push(`${label}: use at most two decimals.`);
    return raw;
  };

  const rawItems = data["items"] === undefined ? [] : data["items"];
  if (!Array.isArray(rawItems)) errors.push("The list of prices is not readable.");
  const list = Array.isArray(rawItems) ? rawItems : [];
  if (list.length > PRICING_LIMITS.items) errors.push(`At most ${PRICING_LIMITS.items} prices.`);

  const ids = new Set<string>();
  const items = list.slice(0, PRICING_LIMITS.items).map((raw, index): PriceItem => {
    const item = record(raw);
    const kind: PriceKind = item["kind"] === "package" || item["kind"] === "addon" ? item["kind"] : "application";
    const position = `Price ${index + 1}`;
    if (item["kind"] !== kind) errors.push(`${position}: choose an application, a package or an add-on.`);

    const id = typeof item["id"] === "string" ? item["id"] : "";
    if (!/^[a-z0-9-]{1,40}$/.test(id) || ids.has(id)) errors.push(`${position}: its identifier is missing or used twice. Remove it and add it again.`);
    ids.add(id);

    const chosen = Array.isArray(item["applications"]) ? item["applications"] : [];
    const applications = PRICED_APPLICATIONS.map((application) => application.id).filter((application) => chosen.includes(application));
    if (applications.length !== chosen.length) errors.push(`${position}: an application is unknown or chosen twice.`);
    if (kind === "addon" && applications.length) errors.push(`${position}: an add-on has no applications.`);
    if (kind === "application" && applications.length > 1) errors.push(`${position}: choose one application, or make it a package.`);

    const name = text(item["name"], `${position}, name`, PRICING_LIMITS.name);
    const label = (kind !== "application" ? name.en : pricedApplicationName(applications[0] ?? "", "en")) || position;
    const rawPrices = record(item["prices"]);
    const prices = emptyPriceSets();
    for (const currency of PRICE_CURRENCIES) {
      const set = record(rawPrices[currency]);
      prices[currency] = {
        monthly: amount(set["monthly"], currency, `${label}, monthly price in ${CURRENCY_LABEL[currency]}`),
        yearly: amount(set["yearly"], currency, `${label}, yearly price in ${CURRENCY_LABEL[currency]}`),
        setup: amount(set["setup"], currency, `${label}, setup fee in ${CURRENCY_LABEL[currency]}`),
        single: amount(set["single"], currency, `${label}, single price in ${CURRENCY_LABEL[currency]}`),
        onRequest: set["onRequest"] === true,
      };
    }
    return {
      id,
      kind,
      applications,
      name,
      description: text(item["description"], `${label}, description`, PRICING_LIMITS.description),
      unit: text(item["unit"], `${label}, what the price is for`, PRICING_LIMITS.unit),
      included: lines(item["included"], `${label}, what is included`),
      limits: lines(item["limits"], `${label}, limits`),
      free: lines(item["free"], `${label}, what is free`),
      prices,
      hidden: item["hidden"] === true,
      notYet: item["notYet"] === true,
    };
  });

  const rawTax = record(data["tax"]);
  return {
    content: {
      items,
      basics: lines(data["basics"], "The Zebron basics"),
      free: lines(data["free"], "Free on Zebron"),
      tax: {
        XAF: text(rawTax["XAF"], "Tax note, FCFA", PRICING_LIMITS.tax),
        USD: text(rawTax["USD"], "Tax note, US dollars", PRICING_LIMITS.tax),
      },
      note: text(data["note"], "Note", PRICING_LIMITS.note),
    },
    errors,
  };
}

/** An item has a price, other than a setup fee, in this currency. */
export function hasPrice(item: PriceItem, currency: PriceCurrency): boolean {
  return item.prices[currency].monthly !== null || item.prices[currency].yearly !== null || item.prices[currency].single !== null;
}

/** Visitors of this country see the item: it has a price, or is on request. */
export function isOffered(item: PriceItem, currency: PriceCurrency): boolean {
  return item.prices[currency].onRequest || hasPrice(item, currency);
}

/** What visitors may see: the draft without its hidden prices. */
export function publicPricing(content: PricingContent): PricingContent {
  return {...content, items: content.items.filter((item) => !item.hidden)};
}

/** What still has to be filled in before the prices can be published. Hidden prices are not checked. */
export function publishProblems(content: PricingContent): string[] {
  const problems: string[] = [];
  const items = publicPricing(content).items;
  if (!items.length) problems.push("Add at least one price that is not hidden.");

  const sameLines = (value: LocalLines, label: string): void => {
    if (value.en.length !== value.fr.length) problems.push(`${label}: English has ${value.en.length} lines and French ${value.fr.length}. Write the same lines in both.`);
  };
  const bothOrNone = (value: LocalText, label: string): void => {
    if (Boolean(value.en) !== Boolean(value.fr)) problems.push(`${label}: write it in English and French, or leave both empty.`);
  };

  const titles = new Set<string>();
  items.forEach((item, index) => {
    const title = priceItemTitle(item, "en") || `Price ${index + 1}`;
    if (item.kind !== "application") {
      for (const [key, language] of LANGUAGES) if (!item.name[key]) problems.push(`${title}: add the name in ${language}.`);
      if (item.kind === "package" && !item.applications.length) problems.push(`${title}: choose the applications in the package.`);
    } else {
      if (!item.applications.length) problems.push(`${title}: choose the application.`);
      bothOrNone(item.name, `${title}, plan name`);
    }
    const unique = `${item.kind}:${title}`;
    if (titles.has(unique)) problems.push(`${title} is there twice. Give each plan its own name.`);
    titles.add(unique);
    for (const [key, language] of LANGUAGES) if (!item.description[key]) problems.push(`${title}: add the description in ${language}.`);
    bothOrNone(item.unit, `${title}, what the price is for`);
    sameLines(item.included, `${title}, what is included`);
    sameLines(item.limits, `${title}, limits`);
    sameLines(item.free, `${title}, what is free`);
    if (!PRICE_CURRENCIES.some((currency) => isOffered(item, currency))) problems.push(`${title}: enter a monthly or a yearly price, or tick On request, for at least one country.`);
    for (const currency of PRICE_CURRENCIES) {
      const {monthly, yearly, setup, single, onRequest} = item.prices[currency];
      if (single !== null) {
        if (item.kind !== "addon") problems.push(`${title}: only an add-on can have a single price.`);
        if (monthly !== null || yearly !== null) problems.push(`${title}: in ${CURRENCY_LABEL[currency]}, choose a single price or a price per month or year, not both.`);
        if (single > 0 && !item.unit.en) problems.push(`${title}: write what the single price is for, such as once or per message.`);
      }
      if (onRequest) {
        if ([monthly, yearly, setup, single].some((price) => price !== null)) problems.push(`${title}: in ${CURRENCY_LABEL[currency]}, choose amounts or On request, not both.`);
      } else if (item.prices[currency].setup !== null && !hasPrice(item, currency)) problems.push(`${title}: the setup fee in ${CURRENCY_LABEL[currency]} needs a monthly or a yearly price.`);
    }
  });
  sameLines(content.basics, "The Zebron basics");
  sameLines(content.free, "Free on Zebron");
  for (const currency of PRICE_CURRENCIES) bothOrNone(content.tax[currency], `Tax note, ${CURRENCY_LABEL[currency]}`);
  bothOrNone(content.note, "Note");
  return problems;
}

/** The published document made safe to show; anything unexpected counts as not published. */
export function readPublishedPricing(value: unknown): PublishedPricing {
  const data = record(value);
  if (data["published"] !== true) return NO_PRICES;
  const content = publicPricing(parsePricing(data["content"]).content);
  if (!content.items.length) return NO_PRICES;
  return {published: true, publishedAt: typeof data["publishedAt"] === "number" ? data["publishedAt"] : null, content};
}
