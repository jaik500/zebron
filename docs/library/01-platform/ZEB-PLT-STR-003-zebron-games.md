---
id: ZEB-PLT-STR-003
title: "Zebron Games: question bank, riddles, Risk It or Keep It, and live games (plan)"
application: Platform
type: Strategy or roadmap
version: 0.9
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-31
last_reviewed: 2027-01-01
next_review:
classification: Internal
language: en
---

# Zebron Games: question bank, riddles, Risk It or Keep It, and live games (plan)

**Status:** a plan. Built so far: sections 4.1 and 4.2 (released), the riddles of section 4 (released), and Risk It or Keep It (section 5, on zebron.org, closed until its questions are checked). The decisions are in section 12.

## 1. Summary for the owner

**The idea.** One bank of checked questions and riddles feeds every game on Zebron: Zebron Kids, the Quiz of the Week, a new game called **Risk It or Keep It**, and live games that a teacher, a manager or a family runs on a big screen while people answer on their phones.

**Why.** People get a reason to come back, and Zebron becomes useful in the same room: a class, an office, a birthday.

**A first improvement, then five steps, each released before the next begins.**

| Step | What people get | Prizes |
| --- | --- | --- |
| First: a more flexible quiz | The administrator chooses the number of questions and answers, so true or false works. Then several quizzes, some with a sponsor | As today: off |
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
| Quiz of the Week: always five questions with four answers, typed for each quiz, one quiz at a time; badges; prizes off | Step 1: choose from the bank instead of typing |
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
3. **No repeats:** a Quiz of the Week question is used once when there are prizes (section 4.1). In Risk It, a player does not meet the same question again within 90 days.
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

**Riddles in Zebron Kids: built on 1 January 2027, released on 2 January** (ZEB-PLT-RN-184). The owner chose them as the next game ("Riddles first"). What differs from the plan: the 60 riddles are written in the program (`features/kids/riddles.ts`) and not in a question bank, because the game does not need one to start; each age group has its own riddle of the day; and every riddle works in both languages. The owner confirmed on 1 January 2027 that the riddles were checked. The question bank in Admin and choosing from it in the Quiz of the Week are not built.

**In Zebron Kids:** a card **Riddles / Devinettes**, for both age groups. Ten riddles, three choices, large buttons. A wrong answer says "Try again", then offers a **hint**. The explanation follows. Stars are kept on the device, as in the other games. A **riddle of the day** is the same for everyone.

**How it keeps the promise to parents.** The riddles are published as a file that is part of the site, not read from a database. Zebron still learns nothing about the child, and the game works offline. A new batch of riddles goes out with a release.

**In the Quiz of the Week:** the administrator chooses five questions from the bank, by subject and difficulty, or types them as today. At least one can be a riddle. A separate Riddle of the Week is not needed: it would divide the same small audience.

### 4.1 A more flexible quiz (before step 1)

Today the numbers 5 and 4 are fixed in the program, and nobody can change them. The owner asked on 31 December 2026 that the administrator decides.

| Setting of each quiz | Choice | Starts at |
| --- | --- | --- |
| Number of questions | 3 to 20 | 5 |
| Answers for each question | 2 to 6, different for each question if wanted. **True or false** fills in both answers in the two languages | 4 |
| Right answers needed for the badge | From half to all | All |

- The numbers are fixed once the quiz is scheduled, so that everyone plays the same quiz.
- Every text that says "five" today shows the real number: the quiz page, the announcement, the results, Admin and the articles.
- Finished quizzes keep their five questions and their results.
- True and false always appear in that order. Other answers stay shuffled.

**One safeguard when prizes are on.** True or false is easy to guess. The chance that someone who guesses everything has all the answers right:

| Quiz | Chance by guessing |
| --- | --- |
| 5 questions with 4 answers | 1 in 1,024 |
| 5 true or false | 1 in 32 |
| 10 true or false | 1 in 1,024 |

With prizes on, Admin therefore refuses a quiz that is easier to guess than 1 in 1,000, says why, and asks for more questions or more answers. Prizes also always need all the answers right. Without prizes there is no such limit.

**Correcting a quiz.** The owner asked on 31 December 2026 that a mistake can be corrected while nobody has played.

