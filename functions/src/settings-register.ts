/* eslint-disable */
/**
 * Zebron settings register and resolver (ZEB-PLT-ARC-003, phase 1).
 *
 * Every setting Zebron lets people change lives here once: its default, who
 * may change it (platform, country, organization) and how a value is checked.
 * resolveSettings() combines the layers; no application combines them itself.
 *
 *   platform defaults (this file)
 *     → country defaults (this file, COUNTRY_DEFAULTS)
 *       → country changes (Firestore countryProfiles/{code}, Admin → Country profiles)
 *         → organization changes (later phase)
 *
 * Copy of src/app/core/configuration/settings-register.ts for Cloud Functions;
 * keep the two in step (tests/unit/settings-register.test.ts checks they agree).
 */

export type ConfigurationLayer = 'platform' | 'country' | 'organization';

/** How a setting passes down the layers (ZEB-PLT-ARC-003 §4.2). */
export type SettingBehavior = 'mandatory' | 'inherited' | 'overridable';

export interface EmergencyNumber {
  /** What the number is for, in English ("Police"). */
  label: string;
  /** The same in French ("Police"). */
  labelFr: string;
  /** What to dial: digits only ("117", "988"). */
  number: string;
}

export interface ZebronSettings {
  /** How the help assistant describes where Zebron works for this country. */
  'assistant.serviceArea': string;
  /** Emergency numbers, most urgent first: shown on Resources and given by the assistant. */
  'safety.emergencyNumbers': EmergencyNumber[];
  /** A local helpline for everyday needs (211 in the United States); '' when there is none. */
  'safety.localHelpLine': string;
  /** More urgent help in a sentence or two (hotlines), in English; '' for none. */
  'safety.moreHelp': string;
}

export type SettingKey = keyof ZebronSettings;

export interface SettingDefinition {
  key: SettingKey;
  label: string;
  description: string;
  kind: 'text' | 'phone' | 'emergencyNumbers';
  /** The layers that may set a value. The platform always may. */
  changeableAt: readonly ConfigurationLayer[];
  /** Longest text accepted. */
  maxLength: number;
}

export const SETTING_DEFINITIONS: readonly SettingDefinition[] = [
  {
    key: 'assistant.serviceArea',
    label: 'Where Zebron works (assistant)',
    description: 'How the help assistant describes where Zebron helps people in this country.',
    kind: 'text',
    changeableAt: ['platform', 'country'],
    maxLength: 300,
  },
  {
    key: 'safety.emergencyNumbers',
    label: 'Emergency numbers',
    description: 'Shown on Resources and given first by the assistant to anyone who may be in danger. Most urgent first.',
    kind: 'emergencyNumbers',
    changeableAt: ['platform', 'country'],
    maxLength: 6,
  },
  {
    key: 'safety.localHelpLine',
    label: 'Local helpline',
    description: 'A number for everyday needs such as food or shelter (211 in the United States). Leave empty when the country has none.',
    kind: 'phone',
    changeableAt: ['platform', 'country'],
    maxLength: 20,
  },
  {
    key: 'safety.moreHelp',
    label: 'More urgent help',
    description: 'One or two sentences with other hotlines, added to the assistant\'s urgent help.',
    kind: 'text',
    changeableAt: ['platform', 'country'],
    maxLength: 600,
  },
];

export const PLATFORM_DEFAULTS: ZebronSettings = {
  'assistant.serviceArea': 'the countries Zebron serves',
  'safety.emergencyNumbers': [],
  'safety.localHelpLine': '',
  'safety.moreHelp': '',
};

/**
 * Each country's starting values. Emergency numbers were checked on official
 * government pages: United States (911, 988 Lifeline, 211); Cameroon
 * (travel.gc.ca: police 117, firefighters 118, medical 119; diplomatie.gouv.fr:
 * gendarmerie 113). Change them in Admin → Country profiles, not here, unless
 * the default itself is wrong.
 */
export const COUNTRY_DEFAULTS: Readonly<Record<string, Partial<ZebronSettings>>> = {
  US: {
    'assistant.serviceArea': 'the United States, with local resources mainly in Washington DC, Maryland and Virginia',
    'safety.emergencyNumbers': [
      { label: 'Emergency', labelFr: 'Urgences', number: '911' },
      { label: 'Suicide and crisis line', labelFr: 'Ligne suicide et crise', number: '988' },
    ],
    'safety.localHelpLine': '211',
    'safety.moreHelp':
      'For domestic violence, call the National Domestic Violence Hotline at 1-800-799-7233 or text START to 88788.',
  },
  CM: {
    'assistant.serviceArea': 'Cameroon (Douala, Yaoundé and the rest of the country)',
    'safety.emergencyNumbers': [
      { label: 'Police', labelFr: 'Police', number: '117' },
      { label: 'Ambulance (SAMU)', labelFr: 'SAMU', number: '119' },
      { label: 'Firefighters', labelFr: 'Sapeurs-pompiers', number: '118' },
      { label: 'Gendarmerie', labelFr: 'Gendarmerie', number: '113' },
    ],
    'safety.localHelpLine': '',
    'safety.moreHelp': '',
  },
};

