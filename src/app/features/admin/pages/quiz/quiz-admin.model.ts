import { QuizPhase, Text2 } from '../../../quiz/quiz.model';

export interface EditedQuestion { text: Text2; choices: Text2[]; answer: number; explanation: Text2; counts?: number[] | null }
export interface QuizLimits { questions: { min: number; max: number; start: number }; choices: { min: number; max: number; start: number } }
/** A question of a finished quiz, with its last use and how many had it right. */
export interface PastQuestion extends EditedQuestion { usedAt: number; took: number; right: number; withdrawn: boolean }

/** The right answers a badge may ask for: from half of the questions to all. */
export const passChoices = (questions: number): number[] =>
  Array.from({ length: questions - Math.ceil(questions / 2) + 1 }, (_, i) => Math.ceil(questions / 2) + i);

/** "All" stays "all" when questions are added or removed; another number stays within what is allowed. */
export const passAfter = (pass: number, before: number, after: number): number =>
  pass >= before ? after : Math.min(after, Math.max(Math.ceil(after / 2), pass));

const plain = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Whether every word typed is in the question or its choices, in English or in French. */
export function matchesSearch(question: PastQuestion, search: string): boolean {
  const text = plain([question.text, ...question.choices].map((item) => `${item.en} ${item.fr}`).join(' '));
  return plain(search).split(/\s+/).every((word) => text.includes(word));
}

export const PHASE_LABEL: Record<QuizPhase, string> = {
  draft: 'Draft',
  soon: 'Scheduled',
  open: 'Open',
  counting: 'Being counted',
  checking: 'Checking reports',
  picking: 'Picking open',
  done: 'Finished',
  cancelled: 'Cancelled',
};

/** The states of the people who earned the badge. */
export const PERSON_STATE: Record<string, string> = {
  details: 'Details missing',
  waiting: 'Not picked yet',
  picked: 'Picked',
  missed: 'Did not pick',
  badge: 'Badge',
  young: 'Badge only: under 15',
  abroad: 'Badge only: outside Cameroon',
  staff: 'Badge only: Zebron staff',
};

/** The post for RondConnect, in both languages, with the times in Cameroon. */
export function postText(quiz: { opensAt: number; closesAt: number; prizes: boolean; winners: number; points: number; total: number; pass: number }, address: string): string {
  const when = (language: string) =>
    new Intl.DateTimeFormat(language, { timeZone: 'Africa/Douala', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).format(quiz.closesAt);
  const points = (language: string) => quiz.points.toLocaleString(language);
  return [
    `Quiz de la semaine : ${quiz.total} questions, un seul essai !`,
    `Répondez avant le ${when('fr-FR')} (heure du Cameroun). ${quiz.pass} bonnes réponses sur ${quiz.total} donnent un badge.`,
    ...(quiz.prizes ? [`Si tout est juste, vous pouvez choisir un numéro caché : ${quiz.winners} numéros gagnent ${points('fr-FR')} points. Pour gagner : 15 ans ou plus et vivre au Cameroun.`] : []),
    '',
    `Quiz of the Week: ${quiz.total} questions, one try!`,
    `Answer before ${when('en-GB')} (Cameroon time). ${quiz.pass} right answers out of ${quiz.total} earn a badge.`,
    ...(quiz.prizes ? [`With every answer right you may pick a hidden number: ${quiz.winners} numbers win ${points('en-GB')} points. To win: 15 or older and living in Cameroon.`] : []),
    '',
    address,
  ].join('\n');
}