| When | Today | Planned |
| --- | --- | --- |
| Before the opening time | **Back to draft** allows changes, but the opening time is lost and must be planned again | **Edit** directly. The opening time stays |
| Open, nobody has sent answers | Impossible: only **Withdraw this question** or **Cancel this quiz** | **Edit** everything except the opening time |
| Open, someone has sent answers | Withdraw a question (it counts as right for everyone), stay open longer, cancel | The same. Changing a question now would be unfair to those who answered |
| Closed | Withdraw a question until the check is over | The same |

- The administrator sees "Nobody has played yet: you can still change this quiz", or how many have played and why it is closed to changes.
- If someone sends answers while the administrator is typing, the change is refused with a clear message and nothing is lost: they can withdraw the question.
- Someone who opened the page before the change and answers after it is asked to load the corrected quiz first. Their answers are never compared with questions they did not see.
- After a change, the name of the person who checked must be confirmed again.
- Every change is recorded: who, when and which questions.

**Using a past quiz again**

- On a finished or cancelled quiz: **Use again** makes a new draft with the same questions, answers and explanations. All of it can be changed.
- In a draft: **Take from past quizzes** shows earlier questions, with a search, the date they were used and how many people had them right.
- The draft marks every question that was used before, with the date.
- **With prizes on,** a question used before is refused: its right answer has been public since that quiz closed. Without prizes there is no such limit, only the mark.
- The results, badges and streaks of the old quiz do not change.

This replaces rule 3 of section 3 for the Quiz of the Week: a question may be used again when no prize depends on it.

### 4.2 Several quizzes, and quizzes with a sponsor

**Built and released on 1 January 2027** (ZEB-PLT-RN-180). What differs from the plan: the button opens the list only when two or more quizzes can be played, otherwise the quiz itself; Admin keeps its name **Pick a Number**; and a quiz that is not the Quiz of the Week has **no prizes yet**.

**For members,** the button opens a **Quizzes** page:

~~~text
+--------------------------------+
|  Quizzes                       |
|                                |
|  OPEN NOW                      |
|  Quiz of the Week              |
|  5 questions, closes in 6 h    |
|  [ Play ]                      |
|                                |
|  Healthy teeth                 |
|  Sponsored by (name)           |
|  8 questions, closes Friday    |
|  [ Play ]                      |
|                                |
|  COMING SOON                   |
|  FINISHED: my results          |
+--------------------------------+
~~~

- Quiz of the Week is always first. A quiz already played says **Done**.
- Each quiz has its own address, so that an announcement or a sponsor's poster opens the right one.
- The streak counts the Quiz of the Week only. The other quizzes give their own badge.

**For administrators,** Admin → Quizzes is one list with filters (draft, planned, open, finished; with or without a sponsor). Each quiz has its own title, dates, questions, number of answers, prizes and page of results. **Use again** starts a new quiz from an old one (section 4.1).

| Rule | Why |
| --- | --- |
| Two Quizzes of the Week never overlap; other quizzes may | The streak stays clear |
| At most three quizzes open at once, a setting | A long list is not read, and each quiz gets fewer players |
| One announcement for each quiz, no reminders | People switch off notifications when there are too many |
| Prizes are a switch and a fixed budget **for each quiz**, and off at the start | A sponsor's money pays for that sponsor's quiz only |

**A quiz with a sponsor**

1. The sponsor signs the agreement and pays, or hands over the prizes, **before** the quiz is planned. Admin asks for the reference of the agreement and refuses to plan without it.
2. **"Sponsored by …"** with the logo shows in the list, on the quiz and on the results. A link to the sponsor's site is marked as such.
3. The sponsor may propose a **subject**. Zebron writes and checks the questions. No question advertises a product.
4. The sponsor receives **totals only**: how many opened, played and finished, and how many had all the answers right. Never names, numbers or a list of players.
5. The kinds of sponsor refused are those of ZEB-PLT-STR-002, section 10: alcohol, tobacco, betting, loans, political parties and others.

A sponsor cannot create a quiz alone. An organization that wants its own quiz for its members will use the live games of step 3.

**When:** the owner asked for it on 1 January 2027, before a first sponsor is certain. Members see no list until two quizzes are open.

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

**As built (2 January 2027, for staging first).** What differs from, or completes, the text above:

