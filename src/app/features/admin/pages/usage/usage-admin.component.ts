import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../../core/services/firebase-config';

type Metric = 'emailsSent' | 'emailsReceived' | 'aiCalls' | 'aiTokens' | 'aiCost';
type Counts = Partial<Record<Metric, number>>;

interface UsageRow {
  key: string;
  organizationId: string | null;
  name: string;
  status: string;
  today: Counts;
  month: Counts;
  lastMonth: Counts;
  kinds: Partial<Record<Metric, Record<string, number>>>;
  trend: Record<string, Counts>;
  storageBytes: number;
  storageFiles: number;
  storageAreas: Record<string, number>;
  storageMeasuredAt: number | null;
}

interface UsageOverview {
  month: string;
  previousMonth: string;
  today: string;
  settings: { emailDailySharePerOrganization: number };
  email: { sentToday: number; receivedToday: number; sentThisMonth: number; receivedThisMonth: number; dailyLimit: number; monthlyLimit: number };
  /** Missing until the functions that count it are deployed. */
  translation?: { characters: number; messages: number; monthlyLimit: number };
  organizations: UsageRow[];
}

type SortKey = 'emailsToday' | 'emailsMonth' | 'aiCalls' | 'aiCost' | 'storage' | 'name';

/** Readable names for the kinds of use recorded (functions: recordEmailUsage, recordUsage). */
const KIND_LABELS: Record<string, string> = {
  organization_invitation: 'Invitations',
  appointment_confirmed: 'Booking confirmations',
  appointment_pending: 'Booking requests received',
  appointment_approved: 'Bookings confirmed by staff',
  appointment_declined: 'Booking requests declined',
  appointment_rescheduled: 'Bookings moved',
  appointment_cancelled: 'Bookings cancelled by customers',
  appointment_cancelled_by_business: 'Bookings cancelled by the business',
  appointment_reminder: 'Booking reminders',
  appointment_business_new: 'New booking notices',
  learning_digest: 'Learning summaries',
  announcement: 'Announcements',
  mailbox: 'Mailbox',
  organization_outbox: 'Other queued emails',
  password_reset: 'Password resets',
  admin_contact_reply: 'Contact form replies',
  admin_contact_new: 'Contact form notices',
  contract_notification: 'Contract and app notices',
  support_notification: 'Support notifications',
  platform_inbound: 'Zebron mailbox',
  platform_inbound_forward: 'Forwarded to Zebron staff',
  help_assistant: 'Help assistant',
};

/**
 * Admin → Usage and costs (/admin/usage): what each organization (and Zebron
 * itself) uses of what Zebron pays for by consumption: emails (Resend),
 * AI (Gemini: calls, tokens, estimated cost) and file storage.
 * Data: getUsageOverview; setting: saveUsageSettings (functions/src/usage-meter.ts).
 */
