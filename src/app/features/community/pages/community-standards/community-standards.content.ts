/**
 * The RondConnect Community Standards, as members read them at
 * /community/standards. Source: docs/library/02-applications/rondconnect/
 * ZEB-RCN-POL-001-community-standards.md (draft 0.1, for the owner's and the
 * lawyer's review). Keep both languages in step with that document; a
 * material change is published as a new version in Control Center →
 * Policies.
 */

export interface StandardsSection {
  title: string;
  /** Paragraphs before the list. */
  intro?: string[];
  items?: string[];
  /** Paragraphs after the list. */
  outro?: string[];
  /** Two-column rows (the rules by feature). */
  rows?: [string, string][];
}

export interface StandardsText {
  title: string;
  status: string;
  summary: string;
  sections: StandardsSection[];
}

export const STANDARDS_VERSION = '1.0';

const EN: StandardsText = {
  title: 'RondConnect Community Standards',
  status: 'Version 1.0 · In effect since 7 December 2026',
  summary:
    'How everyone on RondConnect, Zebron’s social and professional network, is expected to behave. These standards add to the Zebron Terms of Use, which also apply.',
  sections: [
    {
      title: '1. Purpose',
      intro: [
        'RondConnect connects people, communities and businesses so they can share information, publish content, take part in discussions, build professional relationships, discover opportunities and promote products and services.',
        'By using RondConnect you agree to follow these standards.',
      ],
    },
    {
      title: '2. Account integrity and authenticity',
      intro: ['You must:'],
      items: [
        'give accurate information on your profile and keep control of your account;',
        'use your own account and not impersonate anyone;',
        'not create accounts to deceive people, or several accounts to manipulate followers, engagement, reviews or rewards;',
        'not sell, rent or transfer your account.',
      ],
      outro: [
        'You must not impersonate any person, business, public figure or government institution. A business must not claim to represent another organization.',
        'Zebron may ask for more information to investigate suspected fraud or account abuse.',
      ],
    },
    {
      title: '3. Respectful communication',
      intro: ['Do not:'],
      items: [
        'harass, intimidate or target anyone;',
        'threaten violence;',
        'bully people or keep contacting someone who does not want it;',
        'stalk anyone;',
        'attack people for their ethnicity, nationality, religion, sex, gender, disability, health or other protected characteristic;',
        'publish someone’s private information to intimidate or harm them;',
        'deliberately humiliate people or make malicious personal attacks.',
      ],
      outro: ['Disagreement, criticism and different opinions are welcome when expressed respectfully.'],
    },
    {
      title: '4. Prohibited content',
      intro: ['Do not publish, share or promote:'],
      items: [
        'fraudulent schemes, phishing or attempts to take over accounts;',
        'malware or malicious software;',
        'content that helps people commit crimes;',
        'intimate images of anyone shared without their consent;',
        'any content that sexualizes or exploits children;',
        'credible threats of violence, or content that encourages self-harm or violence against others;',
        'content that unlawfully violates someone’s privacy;',
        'counterfeit products or fraudulent commercial offers.',
      ],
      outro: ['Regulated products and services (for example medicines, alcohol, financial services or weapons) will follow additional rules in the Marketplace Policy.'],
    },
    {
      title: '5. A general-audience network',
      intro: [
        'RondConnect is for a general, professional audience. Sexually explicit or pornographic content, and sexual solicitation, are not allowed in posts, comments, profiles, photos, messages or communities.',
        'Allowed in context: health, medical, sexual-health and educational information; news and documentary reporting; art without sexually explicit content. Shocking or graphic content (for example injuries) is allowed only when it has a clear news, educational or medical purpose, without dwelling on it.',
      ],
    },
    {
      title: '6. Spam and platform manipulation',
      intro: ['Do not:'],
      items: [
        'post repetitive, unsolicited advertisements;',
        'use automated accounts or tools to create artificial engagement;',
        'buy or sell followers, likes, comments or reviews;',
        'take part in coordinated fake engagement;',
        'send unsolicited bulk messages;',
        'use deceptive links or misleading promotion;',
        'manipulate rewards or referral programmes.',
      ],
      outro: ['You may promote legitimate businesses, products and services within these standards.'],
    },
    {
      title: '7. Misleading information',
      intro: [
        'Do not knowingly share false information that can cause real harm, such as false health or medical claims, fake emergencies, false information about elections or public services, or fabricated documents. Clearly label satire, opinion and speculation.',
        'Zebron may reduce the reach of, label or remove content that is misleading in a harmful way.',
      ],
    },
    {
      title: '8. Content ownership and copyright',
      intro: ['You are responsible for having the rights to what you publish. Do not:'],
      items: [
        'copy and publish someone else’s protected work without permission;',
        'share copyrighted material unlawfully;',
        'present someone else’s work as your own;',
        'use another person’s photographs, videos or personal information without permission or another legal basis.',
      ],
      outro: ['You keep ownership of what you create, under the licence in the Zebron Terms of Use.'],
    },
    {
      title: '9. Privacy and personal information',
      intro: ['Respect other members’ privacy. Do not:'],
      items: [
        'publish someone’s private contact information without permission;',
        'share confidential business information without permission;',
        'publish private conversations without a legal basis;',
        'try to obtain another member’s sign-in details;',
        'use information from RondConnect for harassment, fraud or unwanted solicitation.',
      ],
      outro: ['Avoid sharing sensitive personal information publicly, including your own.'],
    },
    {
      title: '10. Professional conduct',
      intro: [
        'If you present yourself as a professional, consultant, freelancer or service provider, do not misrepresent your qualifications, certifications, experience, employment history, portfolio, business affiliations or ability to provide the services you advertise. Professional credentials may be verified.',
      ],
    },
    {
      title: '11. Business and commercial activity',
      intro: [
        'Businesses and people promoting products or services must describe them accurately, show truthful prices, avoid deceptive advertising, keep their commitments to customers, disclose material commercial relationships (sponsored content, paid endorsements), never make fraudulent payment requests, and follow consumer and commercial law. Do not use RondConnect to sell counterfeit or prohibited products.',
      ],
    },
    {
      title: '12. Running a community',
      intro: [
        'People who run or moderate a community must apply its rules fairly and must not use their role to harass members, discriminate unlawfully, misuse members’ information, commit fraud or misrepresent Zebron’s policies. Community rules may be stricter than these standards, never looser. Zebron may step in whenever a community breaks these standards.',
      ],
    },
    {
      title: '13. Reporting',
      intro: [
        'You can report posts and comments from their menu. Reporting accounts, messages, communities, businesses, products and services is coming. Give accurate information: false or malicious reports made to harass someone are themselves a violation.',
        'If someone is in immediate danger, contact the local emergency services first.',
      ],
    },
    {
      title: '14. Enforcement and appeals',
      intro: [
        'Depending on severity and circumstances, Zebron may remove or restrict content; give a warning; restrict features such as posting, messaging, promotion, rewards or selling; remove someone from a community; suspend an account temporarily; or close it permanently. Serious threats, exploitation, fraud and other high-risk conduct may be restricted at once while Zebron investigates.',
        'You can appeal a decision through the contact page. Say which decision you are challenging and give any relevant information. Zebron may uphold, change or reverse it.',
      ],
    },
    {
      title: '15. Rules by feature',
      rows: [
        ['Profiles', 'No impersonation or misleading professional credentials'],
        ['Feed', 'No spam, artificial engagement, deceptive or sexually explicit content'],
        ['Communities', 'Moderators apply these standards and their community’s rules fairly'],
        ['Messaging', 'No harassment, scams, sexual solicitation or unsolicited bulk messages'],
        ['Followers', 'No bought followers or automated following'],
        ['Marketplace', 'No fraudulent listings or prohibited products'],
        ['Freelance services', 'No invented qualifications or deceptive offers'],
        ['Reviews', 'Only genuine experiences; no bought or invented reviews'],
        ['Rewards', 'No artificial engagement or multiple-account manipulation'],
        ['Business pages', 'Businesses accurately represent who they are'],
      ],
    },
    {
      title: '16. Changes to these standards',
      intro: [
        'Zebron may update these standards as RondConnect grows. Each version is kept with its date. Material changes are announced in advance and you are asked to accept them before you continue to use RondConnect; wording corrections are noted in the change history.',
      ],
    },
  ],
};

