/**
 * Zebron Kids: the riddles (/kids/riddles, /cm/jeux/devinettes).
 *
 * Pure data and logic, no Angular. The riddles are part of the site, not read
 * from a database: the game works offline and nothing about the child is sent.
 * Rules: one right answer only, no play on words that works in one language
 * only, nothing copied. A person checks every riddle before it goes live.
 * Plan: ZEB-PLT-STR-003, section 4. Tested in tests/unit/kids-riddles.test.ts.
 */
import { KidsAges, KidsLanguage, KidsRound, ROUNDS_PER_GAME, Random, shuffle } from './kids-games';

/** One language: the riddle, the right answer, two wrong ones, a hint, and why. */
type RiddleText = [ask: string, answer: string, wrong1: string, wrong2: string, hint: string, why: string];

export interface Riddle {
  ages: KidsAges;
  /** Pictures of the right answer and the two wrong ones (4-7), or of the right answer only (8-12: shown once found). */
  emoji: [string, string, string] | [string];
  en: RiddleText;
  fr: RiddleText;
}

const small = (emoji: [string, string, string], en: RiddleText, fr: RiddleText): Riddle => ({ ages: '4-7', emoji, en, fr });
const big = (emoji: string, en: RiddleText, fr: RiddleText): Riddle => ({ ages: '8-12', emoji: [emoji], en, fr });

