import type { StoryLanguage } from './stories';

/** The parts of a browser voice that matter here. */
export type VoiceLike = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>;

/**
 * The phone's voice for a story, or null when it has none in that language:
 * a French story is never read by an English voice. Voices on the phone come
 * before online ones, as they work without a connection.
 */
export function voiceFor<T extends VoiceLike>(voices: readonly T[], language: StoryLanguage): T | null {
  const tag = (voice: T) => voice.lang.toLowerCase().replace('_', '-');
  const usual = language === 'fr' ? ['fr-fr'] : ['en-gb', 'en-us'];
  const score = (voice: T) => (voice.localService ? 4 : 0) + (usual.includes(tag(voice)) ? 2 : 0) + (voice.default ? 1 : 0);
  return voices.filter((voice) => tag(voice).split('-')[0] === language).reduce<T | null>((best, voice) => (!best || score(voice) > score(best) ? voice : best), null);
}