@Component({
  selector: 'zb-usage-admin',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, FormsModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink],
  template: `
    <main class="mt-16 min-h-screen bg-slate-50 pb-12">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-6 min-h-8 py-1">
          <a routerLink="/admin" class="zb-back-nav hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15 sm:inline-flex" aria-label="Admin dashboard" title="Admin dashboard">
            <mat-icon aria-hidden="true">arrow_back</mat-icon>
          </a>
          <div class="min-w-0 flex-1">
            <h1 class="sr-only">Usage and costs</h1>
            <p class="truncate text-[13px] font-medium text-white">Email, AI and storage used by each organization and by Zebron itself.</p>
          </div>
          <button type="button" (click)="load(true)" [disabled]="loading()" aria-label="Measure storage now" title="Measure storage now (takes a minute)"
            class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/40 px-2 text-sm font-semibold hover:bg-white/15 sm:px-3">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">sd_storage</mat-icon><span class="max-sm:hidden">Measure storage</span>
          </button>
          <button type="button" (click)="load()" [disabled]="loading()" aria-label="Refresh" title="Refresh"
            class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/40 px-2 text-sm font-semibold hover:bg-white/15 sm:px-3">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true" [class.animate-spin]="loading()">refresh</mat-icon><span class="max-sm:hidden">Refresh</span>
          </button>
        </div>
      </header>

      <div class="mx-auto max-w-6xl px-3 py-3 sm:px-6 sm:py-5">
        @if (loading() && !data()) {
          <div class="flex justify-center py-16"><mat-spinner diameter="40" /></div>
        } @else if (error()) {
          <p class="rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ error() }}</p>
        } @else if (data(); as usage) {
          <!-- Platform totals -->
          <section class="mb-3 grid grid-cols-2 gap-1.5 sm:mb-4 sm:gap-3 md:grid-cols-4">
            <div class="rounded-lg border bg-white px-3 py-2 sm:rounded-xl sm:p-4" [class]="usage.email.sentToday >= usage.email.dailyLimit * 0.8 ? 'border-amber-300' : 'border-slate-200'">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">Emails sent today</p>
              <p class="text-lg font-semibold sm:text-2xl">{{ usage.email.sentToday }}<span class="text-sm font-normal text-slate-500"> / {{ usage.email.dailyLimit }}</span></p>
              <p class="hidden text-xs text-slate-500 sm:block">Free plan, all of Zebron</p>
            </div>
            <div class="rounded-lg border bg-white px-3 py-2 sm:rounded-xl sm:p-4" [class]="usage.email.sentThisMonth >= usage.email.monthlyLimit * 0.8 ? 'border-amber-300' : 'border-slate-200'">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">Emails this month</p>
              <p class="text-lg font-semibold sm:text-2xl">{{ usage.email.sentThisMonth + usage.email.receivedThisMonth | number }}<span class="text-sm font-normal text-slate-500"> / {{ usage.email.monthlyLimit | number }}</span></p>
              <p class="hidden text-xs text-slate-500 sm:block">{{ usage.email.sentThisMonth | number }} sent · {{ usage.email.receivedThisMonth | number }} received</p>
            </div>
            <div class="rounded-lg border border-slate-200 bg-white px-3 py-2 sm:rounded-xl sm:p-4">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">AI this month</p>
              <p class="text-lg font-semibold sm:text-2xl">{{ total('aiCalls') | number }}<span class="text-sm font-normal text-slate-500"> calls</span></p>
              <p class="text-xs text-slate-500">{{ total('aiTokens') | number }} tokens · {{ money(total('aiCost')) }}</p>
            </div>
            <div class="rounded-lg border border-slate-200 bg-white px-3 py-2 sm:rounded-xl sm:p-4">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">File storage</p>
              <p class="text-lg font-semibold sm:text-2xl">{{ bytes(storageTotal()) }}</p>
              <p class="text-xs text-slate-500">{{ storageMeasured() }}</p>
            </div>
            @if (usage.translation; as translation) {
              <div class="col-span-2 rounded-lg border bg-white px-3 py-2 sm:rounded-xl sm:p-4" [class]="translation.characters >= translation.monthlyLimit * 0.8 ? 'border-amber-300' : 'border-slate-200'">
                <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">Message translation this month</p>
                <p class="text-lg font-semibold sm:text-2xl">{{ translation.characters | number }}<span class="text-sm font-normal text-slate-500"> / {{ translation.monthlyLimit | number }} characters</span></p>
                <p class="text-xs text-slate-500">{{ translation.messages | number }} messages · stops at the limit, so it stays free</p>
              </div>
            }
          </section>

          <!-- Email share setting -->
          <section class="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
            <mat-icon class="text-slate-400" aria-hidden="true">tune</mat-icon>
            <label for="share" class="text-slate-700">Daily email share per organization</label>
            <input id="share" type="number" min="0" [max]="usage.email.dailyLimit" class="w-20 rounded-md border border-slate-300 px-2 py-1"
              [ngModel]="share()" (ngModelChange)="share.set($event)" />
            <button mat-stroked-button type="button" [disabled]="savingShare() || share() === usage.settings.emailDailySharePerOrganization" (click)="saveShare()">Save</button>
            <span class="w-full text-xs text-slate-500 sm:w-auto sm:flex-1">
              0 = no limit. Limits only optional emails (booking reminders and notices) so one busy organization can't use up the day; confirmations and invitations always go out.
            </span>
          </section>

          <!-- Filters -->
          <div class="mb-2 flex flex-wrap items-center gap-2">
            <label class="flex min-w-0 flex-1 basis-48 items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1 focus-within:border-teal-600">
              <mat-icon class="!h-5 !w-5 text-[20px] text-slate-400" aria-hidden="true">search</mat-icon>
              <input type="search" class="min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder="Search organization" [ngModel]="search()" (ngModelChange)="search.set($event)" aria-label="Search organization" />
            </label>
            <select class="rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-xs sm:text-sm" [ngModel]="sort()" (ngModelChange)="sort.set($event)" aria-label="Sort">
              <option value="emailsToday">Most emails today</option>
              <option value="emailsMonth">Most emails this month</option>
              <option value="aiCalls">Most AI calls</option>
              <option value="aiCost">Highest AI cost</option>
              <option value="storage">Most storage</option>
              <option value="name">Name A–Z</option>
            </select>
            <label class="flex items-center gap-1 text-xs text-slate-600 sm:text-sm">
              <input type="checkbox" [ngModel]="activeOnly()" (ngModelChange)="activeOnly.set($event)" /> With use only
            </label>
          </div>

          <!-- Organizations -->
          <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="hidden grid-cols-[minmax(0,2fr)_90px_110px_100px_100px_100px_28px] gap-3 bg-[#E8F4F4] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-teal-900 md:grid">
              <span>Organization</span><span class="text-right">Emails today</span><span class="text-right">Emails month</span><span class="text-right">AI calls</span><span class="text-right">AI cost</span><span class="text-right">Storage</span><span></span>
            </div>
            @for (row of shown(); track row.key) {
              <div class="border-t border-slate-100 first:border-t-0">
                <button type="button" class="grid w-full grid-cols-[minmax(0,1fr)_24px] items-center gap-x-2 px-3 py-2 text-left text-sm hover:bg-slate-50 md:grid-cols-[minmax(0,2fr)_90px_110px_100px_100px_100px_28px] md:gap-x-3 md:px-4"
                  (click)="toggle(row.key)" [attr.aria-expanded]="open() === row.key">
                  <span class="min-w-0">
                    <span class="block truncate font-medium" [class.text-teal-800]="!row.organizationId">{{ row.name }}</span>
                    @if (row.status !== 'active') { <span class="text-xs text-red-700">{{ row.status }}</span> }
                    <span class="block truncate text-xs text-slate-500 md:hidden">
                      {{ emails(row.today) }} today · {{ emails(row.month) }} this month · {{ row.month.aiCalls ?? 0 }} AI · {{ bytes(row.storageBytes) }}
                    </span>
                  </span>
                  <span class="hidden text-right tabular-nums md:block">{{ emails(row.today) }}</span>
                  <span class="hidden text-right tabular-nums md:block">{{ emails(row.month) | number }}</span>
                  <span class="hidden text-right tabular-nums md:block">{{ (row.month.aiCalls ?? 0) | number }}</span>
                  <span class="hidden text-right tabular-nums md:block">{{ money(row.month.aiCost ?? 0) }}</span>
                  <span class="hidden text-right tabular-nums md:block">{{ bytes(row.storageBytes) }}</span>
                  <mat-icon class="text-slate-400" aria-hidden="true">{{ open() === row.key ? 'expand_less' : 'expand_more' }}</mat-icon>
                </button>

                @if (open() === row.key) {
                  <div class="grid gap-4 border-t border-slate-100 bg-slate-50/60 px-3 py-3 text-sm md:grid-cols-2 md:px-4">
                    <div>
                      <p class="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Last 30 days (emails sent · AI calls)</p>
                      <div class="flex h-20 items-end gap-px" role="img" [attr.aria-label]="'Daily use over the last 30 days for ' + row.name">
                        @for (day of trend(row); track day.date) {
                          <div class="flex h-full flex-1 flex-col justify-end" [title]="day.date + ': ' + day.emails + ' emails, ' + day.ai + ' AI calls'">
                            <div class="bg-teal-600" [style.height.%]="day.emailsHeight"></div>
                            <div class="bg-violet-400" [style.height.%]="day.aiHeight"></div>
                          </div>
                        }
                      </div>
                      <p class="mt-1 flex gap-3 text-[11px] text-slate-500">
                        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-sm bg-teal-600"></span>Emails</span>
                        <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-sm bg-violet-400"></span>AI calls</span>
                        <span class="ml-auto">Last month: {{ emails(row.lastMonth) | number }} emails · {{ row.lastMonth.aiCalls ?? 0 }} AI</span>
                      </p>
                    </div>
                    <div class="grid gap-3 sm:grid-cols-2">
                      @for (group of breakdown(row); track group.title) {
                        <div>
                          <p class="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{{ group.title }}</p>
                          @for (item of group.items; track item.label) {
                            <p class="flex justify-between gap-2"><span class="truncate">{{ item.label }}</span><span class="tabular-nums">{{ item.value }}</span></p>
                          } @empty {
                            <p class="text-xs text-slate-400">None this month</p>
                          }
                        </div>
                      }
                    </div>
                    @if (row.organizationId) {
                      <p class="text-xs md:col-span-2">
                        <a class="text-teal-700 hover:underline" [routerLink]="['/admin/organizations']" [queryParams]="{ q: row.name }">Organization in Admin</a>
                      </p>
                    }
                  </div>
                }
              </div>
            } @empty {
              <p class="px-4 py-8 text-center text-sm text-slate-500">No usage recorded yet.</p>
            }
          </section>

          <p class="mt-3 text-xs text-slate-500">
            Counting by organization started when this page was added; earlier emails and AI calls are only in the platform totals.
            Emails: an organization's invitations, bookings, announcements and mailbox. Password resets, the contact form, support and contract notices
            and learning summaries count as Zebron's. AI: the help assistant counts for the organization the person asked from; the admin AI tools are Zebron's.
            AI cost is an estimate from the prices in Admin → AI and content checks. Storage is measured every night (or with Measure storage).
            Dates are UTC.
          </p>
        }
      </div>
    </main>
  `,
})
export class UsageAdminComponent {
  protected readonly data = signal<UsageOverview | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly open = signal('');
  protected readonly search = signal('');
  protected readonly sort = signal<SortKey>('emailsToday');
  protected readonly activeOnly = signal(true);
  protected readonly share = signal(0);
  protected readonly savingShare = signal(false);

