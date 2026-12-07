/**
 * Publish the Zebron Blog post on the Rond-point Deido in Douala and its
 * statue, La Nouvelle Liberté (Joseph-Francis Sumégné, 1996), in French and
 * in English, shown only in Cameroon.
 *
 * Facts checked on 6 December 2026 against Christian Hanussek's 2007 field
 * study (springerin), the Exploring Visual Cultures essay (2020), Wikipedia
 * (en/fr) and a 2016 press report, all listed in the posts. doual'art's own
 * page could not be read that day (expired certificate). Left out because no
 * reliable source confirms them: the weight beyond Wikipedia's "8 tonnes"
 * (given as approximate), any restoration since 2016, and the statue's
 * present condition.
 *
 * No photo of the statue: Cameroon's copyright law (2000/011, s. 32) allows photographs of
 * public artworks for non-commercial use only (Commons: Freedom of panorama /
 * Africa). The posts link to the Commons gallery instead and use photos of
 * the Wouri bridge and a Douala street. Add a photo of the statue only with
 * the artist's or doual'art's written permission.
 *
 * Usage (from the project root):
 *   node scripts/seed-blog-rondpoint-deido.mjs                     # dry run
 *   GCLOUD_PROJECT=zebron-staging node scripts/seed-blog-rondpoint-deido.mjs --apply   # staging (gcloud login)
 *   node scripts/seed-blog-rondpoint-deido.mjs --apply --draft     # production, as drafts
 *   node scripts/seed-blog-rondpoint-deido.mjs --apply             # production, published
 *   node scripts/seed-blog-rondpoint-deido.mjs --apply --overwrite # replace them (comments, reactions and dates are kept)
 */
import { run, seedBlogPosts } from "./lib/seed-blog-posts.mjs";
import { creditsSection, figure, imageAlt } from "./blog-images/credits.mjs";

// Photos of Douala in which the statue is not the subject (see the note above).
const COVER = "cm-wouri-bridge-douala.webp";
const STREET = "cm-douala-street.webp";

const PHOTOS = "https://commons.wikimedia.org/wiki/Category:Joseph-Francis_Sum%C3%A9gn%C3%A9,_La_Nouvelle_Libert%C3%A9";

const SOURCES = `
- [Christian Hanussek, « La Nouvelle Liberté, or: Le Nju-Nju du Rond-Point », springerin 4/2007](https://www.springerin.at/en/2007/4/la-nouvelle-liberte-oder-le-nju-nju-du-rond-point/)
- [Exploring Visual Cultures : Joseph Francis Sumégné, Nouvelle Liberté (2020)](https://www.explore-vc.org/en/objects/sumegne-nouvelle-liberte.html)
- [Wikipédia : La Nouvelle Liberté](https://fr.wikipedia.org/wiki/La_Nouvelle_Libert%C3%A9)
- [Wikipedia: La Nouvelle Liberté](https://en.wikipedia.org/wiki/La_Nouvelle_Libert%C3%A9)
- [Wikipedia: Joseph-Francis Sumégné](https://en.wikipedia.org/wiki/Joseph-Francis_Sum%C3%A9gn%C3%A9)
- [StopBlaBlaCam : « The Nouvelle Liberté statue is broken » (26 novembre 2016)](https://www.stopblablacam.com/culture-and-society/2611-231-the-nouvelle-liberte-statue-is-broken)
- [Cameroon Tribune : Ngondo 2021, le canton Deido prend le relais](https://cameroon-tribune.cm/article.html/43902/en.html/details_2)
- [Wikimedia Commons : photos de La Nouvelle Liberté](${PHOTOS})`;

