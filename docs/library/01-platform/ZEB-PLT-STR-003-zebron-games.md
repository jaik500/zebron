---
id: ZEB-PLT-STR-003
title: "Zebron Games: question bank, riddles, Risk It or Keep It, and live games (plan)"
application: Platform
type: Strategy or roadmap
version: 0.1
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-31
last_reviewed: 2026-12-31
next_review:
classification: Internal
language: en
---

# Zebron Games: question bank, riddles, Risk It or Keep It, and live games (plan)

**Status:** a plan. Nothing in it is built. The decisions are in section 12.

## 1. Summary for the owner

**The idea.** One bank of checked questions and riddles feeds every game on Zebron: Zebron Kids, the Quiz of the Week, a new game called **Risk It or Keep It**, and live games that a teacher, a manager or a family runs on a big screen while people answer on their phones.

**Why.** People get a reason to come back, and Zebron becomes useful in the same room: a class, an office, a birthday.

**Five steps, each released before the next begins.**

| Step | What people get | Prizes |
| --- | --- | --- |
| 1. Question bank and riddles | Riddles in Zebron Kids; the Quiz of the Week is prepared from the bank, with riddles | None |
| 2. Risk It or Keep It | A game to play alone: keep your points or risk them all | None |
| 3. Live games for organizations and schools | A host, a big screen, answers on phones, a ranking | The organizer's own, handed over by them |
| 4. Private games | Birthdays, weddings and friends, with a link or a QR code | The organizer's own, handed over by them |
| 5. Prizes from Zebron | Only after the legal check | Small and fixed in advance |

**Four rules that never change**

1. **Playing is free.** Nobody pays, stakes or bets money or points to enter.
2. **Game points are not money.** They give a score and a place, and cannot be redeemed.
3. **Children never lose what they earned.** No risk game, no clock and no ranking in Zebron Kids.
4. **A person checks every question** before anyone plays it.

**What needs your attention**

- **Questions are the real work,** as in the plan of the number game. The software is reused; good questions in two languages are not.
- **Two games would compete.** "Pick a Number" (ZEB-PLT-STR-002) is planned and not built. We recommend building Risk It or Keep It first and letting its results decide about the other one.
- **The pilot shops come first.** "Report a problem" in the till and the day's figures are already promised. Step 1 is small enough to fit between them.

## 2. What we have, and what changed from your text

| Zebron today | Used for |
| --- | --- |
| Quiz of the Week: five questions typed for each quiz, badges, prizes off | Step 1: choose from the bank instead of typing |
| Zebron Kids: five games, with no account and no contact with the server while playing | Step 1: a sixth game, Riddles |
| Test Center: question banks for exams | Stays separate: exam questions must not appear in games |
| Rewards and prize points | Not used before step 5 |

| Your text | This plan | Why |
| --- | --- | --- |
| "Compete like they bet" | Free entry, always | Staking makes it betting: an authorization is likely to be needed, and parents and schools would leave |
| The ladder pays points that go to the wallet | Game points stay in the game | In the quiz 1 prize point is 1 FCFA. On this ladder one player would earn 25,600 FCFA in eight answers |
| Eight kinds of game | Two: the ladder and the quiz | One that people like is worth more than eight empty ones. Spin & Win, Mystery Box and Pick a Number with prizes depend on chance, which is where the law is strictest |
| Stars, achievements and a daily challenge for children | Stars and a riddle of the day, kept on the device; no streaks | A child should not feel punished for a day without a screen |
| A center where administrators create Kids activities without code | Riddles only, in the bank | Mazes, word search and the others each need their own program. They follow if the riddles are used |
| AI creates the games | Later, only as drafts that a person checks | A wrong answer costs more trust than a slow start |
| Paid packages | Later | First we must know that organizations use it |

## 3. The question bank

**One question** has: the text, two to four choices and an explanation, in English and French; the right answer; a kind; a subject; a difficulty from 1 to 5; an age group; a source; who wrote it and who checked it; and a status.

