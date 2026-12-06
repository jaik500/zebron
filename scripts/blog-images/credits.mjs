/**
 * Where each image in scripts/blog-images comes from, and its licence.
 * Photos: Wikimedia Commons, resized (some cropped) and saved as WebP for
 * phones; CC BY-SA adaptations stay under the same licence. Infographics
 * (*.svg): drawn for Zebron.
 *
 * Checked on 6 December 2026. Rules for new images: Commons files under
 * public domain, CC0, CC BY or CC BY-SA (credit them here), Unsplash or
 * Pexels photos, or our own drawings. Cameroon's copyright law allows photos
 * of public artworks (e.g. La Nouvelle Liberté) for non-commercial use only,
 * so do not use one as the subject of a photo.
 */
const BY_SA_4 = { license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" };
const BY_SA_3 = { license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" };

export const IMAGE_CREDITS = {
  "cm-douala-airport.webp": {
    author: "Kianguebene",
    source: "https://commons.wikimedia.org/wiki/File:A%C3%A9roport_de_Douala_(cameroun).jpg",
    fr: "Aéroport international de Douala",
    en: "Douala International Airport",
    ...BY_SA_4,
  },
  "cm-yaounde-1-campus.webp": {
    author: "Bdx",
    source: "https://commons.wikimedia.org/wiki/File:Campus_University_of_Yaound%C3%A9_I_(2014)_view_from_scolarit%C3%A9_2.JPG",
    fr: "Campus de l'Université de Yaoundé I, à Ngoa-Ekellé (recadrée)",
    en: "University of Yaoundé I campus, Ngoa-Ekellé (cropped)",
    ...BY_SA_4,
  },
  "cm-fmsb-yaounde-entrance.webp": {
    author: "Neskar30",
    source: "https://commons.wikimedia.org/wiki/File:Universit%C3%A9_Yaound%C3%A9_I_porte_d%27entr%C3%A9e_facult%C3%A9_de_m%C3%A9decine.jpg",
    fr: "Entrée de la Faculté de médecine et des sciences biomédicales, Université de Yaoundé I",
    en: "Entrance of the Faculty of Medicine and Biomedical Sciences, University of Yaoundé I",
    ...BY_SA_4,
  },
  "cm-enam-yaounde.webp": {
    author: "Zeus007000",
    source: "https://commons.wikimedia.org/wiki/File:ENAM_CAMEROUN.jpg",
    fr: "Le bâtiment de l'ENAM à Yaoundé",
    en: "The ENAM building in Yaoundé",
    ...BY_SA_4,
  },
  "cm-yaounde-seven-hills.webp": {
    author: "Anne Emma POKA",
    source: "https://commons.wikimedia.org/wiki/File:Yaound%C3%A9,_Ville_aux_7_collines.jpg",
    fr: "Yaoundé, la ville aux sept collines, à la tombée de la nuit",
    en: "Yaoundé, the city of seven hills, at nightfall",
    ...BY_SA_4,
  },
  "cm-wouri-bridge-douala.webp": {
    author: "Alessandro Aceri",
    source: "https://commons.wikimedia.org/wiki/File:Pont_sur_le_Wouri_de_Douala.JPG",
    fr: "Le pont sur le Wouri, à l'entrée de Douala",
    en: "The bridge over the Wouri, at the entrance to Douala",
    ...BY_SA_3,
  },
  "cm-douala-street.webp": {
    author: "Minette Lontsie",
    source: "https://commons.wikimedia.org/wiki/File:Une_Rue_de_Douala.jpg",
    fr: "Une grande rue de Douala vue d'en haut",
    en: "A main street of Douala seen from above",
    ...BY_SA_4,
  },
};

/** The alt text of an image, in French or English. */
export function imageAlt(name, lang) {
  return IMAGE_CREDITS[name][lang];
}

/** A body image with its caption and credit: ![Caption. Photo: X, licence](url) */
export function figure(name, lang) {
  const c = IMAGE_CREDITS[name];
  return `![${c[lang]}. ${lang === "fr" ? "Photo :" : "Photo:"} ${c.author}, ${c.license}, Wikimedia Commons]({{image:${name}}})`;
}

/** An infographic drawn for Zebron. */
export function infographic(name, alt) {
  return `![${alt}]({{image:${name}}})`;
}

/** The "Photo credits" section listing the photos a post uses. */
export function creditsSection(names, lang) {
  const lines = names
    .filter((name) => IMAGE_CREDITS[name])
    .map((name) => {
      const c = IMAGE_CREDITS[name];
      return `- ${c[lang]} : [${c.author}](${c.source}), [${c.license}](${c.licenseUrl}), ${lang === "fr" ? "via Wikimedia Commons, redimensionnée" : "via Wikimedia Commons, resized"}`.replace(" : [", lang === "fr" ? " : [" : ": [");
    });
  const drawn = names.some((name) => name.endsWith(".svg"));
  if (drawn) lines.push(lang === "fr" ? "- Infographies : Zebron" : "- Infographics: Zebron");
  return `# ${lang === "fr" ? "Crédits photo" : "Photo credits"}\n\n${lines.join("\n")}`;
}
