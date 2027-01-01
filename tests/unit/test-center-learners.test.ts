import '@angular/compiler';
import { createEnvironmentInjector, EnvironmentInjector, Injector, signal } from '@angular/core';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({
  getDocs: vi.fn(),
  profile: vi.fn(),
  directory: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
  Timestamp: class {},
  collection: (_db: unknown, name: string) => name,
  where: (field: string, _op: string, value: unknown) => [field, value],
  query: (name: string, ...filters: unknown[]) => ({ name, filters }),
  getDocs: fake.getDocs,
}));
vi.mock('firebase/functions', () => ({ httpsCallable: () => fake.profile }));
vi.mock('../../src/app/core/services/firebase-config', () => ({ firestore: {}, firebaseFunctions: {} }));
vi.mock('../../src/app/features/training-groups/training-group.service', () => ({ TrainingGroupService: class {} }));
vi.mock('../../src/app/core/services/partner-organization-context.service', () => ({ PartnerOrganizationContextService: class {} }));
vi.mock('../../src/app/core/i18n/i18n.service', () => ({ I18nService: class {} }));

import { I18nService } from '../../src/app/core/i18n/i18n.service';
import { PartnerOrganizationContextService } from '../../src/app/core/services/partner-organization-context.service';
import { TestCenterLearnerDashboardComponent } from '../../src/app/features/test-center/pages/learner-dashboard/test-center-learner-dashboard.component';
import { TestCenterLearnersComponent } from '../../src/app/features/test-center/pages/learners/test-center-learners.component';
import { TestCenterLearnersService } from '../../src/app/features/test-center/services/test-center-learners.service';
import { TrainingGroupService } from '../../src/app/features/training-groups/training-group.service';

const files = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return files(path);
    return entry.name.endsWith('.ts') ? [path] : [];
  });

