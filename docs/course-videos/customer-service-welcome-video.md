# Course videos: Customer Service Program (AI voice, no avatar)

Welcome video (about 75 seconds, 7 scenes) and one short introduction per course
(about 30 seconds each), in English and French. Made with **Clipchamp** (free with
Windows): slides or screen clips with an AI text-to-speech voice; no avatar, no
real person's face or voice.

## How to make them in Clipchamp

1. Clipchamp → **Create a new video** → ratio **16:9**.
2. Slides: export the slides below from Canva or PowerPoint as PNG, or use a plain
   Zebron teal background (#0f766e) with the scene's title as text.
3. For each scene: **Record & create → Text to speech** → language **English** (or
   **French** for the French version) → paste the scene's words → choose a voice →
   **Save**. Put the audio under its slide and make the slide as long as the voice.
4. **Captions → Turn on auto captions** (English or French).
5. **Export → 720p**.
6. Upload to **YouTube → Unlisted**. In the description write "Video made with an
   AI voice".
7. Put the link in `scripts/customer-service-program/videos.mjs` (the one place for
   these links: `welcome` and `1` to `7`, under `en` or `fr`), then reseed staging:
   `env -u GOOGLE_APPLICATION_CREDENTIALS GCLOUD_PROJECT=zebron-staging node scripts/seed-customer-service-program.mjs --apply --overwrite`.
   The video then shows at the top of lesson 1 of the course in that language
   (the welcome video and course 1's introduction both go in course 1, lesson 1,
   "Welcome to the Customer Service Program"). An empty link shows nothing.

Links added by hand in the course editor are replaced at the next `--overwrite`
reseed, so keep them in `videos.mjs` as well.

Text-to-speech tips: numbers are written as words where a voice may misread them;
"FCFA" is read letter by letter; "CSAT" and "NPS" are read letter by letter.

---

## Welcome video: English version (about 75 seconds)

| Scene | On screen (slide or clip) | The voice says |
| --- | --- | --- |
| 1 | Zebron logo, title "Customer Service Program" | Welcome to the Zebron Customer Service program. In the next few weeks, you will learn to serve customers well, from the first greeting to leading a service team. |
| 2 | Photos or icons: a bank queue, a phone with mobile money, a market stall, a hotel reception | Whether you work at a bank counter in Douala, a telecom agency in Bamenda, a shop, a hotel or a public office, customers want the same things: to be listened to, treated fairly and helped. |
| 3 | List of the 7 courses | The program has seven short courses: foundations, communication on every channel, complaints and difficult customers, service in each sector, mobile money and digital support, measuring service, and finally recovery, loyalty and leading a team. |
| 4 | Example scenario card | Each lesson ends with real situations from Cameroon: queues, power cuts, network outages, cash and mobile money. You read the situation, find the goal and the limits, and choose the best answer. |
| 5 | A glossary table, English and French columns | Every course has a glossary of the trade's words in English and French, like escalation, first-contact resolution or churn. Vocabulary questions show a situation and ask you to name and explain the concept at work. |
| 6 | "Lire en français / Read in English" button, then the certificate | You can take every course in English or in French. Finish the seven courses, pass the certification exam, and you earn the Zebron Customer Service certificate. |
| 7 | "Start course 1" | Ready? Let's start with course one: Customer Service Foundations. |

## Vidéo de bienvenue : version française (environ 75 secondes)

| Scène | À l'écran | La voix dit |
| --- | --- | --- |
| 1 | Logo Zebron, titre « Programme Service client » | Bienvenue dans le programme Zebron Service client. Dans les prochaines semaines, vous allez apprendre à bien servir les clients, du premier accueil jusqu'à la direction d'une équipe de service. |
| 2 | Photos ou icônes : file d'attente à la banque, téléphone avec mobile money, étal au marché, réception d'hôtel | Que vous travailliez au guichet d'une banque à Douala, dans une agence télécom à Bamenda, dans une boutique, un hôtel ou un service public, les clients veulent les mêmes choses : être écoutés, traités équitablement et aidés. |
| 3 | Liste des 7 cours | Le programme compte sept cours courts : les bases, la communication sur tous les canaux, les réclamations et les clients difficiles, le service dans chaque secteur, le mobile money et l'assistance numérique, la mesure du service, et enfin la reconquête, la fidélisation et la direction d'une équipe. |
| 4 | Exemple de carte de mise en situation | Chaque leçon se termine par des situations réelles du Cameroun : files d'attente, coupures de courant, pannes de réseau, espèces et mobile money. Vous lisez la situation, vous trouvez l'objectif et les contraintes, et vous choisissez la meilleure réponse. |
| 5 | Un tableau de glossaire, colonnes français et anglais | Chaque cours a un glossaire des mots du métier en français et en anglais, comme l'escalade, la résolution au premier contact ou l'attrition. Les questions de vocabulaire montrent une situation et vous demandent de nommer et d'expliquer le concept en jeu. |
| 6 | Bouton « Lire en français / Read in English », puis le certificat | Vous pouvez suivre chaque cours en français ou en anglais. Terminez les sept cours, réussissez l'examen de certification, et vous obtenez le certificat Zebron Service client. |
| 7 | « Commencer le cours 1 » | Prêt ? Commençons par le cours un : les bases du service client. |

---

## Course introductions (about 30 seconds each)

One slide per course (the course title and three key words) is enough. Each script
is about 70 words.

### Course 1: Customer Service Foundations / Les bases du service client

**English.** Course one gives you the foundations. You will learn what customer service is, who your customers are, inside and outside the company, and how the customer journey works, with its moments of truth. You will see how to serve well in Cameroonian conditions: queues, power cuts, network outages, cash and mobile money, and customers who speak French, English or Pidgin. And you will learn the method for scenario and vocabulary questions.

**Français.** Le cours un vous donne les bases. Vous allez apprendre ce qu'est le service client, qui sont vos clients, dans l'entreprise et à l'extérieur, et comment fonctionne le parcours client, avec ses moments de vérité. Vous verrez comment bien servir dans les conditions camerounaises : files d'attente, coupures de courant, pannes de réseau, espèces et mobile money, et des clients qui parlent français, anglais ou pidgin. Et vous apprendrez la méthode des questions de mise en situation et de vocabulaire.

### Course 2: Communication and Active Listening / Communication et écoute active

**English.** Most service problems start as communication problems. In course two, you will learn active listening, open and closed questions, paraphrasing and clear words without jargon. Then you will use them on every channel: at the counter, on the phone with hold, transfer and call-back, on WhatsApp, by email, and on social media, where everyone can read your answer.

**Français.** La plupart des problèmes de service commencent par un problème de communication. Dans le cours deux, vous allez apprendre l'écoute active, les questions ouvertes et fermées, la reformulation et des mots clairs, sans jargon. Puis vous les utiliserez sur chaque canal : au guichet, au téléphone avec la mise en attente, le transfert et le rappel, sur WhatsApp, par e-mail, et sur les réseaux sociaux, où tout le monde peut lire votre réponse.

### Course 3: Complaints and Difficult Customers / Réclamations et clients difficiles

**English.** A complaint is a customer giving you a second chance. In course three, you will learn a clear method: listen, apologise, solve, thank, and record. You will learn to calm an angry customer, to set limits with abusive behaviour while staying safe, to escalate the right cases with all the information, and to find the root cause so the same complaint does not come back.

**Français.** Une réclamation, c'est un client qui vous donne une seconde chance. Dans le cours trois, vous allez apprendre une méthode claire : écouter, s'excuser, résoudre, remercier et enregistrer. Vous apprendrez à calmer un client en colère, à poser des limites face à un comportement abusif en restant en sécurité, à faire remonter les bons dossiers avec toutes les informations, et à trouver la cause racine pour que la même réclamation ne revienne pas.

### Course 4: Service by Sector / Le service par secteur

**English.** Good service follows the same rules everywhere, but each sector has its own customers and risks. In course four, you will visit banks and microfinance, telecom agencies, shops and markets, hotels and restaurants, public offices and hospitals. You will learn identity checks and confidentiality, SIM swaps and data bundles, honest upselling, welcoming guests, and serving citizens and patients fairly.

**Français.** Le bon service suit les mêmes règles partout, mais chaque secteur a ses clients et ses risques. Dans le cours quatre, vous allez découvrir les banques et la microfinance, les agences télécoms, les boutiques et les marchés, les hôtels et les restaurants, les services publics et les hôpitaux. Vous apprendrez la vérification d'identité et la confidentialité, le changement de SIM et les forfaits Internet, la vente additionnelle honnête, l'accueil des clients d'hôtel, et le service équitable aux usagers et aux patients.

### Course 5: Mobile Money and Digital Support / Mobile money et assistance numérique

**English.** Mobile money is part of daily life, and so are its problems. In course five, you will learn to serve mobile money customers: deposits, withdrawals, float, failed transfers and reversals. You will learn to recognise fraud and protect customers with simple golden rules. And you will use digital support tools: tickets, a knowledge base, chatbots and self-service, while protecting personal data.

**Français.** Le mobile money fait partie de la vie quotidienne, et ses problèmes aussi. Dans le cours cinq, vous allez apprendre à servir les clients du mobile money : dépôts, retraits, float, transferts échoués et annulations. Vous apprendrez à reconnaître la fraude et à protéger les clients avec des règles d'or simples. Et vous utiliserez les outils de l'assistance numérique : tickets, base de connaissances, chatbots et libre-service, en protégeant les données personnelles.

### Course 6: Measuring Service / Mesurer le service

**English.** What is not measured is not improved. In course six, you will learn the measures service teams use everywhere: customer satisfaction, the Net Promoter Score, customer effort, first-contact resolution, handle time, response times, backlog and abandonment rate. You will calculate them, write service level agreements, build a simple dashboard, and avoid the traps of chasing a number instead of the customer.

**Français.** Ce qui n'est pas mesuré ne s'améliore pas. Dans le cours six, vous allez apprendre les mesures utilisées partout par les équipes de service : la satisfaction client, le Net Promoter Score, l'effort client, la résolution au premier contact, la durée de traitement, les délais de réponse, le stock en attente et le taux d'abandon. Vous les calculerez, vous rédigerez des accords de niveau de service, vous construirez un tableau de bord simple, et vous éviterez le piège de courir après un chiffre au lieu du client.

### Course 7: Recovery, Loyalty and Leadership / Reconquête, fidélisation et direction

**English.** Every business fails sometimes; customers remember how you put it right. In this last course, you will learn service recovery, how to reduce churn and keep loyal customers, and how to win back those you lost. Then you will learn to lead a service team: hiring, training, coaching, planning staff for peaks, giving agents the power to act, and protecting their wellbeing. After this course, take the certification exam.

**Français.** Toute entreprise échoue parfois ; les clients se souviennent de la façon dont vous avez réparé. Dans ce dernier cours, vous allez apprendre le rattrapage de service, comment réduire l'attrition et garder les clients fidèles, et comment regagner ceux que vous avez perdus. Puis vous apprendrez à diriger une équipe de service : recruter, former, accompagner, prévoir le personnel pour les pointes, donner aux agents le pouvoir d'agir, et protéger leur bien-être. Après ce cours, passez l'examen de certification.
