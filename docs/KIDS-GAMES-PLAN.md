# Zebron Kids: educational games plan

- **Status:** on zebron.org with 5 games (Market sums added 6 December 2026; the jigsaw puzzle with the map of Cameroon, 27 December 2026). Written 6 December 2026.
- **Owner decisions pending:** see "Open questions" at the end. Everything
  else below is a default chosen while the owner was away; change it freely.

## 1. Goal

Free, short, original learning games for children in the United States and
Cameroon, on the Zebron website, that a parent or teacher can hand to a child
on a phone without creating anything, signing in to anything or worrying about
what the child sees.

## 2. Ages

| Band | Name on the page | What fits |
| --- | --- | --- |
| 4–7 | Petits / Little ones | Counting to 10, first letters, pictures, one tap per answer, no reading needed beyond a word |
| 8–12 | Grands / Big kids | Arithmetic, vocabulary in the other language, geography and culture quizzes |

Each game card shows its age band. Nothing asks the child's age.

## 3. Subjects

1. Reading and letters (first letter of a word, then syllables, then short words)
2. Numbers and arithmetic (counting, then adding and taking away, then times tables)
3. French and English vocabulary (the child learns the language they do not play in)
4. Cameroon geography and culture (regions and capitals, the flag, languages, landmarks)

## 4. Languages

- French and English, every word of the games in both.
- **/cm/jeux** is French first (like /cm): the visit switches to French unless
  the person chose English.
- **/kids** follows the site language (English unless French was chosen).
- Word games use their own word list for each language (a French child gets
  *ananas* for A, an English child gets *apple*), not a translation.

## 5. Where the games live

| Address | What |
| --- | --- |
| `/kids` | Games landing page (site language) |
| `/kids/<game>` | A game, English address (`count`, `letters`, `cameroon`, `market`, `puzzle`, `riddles`) |
| `/cm/jeux` | Same landing page, French first, for Cameroon |
| `/cm/jeux/<jeu>` | A game, French address (`compter`, `lettres`, `cameroun`, `marche`, `puzzle`, `devinettes`) |
| `/jeux`, `/games` | Redirect to `/cm/jeux` and `/kids` |

Linked from the global home page (a band under "Explore Zebron"), the Cameroon
front door (/cm, under Explorer) and the Apps page. The two landing pages are
rendered on the server and are in the sitemap; the game pages render in the
browser (each round is random).

## 6. Phone first, offline where cheap

- Designed at 375 px first; big buttons, one question per screen.
- Pictures are emoji and drawn shapes: same look on every phone, and no
  licences to clear. The puzzle has six light drawings made for Zebron
  (6 to 17 KB each), kept on the device once opened.
- No data from the server: a game is plain code. Once Zebron is installed (or
  a page has been opened once) the service worker already keeps the code, so
  the games work offline.

## 7. Children's privacy (the rule for every game)

- **No accounts.** The games never ask to sign in and never read who is
  signed in.
- **No personal data.** Nothing is typed by the child in a game: no names, no
  ages. The search box above the games only filters the cards in the browser;
  what is typed there is never sent, kept or logged.
- **No chat.** The help assistant ("Ask for help") is hidden on /kids and
  /cm/jeux pages. No community, comments or sharing links inside the games.
- **No ads, no sponsored placements, no outside trackers.** Zebron loads no
  analytics today; the games must stay that way even if analytics come to the
  rest of the site (exclude these routes).
- **Progress only on the device:** the best score of each game is kept in the
  browser (`localStorage`, key `zebron.kids.progress`), never sent anywhere.
  A **Clear my stars** button removes it.
- **COPPA (US):** with no collection of personal information from children,
  no persistent identifier sent to a server and no third-party trackers, the
  games collect nothing that COPPA covers. Keep it that way: any feature that
  sends anything about a child (accounts, saved progress online, teacher
  classes, voice recording) needs verifiable parental consent first and a
  privacy review before it is built.
- **Cameroon:** Law No. 2024/017 of 23 December 2024 on personal data
  protection has rules on children's data. Question for the lawyer (below).

## 8. Accessibility

- Touch targets at least 56 px (larger than the 44 px minimum), wide spacing.
- High contrast text; colour is never the only signal (a ✓ or ✗ and words too).
- No flashing, no auto-playing motion; small animations are off when the
  device asks for reduced motion.
- **No sound in this version.** Sound will be optional (off by default, a
  visible switch) when it comes; read-aloud would use the browser's own
  voices, which send nothing to Zebron.
- No time limits, no lives, no losing: a wrong answer says "Try again" and the
  child keeps going. The score counts answers right on the first try.
- Screen readers: every picture has a text label; the question and feedback
  are announced (`aria-live`).

## 9. Game ideas (all original)

All games are Zebron's own: no names, characters, art, music, levels or look
taken from any existing game.

