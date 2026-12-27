/** Text around the stories (/stories, /cm/histoires). The stories are in stories-content.ts. */
import { StoryKey, StoryLanguage } from './stories';

const EN = {
  title: 'Zebron Stories',
  intro: 'Three new stories from Cameroon, for readers of about 7 to 12. Free, in English and French.',
  promises: ['No account', 'No ads'],
  minutes: 'About {n} minutes',
  read: 'Read',
  teasers: {
    parrot: 'Ebelle and Patou keep a secret. The parrot of the market does not.',
    thunder: 'A storm is coming over the hills, and the goat is still outside.',
    'window-seat': 'Two children, one seat, two languages, and a long night train.',
  } as Record<StoryKey, string>,
  bookletTitle: 'The booklet, to print or keep',
  bookletText: 'The three stories in one PDF. Once it is on your phone, it opens without a connection.',
  bookletLink: 'Get the booklet (PDF)',
  parentsTitle: 'For parents and teachers',
  parentsText: 'After each story there are questions to talk about together. You may print the booklet for your family or your class.',
  about: 'These are new stories, not traditional tales. They were written with the help of artificial intelligence. The people in them are invented.',
  otherLanguage: 'Lire en français',
  allStories: 'All stories',
  next: 'Next story',
  listen: 'Listen',
  pause: 'Pause',
  resume: 'Continue',
  stop: 'Stop',
  back: 'Hear the sentence before',
  slowly: 'Slowly',
  kidsTitle: 'Stories to read',
  kidsText: 'New stories from Cameroon, for ages 7 to 12.',
  games: 'Games for kids',
  seoTitle: 'Stories for children from Cameroon | Zebron',
  seoDescription: 'Three new stories from Cameroon for children of about 7 to 12, free, in English and French. Read them on the phone or print the booklet.',
};

export type StoriesText = typeof EN;

const FR: StoriesText = {
  title: 'Histoires Zebron',
  intro: 'Trois histoires nouvelles du Cameroun, pour les lecteurs de 7 à 12 ans environ. Gratuites, en français et en anglais.',
  promises: ['Sans compte', 'Sans publicité'],
  minutes: 'Environ {n} minutes',
  read: 'Lire',
  teasers: {
    parrot: 'Ebelle et Patou gardent un secret. Le perroquet du marché, non.',
    thunder: 'L’orage arrive sur les collines, et la chèvre est encore dehors.',
    'window-seat': 'Deux enfants, une place, deux langues et un long train de nuit.',
  },
  bookletTitle: 'Le livret, à imprimer ou à garder',
  bookletText: 'Les trois histoires dans un seul PDF. Une fois sur le téléphone, il s’ouvre sans connexion.',
  bookletLink: 'Ouvrir le livret (PDF)',
  parentsTitle: 'Pour les parents et les enseignants',
  parentsText: 'Après chaque histoire, des questions permettent d’en parler ensemble. Vous pouvez imprimer le livret pour votre famille ou votre classe.',
  about: 'Ce sont des histoires nouvelles, pas des contes traditionnels. Elles ont été écrites avec l’aide de l’intelligence artificielle. Les personnages sont inventés.',
  otherLanguage: 'Read in English',
  allStories: 'Les histoires',
  next: 'Histoire suivante',
  listen: 'Écouter',
  pause: 'Pause',
  resume: 'Continuer',
  stop: 'Arrêter',
  back: 'Réécouter la phrase d’avant',
  slowly: 'Lentement',
  kidsTitle: 'Des histoires à lire',
  kidsText: 'Des histoires nouvelles du Cameroun, de 7 à 12 ans.',
  games: 'Jeux pour les enfants',
  seoTitle: 'Histoires du Cameroun pour les enfants | Zebron',
  seoDescription: 'Trois histoires nouvelles du Cameroun pour les enfants de 7 à 12 ans environ, gratuites, en français et en anglais. À lire sur le téléphone ou à imprimer.',
};

export const storiesText = (language: StoryLanguage): StoriesText => (language === 'fr' ? FR : EN);