const POSTS = [
  {
    id: "rond-point-deido-la-nouvelle-liberte-douala",
    language: "en",
    title: "Rond-point Deido and La Nouvelle Liberté: the giant made of scrap that became Douala's symbol",
    topic: "Stories",
    cover: "sunrise",
    coverImage: `{{image:${COVER}}}`,
    coverImageAlt: imageAlt(COVER, "en"),
    excerpt:
      "Twelve metres of salvaged car parts, wire and old machines, standing on one leg above Douala's busiest crossroads. The story of Joseph-Francis Sumégné's statue, from scandal to symbol, and how to see it.",
    content: `
Come into Douala from the Wouri bridge and the first thing to greet you is a giant. Twelve metres tall, standing on one leg, a globe balanced above its head and a round, smiling face like a sun: **La Nouvelle Liberté** ("The New Freedom") has watched over the **Rond-point Deido** since 1996. Many people in Douala still call it by its old nickname, the **Njo Njo de Deido**, the monster of Deido. That nickname tells half of its story; the postcards and logos that now carry its silhouette tell the other half.

# A crossroads at the gate of the city

The Rond-point Deido sits in **Deido**, one of the historic Duala cantons of the city, in the first district of Douala. It is where the road from the **Wouri bridge** (and from Bonabéri and the West and North-West regions beyond) meets the city: for many travellers, it is the gate of Douala. Taxis, *bend-skin* motorbikes, trucks and street sellers all turn around the statue, from early morning to late at night.

${figure(STREET, "en")}

Deido is also a place of tradition. It is one of the Duala cantons that take turns in the **Ngondo**, the great assembly and water festival of the Sawa peoples, held each year in early December; Deido hosted it in 2021.

# A statue made of what the city throws away

The statue was commissioned by **doual'art**, the contemporary art centre founded in Douala in 1991 by Marilyn Douala Manga Bell and Didier Schaub, as one of its first public art projects. The artist, **Joseph-Francis Sumégné**, was in residence in Douala from 1993 and the work was put up in the summer of **1996**.

Sumégné built it entirely from **salvage**: parts of cars and machines, electrical appliances and metal scraps, tied and woven together with wire and cables on a metal frame. The result is about **12 metres** high with a span of about 5 metres, on a concrete base, and weighs roughly 8 tonnes. It was assembled near the roundabout, with an engineer for the foundations.

# What it means

The pose is a nod to New York's Statue of Liberty, but turned around. In the artist's own reading, quoted by the critic Christian Hanussek, the hand that holds a torch stands for **violence and destruction**, while the other hand, the **hand of wisdom**, reaches up to the globe. Freedom, in this version, is not a gift set in bronze: it is a balance that has to be kept, every day, on one leg.

The materials matter too. A city's broken machines and discarded objects become a figure of hope: nothing and no one is useless, everything can be made new. That is why many in Douala now read the statue as a portrait of the city itself, noisy, inventive and always rebuilding.

# From scandal to symbol

At first, many people hated it. Critics called it ugly "rubbish art" and asked for a classic bronze instead. A local newspaper then turned the debate into an **ethnic** quarrel, attacking the artist for being from the West region (Sumégné is from Bamendjou) at a tense time before the 1997 elections. The artist and the organisers were threatened, the work could not be finished as planned and it suffered vandalism.

The statue stayed. Eleven years later, in **2007**, it was officially inaugurated during **SUD 2007**, the Salon Urbain de Douala, doual'art's public art festival, and donated to the city. Since then its silhouette has become one of the best-known images of Douala. In 2016 the press reported that much of its base had been covered with concrete for a beer advertisement, a reminder that public art needs people to look after it.

# The artist

Joseph-Francis Sumégné was born in **1951** in Bamendjou, in the West region. Self-taught, he has worked as a painter and sculptor since 1976, drawing on the engravings and tattoos he saw on his grandmother's body and on the royal houses of the West. He calls his technique of assembling, binding and weaving found materials **Jala'a**. His work has been shown at the Dakar Biennale (Dak'Art 2004, *Les neuf Notables*) and in the touring exhibition *Africa Remix*.

# Visiting tips

- **Look from the pavement.** The roundabout is one of the busiest junctions in Douala: do not cross to the centre island. The best views are from the edges of the roundabout, especially from the side of the road to the Wouri bridge.
- **Go early.** In the morning the light is softer and the traffic lighter; at midday the heat and the traffic are strong.
- **Photos.** Taking pictures for yourself is fine. Using photos of the statue commercially needs the author's permission under Cameroonian copyright law. Be discreet with photos of people and of the nearby naval base, and put your phone away when crossing.
- **Getting there.** Any taxi or *bend-skin* driver knows "Rond-point Deido". Agree on the fare before you get in.
- **Make a day of it.** Doual'art has filled the city with public artworks since 2007: ask around Bonanjo and Akwa, or look up doual'art's programme, to see more.

See more photos of the statue on [Wikimedia Commons](${PHOTOS}), and find places to visit, learn and work in Douala in [Zebron's Cameroon resources](https://zebron.org/cm/ressources).

${creditsSection([COVER, STREET], "en")}

# Sources
${SOURCES}`,
  },
  {
    id: "rond-point-deido-la-nouvelle-liberte",
    language: "fr",
    translationOf: "rond-point-deido-la-nouvelle-liberte-douala",
    title: "Le rond-point Deido et la Nouvelle Liberté : le géant de ferraille devenu symbole de Douala",
    topic: "Stories",
    cover: "sunrise",
    coverImage: `{{image:${COVER}}}`,
    coverImageAlt: imageAlt(COVER, "fr"),
    excerpt:
      "Douze mètres de pièces de voitures, de fils et de vieilles machines, debout sur une jambe au-dessus du carrefour le plus animé de Douala. L'histoire de la statue de Joseph-Francis Sumégné, du scandale au symbole, et comment la découvrir.",
    content: `
Quand on entre à Douala par le pont du Wouri, c'est un géant qui vous accueille. Douze mètres de haut, debout sur une jambe, un globe en équilibre au-dessus de la tête et un visage rond et souriant comme un soleil : **la Nouvelle Liberté** veille sur le **rond-point Deido** depuis 1996. Beaucoup de Doualais l'appellent encore par son vieux surnom, le **Njo Njo de Deido**, le monstre de Deido. Ce surnom raconte la moitié de son histoire ; les cartes postales et les logos qui portent aujourd'hui sa silhouette racontent l'autre moitié.

# Un carrefour à la porte de la ville

Le rond-point Deido se trouve à **Deido**, l'un des cantons historiques duala, dans le premier arrondissement de Douala. C'est là que la route du **pont du Wouri** (et, au-delà, de Bonabéri et des régions de l'Ouest et du Nord-Ouest) entre dans la ville : pour beaucoup de voyageurs, c'est la porte de Douala. Taxis, *bend-skin*, camions et vendeurs à la sauvette tournent autour de la statue du petit matin jusqu'à tard dans la nuit.

${figure(STREET, "fr")}

Deido est aussi un lieu de tradition. C'est l'un des cantons duala qui accueillent à tour de rôle le **Ngondo**, la grande assemblée et fête de l'eau des peuples sawa, chaque année début décembre ; Deido l'a accueilli en 2021.

# Une statue faite de ce que la ville jette

La statue est une commande de **doual'art**, le centre d'art contemporain fondé à Douala en 1991 par Marilyn Douala Manga Bell et Didier Schaub, et l'un de ses premiers projets d'art public. L'artiste, **Joseph-Francis Sumégné**, était en résidence à Douala depuis 1993, et l'œuvre a été dressée à l'été **1996**.

Sumégné l'a construite entièrement en **matériaux de récupération** : pièces de voitures et de machines, appareils électriques et ferraille, liés et tressés avec du fil de fer et des câbles sur une armature métallique. Le résultat mesure environ **12 mètres** de haut pour une envergure d'environ 5 mètres, sur un socle en béton, et pèse près de 8 tonnes. Elle a été assemblée tout près du rond-point, avec un ingénieur pour les fondations.

# Ce qu'elle veut dire

La pose fait un clin d'œil à la statue de la Liberté de New York, mais en la retournant. Selon l'artiste, cité par le critique Christian Hanussek, la main qui tient la torche symbolise **la violence et la destruction**, tandis que l'autre main, **la main de la sagesse**, s'élève vers le globe. La liberté, dans cette version, n'est pas un cadeau coulé dans le bronze : c'est un équilibre qu'il faut garder chaque jour, sur une seule jambe.

Les matériaux comptent aussi. Les machines cassées et les objets jetés d'une ville deviennent une figure d'espoir : rien ni personne n'est inutile, tout peut renaître. C'est pourquoi beaucoup de Doualais voient aujourd'hui dans la statue un portrait de leur ville, bruyante, inventive et toujours en reconstruction.

# Du scandale au symbole

Au début, beaucoup l'ont détestée. On l'a trouvée laide, « de l'art de poubelle », et certains réclamaient un bronze classique. Un journal local a ensuite transformé le débat en querelle **ethnique**, attaquant l'artiste parce qu'il était originaire de l'Ouest (Sumégné est de Bamendjou), dans le climat tendu d'avant l'élection de 1997. L'artiste et les organisateurs ont été menacés, l'œuvre n'a pas pu être achevée comme prévu et elle a été vandalisée.

La statue est restée. Onze ans plus tard, en **2007**, elle a été officiellement inaugurée pendant le **SUD 2007**, le Salon Urbain de Douala, festival d'art public de doual'art, et offerte à la ville. Depuis, sa silhouette est devenue l'une des images les plus connues de Douala. En 2016, la presse a rapporté qu'une grande partie de son socle avait été recouverte de béton pour une publicité de bière : un rappel que l'art public a besoin qu'on en prenne soin.

# L'artiste

Joseph-Francis Sumégné est né en **1951** à Bamendjou, dans la région de l'Ouest. Autodidacte, peintre et sculpteur depuis 1976, il s'inspire des scarifications et tatouages qu'il voyait sur le corps de sa grand-mère et des cases royales de l'Ouest. Il appelle **Jala'a** sa technique d'assemblage, de ligature et de tressage de matériaux trouvés. Ses œuvres ont été exposées à la Biennale de Dakar (Dak'Art 2004, *Les neuf Notables*) et dans l'exposition itinérante *Africa Remix*.

# Conseils pour la visite

- **Regardez depuis le trottoir.** Le rond-point est l'un des carrefours les plus chargés de Douala : ne traversez pas jusqu'au terre-plein central. Les plus belles vues sont depuis les bords du rond-point, surtout du côté de la route du pont du Wouri.
- **Venez tôt.** Le matin, la lumière est plus douce et la circulation plus calme ; à midi, la chaleur et les embouteillages sont forts.
- **Photos.** Prendre des photos pour soi ne pose pas de problème. Utiliser des photos de la statue à des fins commerciales demande l'autorisation de l'auteur selon la loi camerounaise sur le droit d'auteur. Soyez discret avec les photos de personnes et de la base navale voisine, et rangez votre téléphone pour traverser.
- **Y aller.** Tous les chauffeurs de taxi et de *bend-skin* connaissent « rond-point Deido ». Fixez le prix avant de monter.
- **Prolongez la visite.** Depuis 2007, doual'art a semé des œuvres d'art public dans toute la ville : renseignez-vous à Bonanjo et à Akwa, ou consultez le programme de doual'art, pour en voir d'autres.

Plus de photos de la statue sur [Wikimedia Commons](${PHOTOS}), et des lieux pour visiter, apprendre et travailler à Douala dans les [ressources Cameroun de Zebron](https://zebron.org/cm/ressources).

${creditsSection([COVER, STREET], "fr")}

# Sources
${SOURCES}`,
  },
];

run(seedBlogPosts(POSTS.map((post) => ({ ...post, countries: ["CM"] }))));
