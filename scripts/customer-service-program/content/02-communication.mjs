import { kit } from "../kit.mjs";

export default function build(language) {
  const { t, text, tip, check, mc, ms, ord, tf, scenarioCheck, scn, vocab, vocabCheck, glossary, exercise, videos } = kit(language);
  return {
    order: 2,
    id: "customer-service-communication",
    title: t("Communication and Active Listening Across Channels", "Communication et écoute active sur tous les canaux"),
    summary: t(
      "Course 2 of 7 in the Zebron Customer Service Program. Active listening, good questions and clear language, in person, on the phone, on WhatsApp, by email and on social media.",
      "Cours 2 sur 7 du programme Zebron Service client. L'écoute active, les bonnes questions et un langage clair, en face à face, au téléphone, sur WhatsApp, par e-mail et sur les réseaux sociaux.",
    ),
    description: t(
      "Most service problems start as communication problems: the agent did not listen, asked the wrong question or answered in words the customer did not understand. This course teaches active listening, open and closed questions, paraphrasing and clear language, then how to use them on each channel your customers use in Cameroon: face to face, on the phone (hold, transfer, call-back), on WhatsApp (voice notes, response time), by email and on social media, where a reply is public.\n\nIt ends with a glossary in English and French and vocabulary scenarios. The businesses and people in the examples are fictional.",
      "La plupart des problèmes de service commencent par un problème de communication : l'agent n'a pas écouté, a posé la mauvaise question ou a répondu avec des mots que le client ne comprenait pas. Ce cours enseigne l'écoute active, les questions ouvertes et fermées, la reformulation et un langage clair, puis leur usage sur chaque canal utilisé par vos clients au Cameroun : en face à face, au téléphone (mise en attente, transfert, rappel), sur WhatsApp (notes vocales, délai de réponse), par e-mail et sur les réseaux sociaux, où la réponse est publique.\n\nIl se termine par un glossaire en français et en anglais et par du vocabulaire en situation. Les entreprises et les personnes des exemples sont fictives.",
    ),
    level: "beginner",
    cover: "teal",
    outcomes: t(
      [
        "Listen actively and show the customer they have been understood",
        "Use open and closed questions and paraphrasing to find the real problem",
        "Speak and write in clear, polite language without jargon",
        "Handle phone calls well: greeting, hold, transfer and call-back",
        "Answer on WhatsApp, by email and on social media with the right tone and speed",
      ],
      [
        "Écouter activement et montrer au client qu'il a été compris",
        "Utiliser les questions ouvertes et fermées et la reformulation pour trouver le vrai problème",
        "Parler et écrire dans un langage clair et poli, sans jargon",
        "Bien gérer les appels : accueil, mise en attente, transfert et rappel",
        "Répondre sur WhatsApp, par e-mail et sur les réseaux sociaux avec le bon ton et la bonne rapidité",
      ],
    ),
    skills: t(
      ["Active listening", "Questioning", "Phone etiquette", "Written communication", "Social media service"],
      ["Écoute active", "Questionnement", "Savoir-vivre au téléphone", "Communication écrite", "Service sur les réseaux sociaux"],
    ),
    quiz: {
      name: t("Customer Service 2: Communication and Listening", "Service client 2 : communication et écoute"),
      slug: "customer-service-communication",
      description: t("Active listening, questions, clear language, phone, WhatsApp, email and social media.", "Écoute active, questions, langage clair, téléphone, WhatsApp, e-mail et réseaux sociaux."),
      tags: t(["customer service", "communication", "listening", "WhatsApp"], ["service client", "communication", "écoute", "WhatsApp"]),
    },
    topics: [
      { key: "listening", name: t("Listening and questions", "Écoute et questions"), description: t("Active listening, open and closed questions, paraphrasing, clear language.", "Écoute active, questions ouvertes et fermées, reformulation, langage clair.") },
      { key: "voice", name: t("In person and on the phone", "En face à face et au téléphone"), description: t("Body language, tone, phone greeting, hold, transfer and call-back.", "Langage du corps, ton, accueil téléphonique, mise en attente, transfert et rappel.") },
      { key: "digital", name: t("WhatsApp, email and social media", "WhatsApp, e-mail et réseaux sociaux"), description: t("Written tone, response time, voice notes, public and private replies.", "Ton écrit, délai de réponse, notes vocales, réponses publiques et privées.") },
    ],
    modules: [
      {
        id: "listening",
        title: t("Listening and Asking", "Écouter et questionner"),
        lessons: [
          {
            id: "active-listening",
            title: t("Active Listening", "L'écoute active"),
            minutes: 8,
            blocks: [
              ...videos(2),
              text(t(`
                ## Hearing is not listening

                **Active listening** (*écoute active*) means giving the customer your full attention, understanding the message and the feeling behind it, and showing that you have understood. It has four parts:

                1. **Attention:** stop what you are doing, look at the customer (or stop typing on the phone), do not interrupt.
                2. **Signals:** nod, say "I see", "mm-hmm", "okay"; on WhatsApp, acknowledge the message quickly ("Received, I am checking").
                3. **Paraphrasing** (*reformulation*): say back what you understood in your own words. "So you paid 15,000 FCFA by Orange Money yesterday at 4 pm, and the electricity token did not arrive, is that right?"
                4. **Confirming feeling and need:** "You need the token today because the meter is empty."

                Paraphrasing does two jobs: it proves you listened, and it catches mistakes before you act on them.

                ## Barriers to listening

                - Preparing your answer while the customer is still talking.
                - Noise: a radio in the shop, a crowded hall, a bad phone line.
                - Assumptions: "I know this problem" after three words.
                - Distractions: your phone, colleagues, the queue.
                - Language: the customer is more comfortable in another language (see course 1).
              `, `
                ## Entendre n'est pas écouter

                L'**écoute active** (*active listening*) consiste à accorder au client toute votre attention, à comprendre le message et le sentiment qui l'accompagne, et à montrer que vous avez compris. Elle a quatre parties :

                1. **L'attention :** arrêtez ce que vous faites, regardez le client (ou arrêtez de taper pendant l'appel), ne l'interrompez pas.
                2. **Les signaux :** hochez la tête, dites « je vois », « hum hum », « d'accord » ; sur WhatsApp, accusez réception vite (« Bien reçu, je vérifie »).
                3. **La reformulation** (*paraphrasing*) : redites avec vos mots ce que vous avez compris. « Donc vous avez payé 15 000 FCFA par Orange Money hier à 16 heures, et le code de recharge électricité n'est pas arrivé, c'est bien cela ? »
                4. **Confirmer le sentiment et le besoin :** « Il vous faut le code aujourd'hui parce que le compteur est vide. »

                La reformulation sert deux fois : elle prouve que vous avez écouté, et elle repère les erreurs avant d'agir.

                ## Les obstacles à l'écoute

                - Préparer sa réponse pendant que le client parle encore.
                - Le bruit : une radio dans la boutique, un hall bondé, une mauvaise ligne.
                - Les suppositions : « je connais ce problème » au bout de trois mots.
                - Les distractions : votre téléphone, les collègues, la file.
                - La langue : le client est plus à l'aise dans une autre langue (voir le cours 1).
              `)),
              tip(t("Before you answer, paraphrase once. If the customer says \"yes, exactly\", you are ready to help.", "Avant de répondre, reformulez une fois. Si le client dit « oui, exactement », vous êtes prêt à aider.")),
              check(
                t("What is paraphrasing?", "Qu'est-ce que la reformulation ?"),
                t(["Repeating the customer's words exactly", "Saying back in your own words what you understood, to check it", "Changing the subject", "Reading the policy aloud"], ["Répéter exactement les mots du client", "Redire avec vos mots ce que vous avez compris, pour le vérifier", "Changer de sujet", "Lire la règle à voix haute"]),
                1,
                t("Paraphrasing checks understanding and shows you listened.", "La reformulation vérifie la compréhension et montre que vous avez écouté."),
              ),
              scenarioCheck(
                t("A customer at an Eneo-approved payment point starts explaining a problem with his prepaid meter. After a few words, the agent says \"I know, the system is down\" and turns to the next person. In fact his token was sent to the wrong meter number.", "Un client d'un point de paiement agréé commence à expliquer un problème de compteur prépayé. Au bout de quelques mots, l'agent dit « je sais, le système est en panne » et passe au suivant. En réalité, son code a été envoyé sur un mauvais numéro de compteur."),
                t("What went wrong?", "Qu'est-ce qui n'a pas marché ?"),
                t(["Nothing: the agent was fast", "The agent assumed instead of listening and paraphrasing, so the real problem was missed", "The customer spoke too slowly", "The agent should have sent him to head office"], ["Rien : l'agent a été rapide", "L'agent a supposé au lieu d'écouter et de reformuler, et le vrai problème lui a échappé", "Le client parlait trop lentement", "L'agent aurait dû l'envoyer au siège"]),
                1,
                t("Assumptions are a barrier to listening; paraphrasing would have revealed the wrong meter number.", "Les suppositions font obstacle à l'écoute ; une reformulation aurait révélé le mauvais numéro de compteur."),
              ),
            ],
          },
          {
            id: "questions-clear-language",
            title: t("Good Questions and Clear Language", "Les bonnes questions et un langage clair"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Open and closed questions

                - An **open question** (*question ouverte*) invites the customer to explain: "What happened when you tried to withdraw?" "How can I help you today?" Use it at the start, to understand.
                - A **closed question** (*question fermée*) gets a short answer, often yes or no or a fact: "Did you receive a confirmation SMS?" "What is the transaction reference?" Use it to check details and to close.

                A good conversation goes **open, then closed**: understand the story, then check the facts.

                ## Clear language

                - Short sentences, one idea at a time.
                - **No jargon:** say "your account is temporarily blocked for your safety" rather than "KYC flag on your wallet".
                - Numbers said clearly and confirmed: "fifteen thousand, one-five-zero-zero-zero, FCFA".
                - Positive wording: "You can collect it from Thursday" rather than "We can't give it before Thursday".
                - Check understanding: "Does that make sense?" or "Can you tell me what you will do next, so I am sure I explained well?"

                ## Formal and informal register

                In a bank hall or a ministry, customers expect *Monsieur*, *Madame*, *Sir*, *Madam* and *vous*. In a neighbourhood shop, a warmer register is normal, but respect stays the same. Start formal; follow the customer's lead.
              `, `
                ## Questions ouvertes et fermées

                - Une **question ouverte** (*open question*) invite le client à expliquer : « Que s'est-il passé quand vous avez voulu retirer ? » « Comment puis-je vous aider aujourd'hui ? » Utilisez-la au début, pour comprendre.
                - Une **question fermée** (*closed question*) appelle une réponse courte, souvent oui ou non ou un fait : « Avez-vous reçu un SMS de confirmation ? » « Quelle est la référence de l'opération ? » Utilisez-la pour vérifier les détails et pour conclure.

                Une bonne conversation va **de l'ouvert au fermé** : comprendre l'histoire, puis vérifier les faits.

                ## Un langage clair

                - Des phrases courtes, une idée à la fois.
                - **Pas de jargon :** dites « votre compte est bloqué temporairement pour votre sécurité » plutôt que « flag KYC sur votre wallet ».
                - Des chiffres dits clairement et confirmés : « quinze mille, un-cinq-zéro-zéro-zéro, FCFA ».
                - Des formulations positives : « Vous pouvez le retirer à partir de jeudi » plutôt que « On ne peut pas vous le donner avant jeudi ».
                - Vérifiez la compréhension : « Est-ce que c'est clair ? » ou « Pouvez-vous me dire ce que vous allez faire, pour être sûr que j'ai bien expliqué ? »

                ## Registre formel et familier

                Dans un hall de banque ou un ministère, les clients attendent *Monsieur*, *Madame* et le vouvoiement. Dans une boutique de quartier, un registre plus chaleureux est normal, mais le respect reste le même. Commencez formel ; suivez le client.
              `)),
              tip(t("Write your three most common jargon words and a plain replacement for each.", "Notez vos trois mots de jargon les plus fréquents et une formulation simple pour chacun.")),
              check(
                t("Which is an open question?", "Laquelle est une question ouverte ?"),
                t(["\"Did you get the SMS?\"", "\"What happened when you tried to pay?\"", "\"Is your number 6 77 ...?\"", "\"Was it yesterday?\""], ["« Avez-vous reçu le SMS ? »", "« Que s'est-il passé quand vous avez voulu payer ? »", "« Votre numéro est-il le 6 77 ... ? »", "« C'était hier ? »"]),
                1,
                t("Open questions invite an explanation; the others get yes, no or a fact.", "Les questions ouvertes invitent à expliquer ; les autres appellent oui, non ou un fait."),
              ),
              vocabCheck(
                t("An agent says: \"Your wallet has a KYC flag, so the P2P cash-out is restricted.\" The customer, a market trader, looks lost.", "Un agent dit : « Votre wallet a un flag KYC, donc le cash-out P2P est restreint. » La cliente, une commerçante, semble perdue."),
                t("Which communication problem is this, and what does it mean?", "Quel problème de communication est-ce, et que signifie-t-il ?"),
                t(["Jargon: technical words the customer does not know", "Paraphrasing: saying back what the customer said", "Active listening: full attention to the customer", "An open question: inviting an explanation"], ["Le jargon : des mots techniques que le client ne connaît pas", "La reformulation : redire ce que le client a dit", "L'écoute active : une attention totale au client", "Une question ouverte : inviter à expliquer"]),
                0,
                t("Jargon blocks understanding; the plain version is \"your account is temporarily limited until we check your ID\". The other options are good practices, not the problem here.", "Le jargon bloque la compréhension ; la version simple est « votre compte est limité le temps de vérifier votre pièce d'identité ». Les autres options sont de bonnes pratiques, pas le problème ici."),
              ),
            ],
          },
        ],
      },
      {
        id: "in-person-phone",
        title: t("Face to Face and on the Phone", "En face à face et au téléphone"),
        lessons: [
          {
            id: "face-to-face",
            title: t("At the Counter: Body Language and Tone", "Au guichet : langage du corps et ton"),
            minutes: 7,
            blocks: [
              text(t(`
                ## The first ten seconds

                Customers decide quickly whether they are welcome. **Non-verbal communication** (*communication non verbale*) says more than words: eye contact, a greeting, an open posture, putting the phone down, a calm voice.

                - **Greet** every customer, even when busy: "Good morning, I will be with you in two minutes."
                - **Face** the customer; do not talk while looking at a colleague or a screen.
                - **Tone of voice** (*ton de la voix*): the same words can sound helpful or rude. Speak slowly enough, never shout across a hall.
                - **Respect personal space and privacy:** do not say account balances or medical details loudly in front of others.

                ## Ending well

                Summarise what was done and what happens next, check the customer has everything (receipt, reference, documents), and thank them. The last impression is remembered as strongly as the first.
              `, `
                ## Les dix premières secondes

                Les clients décident vite s'ils sont bienvenus. La **communication non verbale** (*non-verbal communication*) en dit plus que les mots : le regard, le salut, une posture ouverte, le téléphone posé, une voix calme.

                - **Saluez** chaque client, même en plein rush : « Bonjour, je suis à vous dans deux minutes. »
                - **Faites face** au client ; ne parlez pas en regardant un collègue ou un écran.
                - **Le ton de la voix** (*tone of voice*) : les mêmes mots peuvent sembler aimables ou impolis. Parlez assez lentement, ne criez jamais à travers le hall.
                - **Respectez l'espace et la confidentialité :** ne dites pas à voix haute un solde ou un détail médical devant d'autres personnes.

                ## Bien terminer

                Résumez ce qui a été fait et la suite, vérifiez que le client a tout (reçu, référence, documents) et remerciez-le. La dernière impression reste autant que la première.
              `)),
              tip(t("Greet the next customer in the queue with your eyes and a word, even before you can serve them.", "Saluez du regard et d'un mot le client suivant dans la file, même avant de pouvoir le servir.")),
              check(
                t("Why should an agent avoid saying a customer's balance aloud at the counter?", "Pourquoi un agent doit-il éviter de dire à voix haute le solde d'un client au guichet ?"),
                t(["It takes too long", "It breaks the customer's privacy in front of others", "Balances are secret even from the customer", "The law forbids numbers"], ["Cela prend trop de temps", "Cela viole la confidentialité du client devant les autres", "Le solde est secret même pour le client", "La loi interdit les chiffres"]),
                1,
                t("Personal and financial details must stay private.", "Les informations personnelles et financières doivent rester confidentielles."),
              ),
              scenarioCheck(
                t("At a busy hospital reception in Yaoundé, a receptionist keeps typing and answers patients without looking up. Several complain that she is rude, although her words are polite.", "À l'accueil bondé d'un hôpital de Yaoundé, une réceptionniste continue de taper et répond aux patients sans lever les yeux. Plusieurs se plaignent de son impolitesse, alors que ses mots sont polis."),
                t("What is the best advice for her?", "Quel est le meilleur conseil pour elle ?"),
                t(["Use more polite words", "Stop typing, look at each patient, greet them, then continue", "Put up a sign asking patients to be patient", "Speak louder"], ["Utiliser des mots plus polis", "Arrêter de taper, regarder chaque patient, le saluer, puis continuer", "Afficher un panneau demandant de la patience", "Parler plus fort"]),
                1,
                t("Her non-verbal message (no eye contact) contradicts her polite words; attention fixes it.", "Son message non verbal (aucun regard) contredit ses mots polis ; l'attention règle le problème."),
              ),
            ],
          },
          {
            id: "phone-calls",
            title: t("Phone Calls: Greeting, Hold, Transfer and Call-back", "Au téléphone : accueil, attente, transfert et rappel"),
            minutes: 8,
            blocks: [
              text(t(`
                ## The phone greeting

                Answer quickly with **company, your name, an offer of help**: "Good afternoon, Kribi Beach Hotel, this is Estelle, how can I help you?" Smile while you speak: it can be heard.

                ## Hold

                Putting a customer **on hold** (*mise en attente*): ask first ("May I put you on hold for two minutes while I check?"), wait for the answer, come back when you said, and thank them for waiting. Long silent holds feel like being forgotten.

                ## Transfer

                - A **cold transfer** (*transfert à froid*) sends the call to another person without explanation: the customer has to start again.
                - A **warm transfer** (*transfert accompagné*, or *à chaud*) introduces the customer and the problem to the colleague before connecting them: "I have Mr Nkeng on the line; his card was swallowed at the Akwa ATM this morning."

                Prefer warm transfers. Never transfer a customer just to get rid of them.

                ## Call-back

                When the line is bad, the network is unstable or the answer needs time, offer a **call-back** (*rappel*): agree the number and the time, write it down, and call at that time even if you have no final answer yet. In Cameroon, offering to call back also saves the customer's airtime.
              `, `
                ## L'accueil téléphonique

                Décrochez vite avec **l'entreprise, votre nom, une offre d'aide** : « Bon après-midi, Kribi Beach Hotel, Estelle à l'appareil, comment puis-je vous aider ? » Souriez en parlant : cela s'entend.

                ## La mise en attente

                Mettre un client **en attente** (*hold*) : demandez d'abord (« Puis-je vous mettre en attente deux minutes, le temps de vérifier ? »), attendez la réponse, revenez à l'heure dite et remerciez-le d'avoir patienté. Une longue attente silencieuse donne l'impression d'être oublié.

                ## Le transfert

                - Un **transfert à froid** (*cold transfer*) passe l'appel à une autre personne sans explication : le client doit tout recommencer.
                - Un **transfert accompagné** ou **à chaud** (*warm transfer*) présente le client et le problème au collègue avant de les mettre en relation : « J'ai M. Nkeng en ligne ; sa carte a été avalée ce matin au distributeur d'Akwa. »

                Préférez les transferts accompagnés. Ne transférez jamais un client juste pour vous en débarrasser.

                ## Le rappel

                Quand la ligne est mauvaise, le réseau instable ou la réponse demande du temps, proposez un **rappel** (*call-back*) : convenez du numéro et de l'heure, notez-les, et appelez à l'heure dite même sans réponse définitive. Au Cameroun, proposer de rappeler économise aussi le crédit du client.
              `)),
              tip(t("Before any transfer, ask yourself: will the customer have to repeat everything? If yes, make it a warm transfer.", "Avant tout transfert, demandez-vous : le client devra-t-il tout répéter ? Si oui, faites un transfert accompagné.")),
              check(
                t("What should you do before putting a caller on hold?", "Que faut-il faire avant de mettre un appelant en attente ?"),
                t(["Nothing: just press hold", "Ask permission and say how long it will take", "Hang up and call back later", "Transfer the call"], ["Rien : appuyer sur attente", "Demander la permission et dire combien de temps cela prendra", "Raccrocher et rappeler plus tard", "Transférer l'appel"]),
                1,
                t("Asking and giving a time respects the caller.", "Demander et donner un délai respecte l'appelant."),
              ),
              vocabCheck(
                t("A bank agent says to a colleague: \"I have Mrs Fon on the line; her salary transfer from the ministry has not arrived. She has already given me her account number.\" Then he connects the call.", "Un conseiller bancaire dit à un collègue : « J'ai Mme Fon en ligne ; son virement de salaire du ministère n'est pas arrivé. Elle m'a déjà donné son numéro de compte. » Puis il passe l'appel."),
                t("What kind of transfer is this, and what does it mean?", "De quel type de transfert s'agit-il, et que signifie-t-il ?"),
                t(["A cold transfer: passing the call without explanation", "A warm transfer: introducing the customer and the problem before connecting them", "An escalation: sending the case to a manager because it is serious", "A call-back: calling the customer later"], ["Un transfert à froid : passer l'appel sans explication", "Un transfert accompagné : présenter le client et le problème avant de les mettre en relation", "Une escalade : envoyer le dossier à un responsable parce qu'il est grave", "Un rappel : rappeler le client plus tard"]),
                1,
                t("Briefing the colleague first is a warm transfer, so the customer does not repeat herself. A cold transfer has no briefing; an escalation moves the case up a level.", "Informer d'abord le collègue, c'est un transfert accompagné : la cliente n'a pas à se répéter. Un transfert à froid n'a pas de présentation ; une escalade fait monter le dossier d'un niveau."),
              ),
            ],
          },
        ],
      },
      {
        id: "written-digital",
        title: t("WhatsApp, Email and Social Media", "WhatsApp, e-mail et réseaux sociaux"),
        lessons: [
          {
            id: "whatsapp-email",
            title: t("WhatsApp and Email", "WhatsApp et e-mail"),
            minutes: 8,
            blocks: [
              text(t(`
                ## WhatsApp

                For many Cameroonian businesses, WhatsApp is the main service channel. Good practice:

                - **Acknowledge fast** (within minutes in business hours), even if the full answer takes longer: "Good morning, received; I am checking your order and will reply by 11 am."
                - Publish your **opening hours** and use an away message outside them.
                - **Voice notes** suit customers who prefer speaking (or reading is hard for them); keep them short and clear, and confirm key facts (amounts, dates, references) in writing.
                - Never ask for a **PIN, password or secret code** on WhatsApp. Ask customers to send ID documents only through the official, secure channel your company uses.
                - Use **canned responses** (*réponses types*) for common questions, but adapt them to the person: a copied answer that ignores the question annoys.

                ## Email

                - A clear **subject** ("Your refund of 25,000 FCFA – reference R-1042").
                - Greeting, short paragraphs, the answer first, then the details and the next step.
                - A polite closing with your name, role and contact.
                - Read it again before sending: names, amounts, attachments, tone. Writing in capital letters reads as shouting.
              `, `
                ## WhatsApp

                Pour beaucoup d'entreprises camerounaises, WhatsApp est le premier canal de service. Bonnes pratiques :

                - **Accusez réception vite** (en quelques minutes pendant les heures d'ouverture), même si la réponse complète prend plus de temps : « Bonjour, bien reçu ; je vérifie votre commande et je vous réponds avant 11 heures. »
                - Affichez vos **heures d'ouverture** et utilisez un message d'absence en dehors.
                - Les **notes vocales** conviennent aux clients qui préfèrent parler (ou pour qui lire est difficile) ; gardez-les courtes et claires, et confirmez par écrit les faits importants (montants, dates, références).
                - Ne demandez jamais de **code PIN, mot de passe ou code secret** sur WhatsApp. Demandez les pièces d'identité seulement par le canal officiel et sécurisé de votre entreprise.
                - Utilisez des **réponses types** (*canned responses*) pour les questions fréquentes, mais adaptez-les à la personne : une réponse copiée qui ignore la question agace.

                ## L'e-mail

                - Un **objet** clair (« Votre remboursement de 25 000 FCFA – référence R-1042 »).
                - Une salutation, des paragraphes courts, la réponse d'abord, puis les détails et la suite.
                - Une formule de politesse avec votre nom, votre fonction et votre contact.
                - Relisez avant d'envoyer : noms, montants, pièces jointes, ton. Écrire en majuscules se lit comme un cri.
              `)),
              tip(t("Keep a list of your ten most common WhatsApp questions with a short, friendly answer for each.", "Gardez une liste de vos dix questions WhatsApp les plus fréquentes avec une réponse courte et aimable pour chacune.")),
              check(
                t("What should you never ask a customer for on WhatsApp?", "Que ne faut-il jamais demander à un client sur WhatsApp ?"),
                t(["Their order number", "Their PIN or secret code", "The time they prefer for a call", "A photo of the damaged product"], ["Son numéro de commande", "Son code PIN ou son code secret", "L'heure qui lui convient pour un appel", "Une photo du produit abîmé"]),
                1,
                t("No genuine service ever needs the customer's PIN; asking for it teaches customers to fall for fraud.", "Aucun vrai service n'a besoin du code PIN du client ; le demander apprend aux clients à tomber dans la fraude."),
              ),
              scenarioCheck(
                t("A bakery in Deido receives 60 WhatsApp orders on Saturday morning. Customers complain that nobody answers for hours, and some go elsewhere.", "Une boulangerie de Deido reçoit 60 commandes WhatsApp le samedi matin. Les clients se plaignent que personne ne répond pendant des heures, et certains vont ailleurs."),
                t("What is the best first improvement?", "Quelle est la meilleure première amélioration ?"),
                t(["Close WhatsApp on Saturdays", "Send a quick acknowledgement with the expected time, use short canned answers for prices and opening hours, and give one person the WhatsApp job on Saturday mornings", "Reply only to customers who call", "Ask customers to send fewer messages"], ["Fermer WhatsApp le samedi", "Envoyer un accusé de réception rapide avec le délai prévu, utiliser des réponses types courtes pour les prix et les horaires, et confier WhatsApp à une personne le samedi matin", "Répondre seulement aux clients qui appellent", "Demander aux clients d'envoyer moins de messages"]),
                1,
                t("Acknowledging fast, reusing good answers and staffing the peak fixes the cause without losing the channel.", "Accuser réception vite, réutiliser de bonnes réponses et prévoir quelqu'un au moment fort règle la cause sans perdre le canal."),
              ),
            ],
          },
          {
            id: "social-media",
            title: t("Social Media: Public Replies and Private Messages", "Réseaux sociaux : réponses publiques et messages privés"),
            minutes: 7,
            blocks: [
              text(t(`
                ## Everyone is watching

                A complaint on Facebook, TikTok, X or Instagram is read by many people. How you answer matters as much as the answer itself.

                1. **Reply publicly, quickly and politely**: acknowledge, apologise for the experience, and offer to help.
                2. **Move personal details to a private message** (*message privé*): "We are sorry about this. Please send us your number in private message so we can check your account." Never ask for or show account details, phone numbers or ID in public.
                3. **Solve it privately**, then, if the customer agrees, close the loop publicly: "Thank you for your patience; glad it is solved."
                4. **Never argue, insult or delete fair criticism.** You may hide or report abusive posts, threats and spam according to the platform's rules and your company policy.

                ## Omnichannel

                Customers move between channels: they see a post, ask on WhatsApp, call, then visit. **Omnichannel** service (*service omnicanal*) means the customer does not start again on each channel: the history follows them (a ticket, a note in the system), and the answer is the same everywhere.
              `, `
                ## Tout le monde regarde

                Une réclamation sur Facebook, TikTok, X ou Instagram est lue par beaucoup de monde. La façon de répondre compte autant que la réponse elle-même.

                1. **Répondez en public, vite et poliment** : accusez réception, excusez-vous pour l'expérience vécue et proposez votre aide.
                2. **Passez les données personnelles en message privé** (*private message*) : « Nous sommes désolés. Envoyez-nous votre numéro en message privé pour que nous vérifiions votre compte. » Ne demandez ni n'affichez jamais en public des données de compte, des numéros ou une pièce d'identité.
                3. **Réglez le problème en privé**, puis, si le client est d'accord, bouclez en public : « Merci pour votre patience ; ravis que ce soit réglé. »
                4. **Ne vous disputez jamais, n'insultez pas, ne supprimez pas une critique juste.** Vous pouvez masquer ou signaler les messages injurieux, les menaces et le spam selon les règles de la plateforme et la politique de votre entreprise.

                ## L'omnicanal

                Les clients passent d'un canal à l'autre : ils voient une publication, demandent sur WhatsApp, appellent, puis viennent. Le service **omnicanal** (*omnichannel*) signifie que le client ne recommence pas sur chaque canal : l'historique le suit (un ticket, une note dans le système) et la réponse est la même partout.
              `)),
              tip(t("Agree with your team which sentences you use in public replies, and who answers at weekends.", "Convenez avec votre équipe des phrases utilisées dans les réponses publiques, et de qui répond le week-end.")),
              check(
                t("A customer posts a complaint with her phone number on your Facebook page. What should you do first?", "Une cliente publie une réclamation avec son numéro sur votre page Facebook. Que faire en premier ?"),
                t(["Reply publicly with her account balance", "Reply publicly and politely, and invite her to continue in private message", "Delete the post", "Ignore it until Monday"], ["Répondre en public avec le solde de son compte", "Répondre en public poliment et l'inviter à continuer en message privé", "Supprimer la publication", "L'ignorer jusqu'à lundi"]),
                1,
                t("Acknowledge in public, solve in private; never expose personal data.", "Accuser réception en public, régler en privé ; ne jamais exposer de données personnelles."),
              ),
              vocabCheck(
                t("A customer asked on WhatsApp, then called, then visited a telecom shop about the same SIM swap. Each time she had to explain everything again, and each answer was different.", "Une cliente a demandé sur WhatsApp, puis appelé, puis est venue en boutique télécom pour le même changement de carte SIM. À chaque fois, elle a dû tout réexpliquer, et chaque réponse était différente."),
                t("Which concept is missing, and what does it mean?", "Quel concept manque, et que signifie-t-il ?"),
                t(["A canned response: a ready-made answer", "Omnichannel service: the history follows the customer across channels and the answer is the same everywhere", "A cold transfer: passing a call without explanation", "Non-verbal communication: body language"], ["Une réponse type : une réponse préparée", "Le service omnicanal : l'historique suit le client d'un canal à l'autre et la réponse est la même partout", "Un transfert à froid : passer un appel sans explication", "La communication non verbale : le langage du corps"]),
                1,
                t("Starting again and getting different answers on each channel means there is no omnichannel service. The other terms are real but do not describe the missing link between channels.", "Recommencer et obtenir des réponses différentes sur chaque canal signifie qu'il n'y a pas de service omnicanal. Les autres termes existent mais ne décrivent pas le lien manquant entre les canaux."),
              ),
            ],
          },
        ],
      },
      {
        id: "communication-vocabulary",
        title: t("Vocabulary", "Vocabulaire"),
        lessons: [
          {
            id: "communication-glossary",
            title: t("Key Terms: Communication", "Les mots clés : la communication"),
            minutes: 6,
            blocks: [
              glossary(t("Glossary", "Glossaire"), [
                ["active listening", "écoute active", "Full attention, understanding the message and feeling, and showing you understood.", "Attention totale, compréhension du message et du sentiment, et preuve que l'on a compris."],
                ["paraphrasing", "reformulation", "Saying back in your own words what you understood, to check it.", "Redire avec ses mots ce que l'on a compris, pour le vérifier."],
                ["open question", "question ouverte", "A question that invites the customer to explain.", "Une question qui invite le client à expliquer."],
                ["closed question", "question fermée", "A question that gets a short answer: yes, no or a fact.", "Une question qui appelle une réponse courte : oui, non ou un fait."],
                ["jargon", "jargon", "Technical or internal words the customer may not understand.", "Des mots techniques ou internes que le client peut ne pas comprendre."],
                ["non-verbal communication", "communication non verbale", "What the body, face and voice say beyond words.", "Ce que disent le corps, le visage et la voix au-delà des mots."],
                ["tone of voice", "ton de la voix", "How words sound: helpful, calm, cold or rude.", "La façon dont sonnent les mots : aimable, calme, froide ou impolie."],
                ["hold", "mise en attente", "Pausing a call, with permission and a time, while you check something.", "Suspendre un appel, avec permission et un délai, le temps de vérifier."],
                ["warm transfer", "transfert accompagné (à chaud)", "Introducing the customer and the problem to a colleague before connecting them.", "Présenter le client et le problème à un collègue avant de les mettre en relation."],
                ["cold transfer", "transfert à froid", "Passing a call to someone else without explanation.", "Passer un appel à quelqu'un d'autre sans explication."],
                ["call-back", "rappel", "Calling the customer back at an agreed time.", "Rappeler le client à une heure convenue."],
                ["canned response", "réponse type", "A prepared answer to a common question, adapted to each customer.", "Une réponse préparée à une question fréquente, adaptée à chaque client."],
                ["omnichannel service", "service omnicanal", "Service where the history follows the customer across channels and answers are consistent.", "Un service où l'historique suit le client d'un canal à l'autre et où les réponses sont cohérentes."],
              ]),
              tip(t("Say each term aloud in English and in French, then give one example from your own work.", "Dites chaque terme à voix haute en français et en anglais, puis donnez un exemple tiré de votre travail.")),
              vocabCheck(
                t("A caller says his order is wrong. The agent replies: \"So you ordered two cartons of 1.5-litre water and received two cartons of 0.5-litre, delivered this morning in Makepe. Is that right?\"", "Un appelant dit que sa commande est fausse. L'agent répond : « Donc vous avez commandé deux cartons d'eau de 1,5 litre et reçu deux cartons de 0,5 litre, livrés ce matin à Makepe. C'est bien cela ? »"),
                t("Which technique is the agent using, and what is it?", "Quelle technique l'agent utilise-t-il, et qu'est-ce que c'est ?"),
                t(["An open question: inviting the customer to explain", "Paraphrasing: saying back what you understood to check it", "A canned response: a ready-made answer", "A cold transfer: passing the call on"], ["Une question ouverte : inviter le client à expliquer", "La reformulation : redire ce que l'on a compris pour le vérifier", "Une réponse type : une réponse préparée", "Un transfert à froid : passer l'appel"]),
                1,
                t("Saying back the details to check them is paraphrasing. It ends with a check question, but its purpose is to confirm understanding, not to invite a story.", "Redire les détails pour les vérifier, c'est la reformulation. Elle se termine par une question de contrôle, mais son but est de confirmer la compréhension, pas d'inviter un récit."),
              ),
              exercise({
                title: t("Listen to one real conversation", "Écouter une vraie conversation"),
                situation: t("Choose a service conversation you have at work this week: at a counter, on the phone or on WhatsApp.", "Choisissez une conversation de service que vous aurez au travail cette semaine : au guichet, au téléphone ou sur WhatsApp."),
                diagnose: t(["Count how many times you interrupted or assumed.", "Note your first question: open or closed?", "Note any jargon you used."], ["Comptez combien de fois vous avez interrompu ou supposé.", "Notez votre première question : ouverte ou fermée ?", "Notez le jargon utilisé."]),
                plan: t(["Write the open question you will start with next time, a paraphrase sentence and a plain word for each jargon word."], ["Écrivez la question ouverte par laquelle vous commencerez la prochaine fois, une phrase de reformulation et un mot simple pour chaque terme de jargon."]),
                act: t(["Use them in five conversations."], ["Utilisez-les dans cinq conversations."]),
                measure: t(["Count how many customers said \"yes, exactly\" after your paraphrase, and how many had to call or come back."], ["Comptez combien de clients ont dit « oui, exactement » après votre reformulation, et combien ont dû rappeler ou revenir."]),
              }),
            ],
          },
        ],
      },
    ],
    questions: [
      // listening
      mc("listening", "easy", t("Which is part of active listening?", "Qu'est-ce qui fait partie de l'écoute active ?"), t(["Preparing your answer while the customer talks", "Paraphrasing what the customer said to check it", "Looking at your phone", "Finishing the customer's sentences"], ["Préparer sa réponse pendant que le client parle", "Reformuler ce que le client a dit pour le vérifier", "Regarder son téléphone", "Finir les phrases du client"]), 1, t("Paraphrasing shows attention and checks understanding.", "La reformulation montre l'attention et vérifie la compréhension.")),
      mc("listening", "easy", t("When is an open question most useful?", "Quand une question ouverte est-elle la plus utile ?"), t(["At the start, to understand the customer's story", "Only at the end", "Never in service", "To get a yes or no"], ["Au début, pour comprendre l'histoire du client", "Seulement à la fin", "Jamais dans le service", "Pour obtenir un oui ou un non"]), 0, t("Open first to understand, closed later to check facts.", "D'abord ouvert pour comprendre, puis fermé pour vérifier les faits.")),
      ms("listening", "medium", t("Which are barriers to listening? Select all that apply.", "Lesquels font obstacle à l'écoute ? Choisissez toutes les bonnes réponses."), t(["Noise in the hall", "Assuming you know the problem after three words", "Paraphrasing", "Checking your phone during the conversation"], ["Le bruit dans le hall", "Supposer connaître le problème au bout de trois mots", "La reformulation", "Regarder son téléphone pendant la conversation"]), [0, 1, 3], t("Paraphrasing helps listening; the others block it.", "La reformulation aide l'écoute ; les autres la bloquent.")),
      tf("listening", "easy", t("\"Your account is temporarily limited until we check your ID\" is clearer for most customers than \"KYC restriction on your wallet\".", "« Votre compte est limité le temps de vérifier votre pièce d'identité » est plus clair pour la plupart des clients que « restriction KYC sur votre wallet »."), true, t("Plain words beat jargon.", "Les mots simples valent mieux que le jargon.")),
      scn("listening", "medium", t("A customer in Mvog-Mbi says: \"My money did not go.\" The agent does not yet know whether it is a transfer, a bill payment or a withdrawal.", "Un client de Mvog-Mbi dit : « Mon argent n'est pas passé. » L'agent ne sait pas encore s'il s'agit d'un transfert, d'un paiement de facture ou d'un retrait."), t("What is the best next question?", "Quelle est la meilleure question suivante ?"), t(["\"Did you use the wrong number?\"", "\"Can you tell me what you were trying to do and what happened?\"", "\"Is it your fault?\"", "\"Do you want to cancel?\""], ["« Vous avez utilisé le mauvais numéro ? »", "« Pouvez-vous me dire ce que vous vouliez faire et ce qui s'est passé ? »", "« C'est votre faute ? »", "« Vous voulez annuler ? »"]), 1, t("An open question gets the story; closed or blaming questions jump to conclusions.", "Une question ouverte obtient l'histoire ; les questions fermées ou accusatrices sautent aux conclusions.")),
      vocab("listening", "medium", t("An agent asks: \"Did you receive the confirmation SMS, yes or no?\" and then \"What is the reference on it?\"", "Un agent demande : « Avez-vous reçu le SMS de confirmation, oui ou non ? » puis « Quelle est la référence indiquée ? »"), t("What type of questions are these, and what are they for?", "De quel type de questions s'agit-il, et à quoi servent-elles ?"), t(["Open questions: they invite the customer to tell the story", "Closed questions: they get short answers to check facts", "Paraphrasing: they repeat what the customer said", "Empathy statements: they recognise feelings"], ["Des questions ouvertes : elles invitent le client à raconter", "Des questions fermées : elles obtiennent des réponses courtes pour vérifier des faits", "De la reformulation : elles répètent ce que le client a dit", "Des phrases d'empathie : elles reconnaissent les sentiments"]), 1, t("Yes/no and single-fact questions are closed questions, used to check details. They do not invite a story, repeat the customer or address feelings.", "Les questions à réponse oui/non ou à un seul fait sont des questions fermées, utilisées pour vérifier des détails. Elles n'invitent pas à raconter, ne répètent pas le client et ne parlent pas des sentiments.")),
      vocab("listening", "hard", t("After a customer explains a long problem with her school fees payment, the agent says: \"So the 85,000 FCFA left your account on Monday, the school says it has not received it, and the deadline is Friday.\"", "Après qu'une cliente a expliqué un long problème de paiement des frais de scolarité, l'agent dit : « Donc les 85 000 FCFA sont partis de votre compte lundi, l'école dit ne pas les avoir reçus, et la date limite est vendredi. »"), t("Which concept is this, and why is it useful?", "De quel concept s'agit-il, et pourquoi est-il utile ?"), t(["Jargon: it uses technical words", "Paraphrasing: it proves the agent listened and catches mistakes before acting", "A closed question: it gets a yes or no", "A cold transfer: it passes the problem on"], ["Le jargon : il utilise des mots techniques", "La reformulation : elle prouve que l'agent a écouté et repère les erreurs avant d'agir", "Une question fermée : elle obtient un oui ou un non", "Un transfert à froid : il passe le problème à un autre"]), 1, t("Restating the facts in your own words is paraphrasing; it shows listening and checks understanding. It contains no jargon and passes nothing on.", "Redire les faits avec ses mots, c'est la reformulation ; elle montre l'écoute et vérifie la compréhension. Elle ne contient pas de jargon et ne transmet rien.")),
      mc("listening", "medium", t("How should you start with an older customer in a bank hall in Yaoundé?", "Comment commencer avec un client âgé dans un hall de banque à Yaoundé ?"), t(["Informally, with a nickname", "Formally (Monsieur, Madame, vous), then follow the customer's lead", "In English only", "Without greeting, to save time"], ["De façon familière, avec un surnom", "De façon formelle (Monsieur, Madame, vouvoiement), puis suivre le client", "En anglais seulement", "Sans saluer, pour gagner du temps"]), 1, t("Start formal; adapt to the customer.", "Commencez formel ; adaptez-vous au client.")),
      // voice
      mc("voice", "easy", t("What should a phone greeting include?", "Que doit contenir l'accueil téléphonique ?"), t(["Only \"Hello?\"", "The company name, your name and an offer of help", "The customer's balance", "A sales offer"], ["Seulement « Allô ? »", "Le nom de l'entreprise, votre nom et une offre d'aide", "Le solde du client", "Une offre commerciale"]), 1, t("Company, name, offer of help: the caller knows where they are and who helps them.", "Entreprise, nom, offre d'aide : l'appelant sait où il est et qui l'aide.")),
      ord("voice", "medium", t("Put the steps of putting a caller on hold in order.", "Remettez dans l'ordre les étapes d'une mise en attente."), t(["Ask permission and give a time", "Wait for the caller's answer", "Check what you need", "Come back at the time you said", "Thank the caller for waiting"], ["Demander la permission et donner un délai", "Attendre la réponse de l'appelant", "Vérifier ce qu'il faut", "Revenir au moment annoncé", "Remercier l'appelant d'avoir patienté"]), t("Ask, wait, check, return on time, thank.", "Demander, attendre, vérifier, revenir à l'heure, remercier.")),
      tf("voice", "easy", t("Customers can hear a smile in the agent's voice on the phone.", "Au téléphone, les clients entendent le sourire dans la voix de l'agent."), true, t("Tone carries the attitude even without seeing the face.", "Le ton transmet l'attitude même sans voir le visage.")),
      scn("voice", "medium", t("The line keeps cutting while a customer in Ngaoundéré explains a complex insurance claim, and he says his airtime is running out.", "La ligne coupe sans cesse pendant qu'un client de Ngaoundéré explique un dossier d'assurance compliqué, et il dit que son crédit s'épuise."), t("What is the best response?", "Quelle est la meilleure réaction ?"), t(["Ask him to come to Yaoundé", "Offer a call-back: agree the number and a time, write it down and call at that time", "Ask him to buy more airtime", "Transfer him to another department"], ["Lui demander de venir à Yaoundé", "Proposer un rappel : convenir du numéro et d'une heure, les noter et appeler à l'heure dite", "Lui demander d'acheter du crédit", "Le transférer à un autre service"]), 1, t("A call-back solves the bad line and saves his airtime.", "Un rappel règle la mauvaise ligne et économise son crédit.")),
      scn("voice", "hard", t("An agent cannot solve a card problem and must pass the call to the cards team. The customer has already spent ten minutes explaining.", "Un conseiller ne peut pas régler un problème de carte et doit passer l'appel à l'équipe cartes. Le client a déjà passé dix minutes à expliquer."), t("What is the best way to pass the call?", "Quelle est la meilleure façon de passer l'appel ?"), t(["Transfer at once without a word", "Tell the cards colleague the customer's name and problem first, then connect them and say goodbye", "Ask the customer to call the cards team himself", "Put him on hold until he hangs up"], ["Transférer tout de suite sans un mot", "Donner d'abord au collègue des cartes le nom et le problème du client, puis les mettre en relation et prendre congé", "Demander au client d'appeler lui-même l'équipe cartes", "Le laisser en attente jusqu'à ce qu'il raccroche"]), 1, t("A warm transfer saves the customer from repeating ten minutes of explanation.", "Un transfert accompagné évite au client de répéter dix minutes d'explication.")),
      vocab("voice", "medium", t("A customer at a pharmacy counter hears the cashier say \"you are welcome\" in a flat voice while she looks at her phone. He leaves feeling ignored.", "Un client au comptoir d'une pharmacie entend la caissière dire « je vous en prie » d'une voix plate tout en regardant son téléphone. Il repart en se sentant ignoré."), t("Which concept explains his feeling, and what does it mean?", "Quel concept explique son ressenti, et que signifie-t-il ?"), t(["Non-verbal communication: what the body, face and voice say beyond words", "A service level agreement: a written promise", "Paraphrasing: repeating what was said", "Omnichannel: using several channels"], ["La communication non verbale : ce que disent le corps, le visage et la voix au-delà des mots", "Un accord de niveau de service : une promesse écrite", "La reformulation : répéter ce qui a été dit", "L'omnicanal : utiliser plusieurs canaux"]), 0, t("Her words were polite, but her voice and attention said the opposite: non-verbal communication. The other terms do not explain the feeling.", "Ses mots étaient polis, mais sa voix et son attention disaient le contraire : c'est la communication non verbale. Les autres termes n'expliquent pas le ressenti.")),
      vocab("voice", "hard", t("A call centre agent passes a caller to the billing team by pressing a button, without a word. The billing agent answers: \"Hello, how can I help?\" and the caller has to start again.", "Un téléconseiller passe un appelant au service facturation en appuyant sur un bouton, sans un mot. L'agent de facturation répond : « Allô, comment puis-je vous aider ? » et l'appelant doit tout recommencer."), t("What happened, and what does the term mean?", "Que s'est-il passé, et que signifie le terme ?"), t(["A warm transfer: introducing the caller first", "A cold transfer: passing the call without explanation", "A call-back: calling the customer later", "A hold: pausing the call with permission"], ["Un transfert accompagné : présenter l'appelant d'abord", "Un transfert à froid : passer l'appel sans explication", "Un rappel : rappeler le client plus tard", "Une mise en attente : suspendre l'appel avec permission"]), 1, t("No briefing, so the caller starts again: a cold transfer. A warm transfer would have introduced the caller and the problem.", "Aucune présentation, donc l'appelant recommence : c'est un transfert à froid. Un transfert accompagné aurait présenté l'appelant et le problème.")),
      ms("voice", "medium", t("Which help at the counter? Select all that apply.", "Qu'est-ce qui aide au guichet ? Choisissez toutes les bonnes réponses."), t(["Greeting each customer, even when busy", "Facing the customer", "Saying balances aloud so everyone hears", "Summarising what happens next at the end"], ["Saluer chaque client, même en plein rush", "Faire face au client", "Dire les soldes à voix haute pour que tout le monde entende", "Résumer la suite à la fin"]), [0, 1, 3], t("Greeting, attention and a clear ending help; announcing private details does not.", "Saluer, être attentif et bien conclure aident ; annoncer des informations privées non.")),
      // digital
      mc("digital", "easy", t("What should you do when a WhatsApp message needs a long check?", "Que faire quand un message WhatsApp demande une longue vérification ?"), t(["Wait until you have the full answer before replying", "Acknowledge quickly and say when you will reply", "Ignore it", "Send a voice note of five minutes"], ["Attendre d'avoir toute la réponse avant de répondre", "Accuser réception vite et dire quand vous répondrez", "L'ignorer", "Envoyer une note vocale de cinq minutes"]), 1, t("A quick acknowledgement with a time keeps the customer calm.", "Un accusé de réception rapide avec un délai rassure le client.")),
      mc("digital", "medium", t("A customer complains publicly on your Facebook page. What is the best order?", "Un client se plaint publiquement sur votre page Facebook. Quel est le meilleur ordre ?"), t(["Argue publicly, then block him", "Acknowledge publicly, solve in private message, then close the loop publicly if he agrees", "Delete the post, then call him", "Ask for his ID in the comments"], ["Se disputer en public, puis le bloquer", "Accuser réception en public, régler en message privé, puis boucler en public s'il est d'accord", "Supprimer la publication, puis l'appeler", "Demander sa pièce d'identité en commentaire"]), 1, t("Public acknowledgement, private solution, public close.", "Réponse publique, solution privée, conclusion publique.")),
      tf("digital", "easy", t("Asking a customer for their mobile money PIN on WhatsApp is acceptable if it speeds up the check.", "Demander à un client son code PIN mobile money sur WhatsApp est acceptable si cela accélère la vérification."), false, t("Never ask for a PIN: genuine service never needs it.", "Ne demandez jamais un code PIN : un vrai service n'en a jamais besoin.")),
      scn("digital", "medium", t("An insurance company sends the same copied paragraph to every WhatsApp question, even when the customer asks something else. Complaints rise.", "Une compagnie d'assurance envoie le même paragraphe copié à chaque question WhatsApp, même quand le client demande autre chose. Les plaintes augmentent."), t("What is the best change?", "Quel est le meilleur changement ?"), t(["Stop using prepared answers completely", "Keep prepared answers but choose the right one and adapt it to each question and person", "Make the paragraph longer", "Answer only by email"], ["Arrêter complètement les réponses préparées", "Garder les réponses préparées mais choisir la bonne et l'adapter à chaque question et personne", "Allonger le paragraphe", "Répondre seulement par e-mail"]), 1, t("Canned responses save time only when they fit the question and are personalised.", "Les réponses types font gagner du temps seulement si elles correspondent à la question et sont personnalisées.")),
      vocab("digital", "medium", t("A supermarket's service team keeps a list of 15 ready-made answers (opening hours, delivery fees, return policy) that agents adapt with the customer's name and details.", "L'équipe service d'un supermarché garde une liste de 15 réponses préparées (horaires, frais de livraison, règles de retour) que les agents adaptent avec le nom et les détails du client."), t("What are these, and what are they?", "De quoi s'agit-il, et qu'est-ce que c'est ?"), t(["Canned responses: prepared answers to common questions, adapted to each customer", "Service level agreements: contracts with suppliers", "Escalations: cases sent to managers", "Jargon: internal words"], ["Des réponses types : des réponses préparées aux questions fréquentes, adaptées à chaque client", "Des accords de niveau de service : des contrats avec les fournisseurs", "Des escalades : des dossiers envoyés aux responsables", "Du jargon : des mots internes"]), 0, t("Prepared, adaptable answers to common questions are canned responses. They are not contracts, escalations or jargon.", "Des réponses préparées et adaptables aux questions fréquentes sont des réponses types. Ce ne sont ni des contrats, ni des escalades, ni du jargon.")),
      vocab("digital", "hard", t("A bank's chatbot, branch and call centre all see the same notes on a customer's blocked card, so when she visits the branch after chatting online, the teller already knows the story.", "Le chatbot, l'agence et le centre d'appels d'une banque voient les mêmes notes sur la carte bloquée d'une cliente ; quand elle vient en agence après avoir écrit en ligne, le guichetier connaît déjà l'histoire."), t("Which concept is working here, and what does it mean?", "Quel concept fonctionne ici, et que signifie-t-il ?"), t(["Cold transfer: passing the customer on without explanation", "Omnichannel service: the history follows the customer across channels and answers are consistent", "Moment of truth: the first greeting", "Churn: customers leaving the bank"], ["Le transfert à froid : passer le client sans explication", "Le service omnicanal : l'historique suit le client d'un canal à l'autre et les réponses sont cohérentes", "Le moment de vérité : le premier accueil", "L'attrition : les clients qui quittent la banque"]), 1, t("Shared history across chat, phone and branch is omnichannel service. A cold transfer is the opposite: the customer starts again.", "Un historique partagé entre chat, téléphone et agence, c'est le service omnicanal. Le transfert à froid est l'inverse : le client recommence.")),
      ms("digital", "medium", t("What makes a good service email? Select all that apply.", "Qu'est-ce qui fait un bon e-mail de service ? Choisissez toutes les bonnes réponses."), t(["A clear subject with the reference", "The answer first, then details and the next step", "Writing everything in capital letters", "Your name, role and contact at the end"], ["Un objet clair avec la référence", "La réponse d'abord, puis les détails et la suite", "Tout écrire en majuscules", "Votre nom, votre fonction et votre contact à la fin"]), [0, 1, 3], t("Capital letters read as shouting; the rest make emails clear.", "Les majuscules se lisent comme un cri ; le reste rend l'e-mail clair.")),
      scn("digital", "hard", t("On a Sunday evening, a customer posts on TikTok that a hotel in Limbe overcharged him by 30,000 FCFA. The post is spreading. The manager is off until Monday.", "Un dimanche soir, un client publie sur TikTok qu'un hôtel de Limbe lui a facturé 30 000 FCFA de trop. La publication circule. Le responsable est absent jusqu'à lundi."), t("What should the person on duty do?", "Que doit faire la personne de permanence ?"), t(["Wait for the manager on Monday", "Reply publicly now, politely, ask him to send his booking details in private message, and check the bill tonight", "Post that the customer is lying", "Report the post as spam"], ["Attendre le responsable lundi", "Répondre maintenant en public, poliment, lui demander ses détails de réservation en message privé, et vérifier la facture ce soir", "Publier que le client ment", "Signaler la publication comme spam"]), 1, t("A fast, polite public reply and a private check limit the damage; arguing or reporting a fair complaint makes it worse.", "Une réponse publique rapide et polie et une vérification en privé limitent les dégâts ; se disputer ou signaler une réclamation légitime aggrave la situation.")),
    ],
  };
}