/** Names a file takes from the Firebase packages and then asks Angular for. */
function injectedFromFirebase(source: string): string[] {
  // Most files have neither: a plain search first keeps the test quick.
  if (!source.includes('inject(') || !/(?:@angular\/fire|firebase)\//.test(source)) return [];
  const names = [...source.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"](?:@angular\/fire|firebase)\/[^'"]+['"]/g)]
    .flatMap(([, list]) => list.split(','))
    .map((name) => name.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop() ?? '')
    .filter(Boolean);
  return names.filter((name) => new RegExp(`\\binject\\(\\s*${name}\\b`).test(source));
}

describe('Firebase in the app', () => {
  it('is never injected: Angular has no provider for it, and the page stays blank (NG0201)', () => {
    const wrong = files('src/app').flatMap((path) =>
      injectedFromFirebase(readFileSync(path, 'utf8')).map((name) => `${path}: inject(${name}); use core/services/firebase-config`),
    );
    expect(wrong).toEqual([]);
  });

  it('is noticed when it is injected', () => {
    expect(injectedFromFirebase("import {\n  Firestore,\n  doc\n} from 'firebase/firestore';\nx = inject(Firestore);")).toEqual(['Firestore']);
    expect(injectedFromFirebase("import { Auth as A } from 'firebase/auth';\nx = inject( A );")).toEqual(['A']);
    expect(injectedFromFirebase("import { doc } from 'firebase/firestore';\nx = inject(Router);")).toEqual([]);
  });
});

describe('Test Center learners', () => {
  const date = (day: number) => new Date(2027, 0, day);
  const row = (id: string, userId: string, scorePercentage: number, day: number) => ({
    id,
    data: () => ({ organizationId: 'org-a', userId, quizId: 'quiz', quizName: 'Quiz', scorePercentage, completedAt: date(day) }),
  });

  function service(): TestCenterLearnersService {
    return createEnvironmentInjector(
      [
        { provide: TrainingGroupService, useValue: { loadDirectory: fake.directory } },
        { provide: TestCenterLearnersService, useFactory: () => new TestCenterLearnersService() },
      ],
      Injector.NULL as EnvironmentInjector,
    ).get(TestCenterLearnersService);
  }

  beforeEach(() => {
    fake.getDocs.mockReset();
    fake.profile.mockReset();
    fake.directory.mockReset();
  });

  it('lists active members with one query, limited to the organization', async () => {
    const person = { email: '', role: 'org_member', active: true };
    fake.directory.mockResolvedValue([
      { ...person, userId: 'u1', name: 'Ada' },
      { ...person, userId: 'u2', name: 'Ben' },
      { ...person, userId: 'u3', name: 'Left', active: false },
    ]);
    fake.getDocs.mockResolvedValue({ docs: [row('r1', 'u1', 50, 1), row('r2', 'u1', 81, 2), row('r3', 'u3', 10, 1)] });

    const learners = await firstValueFrom(service().getLearners('org-a'));

    expect(fake.getDocs.mock.calls).toEqual([[{ name: 'quizResults', filters: [['organizationId', 'org-a']] }]]);
    expect(learners).toHaveLength(2);
    expect(learners[0]).toMatchObject({ name: 'Ada', assessmentCount: 2, averageScore: 66, latestScore: 81, status: 'active' });
    expect(learners[1]).toMatchObject({ name: 'Ben', assessmentCount: 0, averageScore: null, latestScore: null, status: 'not-started' });
  });

  it('opens with the organization of the address (the one the route guard sets)', () => {
    const getLearners = vi.fn(() => of([]));
    const organization = { id: 'org-a', name: 'Academy' };
    const page = createEnvironmentInjector(
      [
        { provide: TestCenterLearnersService, useValue: { getLearners } },
        { provide: TrainingGroupService, useValue: { loadGroupFilter: async () => null } },
        { provide: I18nService, useValue: {} },
        { provide: PartnerOrganizationContextService, useValue: { organization: signal(organization), organizationId: signal('org-a') } },
      ],
      Injector.NULL as EnvironmentInjector,
    ).runInContext(() => new TestCenterLearnersComponent());

    expect(getLearners).toHaveBeenCalledWith('org-a');
    expect(page.organizationName()).toBe('Academy');
    expect(page.error()).toBeNull();
  });

  it("redraws the learner's page when the answer arrives (signals, there is no zone.js)", () => {
    const params = convertToParamMap({ organizationId: 'org-a', userId: 'u1' });
    const open = (answer: unknown) => {
      const page = createEnvironmentInjector(
        [
          { provide: TestCenterLearnersService, useValue: { getLearnerDashboard: () => of(answer) } },
          { provide: I18nService, useValue: {} },
          { provide: ActivatedRoute, useValue: { paramMap: of(params), snapshot: { paramMap: params }, parent: null } },
        ],
        Injector.NULL as EnvironmentInjector,
      ).runInContext(() => new TestCenterLearnerDashboardComponent());
      page.ngOnInit();
      return page;
    };

    const page = open({ learner: { name: 'Ada' } });
    expect(page.loading()).toBe(false);
    expect(page.dashboard()).toMatchObject({ learner: { name: 'Ada' } });
    expect(page.errorMessage()).toBe('');
    expect(page.learnersLink.join('/')).toBe('/partner/org/org-a/test-center/learners');

    expect(open(null).errorMessage()).toBe('The learner could not be found in the current organization.');
  });

  it('answers with an empty list when there are no members', async () => {
    fake.directory.mockResolvedValue([]);
    fake.getDocs.mockResolvedValue({ docs: [] });
    expect(await firstValueFrom(service().getLearners('org-a'))).toEqual([]);
  });

  it("shows one learner's results, newest first, from this organization only", async () => {
    fake.profile.mockResolvedValue({ data: { userId: 'u1', displayName: 'Ada', email: null, photoUrl: null, role: 'org_member', active: true } });
    fake.getDocs.mockResolvedValue({ docs: [row('r1', 'u1', 50, 1), row('r2', 'u1', 81, 2)] });

    const dashboard = await firstValueFrom(service().getLearnerDashboard('org-a', 'u1'));

    expect(fake.profile).toHaveBeenCalledWith({ organizationId: 'org-a', userId: 'u1' });
    expect(fake.getDocs.mock.calls).toEqual([
      [{ name: 'quizResults', filters: [['organizationId', 'org-a'], ['userId', 'u1']] }],
    ]);
    expect(dashboard?.assessments.map((item) => item.id)).toEqual(['r2', 'r1']);
    expect(dashboard).toMatchObject({ averageScore: 66, totalAssessments: 2, lastActivityAt: date(2) });
    expect(dashboard?.courses).toHaveLength(1);
  });

  it('finds nobody outside the organization, and passes other errors on', async () => {
    fake.getDocs.mockResolvedValue({ docs: [] });
    fake.profile.mockRejectedValueOnce({ code: 'functions/not-found' });
    expect(await firstValueFrom(service().getLearnerDashboard('org-a', 'stranger'))).toBeNull();

    fake.profile.mockRejectedValueOnce({ code: 'functions/permission-denied' });
    await expect(firstValueFrom(service().getLearnerDashboard('org-a', 'u1'))).rejects.toMatchObject({ code: 'functions/permission-denied' });
  });
});
