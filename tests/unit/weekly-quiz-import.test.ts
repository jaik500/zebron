import { describe, expect, it } from 'vitest';

import { CHOICES, QUESTIONS, questionProblems, questionsFrom } from '../../functions/src/weekly-quiz-core';
import { questionTemplate, readQuestions, readText, withImported } from '../../src/app/features/admin/pages/quiz/quiz-import';

const LIMITS = { questions: QUESTIONS, choices: CHOICES };
const HEADER = questionTemplate(LIMITS).split('\r\n')[0];
/** One line with the columns of the model file. */
const line = (question: string, choices: string[], answer: string, explanation = 'Because') =>
  [question, question && `${question} fr`, ...Array.from({ length: 6 }, (_, i) => [choices[i] ?? '', choices[i] ? `${choices[i]} fr` : '']).flat(), answer, explanation, explanation && `${explanation} fr`].join(',');
const read = (...lines: string[]) => readQuestions([HEADER, ...lines].join('\r\n'), LIMITS);
const blank = () => questionsFrom([]);

describe('questions of the weekly quiz from a spreadsheet', () => {
  it('leaves the examples of the model file out', () => {
    const file = readQuestions(questionTemplate(LIMITS), LIMITS);
    expect(file.questions).toEqual([]);
    expect(file.error).toContain('no question');
    expect(file.ignored).toEqual([]);
  });

  it('reads complete questions the server accepts, each with its own number of choices', () => {
    const file = read(line('Capital?', ['Douala', 'Yaounde', 'Buea'], '2'), '', line('Sky is blue', ['True', 'False'], 'a'), line('Third', ['x', 'y'], '2'));
    expect(file.notes).toEqual([]);
    expect(file.questions.map((question) => [question.line, question.choices.length, question.answer])).toEqual([[2, 3, 1], [4, 2, 0], [5, 2, 1]]);
    expect(questionProblems(questionsFrom(file.questions))).toEqual([]);
  });

  it('accepts French column names, semicolons, quotes and the encoding of Excel', () => {
    const text = 'Question (anglais);Question (français);Choix 1 (anglais);Choix 1 (français);Choix 2 (anglais);Choix 2 (français);Bonne réponse;Explication (anglais);Explication (français);Note\n'
      + '"Who said ""yes""; and why?";Élève ?;One;Été;Two;Deux;1;E;É;x';
    const bytes = Uint8Array.from(text, (character) => character.charCodeAt(0));
    const file = readQuestions(readText(bytes.buffer), LIMITS);
    expect(file.questions[0]).toMatchObject({ text: { en: 'Who said "yes"; and why?', fr: 'Élève ?' }, choices: [{ en: 'One', fr: 'Été' }, { en: 'Two', fr: 'Deux' }], answer: 0 });
    expect(file.ignored).toEqual(['Note']);
  });

  it('keeps a question with a missing part and names the line', () => {
    const file = read(line('No answer', ['a1', 'b1'], ''), line('Wrong number', ['a1', 'b1'], '3'), line('One choice', ['a1'], '1', ''));
    expect(file.questions.map((question) => question.answer)).toEqual([-1, -1, 0]);
    expect(file.questions[2].choices).toHaveLength(2);
    expect(file.notes).toEqual([
      { line: 2, text: 'The right answer is missing.' },
      { line: 3, text: 'The right answer “3” is not the number of a choice.' },
      { line: 4, text: 'Write at least 2 choices.' },
      { line: 4, text: 'The explanation is missing in English or in French.' },
    ]);
  });

  it('keeps the right answer when an empty choice comes before it', () => {
    const file = read(line('Gap', ['a1', '', 'c1'], '3'));
    expect(file.questions[0].choices[file.questions[0].answer].en).toBe('c1');
  });

  it('asks to check an answer that is also the words of another choice', () => {
    const file = read(line('2 + 1?', ['1', '3', '4'], '3'));
    expect(file.questions[0].answer).toBe(2);
    expect(file.notes[0].text).toContain('was read as choice number 3, “4”');
  });

  it('says when a text was cut', () => {
    const file = read(line('Long', ['a'.repeat(170), 'b'], '1'));
    expect(file.questions[0].choices[0].en).toHaveLength(160);
    expect(file.notes[0].text).toBe('Choice 1 in English was longer than 160 characters and has been cut.');
  });

  it('refuses an Excel file and a file without column names', () => {
    expect(readQuestions('PK\u0003\u0004', LIMITS).error).toContain('CSV UTF-8');
    expect(readQuestions('a,b\n1,2', LIMITS).error).toContain('must name the columns');
  });
});

describe('adding them to the draft', () => {
  const two = read(line('One', ['a', 'b'], '1'), line('Two', ['a', 'b'], '1')).questions;

  it('takes the place of empty questions and fills up to the smallest quiz', () => {
    const result = withImported(blank(), two, false, LIMITS);
    expect(result).toMatchObject({ added: 2, skipped: 0, tooMany: false });
    expect(result.questions.map((question) => question.text.en)).toEqual(['One', 'Two', '']);
  });

  it('adds after the questions already typed, never the same one twice', () => {
    const typed = [{ ...blank()[0], text: { en: 'two', fr: '' } }, ...blank()];
    const result = withImported(typed, two, false, LIMITS);
    expect(result).toMatchObject({ added: 1, skipped: 1 });
    expect(result.questions.map((question) => question.text.en)).toEqual(['two', 'One', '']);
  });

  it('replaces them when asked', () => {
    const typed = [{ ...blank()[0], text: { en: 'Old', fr: '' } }];
    expect(withImported(typed, two, true, LIMITS).questions.map((question) => question.text.en)).toEqual(['One', 'Two', '']);
  });

  it('says when there are more questions than a quiz may have', () => {
    const many = Array.from({ length: 21 }, (_, i) => ({ ...two[0], text: { en: `Q${i}`, fr: '' } }));
    expect(withImported(blank(), many, false, LIMITS).tooMany).toBe(true);
  });
});