| Field | Values at the start |
| --- | --- |
| Kind | Question, riddle, picture riddle |
| Subject | General knowledge, Cameroon, Africa and the world, science, mathematics, technology, history, sport, language, riddles |
| Age group | 4–7, 8–12, 13 and over |
| Use | **Kids**, **Quiz of the Week**, **Risk It**, **Live games** |
| Status | Draft → Checked → In use → Withdrawn |

**Rules**

1. **The person who checks is not the person who wrote.** Their name is kept.
2. **A question with a ranking behind it is secret.** One shown in Zebron Kids or in a live game can be seen by anyone, so it is never used in the Quiz of the Week or Risk It.
3. **No repeats:** a Quiz of the Week question is used once. In Risk It, a player does not meet the same question again within 90 days.
4. **Copyright:** original questions, or facts in our own words. Never copied from a television show, a book or a website. Traditional riddles are allowed, in our own words.
5. **Wrong questions:** players can report one after answering. It is withdrawn the same day, and the explanation says so.
6. **Religion:** left out at the start. It needs checkers from each community.

**What the check catches.** From the examples in your text:

| Example | Problem | Corrected |
| --- | --- | --- |
| "What has four legs but cannot walk?" with a table **and** a chair as choices | Two right answers | Replace the chair with a bird, as in your second version |
| "Paul has three sisters. Each sister has one brother. How many children?" | Correct (4), but only if Paul has no other siblings | "Paul has exactly three sisters and no brothers…" |
| "A five-letter word becomes shorter when you add two letters" | Works in English only | English players only, or another riddle in French |

A riddle built on a play on words often cannot be translated. The bank therefore accepts a riddle in one language only, and the games show it only in that language.

**How many are needed**

| For | Questions |
| --- | --- |
| Riddles in Zebron Kids | 60 (30 for each age group) |
| Quiz of the Week | 5 a week: 20 for the first month |
| Risk It or Keep It, pilot | 240: 30 for each of the eight rounds |
| Live games, first collections | 120: six collections of 20 |

## 4. Step 1: riddles

**In Zebron Kids:** a card **Riddles / Devinettes**, for both age groups. Ten riddles, three choices, large buttons. A wrong answer says "Try again", then offers a **hint**. The explanation follows. Stars are kept on the device, as in the other games. A **riddle of the day** is the same for everyone.

**How it keeps the promise to parents.** The riddles are published as a file that is part of the site, not read from a database. Zebron still learns nothing about the child, and the game works offline. A new batch of riddles goes out with a release.

**In the Quiz of the Week:** the administrator chooses five questions from the bank, by subject and difficulty, or types them as today. At least one can be a riddle. A separate Riddle of the Week is not needed: it would divide the same small audience.

## 5. Step 2: Risk It or Keep It

**The game.** Eight questions, each harder. You begin with 100 points, and each right answer doubles them:

| Start | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 100 | 200 | 400 | 800 | 1,600 | 3,200 | 6,400 | 12,800 | 25,600 |

After each right answer you choose:

- **Keep my points:** the game ends and the points count.
- **Risk it:** the next question appears. A wrong answer or no answer in time, and the points of this game are lost.

**Before you choose, you see the subject and the difficulty of the next question,** never the question itself. That makes it a real decision and not a blind one.

~~~text
+--------------------------------+
|  Round 4 of 8                  |
|                                |
|        1,600 points            |
|                                |
|  Next: Geography, difficulty 4 |
|  Right: 3,200    Wrong: 0      |
|                                |
|  [ Keep my 1,600 points ]      |
|  [ Risk it for 3,200    ]      |
+--------------------------------+
~~~

**Rules**

| Subject | Rule |
| --- | --- |
| Time | 30 seconds for a question. No clock on the choice |
| Games | 3 ranked games a day; the best one counts |
| Ranking | Each week: the best game of the day, added up over the 4 best days |
| Equal scores | The same place |
| Names | A nickname, as in the Quiz of the Week |
| Age | 15 and over, as for the quiz's prizes, although there is none: a game about risk is not for children |
| Connection lost | The clock is on the server. A question that was shown is lost when its time is over; before that, the player can continue |
| Leaving during a choice | The points are kept |
| After each question | The right answer and the explanation |