export const RIDDLES: readonly Riddle[] = [
  // ---------------------------------------------------------------- 4 to 7
  small(['🐔', '🐄', '🐶'],
    ['I have feathers and I lay eggs. Who am I?', 'The hen', 'The cow', 'The dog', 'I say cluck, cluck!', 'The hen has feathers and lays eggs.'],
    ['J’ai des plumes et je ponds des œufs. Qui suis-je ?', 'La poule', 'La vache', 'Le chien', 'Je dis cot cot !', 'La poule a des plumes et pond des œufs.']),
  small(['🐘', '🐭', '🐱'],
    ['I am very big and my nose is very long. Who am I?', 'The elephant', 'The mouse', 'The cat', 'My long nose is called a trunk.', 'The elephant drinks and picks things up with its trunk.'],
    ['Je suis très gros et mon nez est très long. Qui suis-je ?', 'L’éléphant', 'La souris', 'Le chat', 'Mon long nez s’appelle une trompe.', 'L’éléphant boit et attrape des choses avec sa trompe.']),
  small(['☂️', '⚽', '🥄'],
    ['You open me when it rains. What am I?', 'The umbrella', 'The ball', 'The spoon', 'You hold me above your head.', 'The umbrella keeps you dry in the rain.'],
    ['Tu m’ouvres quand il pleut. Qui suis-je ?', 'Le parapluie', 'Le ballon', 'La cuillère', 'Tu me tiens au-dessus de ta tête.', 'Le parapluie te garde au sec sous la pluie.']),
  small(['🌙', '☀️', '☁️'],
    ['I shine at night. Sometimes I am round, sometimes I am thin. What am I?', 'The moon', 'The sun', 'The cloud', 'The stars are around me.', 'The moon seems to change its shape during the month.'],
    ['Je brille la nuit. Parfois je suis ronde, parfois je suis fine. Qui suis-je ?', 'La lune', 'Le soleil', 'Le nuage', 'Les étoiles sont autour de moi.', 'La lune semble changer de forme pendant le mois.']),
  small(['🍌', '🍎', '🍅'],
    ['I am long and yellow. You peel me before you eat me. What am I?', 'The banana', 'The apple', 'The tomato', 'Monkeys like me very much.', 'You take off the yellow skin and eat the banana.'],
    ['Je suis longue et jaune. Tu m’épluches avant de me manger. Qui suis-je ?', 'La banane', 'La pomme', 'La tomate', 'Les singes m’aiment beaucoup.', 'On enlève la peau jaune, puis on mange la banane.']),
  small(['🐟', '🐦', '🐐'],
    ['I live in the water and I have fins. Who am I?', 'The fish', 'The bird', 'The goat', 'I swim all day long.', 'The fish swims with its fins and lives in the water.'],
    ['Je vis dans l’eau et j’ai des nageoires. Qui suis-je ?', 'Le poisson', 'L’oiseau', 'La chèvre', 'Je nage toute la journée.', 'Le poisson nage avec ses nageoires et vit dans l’eau.']),
  small(['🛏️', '🐶', '⚽'],
    ['I have four legs, but I never walk. You sleep on me. What am I?', 'The bed', 'The dog', 'The ball', 'I am in your bedroom.', 'The bed has four legs, but it stays where it is.'],
    ['J’ai quatre pieds, mais je ne marche jamais. Tu dors sur moi. Qui suis-je ?', 'Le lit', 'Le chien', 'Le ballon', 'Je suis dans ta chambre.', 'Le lit a quatre pieds, mais il reste à sa place.']),
  small(['🕷️', '🐜', '🐟'],
    ['I have eight legs and I make a web. Who am I?', 'The spider', 'The ant', 'The fish', 'I catch flies in my web.', 'The spider has eight legs. The ant has only six.'],
    ['J’ai huit pattes et je tisse une toile. Qui suis-je ?', 'L’araignée', 'La fourmi', 'Le poisson', 'J’attrape des mouches dans ma toile.', 'L’araignée a huit pattes. La fourmi en a seulement six.']),
  small(['☀️', '🌙', '⭐'],
    ['You see me in the day. I give light and I keep you warm. What am I?', 'The sun', 'The moon', 'The star', 'In the evening you cannot see me any more.', 'The sun gives us light and warmth in the day.'],
    ['Tu me vois le jour. Je t’éclaire et je te réchauffe. Qui suis-je ?', 'Le soleil', 'La lune', 'L’étoile', 'Le soir, tu ne me vois plus.', 'Le soleil nous donne la lumière et la chaleur pendant le jour.']),
  small(['🐢', '🐰', '🐦'],
    ['I walk slowly and I carry my house on my back. Who am I?', 'The tortoise', 'The rabbit', 'The bird', 'When I am afraid, I hide my head.', 'The tortoise hides in its hard shell.'],
    ['Je marche lentement et je porte ma maison sur mon dos. Qui suis-je ?', 'La tortue', 'Le lapin', 'L’oiseau', 'Quand j’ai peur, je rentre la tête.', 'La tortue se cache dans sa carapace dure.']),
  small(['🐸', '🐱', '🐄'],
    ['I am green. I jump and I swim. Who am I?', 'The frog', 'The cat', 'The cow', 'You hear me sing near the water after the rain.', 'The frog jumps on land and swims in the water.'],
    ['Je suis verte. Je saute et je nage. Qui suis-je ?', 'La grenouille', 'Le chat', 'La vache', 'Tu m’entends chanter près de l’eau après la pluie.', 'La grenouille saute sur la terre et nage dans l’eau.']),
  small(['🧼', '🥄', '🔑'],
    ['Each time you wash your hands with me, I get smaller. What am I?', 'The soap', 'The spoon', 'The key', 'I make bubbles.', 'The soap melts a little each time you use it.'],
    ['Chaque fois que tu te laves les mains avec moi, je rapetisse. Qui suis-je ?', 'Le savon', 'La cuillère', 'La clé', 'Je fais des bulles.', 'Le savon fond un peu chaque fois que tu l’utilises.']),
  small(['🥚', '🥖', '🍎'],
    ['You break me before you eat me. Inside, I am white and yellow. What am I?', 'The egg', 'The bread', 'The apple', 'A hen made me.', 'In the egg there is a white part and a yellow part, the yolk.'],
    ['Tu me casses avant de me manger. Dedans, je suis blanc et jaune. Qui suis-je ?', 'L’œuf', 'Le pain', 'La pomme', 'Une poule m’a fait.', 'Dans l’œuf il y a le blanc et le jaune.']),
  small(['🔑', '🥄', '👟'],
    ['I am small, and I open the door. What am I?', 'The key', 'The spoon', 'The shoe', 'You turn me in the lock.', 'The key turns in the lock and opens the door.'],
    ['Je suis petite et j’ouvre la porte. Qui suis-je ?', 'La clé', 'La cuillère', 'La chaussure', 'Tu me tournes dans la serrure.', 'La clé tourne dans la serrure et ouvre la porte.']),
  small(['👂', '👃', '👄'],
    ['You have two of me, one on each side of your head. What am I?', 'The ear', 'The nose', 'The mouth', 'You hear music with me.', 'We hear with our two ears.'],
    ['Tu en as deux comme moi, une de chaque côté de la tête. Qui suis-je ?', 'L’oreille', 'Le nez', 'La bouche', 'Avec moi, tu entends la musique.', 'Nous entendons avec nos deux oreilles.']),
  small(['🌧️', '☀️', '🌈'],
    ['I fall from the clouds and I make you wet. What am I?', 'The rain', 'The sun', 'The rainbow', 'Plants need me to grow.', 'The rain falls from the clouds and waters the plants.'],
    ['Je tombe des nuages et je te mouille. Qui suis-je ?', 'La pluie', 'Le soleil', 'L’arc-en-ciel', 'Les plantes ont besoin de moi pour pousser.', 'La pluie tombe des nuages et arrose les plantes.']),
  small(['🐝', '🐦', '🐜'],
    ['I fly from flower to flower and I make honey. Who am I?', 'The bee', 'The bird', 'The ant', 'I say bzzz!', 'The bee makes honey from the juice of flowers.'],
    ['Je vole de fleur en fleur et je fais du miel. Qui suis-je ?', 'L’abeille', 'L’oiseau', 'La fourmi', 'Je fais bzzz !', 'L’abeille fait le miel avec le jus des fleurs.']),
  small(['🦷', '👁️', '✋'],
    ['I am white and I live in your mouth. Brush me morning and evening. What am I?', 'The tooth', 'The eye', 'The hand', 'You bite with me.', 'We brush our teeth to keep them healthy.'],
    ['Je suis blanche et je vis dans ta bouche. Brosse-moi matin et soir. Qui suis-je ?', 'La dent', 'L’œil', 'La main', 'Tu croques avec moi.', 'On brosse ses dents pour les garder en bonne santé.']),
  small(['🐄', '🦁', '🐔'],
    ['I eat grass and I give milk. Who am I?', 'The cow', 'The lion', 'The hen', 'I say moo!', 'The cow eats grass and gives milk.'],
    ['Je mange de l’herbe et je donne du lait. Qui suis-je ?', 'La vache', 'Le lion', 'La poule', 'Je dis meuh !', 'La vache mange de l’herbe et donne du lait.']),
  small(['📖', '⚽', '👕'],
    ['I have pages and I tell you stories. What am I?', 'The book', 'The ball', 'The shirt', 'You open me to read.', 'In the book, words and pictures tell a story.'],
    ['J’ai des pages et je te raconte des histoires. Qui suis-je ?', 'Le livre', 'Le ballon', 'La chemise', 'Tu m’ouvres pour lire.', 'Dans le livre, les mots et les images racontent une histoire.']),
  small(['⚽', '🍎', '🎩'],
    ['I am round. Players run after me and kick me. What am I?', 'The ball', 'The apple', 'The hat', 'When I go into the net, everyone shouts “Goal!”', 'Football players kick the ball into the net.'],
    ['Je suis rond. Les joueurs courent après moi et me tapent du pied. Qui suis-je ?', 'Le ballon', 'La pomme', 'Le chapeau', 'Quand j’entre dans le filet, tout le monde crie « But ! »', 'Les joueurs de football envoient le ballon dans le filet.']),
  small(['🐍', '🐴', '🐜'],
    ['I have no legs. I slide on the ground. Who am I?', 'The snake', 'The horse', 'The ant', 'I say sss!', 'The snake has no legs: it slides on its belly.'],
    ['Je n’ai pas de pattes. Je glisse sur le sol. Qui suis-je ?', 'Le serpent', 'Le cheval', 'La fourmi', 'Je fais sss !', 'Le serpent n’a pas de pattes : il rampe sur son ventre.']),
  small(['🦒', '🦓', '🐷'],
    ['My neck is so long that I eat the leaves at the top of the trees. Who am I?', 'The giraffe', 'The zebra', 'The pig', 'I am the tallest animal.', 'The giraffe is the tallest animal in the world.'],
    ['Mon cou est si long que je mange les feuilles en haut des arbres. Qui suis-je ?', 'La girafe', 'Le zèbre', 'Le cochon', 'Je suis l’animal le plus grand.', 'La girafe est l’animal le plus haut du monde.']),
  small(['🚲', '🚗', '⛵'],
    ['I have two wheels and two pedals. What am I?', 'The bicycle', 'The car', 'The boat', 'Your legs make me move.', 'You push the pedals, and the wheels of the bicycle turn.'],
    ['J’ai deux roues et deux pédales. Qui suis-je ?', 'Le vélo', 'La voiture', 'Le bateau', 'Ce sont tes jambes qui me font avancer.', 'Tu appuies sur les pédales et les roues du vélo tournent.']),
  small(['🥥', '🍌', '🍅'],
    ['I am brown and very hard. Inside, there is water to drink. What am I?', 'The coconut', 'The banana', 'The tomato', 'I grow at the top of a palm tree.', 'Under its hard shell, the coconut has water and white flesh.'],
    ['Je suis brune et très dure. Dedans, il y a de l’eau à boire. Qui suis-je ?', 'La noix de coco', 'La banane', 'La tomate', 'Je pousse en haut d’un palmier.', 'Sous sa coque dure, la noix de coco a de l’eau et une chair blanche.']),
  small(['✏️', '🥄', '👟'],
    ['You write and draw with me. When I am worn, you sharpen me. What am I?', 'The pencil', 'The spoon', 'The shoe', 'I am in your school bag.', 'You sharpen the pencil to give it a new point.'],
    ['Tu écris et tu dessines avec moi. Quand je suis usé, tu me tailles. Qui suis-je ?', 'Le crayon', 'La cuillère', 'La chaussure', 'Je suis dans ton cartable.', 'On taille le crayon pour lui refaire une pointe.']),
  small(['⏰', '🚲', '🎩'],
    ['I go tick-tock and I wake you up. What am I?', 'The alarm clock', 'The bicycle', 'The hat', 'I tell you the time.', 'The alarm clock tells the time and rings in the morning.'],
    ['Je fais tic-tac et je te réveille. Qui suis-je ?', 'Le réveil', 'Le vélo', 'Le chapeau', 'Je te donne l’heure.', 'Le réveil donne l’heure et sonne le matin.']),
  small(['🐓', '🐟', '🐰'],
    ['I have a red comb on my head and I sing when the day begins. Who am I?', 'The rooster', 'The fish', 'The rabbit', 'I say cock-a-doodle-doo!', 'The rooster often sings early in the morning.'],
    ['J’ai une crête rouge sur la tête et je chante quand le jour se lève. Qui suis-je ?', 'Le coq', 'Le poisson', 'Le lapin', 'Je dis cocorico !', 'Le coq chante souvent tôt le matin.']),
  small(['👟', '🎩', '👕'],
    ['You put me on your foot to go out. What am I?', 'The shoe', 'The hat', 'The shirt', 'I often have laces.', 'The shoe protects your foot when you walk.'],
    ['Tu me mets à ton pied pour sortir. Qui suis-je ?', 'La chaussure', 'Le chapeau', 'La chemise', 'J’ai souvent des lacets.', 'La chaussure protège ton pied quand tu marches.']),
  small(['✈️', '🐦', '🚌'],
    ['I have wings but no feathers. I carry people in the sky. What am I?', 'The plane', 'The bird', 'The bus', 'I land at the airport.', 'The plane has wings of metal, not feathers.'],
    ['J’ai des ailes, mais pas de plumes. Je transporte des gens dans le ciel. Qui suis-je ?', 'L’avion', 'L’oiseau', 'Le bus', 'Je me pose à l’aéroport.', 'L’avion a des ailes en métal, sans plumes.']),

  // ---------------------------------------------------------------- 8 to 12
  big('🕳️',
    ['The more you take away from me, the bigger I get. What am I?', 'A hole', 'A bag', 'A mountain', 'Someone digs to make me.', 'When you take earth out of a hole, the hole gets bigger.'],
    ['Plus on m’enlève de choses, plus je deviens grand. Qui suis-je ?', 'Un trou', 'Un sac', 'Une montagne', 'On creuse pour me faire.', 'Quand on enlève de la terre d’un trou, il devient plus grand.']),
  big('🧺',
    ['The more I dry you, the wetter I get. What am I?', 'A towel', 'An umbrella', 'The sun', 'You need me after a bath.', 'The towel takes the water from your skin, so it gets wet.'],
    ['Plus je t’essuie, plus je suis mouillée. Qui suis-je ?', 'Une serviette', 'Une fenêtre', 'Une chaise', 'Tu as besoin de moi après le bain.', 'La serviette prend l’eau de ta peau : elle se mouille.']),
  big('👤',
    ['I follow you everywhere in the sun, and I disappear in the dark. What am I?', 'Your shadow', 'Your voice', 'Your shirt', 'I have your shape, but no face.', 'Your body stops the light: that makes your shadow. Without light there is no shadow.'],
    ['Je te suis partout au soleil et je disparais dans le noir. Qui suis-je ?', 'Ton ombre', 'Ta voix', 'Ta chemise', 'J’ai ta forme, mais pas de visage.', 'Ton corps arrête la lumière : cela fait ton ombre. Sans lumière, pas d’ombre.']),
  big('⛰️',
    ['I have no mouth, but I repeat the end of what you shout. What am I?', 'An echo', 'A parrot', 'A radio', 'You hear me in the mountains.', 'The sound of your voice hits the mountain and comes back: that is an echo.'],
    ['Je n’ai pas de bouche, mais je répète la fin de ce que tu cries. Qui suis-je ?', 'Un écho', 'Un perroquet', 'Une radio', 'On m’entend dans les montagnes.', 'Le son de ta voix frappe la montagne et revient : c’est un écho.']),
  big('🎂',
    ['I go up every year and I never come down. What am I?', 'Your age', 'A ball', 'A lift', 'We celebrate me with a cake.', 'You are one year older at each birthday, never younger.'],
    ['Je monte chaque année et je ne descends jamais. Qui suis-je ?', 'Ton âge', 'Un ballon', 'Un ascenseur', 'On me fête avec un gâteau.', 'À chaque anniversaire tu as un an de plus, jamais un an de moins.']),
  big('🏷️',
    ['I belong to you, but other people use me more than you do. What am I?', 'Your first name', 'Your bed', 'Your toothbrush', 'Your parents gave me to you when you were born.', 'Other people say your name to call you. You do not often call yourself!'],
    ['Je suis à toi, mais les autres m’utilisent plus que toi. Qui suis-je ?', 'Ton prénom', 'Ton lit', 'Ta brosse à dents', 'Tes parents m’ont donné à toi à ta naissance.', 'Les autres disent ton prénom pour t’appeler. Toi, tu t’appelles rarement !']),
  big('🗺️',
    ['I have rivers without water, towns without houses and forests without trees. What am I?', 'A map', 'A desert', 'A garden', 'Travelers look at me to find their way.', 'On a map, rivers, towns and forests are only drawn.'],
    ['J’ai des rivières sans eau, des villes sans maisons et des forêts sans arbres. Qui suis-je ?', 'Une carte', 'Un désert', 'Un jardin', 'Les voyageurs me regardent pour trouver leur chemin.', 'Sur une carte, les rivières, les villes et les forêts sont seulement dessinées.']),
  big('👧',
    ['Paul has exactly three sisters and no brother. How many children are there in the family?', '4', '3', '6', 'Do not forget Paul!', 'Three sisters and Paul: 3 + 1 = 4.'],
    ['Paul a exactement trois sœurs et aucun frère. Combien y a-t-il d’enfants dans la famille ?', '4', '3', '6', 'N’oublie pas Paul !', 'Trois sœurs et Paul : 3 + 1 = 4.']),
  big('🐐',
    ['A farmer has 10 goats. All but 4 run away. How many goats are left?', '4', '6', '14', 'Read “all but 4” again.', '“All but 4 run away” means that 4 goats stay.'],
    ['Un fermier a 10 chèvres. Toutes se sauvent, sauf 4. Combien de chèvres lui reste-t-il ?', '4', '6', '14', 'Relis bien « sauf 4 ».', '« Toutes, sauf 4 » veut dire que 4 chèvres restent.']),
  big('⚖️',
    ['Which is heavier: one kilo of cotton or one kilo of stones?', 'They weigh the same', 'The stones', 'The cotton', 'How much does each one weigh?', 'One kilo is always one kilo. The cotton only takes more room.'],
    ['Qu’est-ce qui est le plus lourd : un kilo de coton ou un kilo de pierres ?', 'C’est le même poids', 'Les pierres', 'Le coton', 'Combien pèse chacun des deux ?', 'Un kilo est toujours un kilo. Le coton prend seulement plus de place.']),
  big('📅',
    ['Yesterday was Monday. What day is tomorrow?', 'Wednesday', 'Tuesday', 'Thursday', 'First find what day it is today.', 'Yesterday was Monday, so today is Tuesday and tomorrow is Wednesday.'],
    ['Hier, c’était lundi. Quel jour serons-nous demain ?', 'Mercredi', 'Mardi', 'Jeudi', 'Trouve d’abord quel jour nous sommes aujourd’hui.', 'Hier c’était lundi, donc aujourd’hui c’est mardi et demain mercredi.']),
  big('🕯️',
    ['I am tall when I am new and short when I am old. The wind can put me out. What am I?', 'A candle', 'A tree', 'A road', 'I am useful when the electricity goes off.', 'The candle burns and gets shorter.'],
    ['Je suis grande quand je suis neuve et petite quand je suis vieille. Le vent peut m’éteindre. Qui suis-je ?', 'Une bougie', 'Une plante', 'Une route', 'Je suis utile quand il y a une coupure de courant.', 'La bougie brûle et devient de plus en plus courte.']),
  big('🏢',
    ['I go up to the next floor and down again, but I never move. What am I?', 'The stairs', 'A bird', 'A lift', 'You climb me step by step.', 'The stairs lead up and down, but it is you who moves.'],
    ['Je monte à l’étage et je redescends, mais je ne bouge jamais. Qui suis-je ?', 'L’escalier', 'Un oiseau', 'Un ascenseur', 'Tu me grimpes marche après marche.', 'L’escalier monte et descend, mais c’est toi qui bouges.']),
  big('🏞️',
    ['I run but I have no legs. I have a bed but I never sleep. What am I?', 'A river', 'A hare', 'A car', 'The Sanaga is one.', 'We say that a river runs, and the ground under it is called its bed.'],
    ['Je cours sans jambes. J’ai un lit, mais je n’y dors jamais. Qui suis-je ?', 'Une rivière', 'Un lièvre', 'Une voiture', 'L’eau passe par moi pour aller vers la mer.', 'On dit que la rivière court, et le sol sous elle s’appelle son lit.']),
  big('💇',
    ['I have many teeth, but I never bite. What am I?', 'A comb', 'A crocodile', 'A dog', 'You use me on your hair.', 'The thin points of a comb are called teeth.'],
    ['J’ai beaucoup de dents, mais je ne mords jamais. Qui suis-je ?', 'Un peigne', 'Un crocodile', 'Un chien', 'Tu te sers de moi pour tes cheveux.', 'Les pointes fines d’un peigne s’appellent des dents.']),
  big('🔥',
    ['Give me wood and I grow. Give me water and I die. What am I?', 'Fire', 'A tree', 'A fish', 'Never touch me: I burn.', 'Fire feeds on wood, and water puts it out.'],
    ['Donne-moi du bois et je grandis. Donne-moi de l’eau et je meurs. Qui suis-je ?', 'Le feu', 'Un arbre', 'Un poisson', 'Ne me touche jamais : je brûle.', 'Le feu se nourrit de bois, et l’eau l’éteint.']),
  big('🌅',
    ['I am always coming, but when I arrive I have another name. What am I?', 'Tomorrow', 'Yesterday', 'The bus', 'Tonight you will sleep, and then I come.', 'When tomorrow arrives, we call it today.'],
    ['J’arrive toujours, mais quand je suis là, je change de nom. Qui suis-je ?', 'Demain', 'Hier', 'Le bus', 'Cette nuit tu vas dormir, puis j’arrive.', 'Quand demain arrive, on l’appelle aujourd’hui.']),
  big('🤫',
    ['As soon as you say my name, you break me. What am I?', 'Silence', 'A plate', 'A secret', 'The teacher asks for me when the class is too loud.', 'When you say the word “silence”, it is not silent any more.'],
    ['Dès que tu dis mon nom, tu me brises. Qui suis-je ?', 'Le silence', 'Une assiette', 'Un secret', 'On me demande en classe quand il y a trop de bruit.', 'Quand tu dis le mot « silence », il n’y a plus de silence.']),
  big('👣',
    ['You make me when you walk on wet sand, and you leave me behind you. What am I?', 'A footprint', 'A shell', 'A wave', 'I have the shape of your foot.', 'Each step leaves a footprint in the sand.'],
    ['Tu me fais quand tu marches sur le sable mouillé, et tu me laisses derrière toi. Qui suis-je ?', 'Une trace de pas', 'Un coquillage', 'Une vague', 'J’ai la forme de ton pied.', 'Chaque pas laisse une trace dans le sable.']),
  big('🐱',
    ['3 cats catch 3 mice in 3 minutes. How many minutes do 100 cats need to catch 100 mice?', '3', '100', '300', 'How long does one cat need for one mouse?', 'Each cat catches one mouse in 3 minutes. 100 cats at the same time also need 3 minutes.'],
    ['3 chats attrapent 3 souris en 3 minutes. Combien de minutes faut-il à 100 chats pour attraper 100 souris ?', '3', '100', '300', 'Combien de temps faut-il à un chat pour une souris ?', 'Chaque chat attrape une souris en 3 minutes. 100 chats en même temps mettent aussi 3 minutes.']),
  big('🏃',
    ['In a race, you pass the runner who is second. What is your place now?', 'Second', 'First', 'Third', 'Who is still in front of you?', 'You take the place of the second runner. The first one is still in front of you.'],
    ['Dans une course, tu dépasses le deuxième. À quelle place es-tu maintenant ?', 'Deuxième', 'Premier', 'Troisième', 'Qui est encore devant toi ?', 'Tu prends la place du deuxième. Le premier est encore devant toi.']),
  big('🗓️',
    ['How many months of the year have a 28th day?', '12', '1', '11', 'Think of January: does it have a 28th?', 'All 12 months have a 28th day. Most of them have more days after it.'],
    ['Combien de mois de l’année ont un 28e jour ?', '12', '1', '11', 'Pense à janvier : a-t-il un 28 ?', 'Les 12 mois ont un 28e jour. Presque tous ont encore des jours après.']),
  big('🔢',
    ['I am a number. Double me, add 10, and you get 20. Which number am I?', '5', '10', '15', 'Start from 20 and go backwards.', '20 − 10 = 10, and half of 10 is 5.'],
    ['Je suis un nombre. Double-moi, ajoute 10 et tu trouves 20. Quel nombre suis-je ?', '5', '10', '15', 'Pars de 20 et fais le chemin à l’envers.', '20 − 10 = 10, et la moitié de 10 est 5.']),
  big('🐔',
    ['There are 2 hens and 3 goats in the yard. How many legs is that?', '16', '10', '20', 'A hen has 2 legs. And a goat?', '2 hens have 4 legs, 3 goats have 12: 4 + 12 = 16.'],
    ['Dans la cour, il y a 2 poules et 3 chèvres. Combien de pattes cela fait-il ?', '16', '10', '20', 'Une poule a 2 pattes. Et une chèvre ?', '2 poules ont 4 pattes, 3 chèvres en ont 12 : 4 + 12 = 16.']),
  big('🪁',
    ['I fly without wings or engine, and a string holds me. What am I?', 'A kite', 'A plane', 'A butterfly', 'You need wind to play with me.', 'The wind lifts the kite, and the string stops it from flying away.'],
    ['Je vole sans ailes ni moteur, et un fil me retient. Qui suis-je ?', 'Un cerf-volant', 'Un avion', 'Un papillon', 'Il faut du vent pour jouer avec moi.', 'Le vent porte le cerf-volant, et le fil l’empêche de partir.']),
  big('🧽',
    ['I am full of holes, but I can hold water. What am I?', 'A sponge', 'A bucket', 'A stone', 'I help to wash the dishes.', 'Water stays in the small holes of the sponge until you press it.'],
    ['Je suis pleine de trous, mais je retiens l’eau. Qui suis-je ?', 'Une éponge', 'Une bouteille', 'Une pierre', 'J’aide à faire la vaisselle.', 'L’eau reste dans les petits trous de l’éponge jusqu’à ce que tu la presses.']),
  big('🌽',
    ['I wear a green dress, and under it I have rows of yellow teeth. People eat me grilled. What am I?', 'An ear of corn', 'A banana', 'A coconut', 'I am sold hot at the side of the road.', 'The leaves are the dress, and the grains of corn are the teeth.'],
    ['Je porte une robe verte et, dessous, des rangées de dents jaunes. On me mange grillé. Qui suis-je ?', 'Un épi de maïs', 'Un ananas', 'Un avocat', 'On me vend chaud au bord de la route.', 'Les feuilles sont la robe, et les grains de maïs sont les dents.']),
  big('🍍',
    ['I wear a crown, but I am not a king. My skin is rough and I taste sweet. What am I?', 'A pineapple', 'A mango', 'A lion', 'My crown is made of leaves.', 'The leaves on top of the pineapple look like a crown.'],
    ['Je porte une couronne, mais je ne suis pas un roi. Ma peau pique et je suis sucré. Qui suis-je ?', 'Un ananas', 'Un citron', 'Un lion', 'Ma couronne est faite de feuilles.', 'Les feuilles en haut de l’ananas ressemblent à une couronne.']),
  big('👩',
    ['Awa’s mother has three children. The first is called January, the second February. What is the third called?', 'Awa', 'March', 'April', 'Read the first two words again.', 'It is Awa’s mother, so the third child is Awa!'],
    ['La maman d’Awa a trois enfants. Le premier s’appelle Janvier, le deuxième Février. Comment s’appelle le troisième ?', 'Awa', 'Mars', 'Avril', 'Relis le début de la question.', 'C’est la maman d’Awa : le troisième enfant, c’est donc Awa !']),
  big('🪙',
    ['I have two coins, 600 FCFA in all. One of them is not a 500 FCFA coin. Which coins are they?', '500 and 100', '300 and 300', '400 and 200', 'One of them is not 500. And the other one?', 'One is not a 500 coin: it is the 100. The other one is the 500!'],
    ['J’ai deux pièces, 600 FCFA en tout. L’une des deux n’est pas une pièce de 500 FCFA. Quelles sont ces pièces ?', '500 et 100', '300 et 300', '400 et 200', 'L’une n’est pas une pièce de 500. Et l’autre ?', 'L’une n’est pas une pièce de 500 : c’est celle de 100. L’autre est celle de 500 !']),
];