const FR: StandardsText = {
  title: 'Règles de la communauté RondConnect',
  status: 'Version 1.0 · En vigueur depuis le 7 décembre 2026',
  summary:
    'Comment chacun est censé se comporter sur RondConnect, le réseau social et professionnel de Zebron. Ces règles s’ajoutent aux Conditions d’utilisation de Zebron, qui s’appliquent aussi.',
  sections: [
    {
      title: '1. Objet',
      intro: [
        'RondConnect met en relation des personnes, des communautés et des entreprises pour qu’elles partagent des informations, publient des contenus, participent à des discussions, nouent des relations professionnelles, découvrent des opportunités et fassent connaître des produits et services.',
        'En utilisant RondConnect, vous acceptez de respecter ces règles.',
      ],
    },
    {
      title: '2. Intégrité et authenticité du compte',
      intro: ['Vous devez :'],
      items: [
        'donner des informations exactes sur votre profil et garder le contrôle de votre compte ;',
        'utiliser votre propre compte et ne vous faire passer pour personne ;',
        'ne pas créer de comptes pour tromper, ni plusieurs comptes pour manipuler les abonnés, l’engagement, les avis ou les récompenses ;',
        'ne pas vendre, louer ni céder votre compte.',
      ],
      outro: [
        'Vous ne devez pas vous faire passer pour une personne, une entreprise, une personnalité publique ou une institution publique. Une entreprise ne doit pas prétendre représenter une autre organisation.',
        'Zebron peut demander des informations complémentaires pour enquêter sur une fraude ou un abus de compte présumés.',
      ],
    },
    {
      title: '3. Une communication respectueuse',
      intro: ['Ne pas :'],
      items: [
        'harceler, intimider ou prendre quelqu’un pour cible ;',
        'menacer de violence ;',
        'brimer quelqu’un ou continuer à contacter une personne qui ne le souhaite pas ;',
        'traquer quelqu’un ;',
        'attaquer des personnes pour leur ethnie, leur nationalité, leur religion, leur sexe, leur genre, leur handicap, leur santé ou toute autre caractéristique protégée ;',
        'publier les informations privées de quelqu’un pour l’intimider ou lui nuire ;',
        'humilier délibérément ou attaquer personnellement avec malveillance.',
      ],
      outro: ['Le désaccord, la critique et les opinions différentes sont les bienvenus lorsqu’ils s’expriment avec respect.'],
    },
    {
      title: '4. Contenus interdits',
      intro: ['Ne pas publier, partager ni promouvoir :'],
      items: [
        'des escroqueries, de l’hameçonnage ou des tentatives de prise de contrôle de comptes ;',
        'des logiciels malveillants ;',
        'des contenus qui aident à commettre des infractions ;',
        'des images intimes de quiconque partagées sans son consentement ;',
        'tout contenu qui sexualise ou exploite des enfants ;',
        'des menaces sérieuses de violence, ou des contenus qui encouragent l’automutilation ou la violence envers autrui ;',
        'des contenus qui portent atteinte illégalement à la vie privée de quelqu’un ;',
        'des produits contrefaits ou des offres commerciales frauduleuses.',
      ],
      outro: ['Les produits et services réglementés (par exemple les médicaments, l’alcool, les services financiers ou les armes) suivront des règles supplémentaires dans la Politique de la place de marché.'],
    },
    {
      title: '5. Un réseau tout public',
      intro: [
        'RondConnect s’adresse à un public général et professionnel. Les contenus sexuellement explicites ou pornographiques, et la sollicitation sexuelle, ne sont pas autorisés dans les publications, commentaires, profils, photos, messages ou communautés.',
        'Autorisé dans son contexte : les informations de santé, médicales, de santé sexuelle et éducatives ; le journalisme et le documentaire ; l’art sans contenu sexuellement explicite. Les contenus choquants ou violents (par exemple des blessures) ne sont autorisés que s’ils ont un but clairement informatif, éducatif ou médical, sans complaisance.',
      ],
    },
    {
      title: '6. Spam et manipulation de la plateforme',
      intro: ['Ne pas :'],
      items: [
        'publier des publicités répétitives et non sollicitées ;',
        'utiliser des comptes ou outils automatisés pour créer un engagement artificiel ;',
        'acheter ou vendre des abonnés, des mentions « j’aime », des commentaires ou des avis ;',
        'participer à un faux engagement coordonné ;',
        'envoyer des messages en masse non sollicités ;',
        'utiliser des liens trompeurs ou une promotion mensongère ;',
        'manipuler les programmes de récompenses ou de parrainage.',
      ],
      outro: ['Vous pouvez faire connaître des entreprises, produits et services légitimes dans le respect de ces règles.'],
    },
    {
      title: '7. Informations trompeuses',
      intro: [
        'Ne partagez pas sciemment de fausses informations qui peuvent causer un réel préjudice, comme de fausses affirmations de santé ou médicales, de fausses urgences, de fausses informations sur les élections ou les services publics, ou des documents falsifiés. Indiquez clairement la satire, l’opinion et la spéculation.',
        'Zebron peut réduire la diffusion, signaler ou retirer un contenu trompeur et préjudiciable.',
      ],
    },
    {
      title: '8. Propriété des contenus et droit d’auteur',
      intro: ['Vous devez avoir les droits sur ce que vous publiez. Ne pas :'],
      items: [
        'copier et publier l’œuvre protégée de quelqu’un d’autre sans autorisation ;',
        'partager illégalement des contenus protégés par le droit d’auteur ;',
        'présenter le travail de quelqu’un d’autre comme le vôtre ;',
        'utiliser les photos, vidéos ou informations personnelles d’une autre personne sans autorisation ou autre fondement légal.',
      ],
      outro: ['Vous restez propriétaire de ce que vous créez, selon la licence prévue par les Conditions d’utilisation de Zebron.'],
    },
    {
      title: '9. Vie privée et informations personnelles',
      intro: ['Respectez la vie privée des autres membres. Ne pas :'],
      items: [
        'publier les coordonnées privées de quelqu’un sans autorisation ;',
        'partager des informations confidentielles d’une entreprise sans autorisation ;',
        'publier des conversations privées sans fondement légal ;',
        'chercher à obtenir les identifiants de connexion d’un autre membre ;',
        'utiliser des informations de RondConnect pour harceler, frauder ou démarcher sans y être invité.',
      ],
      outro: ['Évitez de partager publiquement des informations personnelles sensibles, y compris les vôtres.'],
    },
    {
      title: '10. Conduite professionnelle',
      intro: [
        'Si vous vous présentez comme professionnel, consultant, indépendant ou prestataire, ne déformez pas vos diplômes, certifications, expérience, parcours professionnel, réalisations, affiliations ou votre capacité à fournir les services proposés. Vos titres professionnels peuvent être vérifiés.',
      ],
    },
    {
      title: '11. Activité commerciale',
      intro: [
        'Les entreprises et les personnes qui font connaître des produits ou services doivent les décrire avec exactitude, afficher des prix exacts, éviter la publicité trompeuse, tenir leurs engagements envers leurs clients, signaler les relations commerciales importantes (contenus sponsorisés, recommandations rémunérées), ne jamais demander de paiement frauduleux et respecter le droit de la consommation et le droit commercial. N’utilisez pas RondConnect pour vendre des produits contrefaits ou interdits.',
      ],
    },
    {
      title: '12. Animer une communauté',
      intro: [
        'Les personnes qui animent ou modèrent une communauté doivent en appliquer les règles équitablement et ne pas utiliser leur rôle pour harceler des membres, discriminer illégalement, détourner les informations des membres, frauder ou déformer les règles de Zebron. Les règles d’une communauté peuvent être plus strictes que celles-ci, jamais plus souples. Zebron peut intervenir dès qu’une communauté enfreint ces règles.',
      ],
    },
    {
      title: '13. Signalements',
      intro: [
        'Vous pouvez signaler une publication ou un commentaire depuis son menu. Le signalement des comptes, messages, communautés, entreprises, produits et services arrive bientôt. Donnez des informations exactes : un signalement faux ou malveillant destiné à harceler quelqu’un est lui-même une infraction.',
        'Si une personne est en danger immédiat, contactez d’abord les services d’urgence locaux.',
      ],
    },
    {
      title: '14. Sanctions et recours',
      intro: [
        'Selon la gravité et les circonstances, Zebron peut retirer ou restreindre un contenu ; donner un avertissement ; restreindre des fonctions comme la publication, la messagerie, la promotion, les récompenses ou la vente ; retirer quelqu’un d’une communauté ; suspendre un compte temporairement ; ou le fermer définitivement. Les menaces graves, l’exploitation, la fraude et les autres comportements à haut risque peuvent être restreints immédiatement pendant l’enquête de Zebron.',
        'Vous pouvez contester une décision par la page de contact. Indiquez la décision contestée et donnez toute information utile. Zebron peut la maintenir, la modifier ou l’annuler.',
      ],
    },
    {
      title: '15. Règles par fonction',
      rows: [
        ['Profils', 'Pas d’usurpation d’identité ni de titres professionnels trompeurs'],
        ['Fil d’actualité', 'Pas de spam, d’engagement artificiel, de contenu trompeur ou sexuellement explicite'],
        ['Communautés', 'Les modérateurs appliquent équitablement ces règles et celles de leur communauté'],
        ['Messagerie', 'Pas de harcèlement, d’arnaques, de sollicitation sexuelle ni de messages en masse non sollicités'],
        ['Abonnés', 'Pas d’abonnés achetés ni d’abonnements automatisés'],
        ['Place de marché', 'Pas d’annonces frauduleuses ni de produits interdits'],
        ['Services indépendants', 'Pas de qualifications inventées ni d’offres trompeuses'],
        ['Avis', 'Uniquement des expériences réelles ; pas d’avis achetés ou inventés'],
        ['Récompenses', 'Pas d’engagement artificiel ni de manipulation par comptes multiples'],
        ['Pages d’entreprise', 'Les entreprises indiquent fidèlement qui elles sont'],
      ],
    },
    {
      title: '16. Modification de ces règles',
      intro: [
        'Zebron peut mettre à jour ces règles à mesure que RondConnect grandit. Chaque version est conservée avec sa date. Les changements importants sont annoncés à l’avance et vous êtes invité à les accepter avant de continuer à utiliser RondConnect ; les corrections de formulation figurent dans l’historique des modifications.',
      ],
    },
  ],
};

export function standardsText(language: string): StandardsText {
  return language === 'fr' ? FR : EN;
}