**The look:** a ladder and Zebron's colors. No coins, no wheel, no slot-machine sounds, no "almost!". The two buttons have the same size, so that the page does not push people to risk.

**What it is not:** a copy of a television show. The name, the drawings, the music and the questions are our own. We do not use the word "Millionaire".

## 6. Steps 3 and 4: live games

**How it works**

1. The organizer chooses **Create a game**: a ready collection or their own questions, or both; quiz or Risk It; alone or in teams. Ready in about three minutes with a collection.
2. The big screen shows a **code and a QR code**. Players open zebron.org/play, type the code and a nickname, and wait.
3. The host presses **Next**. The question is on the big screen and the choices are on the phones.
4. After each question: the right answer, how many chose each answer, and the first five places.
5. At the end: the podium. The organizer hands over their own prize.

In a live Risk It, everyone answers the same question, and each player chooses **Keep** or **Risk it** on their phone. Those who keep stay in the ranking and watch.

| | Step 3: organizations and schools | Step 4: private |
| --- | --- | --- |
| Who creates | Staff role and above | Any member with a verified email, 18 and over |
| Who plays | Members, or anyone with the code if the organizer allows it | Anyone with the code |
| Players | Up to 100 | Up to 50 |
| An account to play | No | No |
| Kept afterwards | Results for 90 days, for the organizer | Deleted after 7 days |
| Where | The organization's Workspace | RondConnect |

**Players without an account** give a nickname only. We store no name, phone number or email. Nicknames pass the same insult check as reviews, and the host can remove a player.

**Children in a class:** the teacher runs the game, pupils use a nickname, and the results name nobody after the game. A game for under-13s shows no ranking below the first three. Before schools use it with pupils under 15, the question already open for EduCore about children's data must be answered.

**The organizer's prizes.** Zebron shows a line of text such as "First place: a cake". It never collects, holds or pays anything. There is no field for an entry fee, and the page says: **"Playing is free. Asking players for money is not allowed."** Each game can be reported.

**The connection.** People in the same room share a weak network. The phones receive only the choices, a few hundred bytes for each question; pictures appear on the big screen only.

## 7. Step 5: prizes from Zebron

Only after section 16.2 of ZEB-PLT-STR-002 is done: the check of the rules on games and prizes, in Cameroon and where the owner is based. Then the same model as the Quiz of the Week: a budget fixed and announced in advance, a fixed number of winners, small amounts. **The ladder never sets the value of a prize,** whatever its points.

## 8. How we know that it works

| Step | Continue when | Otherwise |
| --- | --- | --- |
| 1 | Riddles are opened at least as often as the middle Kids game in the first month (from the anonymous visit counts) | Improve the riddles; do not build other puzzles |
| 2 | 100 people finish a game in four weeks, and 40 of them play in the fourth | Ask them why, and stop there. Money would hide the problem |
| 3 | 5 organizations or teachers run a second game without our help | Keep it for them, and do not build step 4 |
| 4 | 20 private games in two months | Keep it simple, with no paid package |

In step 2 we also look at how often people keep and how often they risk, for each round. If nearly everyone always does the same, the questions are too easy or too hard.

## 9. Data, functions and security (technical)

| Collection | Holds | Browser access |
| --- | --- | --- |
| `gameQuestions/{id}` | The bank | Platform administrators read; written by a function |
| `gameCollections/{id}` | A ready set, or an organization's own | The organizer reads their own, with answers |
| `ladderGames/{id}` | One Risk It game: round, points, question shown, time | None: the function returns what the player may see |
| `ladderWeeks/{week}` | The ranking, first 50 | Signed-in people read |
| `liveGames/{id}` | State for the players: phase, choices, totals; never the right answer before the end of the question | Read with the code |
| `liveGames/{id}/answers/{player}` | One answer for each question | None |

- **The server decides everything:** right or wrong, time, points. Tests prove that no reply contains an answer before the question is over.
- **Choices are shuffled** for each player in Risk It.
- **Reuse:** `Question`, `questionProblems` and nicknames from `weekly-quiz-core.ts`; `hasHardLanguage` from `reviews-policy.ts`; the round maker of `kids-games.ts`, which receives the exported file. No second quiz engine.
- **Players without an account** get a random token kept on their phone and checked by the function. How they read `liveGames` without an account is to be proven in a small trial before step 3 begins.
- **Security rules:** the compiled size is close to its limit. Reads stay simple and every write goes through a function.
- **A new application key** `games` lets the Control Center switch it off, for everyone or for one organization.