export function riddlesFor(ages: KidsAges): Riddle[] {
  return RIDDLES.filter((riddle) => riddle.ages === ages);
}

/** A riddle as a question of the game, its answers shuffled. */
export function riddleRound(riddle: Riddle, language: KidsLanguage, random: Random): KidsRound {
  const [prompt, answer, wrong1, wrong2, hint, why] = riddle[language];
  const words = [answer, wrong1, wrong2];
  const [found, ...others] = riddle.emoji;
  return {
    prompt,
    // The picture of the answer comes once it is found: before, it would give it away.
    picture: '🤔',
    foundPicture: found,
    pictureCount: 1,
    pictureLabel: '',
    choices: shuffle(words, random),
    choicePictures: others.length ? Object.fromEntries(words.map((word, i) => [word, riddle.emoji[i] ?? ''])) : undefined,
    answer,
    hint,
    why,
  };
}

/** Ten riddles of an age group, never the same one twice. */
export function makeRiddleRounds(ages: KidsAges, language: KidsLanguage, random: Random = Math.random): KidsRound[] {
  return shuffle(riddlesFor(ages), random).slice(0, ROUNDS_PER_GAME).map((riddle) => riddleRound(riddle, language, random));
}

/** The riddle of the day: the same for everyone, by the date on the device; all are used before one comes back. */
export function riddleOfTheDay(ages: KidsAges, date: Date): Riddle {
  const riddles = riddlesFor(ages);
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  // 7 steps at a time, so that neighbors in the list do not follow each other.
  return riddles[(day * 7) % riddles.length];
}