- **The questions are not in the code**, because the code can be read by anyone. They are in the database, loaded from a spreadsheet in Admin. 240 are written, 30 for each round, in English and French; no teacher has checked them yet.
- **The game is closed until an administrator writes the name of the person who checked the questions.** Loading a new list closes it again. It has its own switch, in Admin → Risk It or Keep It, not in the Control Center.
- **No practice games** beyond the three of the day: they would use up the questions.
- **Repeats.** A question does not come back within 90 days as long as there are enough. Three games a day use up the 30 questions of round 1 in about 10 days; then the one seen longest ago comes back. A larger bank (section 3) is the remedy.
- **The player's place counts while they choose**, so leaving keeps the points.
- **No badge and no prize.**
- People who have seen the questions in Admin play without a place in the ranking.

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
| Quiz documents (existing) | Gain the number of questions and answers, a kind (weekly or other), a title and a sponsor. Their identifier stops being the week, because two quizzes can fall in one week | As today |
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
| **A flexible quiz** | Section 4.1: number of questions and answers, true or false, badge, the safeguard, every text that says "five"; correcting a quiz nobody has played; using past quizzes again | A quiz of 8 questions, some of them true or false, was played to the end on staging; an open quiz was corrected before the first answer and refused after it; a past quiz was used again and still shows its own results |
| **Several quizzes** (when needed) | Section 4.2: the Quizzes page, Admin → Quizzes, sponsors | Two quizzes, one of them with an invented sponsor, ran at the same time on staging without mixing answers, badges or prizes |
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
| 11 | The flexible quiz (section 4.1, with corrections and past quizzes) now, before the rest? | **Accepted 31 December 2026** ("Build them"). Built, for staging first. It is small, and no quiz is planned yet, so nothing is disturbed |
| 12 | When do we build several quizzes and sponsors (section 4.2)? | **Accepted 1 January 2027** ("Build it now"). Built and released the same day; prizes in these quizzes are not built |
| 13 | Do we agree on the sponsor rules: paid before, questions by Zebron, totals only, always marked? | **Built this way** with decision 12. The owner can still change them |
| 14 | May a question from a past quiz be used again when prizes are on? | No: its answer is public. Without prizes, yes. Built this way with decision 11; the owner can still change it |
| 15 | Which game comes first? | **Riddles, decided 1 January 2027** ("Riddles first"). **Risk It or Keep It second, decided 2 January 2027** ("Yes, start it"); built, for staging first. The live games wait for a new decision |

## 13. Related documents

- ZEB-PLT-STR-002: Pick a Number and the Quiz of the Week
- `docs/KIDS-GAMES-PLAN.md`: Zebron Kids
- `docs/CAMEROON-LAUNCH-REWARDS-PROPOSAL.md`: the rewards program
- ZEB-POS-ARC-004: Report a problem in the till

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-31 | Zebron platform team (written with Claude) | First draft, from the owner's ideas of 31 December 2026 |
| 0.2 | 2026-12-31 | Zebron platform team (written with Claude) | The owner's remarks: the number of questions and answers is a setting (section 4.1); several quizzes and sponsors (section 4.2). Decisions 11 to 13 added |
| 0.3 | 2026-12-31 | Zebron platform team (written with Claude) | The owner's remarks: a quiz nobody has played can be corrected, also when it is open, and past quizzes can be used again (section 4.1). Decision 14 added |
| 0.4 | 2026-12-31 | Zebron platform team (written with Claude) | Decision 11 accepted by the owner and section 4.1 built. The other decisions are still open |
| 0.5 | 2027-01-01 | Zebron platform team (written with Claude) | Decision 12 accepted by the owner and section 4.2 built, without prizes |
| 0.6 | 2027-01-01 | Zebron platform team (written with Claude) | Section 4.2 released on zebron.org (ZEB-PLT-RN-180) |
| 0.7 | 2027-01-01 | Zebron platform team (written with Claude) | The owner chose the riddles as the next game; built in Zebron Kids for staging (section 4, decision 15) |
| 0.8 | 2027-01-01 | Zebron platform team (written with Claude) | The riddles are released (ZEB-PLT-RN-184) |
| 0.9 | 2027-01-02 | Zebron platform team (written with Claude) | The owner chose Risk It or Keep It as the next game; built for staging (section 5, decision 15) |