**Running costs, estimated and not measured.** A live game of 100 players and 15 questions is about 1,500 answers and 6,000 reads: less than 2 US cents. Risk It with 1,000 games a day should stay close to the 18 US dollars a month estimated for the number game. Both are measured on staging before release.

## 10. Risks

| Risk | What we do |
| --- | --- |
| It looks like gambling | Free, no redeemable points, no slot-machine look, 15 and over for Risk It, no pressure on the button |
| An organizer collects money from players | No field for it, a clear sentence, a report button; the game is closed and the organizer loses the right to create |
| Wrong or unfair questions | Two people, a report button, withdrawal the same day |
| Not enough questions | A step does not open below the number of section 3 |
| Cheating with a second phone | No prizes in Risk It, so little reason. In a room, the host sees the players |
| Rude nicknames on a big screen | Check of words, **Remove**, and the host sees the list before starting |
| A television company complains | Our own name, look and questions; no "Millionaire" |
| Other work waits | Decision 1 |

## 11. Phases

Each phase is tested on staging in English and French on a phone, documented with articles, manuals and training guides, and released before the next.

| Phase | What is done | Finished when |
| --- | --- | --- |
| **0. Prepare** | Decisions 1 to 6; a teacher's price for each checked question; 10 riddles tried with a few children | You have the price and have seen the riddles |
| **1. Bank and riddles** | Admin → Question bank (write, check, withdraw, import from a spreadsheet); Riddles in Zebron Kids; choosing from the bank in the Quiz of the Week | 60 riddles are live and one quiz was prepared from the bank |
| **2. Risk It or Keep It** | The game, the weekly ranking, reports, the numbers of section 8 | Four weeks played and a report written |
| **3. Live games, organizations** | The trial with phones without an account; create, host, play, results; six collections | A real class or office played on staging, then on zebron.org |
| **4. Live games, private** | Creation by members, birthday collections, deletion after 7 days | The measures of section 8 |
| **5. Prizes** | The legal check, then a short plan of its own | Your decision |

**Later, only if people ask:** picture and sound questions, other puzzles for children, questions proposed by members, AI drafts, sponsors, paid packages.

## 12. Decisions for the owner

| No. | Question | Recommendation |
| --- | --- | --- |
| 1 | When do we start? | Step 1 after "Report a problem" in the till; step 2 after the first pilot shop is running |
| 2 | Is playing always free, with no stake of money or points? | Yes |
| 3 | Are game points separate from reward and prize points, and never redeemable? | Yes |
| 4 | Risk It or Keep It before Pick a Number? | Yes. It needs fewer rules, and its results tell us whether the other is worth building |
| 5 | A wrong answer loses everything, as you described? | Yes, for the pilot. A safe step, for example at 1,600 points, can be added if people stop too early |
| 6 | Risk It for 15 and over, and no risk game in Zebron Kids? | Yes |
| 7 | Who writes and who checks the questions? | We prepare drafts; a paid teacher checks. The same person as for the Quiz of the Week |
| 8 | The name: Risk It or Keep It; in French "Tu gardes ou tu risques ?" | Yes. Check first that nobody uses it for a game |
| 9 | May people play a live game without an account? | Yes, with a nickname only. Otherwise birthdays and classes will not work |
| 10 | Is it free for organizations? | Yes, until at least five use it regularly. Then decide the package |

## 13. Related documents

- ZEB-PLT-STR-002: Pick a Number and the Quiz of the Week
- `docs/KIDS-GAMES-PLAN.md`: Zebron Kids
- `docs/CAMEROON-LAUNCH-REWARDS-PROPOSAL.md`: the rewards program
- ZEB-POS-ARC-004: Report a problem in the till

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-31 | Zebron platform team (written with Claude) | First draft, from the owner's ideas of 31 December 2026 |
