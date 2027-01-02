/**
 * Text of the Zebron Kids pages (/kids, /cm/jeux). French and English; the
 * questions themselves are in kids-games.ts. Short words, for children and
 * the adults with them.
 */
import { KidsAges, KidsGameKey, KidsLanguage } from './kids-games';

const FR = {
  eyebrow: 'Jeux Zebron',
  title: 'Apprendre en jouant',
  intro: 'Des petits jeux gratuits pour compter, lire et découvrir le Cameroun.',
  promises: 'Sans compte, sans publicité, rien n’est envoyé.',
  search: 'Chercher un jeu',
  searchClose: 'Fermer la recherche',
  noGame: 'Aucun jeu trouvé. Essaie un autre mot.',
  found: 'Résultats : {n}',
  ages: { '4-7': '4 à 7 ans', '8-12': '8 à 12 ans' } as Record<KidsAges, string>,
  agesTitle: { '4-7': 'Pour les petits', '8-12': 'Pour les grands' } as Record<KidsAges, string>,
  games: {
    count: { title: 'Compte les fruits', text: 'Combien de mangues ? Compte et touche le bon nombre.' },
    letters: { title: 'La première lettre', text: 'Regarde l’image et trouve la lettre qui manque au début du mot.' },
    cameroon: { title: 'Tour du Cameroun', text: 'Les 10 régions et leurs capitales, le drapeau, les langues et le mont Cameroun.' },
    market: { title: 'Au marché', text: 'Plantains, tomates, beignets… Additionne les prix en FCFA et rends la monnaie.' },
    puzzle: { title: 'Puzzle', text: 'Le marché, le mont Cameroun, les animaux… Remets les pièces à leur place : 4, 9, 16 ou 25.' },
    riddles: { title: 'Devinettes', text: 'Qui suis-je ? Lis, réfléchis et trouve. Avec une devinette du jour.' },
  } as Record<KidsGameKey, { title: string; text: string }>,
  play: 'Jouer',
  best: 'Meilleur score',
  starsLabel: '{n} étoile(s) sur 3',

  parentsTitle: 'Pour les parents et les enseignants',
  parentsText: 'Ces jeux ne demandent ni compte, ni nom, ni âge. Il n’y a ni publicité, ni discussion, ni traceur. Les étoiles gagnées restent seulement sur cet appareil. Une fois Zebron ouvert, les jeux marchent aussi sans connexion.',
  clearStars: 'Effacer mes étoiles',
  starsCleared: 'Les étoiles de cet appareil sont effacées.',
  otherLanguage: 'Play in English',
  otherLanguageShort: 'English',

  question: 'Question {n} sur {total}',
  right: 'Bravo !',
  rightAnswerIs: 'Bravo ! C’est {answer}.',
  tryAgain: 'Essaie encore !',
  next: 'Suivant',
  seeScore: 'Voir mon score',
  doneTitle: 'Bien joué !',
  doneText: 'Tu as trouvé {score} réponses sur {total} du premier coup.',
  newBest: 'Nouveau record !',
  playAgain: 'Rejouer',
  otherGames: 'Autres jeux',
  backToGames: 'Tous les jeux',
  progressLabel: 'Progression',

  riddles: {
    chooseAge: 'Quel âge as-tu ?',
    ten: '10 devinettes',
    day: 'Devinette du jour',
    hint: 'Un indice',
    other: 'Autres devinettes',
  },

  puzzle: {
    howMany: 'Combien de pièces ?',
    levels: { easy: 'Facile', medium: 'Moyen', hard: 'Difficile', expert: 'Expert' },
    pieces: '{n} pièces',
    choosePicture: 'Choisis une image',
    categories: { cameroon: 'Le Cameroun', nature: 'La nature', school: 'L’école et le sport' },
    how: 'Glisse une pièce, ou touche-la, puis touche sa place.',
    pick: 'Maintenant, touche sa place.',
    right: 'Bien placée !',
    notHere: 'Pas ici. Essaie une autre place !',
    left: 'Pièces restantes : {n}.',
    piece: 'Pièce {n}',
    place: 'Place : rangée {row}, colonne {col}',
    showPicture: 'Voir l’image',
    hidePicture: 'Cacher l’image',
    done: 'Tu as fini le puzzle « {name} » : {n} pièces !',
    nextPicture: 'Image suivante',
    mapText: 'Remets les 10 régions à leur place et apprends leurs capitales.',
    mapPlace: 'Place {n} sur la carte',
    rightRegion: 'Bravo ! {name}, capitale : {capital}.',
    showNames: 'Voir les noms',
    hideNames: 'Cacher les noms',
    mapCredit: 'Carte : geoBoundaries, d’après NordNordWest et Ji-Elle (Wikimedia Commons), licence CC BY 3.0, simplifiée.',
    otherPictures: 'Autres images et niveaux',
  },

  seoTitle: 'Jeux éducatifs pour enfants | Zebron',
  seoDescription: 'Jeux gratuits pour les enfants de 4 à 12 ans : compter, les lettres, les régions du Cameroun. En français et en anglais, sans compte, sans publicité.',
};