  protected readonly shown = computed(() => {
    const query = this.search().trim().toLowerCase();
    const rows = (this.data()?.organizations ?? []).filter((row) => {
      if (query && !row.name.toLowerCase().includes(query)) return false;
      if (this.activeOnly() && !this.emails(row.month) && !row.month.aiCalls && !row.storageBytes && !this.emails(row.lastMonth)) return false;
      return true;
    });
    const value: Record<SortKey, (row: UsageRow) => number> = {
      emailsToday: (row) => this.emails(row.today),
      emailsMonth: (row) => this.emails(row.month),
      aiCalls: (row) => row.month.aiCalls ?? 0,
      aiCost: (row) => row.month.aiCost ?? 0,
      storage: (row) => row.storageBytes,
      name: () => 0,
    };
    const key = this.sort();
    return [...rows].sort((a, b) => (key === 'name' ? a.name.localeCompare(b.name) : value[key](b) - value[key](a) || a.name.localeCompare(b.name)));
  });

  protected readonly storageTotal = computed(() => (this.data()?.organizations ?? []).reduce((sum, row) => sum + row.storageBytes, 0));
  protected readonly storageMeasured = computed(() => {
    const times = (this.data()?.organizations ?? []).map((row) => row.storageMeasuredAt ?? 0).filter(Boolean);
    return times.length ? `Measured ${new Date(Math.max(...times)).toLocaleString()}` : 'Not measured yet';
  });