export function settingDefinition(key: string): SettingDefinition | undefined {
  return SETTING_DEFINITIONS.find((definition) => definition.key === key);
}

export function behaviorOf(definition: SettingDefinition): SettingBehavior {
  if (definition.changeableAt.includes('organization')) return 'overridable';
  return definition.changeableAt.some((layer) => layer !== 'platform') ? 'inherited' : 'mandatory';
}

/** Whether a value is acceptable for a setting. */
export function validSettingValue(key: string, value: unknown): boolean {
  const definition = settingDefinition(key);
  if (!definition) return false;
  switch (definition.kind) {
    case 'text':
      return typeof value === 'string' && value.trim().length <= definition.maxLength;
    case 'phone':
      return typeof value === 'string' && /^(\+?[0-9]{2,15})?$/.test(value.trim());
    case 'emergencyNumbers':
      return (
        Array.isArray(value) &&
        value.length <= definition.maxLength &&
        value.every(
          (item) =>
            !!item &&
            typeof item === 'object' &&
            typeof item.label === 'string' && item.label.trim().length > 0 && item.label.length <= 60 &&
            typeof item.labelFr === 'string' && item.labelFr.trim().length > 0 && item.labelFr.length <= 60 &&
            typeof item.number === 'string' && /^\+?[0-9]{2,15}$/.test(item.number),
        )
      );
  }
}

export interface SettingsLayers {
  /** The country whose defaults apply (CM, US). */
  country?: string | null;
  /** Changes saved for that country (countryProfiles/{code}.settings). */
  countryChanges?: Record<string, unknown> | null;
  /** Changes saved by the organization (later phase). */
  organizationChanges?: Record<string, unknown> | null;
}

/**
 * The settings that apply: platform defaults, then the country's defaults and
 * changes, then the organization's changes. A layer's value counts only when
 * the setting may be changed at that layer and the value is valid, so a
 * mandatory setting can't be overridden below and bad data falls back.
 */
export function resolveSettings(layers: SettingsLayers = {}): ZebronSettings {
  const result: Record<string, unknown> = { ...PLATFORM_DEFAULTS };
  const apply = (changes: Record<string, unknown> | null | undefined, layer: ConfigurationLayer) => {
    for (const [key, value] of Object.entries(changes ?? {})) {
      const definition = settingDefinition(key);
      if (definition?.changeableAt.includes(layer) && validSettingValue(key, value)) {
        result[key] = typeof value === 'string' ? value.trim() : value;
      }
    }
  };
  apply(layers.country ? COUNTRY_DEFAULTS[layers.country] : null, 'country');
  apply(layers.countryChanges, 'country');
  apply(layers.organizationChanges, 'organization');
  return result as unknown as ZebronSettings;
}

/** The emergency numbers in one line: "Police 117 · SAMU 119". */
export function emergencyLine(settings: ZebronSettings, language: string): string {
  return settings['safety.emergencyNumbers']
    .map((item) => `${language === 'fr' ? item.labelFr : item.label} ${item.number}`)
    .join(' · ');
}

/** What the assistant says first to someone who may be in danger. */
export function urgentHelpText(settings: ZebronSettings, language: string): string {
  const numbers = emergencyLine(settings, language);
  const helpLine = settings['safety.localHelpLine'];
  if (language === 'fr') {
    return [
      numbers ? `Si vous êtes en danger, appelez maintenant : ${numbers}.` : 'Si vous êtes en danger, appelez les services d’urgence de votre pays.',
      helpLine ? `Pour une aide locale urgente, composez le ${helpLine}.` : '',
      'Vous n’êtes pas seul.',
    ].filter(Boolean).join(' ');
  }
  return [
    numbers ? `If you are in danger, call now: ${numbers}.` : 'If you are in danger, call your local emergency services now.',
    settings['safety.moreHelp'],
    helpLine ? `You can also dial ${helpLine} for urgent local help.` : '',
    'You are not alone.',
  ].filter(Boolean).join(' ');
}