export type KidsText = typeof FR;

const EN: KidsText = {
  eyebrow: 'Zebron Kids',
  title: 'Learn by playing',
  intro: 'Small free games to count, read and discover Cameroon.',
  promises: 'No account, no ads, nothing is sent.',
  search: 'Search the games',
  searchClose: 'Close the search',
  noGame: 'No game found. Try another word.',
  found: '{n} found',
  ages: { '4-7': 'Ages 4 to 7', '8-12': 'Ages 8 to 12' },
  agesTitle: { '4-7': 'For little ones', '8-12': 'For big kids' },
  games: {
    count: { title: 'Count the fruit', text: 'How many mangoes? Count and tap the right number.' },
    letters: { title: 'First letter', text: 'Look at the picture and find the letter missing at the start of the word.' },
    cameroon: { title: 'Cameroon tour', text: 'The 10 regions and their capitals, the flag, the languages and Mount Cameroon.' },
    market: { title: 'Market sums', text: 'Plantains, tomatoes, beignets… Add up the prices in FCFA and work out the change.' },
    puzzle: { title: 'Jigsaw puzzle', text: 'The market, Mount Cameroon, the animals… Put the pieces back in place: 4, 9, 16 or 25.' },
    riddles: { title: 'Riddles', text: 'What am I? Read, think and find out. With a riddle of the day.' },
  },
  play: 'Play',
  best: 'Best score',
  starsLabel: '{n} star(s) out of 3',

  parentsTitle: 'For parents and teachers',
  parentsText: 'These games ask for no account, no name and no age. There are no ads, no chat and no trackers. The stars earned stay only on this device. Once Zebron has been opened, the games also work without a connection.',
  clearStars: 'Clear my stars',
  starsCleared: 'The stars on this device are cleared.',
  otherLanguage: 'Jouer en français',
  otherLanguageShort: 'Français',

  question: 'Question {n} of {total}',
  right: 'Well done!',
  rightAnswerIs: 'Well done! It is {answer}.',
  tryAgain: 'Try again!',
  next: 'Next',
  seeScore: 'See my score',
  doneTitle: 'Great job!',
  doneText: 'You found {score} answers out of {total} on the first try.',
  newBest: 'New best score!',
  playAgain: 'Play again',
  otherGames: 'Other games',
  backToGames: 'All games',
  progressLabel: 'Progress',

  riddles: {
    chooseAge: 'How old are you?',
    ten: '10 riddles',
    day: 'Riddle of the day',
    hint: 'A hint',
    other: 'Other riddles',
  },

  puzzle: {
    howMany: 'How many pieces?',
    levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' },
    pieces: '{n} pieces',
    choosePicture: 'Choose a picture',
    categories: { cameroon: 'Cameroon', nature: 'Nature', school: 'School and sport' },
    how: 'Drag a piece, or tap it and then its place.',
    pick: 'Now tap its place.',
    right: 'Well placed!',
    notHere: 'Not there. Try another place!',
    left: 'Pieces left: {n}.',
    piece: 'Piece {n}',
    place: 'Place: row {row}, column {col}',
    showPicture: 'Show the picture',
    hidePicture: 'Hide the picture',
    done: 'You finished the puzzle “{name}”: {n} pieces!',
    nextPicture: 'Next picture',
    mapText: 'Put the 10 regions back in place and learn their capitals.',
    mapPlace: 'Place {n} on the map',
    rightRegion: 'Well done! {name}, capital: {capital}.',
    showNames: 'Show the names',
    hideNames: 'Hide the names',
    mapCredit: 'Map: geoBoundaries, after NordNordWest and Ji-Elle (Wikimedia Commons), CC BY 3.0 licence, simplified.',
    otherPictures: 'Other pictures and levels',
  },

  seoTitle: 'Educational games for kids | Zebron',
  seoDescription: 'Free games for children aged 4 to 12: counting, letters, the regions of Cameroon. In English and French, no account, no ads.',
};

export function kidsText(language: KidsLanguage): KidsText {
  return language === 'fr' ? FR : EN;
}

/** Fills {name} placeholders. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
