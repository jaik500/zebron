import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { MINIMUM_AGE, MissingPolicy, PolicyScope, safeReturnUrl } from '../../core/policies/policies';
import { PolicyService } from '../../core/policies/policy.service';
import { AuthService } from '../../core/services/auth.service';

interface PolicyToAccept extends MissingPolicy {
  url: string;
  summary: string;
}

/**
 * "Accept to continue" (ZEB-GOV-POL-001 section 5): the required policies
 * the person has not accepted yet, or that changed materially since. One
 * checkbox, never ticked in advance; accepting records each policy's
 * current version and returns to the page they were opening.
 */
@Component({
  selector: 'app-accept-policies',
  imports: [FormsModule, RouterLink, MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mt-16 min-h-[calc(100vh-4rem)] bg-[#F4F8F8] px-4 py-8 sm:px-6">
      <section class="mx-auto max-w-xl overflow-hidden rounded-2xl border border-[#D6E6E7] bg-white shadow-sm">
        <header class="bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] px-5 py-4 text-white">
          <h1 class="flex items-center gap-2 text-lg font-semibold">
            <mat-icon aria-hidden="true">gavel</mat-icon>{{ 'Before you continue' | t }}
          </h1>
        </header>

        <div class="space-y-4 p-5">
          @if (loading()) {
            <p class="text-sm text-[#475D66]" role="status">{{ 'Loading…' | t }}</p>
          } @else if (!signedIn()) {
            <p class="text-sm text-[#475D66]">{{ 'Sign in to continue.' | t }}</p>
            <a routerLink="/login" class="inline-flex rounded-lg bg-[#007979] px-4 py-2 text-sm font-semibold text-white hover:bg-[#006666]">{{ 'Sign in' | t }}</a>
          } @else {
            <p class="text-sm leading-6 text-[#032D42]">
              @if (anyRenewal()) {
                {{ 'We have updated these policies. Please read them and accept them to continue.' | t }}
              } @else {
                {{ 'Please read and accept these policies to continue.' | t }}
              }
            </p>

            <ul class="divide-y divide-[#E3EEEF] rounded-xl border border-[#D6E6E7]">
              @for (item of items(); track item.policy.id) {
                <li class="flex items-start gap-3 px-4 py-3">
                  <mat-icon aria-hidden="true" class="mt-0.5 shrink-0 !text-[#007979]">description</mat-icon>
                  <div class="min-w-0 flex-1">
                    <p class="font-semibold text-[#032D42]">
                      {{ item.policy.title | t }}
                      <span class="ml-1 text-xs font-normal text-[#6B7D84]">{{ 'Version {version}' | t: { version: item.version } }}</span>
                      @if (item.renewal) {
                        <span class="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{{ 'Updated' | t }}</span>
                      }
                    </p>
                    @if (item.renewal && item.summary) {
                      <p class="mt-1 text-sm text-[#475D66]"><span class="font-semibold">{{ 'What changed:' | t }}</span> {{ item.summary }}</p>
                    }
                    <a [href]="item.url" target="_blank" rel="noopener" class="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
                      {{ 'Read it' | t }} <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">open_in_new</mat-icon>
                      <span class="sr-only">({{ 'opens in a new tab' | t }})</span>
                    </a>
                  </div>
                </li>
              }
            </ul>

            <label class="flex cursor-pointer items-start gap-3 rounded-xl bg-[#F4F8F8] p-3 text-sm text-[#032D42]">
              <input type="checkbox" name="agree" [(ngModel)]="agreed" class="mt-0.5 h-5 w-5 shrink-0 accent-[#007979]" />
              <span>
                {{ 'I have read and agree to the policies above.' | t }}
                @if (asksAge()) {
                  {{ 'I confirm I am at least {age} years old.' | t: { age: minimumAge } }}
                }
              </span>
            </label>

            @if (error()) {
              <p role="alert" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{{ error() }}</p>
            }

            <div class="flex flex-wrap items-center justify-end gap-2">
              <a routerLink="/" class="rounded-lg px-4 py-2 text-sm font-semibold text-[#475D66] hover:bg-[#F4F8F8]">{{ 'Not now' | t }}</a>
              <button type="button" (click)="accept()" [disabled]="!agreed || saving()"
                class="rounded-lg bg-[#007979] px-4 py-2 text-sm font-semibold text-white hover:bg-[#006666] disabled:cursor-not-allowed disabled:opacity-50">
                {{ (saving() ? 'Saving…' : 'Accept and continue') | t }}
              </button>
            </div>
          }
        </div>
      </section>
    </main>
  `,
})
export class AcceptPoliciesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly policies = inject(PolicyService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);

  protected readonly minimumAge = MINIMUM_AGE;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly signedIn = signal(false);
  protected readonly items = signal<PolicyToAccept[]>([]);
  protected agreed = false;

  protected readonly anyRenewal = computed(() => this.items().some((item) => item.renewal));
  protected readonly asksAge = computed(() => this.items().some((item) => item.policy.confirmsAge && !item.renewal));

  private returnUrl = '/';

  async ngOnInit(): Promise<void> {
    const params = this.route.snapshot.queryParamMap;
    this.returnUrl = safeReturnUrl(params.get('return'));
    const scope: PolicyScope = params.get('for') === 'rondconnect' ? 'rondconnect' : 'platform';

    while (this.auth.isLoading()) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    this.signedIn.set(!!this.auth.firebaseUser());
    if (!this.signedIn()) {
      this.loading.set(false);
      return;
    }

    const missing = await this.policies.missing(scope);
    if (!missing.length) {
      await this.router.navigateByUrl(this.returnUrl, { replaceUrl: true });
      return;
    }
    const notes = await Promise.all(missing.map((item) => this.policies.versionNote(item.policy.id, item.version)));
    this.items.set(missing.map((item, i) => ({ ...item, url: notes[i].url || item.policy.url, summary: notes[i].summary })));
    this.loading.set(false);
  }

  protected async accept(): Promise<void> {
    if (!this.agreed || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      const items = this.items();
      await this.policies.accept(items, 'first-use', this.i18n.language());
      await this.router.navigateByUrl(this.returnUrl, { replaceUrl: true });
    } catch (error) {
      console.error('Accepting policies failed:', error);
      this.error.set(this.i18n.t('Your acceptance could not be saved. Reload the page and try again.'));
    } finally {
      this.saving.set(false);
    }
  }
}