  constructor() {
    void this.load();
  }

  protected async load(measureStorageNow = false): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await httpsCallable<{ measureStorageNow: boolean }, UsageOverview>(firebaseFunctions, 'getUsageOverview', { timeout: 300_000 })({ measureStorageNow });
      this.data.set(result.data);
      this.share.set(result.data.settings.emailDailySharePerOrganization);
    } catch (error) {
      this.error.set(error instanceof FirebaseError ? error.message : 'Could not load usage. Try again.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async saveShare(): Promise<void> {
    this.savingShare.set(true);
    try {
      const settings = (await httpsCallable<{ emailDailySharePerOrganization: number }, UsageOverview['settings']>(firebaseFunctions, 'saveUsageSettings')({
        emailDailySharePerOrganization: Number(this.share()) || 0,
      })).data;
      this.data.update((usage) => usage && { ...usage, settings });
      this.share.set(settings.emailDailySharePerOrganization);
    } catch (error) {
      this.error.set(error instanceof FirebaseError ? error.message : 'Could not save. Try again.');
    } finally {
      this.savingShare.set(false);
    }
  }

  protected toggle(key: string): void {
    this.open.set(this.open() === key ? '' : key);
  }

  protected emails(counts: Counts): number {
    return (counts.emailsSent ?? 0) + (counts.emailsReceived ?? 0);
  }

  protected total(metric: Metric): number {
    return (this.data()?.organizations ?? []).reduce((sum, row) => sum + (row.month[metric] ?? 0), 0);
  }

  protected money(value: number): string {
    if (!value) return '$0';
    return value < 0.01 ? '< $0.01' : `$${value.toFixed(2)}`;
  }

  protected bytes(value: number): string {
    if (!value) return '0';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = value;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024;
      unit++;
    }
    return `${size >= 10 || unit === 0 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`;
  }

  /** The last 30 days, oldest first, with bar heights relative to the busiest day. */
  protected trend(row: UsageRow): { date: string; emails: number; ai: number; emailsHeight: number; aiHeight: number }[] {
    const days: { date: string; emails: number; ai: number }[] = [];
    for (let back = 29; back >= 0; back--) {
      const date = new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
      const counts = row.trend[date] ?? {};
      days.push({ date, emails: counts.emailsSent ?? 0, ai: counts.aiCalls ?? 0 });
    }
    const peak = Math.max(1, ...days.map((day) => day.emails + day.ai));
    return days.map((day) => ({ ...day, emailsHeight: (day.emails / peak) * 100, aiHeight: (day.ai / peak) * 100 }));
  }

  protected breakdown(row: UsageRow): { title: string; items: { label: string; value: string }[] }[] {
    const list = (metric: Metric, format: (value: number) => string = (value) => String(value)) =>
      Object.entries(row.kinds[metric] ?? {})
        .filter(([, value]) => value)
        .sort((a, b) => b[1] - a[1])
        .map(([kind, value]) => ({ label: KIND_LABELS[kind] ?? kind.replace(/_/g, ' '), value: format(value) }));
    return [
      { title: 'Emails sent this month', items: list('emailsSent') },
      { title: 'Emails received this month', items: list('emailsReceived') },
      { title: 'AI this month (calls)', items: list('aiCalls') },
      {
        title: `Storage (${row.storageFiles} files)`,
        items: Object.entries(row.storageAreas)
          .filter(([, value]) => value)
          .sort((a, b) => b[1] - a[1])
          .map(([area, value]) => ({ label: area, value: this.bytes(value) })),
      },
    ];
  }
}
