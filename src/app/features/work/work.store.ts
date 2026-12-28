import { Injectable, inject, signal } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { I18nService } from '../../core/i18n/i18n.service';
import { firebaseFunctions } from '../../core/services/firebase-config';
import { Task, TeamPage, WorkPage, withTask } from './work-model';

type Data = Record<string, unknown>;

/** A refusal in the person's language, ending in its error ID (ZEB-PLT-ERR-001). */
class WorkFailure extends Error {}

/**
 * My work (ZEB-PLT-ARC-009) of one organization, for the tabs of the page:
 * provided by the page's frame. Everything goes through workAction; Firestore
 * is never read here. A tab opened again shows what it had, then the news.
 */
@Injectable()
export class WorkStore {
  private readonly i18n = inject(I18nService);

  readonly organizationId = signal('');
  readonly page = signal<WorkPage | null>(null);
  readonly team = signal<TeamPage | null>(null);
  readonly error = signal('');

  open(organizationId: string): void {
    if (organizationId === this.organizationId()) return;
    this.organizationId.set(organizationId);
    this.page.set(null);
    this.team.set(null);
    void this.load();
  }

  load = (): Promise<void> => this.read('load', this.page);
  loadTeam = (): Promise<void> => this.read('team', this.team);

  private async read<T>(op: string, into: { set: (value: T | null) => void }): Promise<void> {
    const id = this.organizationId();
    if (!id) return;
    this.error.set('');
    try {
      const value = await this.call<T>(op);
      if (id === this.organizationId()) into.set(value);
    } catch (error) {
      if (id === this.organizationId()) this.error.set(this.explain(error));
    }
  }

  async call<T>(op: string, data: Data = {}): Promise<T> {
    try {
      return (await httpsCallable<Data, T>(firebaseFunctions, 'workAction')({ organizationId: this.organizationId(), op, ...data })).data;
    } catch (error) {
      const { code, details } = (error ?? {}) as { code?: string; details?: { id?: string; template?: string; params?: Record<string, string | number> } };
      if (details?.id && details.template) throw new WorkFailure(`${this.i18n.t(details.template, details.params ?? {})} (${details.id})`);
      if (code === 'functions/permission-denied') throw new WorkFailure(this.i18n.t('My work is for the staff of the organization.'));
      throw new WorkFailure(this.i18n.t('Zebron could not be reached. Check your connection and try again.'));
    }
  }

  /** Sends a change of a task and shows its answer in both lists, without reading them again. */
  async change(op: string, data: Data): Promise<void> {
    const { task, next } = await this.call<{ task: Task; next?: Task | null }>(op, data);
    this.page.update((page) => {
      if (!page) return page;
      const tasks = withTask(page.tasks, task, next).filter((item) => item.assigneeUid === page.uid && item.state !== 'cancelled');
      return { ...page, tasks };
    });
    this.team.update((team) => {
      if (!team) return team;
      const shown = withTask(team.tasks, { ...task, left: !team.people.some((person) => person.uid === task.assigneeUid) }, next);
      return { ...team, tasks: shown.filter((item) => item.open && !item.own) };
    });
  }

  explain(error: unknown): string {
    return error instanceof WorkFailure ? error.message : this.i18n.t('Zebron could not be reached. Check your connection and try again.');
  }
}
