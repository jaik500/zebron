import { QuizPhase } from '../../../quiz/quiz.model';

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

/** The states of the people with five right answers. */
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
export function postText(quiz: { opensAt: number; closesAt: number; prizes: boolean; winners: number; points: number }, address: string): string {
  const when = (language: string) =>
    new Intl.DateTimeFormat(language, { timeZone: 'Africa/Douala', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).format(quiz.closesAt);
  const points = (language: string) => quiz.points.toLocaleString(language);
  return [
    'Quiz de la semaine : 5 questions, un seul essai !',
    `Répondez avant le ${when('fr-FR')} (heure du Cameroun). Cinq bonnes réponses donnent un badge.`,
    ...(quiz.prizes ? [`Avec cinq bonnes réponses, vous pouvez choisir un numéro caché : ${quiz.winners} numéros gagnent ${points('fr-FR')} points. Pour gagner : 15 ans ou plus et vivre au Cameroun.`] : []),
    '',
    'Quiz of the Week: 5 questions, one try!',
    `Answer before ${when('en-GB')} (Cameroon time). Five right answers earn a badge.`,
    ...(quiz.prizes ? [`With five right answers you may pick a hidden number: ${quiz.winners} numbers win ${points('en-GB')} points. To win: 15 or older and living in Cameroon.`] : []),
    '',
    address,
  ].join('\n');
}
