import fs from 'node:fs';

import { describe, expect, it } from 'vitest';

import { FRENCH } from '../../src/app/core/i18n/fr';
import { FR_WORK } from '../../src/app/core/i18n/fr/work';
import { sourceOf } from '../../src/app/features/notifications/notification-list';
import { LINE_KINDS, Line, MISSING, REPEATS, Task, dayText, groupsOf, inOrder, newRequestId, rowsOf, withTask } from '../../src/app/features/work/work-model';

const TODAY = '2026-12-28';
const task = (id: string, more: Partial<Task> = {}): Task => ({
  id, title: id, note: '', assigneeUid: 'aline', assigneeName: 'Aline', byUid: 'brice', byName: 'Brice', own: false, due: '', high: false, repeat: 'none', state: 'todo',
  reason: '', comments: [], open: true, closedOn: '', revision: 1, ...more,
});
const line = (id: string, due = ''): Line => ({ kind: 'course', id, title: id, detail: '', due, link: '/' });

describe('My work: the list', () => {
  it('puts everything in its group, the urgent first, and leaves out empty groups', () => {
    const groups = groupsOf(
      [
        task('week', { due: '2027-01-04' }), task('after', { due: '2027-01-05' }), task('late', { due: '2026-12-27' }), task('b today', { due: TODAY }),
        task('z today', { due: TODAY, high: true }), task('free'), task('done', { due: '2026-12-01', open: false, state: 'done', closedOn: TODAY }),
      ],
      [line('approval'), line('a lesson', TODAY), line('old lesson', '2026-12-01')], TODAY,
    );
    expect(groups.map((group) => [group.id, group.entries.map((entry) => entry.task?.id ?? entry.line!.id)])).toEqual([
      ['late', ['old lesson', 'late']], ['today', ['z today', 'a lesson', 'b today']], ['waiting', ['approval']], ['soon', ['week']], ['later', ['after']], ['someday', ['free']], ['closed', ['done']],
    ]);
    expect(groupsOf([], [], TODAY)).toEqual([]);
  });

  it('follows a change without reading the list again', () => {
    const list = [task('a'), task('b')];
    expect(withTask(list, task('a', { state: 'doing' })).map((item) => item.state)).toEqual(['doing', 'todo']);
    expect(withTask(list, task('a', { open: false }), task('c')).map((item) => item.id)).toEqual(['a', 'b', 'c']);
    expect(withTask(list, task('d'))).toHaveLength(3);
  });

  it('shows My team with those who need help first', () => {
    const people = ['aline', 'brice', 'carine'].map((uid) => ({ uid, name: uid }));
    const tasks = [task('1', { due: '2026-12-01' }), task('2'), task('3', { assigneeUid: 'carine', state: 'blocked' })];
    expect(rowsOf({ today: TODAY, manager: true, people, teams: [], tasks }).map((row) => [row.uid, row.open, row.late, row.blocked])).toEqual([['carine', 1, 0, 1], ['aline', 2, 1, 0], ['brice', 0, 0, 0]]);
    expect(inOrder([task('free'), task('low', { due: TODAY }), task('top', { due: TODAY, high: true })]).map((item) => item.id)).toEqual(['top', 'low', 'free']);
  });

  it('writes a day without moving it to another time zone', () => {
    expect(dayText('2026-12-28', 'en', TODAY)).toMatch(/^Mon,? 28 Dec$/);
    expect(dayText('2027-01-04', 'en', TODAY)).toMatch(/^Mon,? 4 Jan 2027$/);
    expect(dayText('2026-12-28', 'fr', TODAY)).toBe('lun. 28 déc.');
    expect(dayText('', 'en')).toBe('');
  });

  it('names a new task as the server accepts it', () => {
    expect(newRequestId()).toMatch(/^[A-Za-z0-9]{16,40}$/);
    expect(newRequestId()).not.toBe(newRequestId());
  });

  it('is its own application under the bell', () => {
    expect(sourceOf({ id: 'work_1', kind: 'work' })).toBe('work');
  });
});

/** Texts that reach `t` through a variable: the coverage test cannot see them. */
describe('My work: French', () => {
  const words = FRENCH as Record<string, string>;
  const missing = (texts: string[]) => texts.filter((text) => !words[text]);
  const parameters = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

  it('has every message of the server, with the same parameters', () => {
    const messages = ['work-core.ts', 'work.ts'].flatMap((name) =>
      [...fs.readFileSync(`functions/src/${name}`, 'utf8').matchAll(/WorkError\("ZPLT-WRK-\d{3}", "([^"]+)"/g)].map((match) => match[1]));
    expect(new Set(messages).size).toBeGreaterThanOrEqual(22);
    expect(missing(messages)).toEqual([]);
    for (const message of messages) expect(parameters(words[message])).toEqual(parameters(message));
  });

  it('is shown as written here, not in the words of another application', () => {
    expect(Object.keys(FR_WORK).filter((text) => words[text] !== FR_WORK[text])).toEqual([]);
  });

  it('has the groups, kinds, tabs and links', () => {
    const groups = groupsOf([task('l', { due: '2026-01-01' }), task('t', { due: TODAY }), task('s', { due: '2027-01-01' }), task('x', { due: '2027-06-01' }), task('n'), task('c', { open: false })], [line('w')], TODAY);
    expect(groups).toHaveLength(7);
    const pages = fs.readdirSync('src/app/features/work').map((name) => fs.readFileSync(`src/app/features/work/${name}`, 'utf8')).join('\n');
    const written = [...pages.matchAll(/(?:label|text): (?:job\.contract \? )?'([^']+)'(?: : '([^']+)')?/g)].flatMap((match) => [match[1], match[2]].filter(Boolean));
    expect(written.length).toBeGreaterThan(15);
    expect(missing([...written, ...groups.map((group) => group.label), ...Object.values(LINE_KINDS).map((kind) => kind.label), ...Object.values(REPEATS), ...Object.values(MISSING)])).toEqual([]);
    expect(missing(['Employee', 'Independent contractor', 'Intern', 'Volunteer', 'My work', 'Your tasks, courses, approvals and requests in one list, and your job in this organization.'])).toEqual([]);
  });
});