| # | Game (FR / EN) | Ages | Subject | Status |
| --- | --- | --- | --- | --- |
| 1 | **Compte les fruits / Count the fruit**: how many mangoes, bananas, avocados…? Tap the number. | 4–7 | Numbers | **Built** |
| 2 | **La première lettre / First letter**: a picture and its word with the first letter hidden; tap the letter. | 4–7 | Letters | **Built** |
| 3 | **Tour du Cameroun / Cameroon tour**: the 10 regions and their capitals, the flag, the languages, Mount Cameroon. | 8–12 | Geography and culture | **Built** |
| 4 | **Au marché / Market sums**: add up market prices in FCFA (plantains, tomatoes, bread, beignets…), then work out the change from a 500 coin or a 1 000, 2 000 or 5 000 note. Questions 1–4: two items; 5–7: two items and change; 8–10: three items and change. Prices are multiples of 25 FCFA, shown in the site's FCFA format (`formatMoney`). | 8–12 | Arithmetic | **Built** |
| 5 | **Mots jumeaux / Word twins**: match a French word to its English twin (pairs of cards). | 8–12 | Vocabulary | Idea |
| 6 | **Les formes / Shapes**: find the circle, triangle, square in a simple picture. | 4–7 | Shapes, words | Idea |
| 7 | **La carte / The map**: tap the region on a drawn map of Cameroon (and of the 50 US states). | 8–12 | Geography | Cameroon built as a map puzzle (11, §12); US states: idea |
| 8 | **Petit à grand / Small to big**: put 3–5 numbers or animals in order. | 4–7 | Numbers | Idea |
| 9 | **Les tables / Times tables**: a calm practice of one table at a time, with stars. | 8–12 | Arithmetic | Idea |
| 11 | **Puzzle / Jigsaw puzzle**: 4, 9, 16 or 25 interlocking pieces; six drawings by category (Cameroon, nature, school and sport). See §12. | 4–12 | Shapes, observation | **Live** |
| 12 | **Devinettes / Riddles**: 30 riddles for each age group, a hint after a wrong answer, an explanation, a riddle of the day. Plan: ZEB-PLT-STR-003, section 4. | 4–12 | Thinking, reading | **Built**, staging only; a person must check the riddles first |
| 10 | **Syllabes / Syllables**: build a word from two or three syllable tiles. | 4–7 | Reading | Idea |

## 10. How a game is built (for developers)

- Code: `src/app/features/kids/`. Pure logic and word lists in
  `kids-games.ts` (no Angular, unit-tested in `tests/unit/kids-games.test.ts`),
  text in `kids-games.i18n.ts` (French and English objects, not the `| t`
  dictionary, like the Cameroon pages), pages in `kids-home.component.ts` and
  `kids-game.component.ts`.
- A game is a `KidsGame` entry (slugs, age band, icon) plus a round maker
  `(language, random) => KidsRound`: a prompt, a picture, 3 choices and the
  answer (`pictures` for several different pictures). Each game is 10 rounds.
  Money uses the site's `formatMoney` (`core/country/money.ts`).
- Add a game: add it to `KIDS_GAMES`, write its round maker and tests, add its
  title and text in both languages. The landing page and routes pick it up.

## 11. Open questions for the owner

1. **Lawyer: Cameroon Law No. 2024/017** (personal data protection, 23 Dec
   2024): do on-device-only games with no accounts need any notice,
   declaration to the authority or parental consent? Does the age of consent
   it sets change anything if we later add accounts?
2. **Lawyer / owner: COPPA.** Confirm that "no personal information, no
   trackers, progress only on the device" is how Zebron wants to stay, and
   whether a short children's privacy notice on /kids is wanted (a draft line
   is on the landing page).
3. **Name:** "Zebron Kids" / "Zebron Jeunes"? (Used now: *Zebron Kids* and
   *Jeux Zebron*.)
4. **Addresses:** keep `/kids` and `/cm/jeux`, or one address for both?
5. **Production:** the games are on staging only until you say so.
6. **Sound and read-aloud:** wanted for the 4–7 games? (Needs recorded or
   browser voices in both languages.)
7. **Next games:** which of ideas 5–10 next? (4, Market sums, was chosen and
   built.) Suggested: 5 (word twins). A dollar version of the market for /kids?
   Prices are typical, not checked market by market: adjust them if they look
   wrong for your town (`MARKET_ITEMS` in kids-games.ts).
8. **US content:** a US geography game (states and capitals) to match the
   Cameroon one?
9. **Schools:** do teachers want a printable sheet or a "class mode" later?
   (Class mode with accounts would need parental consent; see 1 and 2.)

## 12. The jigsaw puzzle: what comes next

The owner asked for a puzzle and gave these ideas on 27 December 2026.
Nothing below is built unless it says so.

| Idea | Where it stands |
| --- | --- |
| Levels Easy, Medium, Hard, Expert | **Built**: 4, 9, 16 and 25 pieces, all open |
| Categories | **Built** with six pictures: Cameroon, nature, school and sport. African culture, technology and landmarks need more drawings |
| Map of Cameroon: put the 10 regions back | **Live**, with the capital of each region. Map: geoBoundaries (Cameroon ADM1), after NordNordWest and Ji-Elle on Wikimedia Commons, Creative Commons Attribution 3.0: the credit under the puzzle must stay |
| Statue of Rond-Point Deïdo (La Nouvelle Liberté) | Asked by the owner. A modern artist's work (Joseph-Francis Sumégné, 1996). As reported by Wikimedia, section 32 of Law No. 2000/011 allows pictures of works in public places by photo or film, and not for profit without the author: ask the artist or doual'art before drawing it |
| Puzzle of the day, badges | Suggested next: the same picture for everyone by date, kept on the device |
| Clock | Only as a choice, for ages 8 to 12 (rule: no time limits, §8) |
| **No payment for games** | Decided by the owner |
| Points that open Hard and Expert | The owner's idea for later. Possible with the stars on the device, without an account |
| Points that open other Zebron features | The owner's idea for later. Needs an account: outside Zebron Kids (§7) |
| Playing against others, leaderboards, tournaments, prizes, own photos | Not in Zebron Kids: accounts and children's data (§7), and a lawyer's check for prizes. Could be a separate game for adults |
