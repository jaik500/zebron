/** A note at the end of a key: 'Apply##for'. Ordinary text with ## is left alone. */
const NOTE = /##[a-z-]+$/;

/** The English shown for a translation key: the key without its ##note. */
export function englishText(key: string): string {
  return key.includes('##') ? key.replace(NOTE, '') : key;
}
