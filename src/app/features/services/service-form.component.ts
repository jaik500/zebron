import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { CountryService } from '../../core/country/country.service';
import { WORLD_COUNTRY_CODES, countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { SERVICE_CATEGORIES, SERVICE_MODES, ServiceMode } from './service-listing.model';
import { ServiceListingService } from './service-listing.service';

/**
 * /services/new and /services/:id/edit (network plan 3a). The first time,
 * the member gives their date of birth and country (serviceSellers/{uid},
 * once): Cameroon 15+, elsewhere 18+. Sellers under 18 can choose Remote only.
 * Everything is checked again by serviceListingAction.
 */
@Component({
  selector: 'app-service-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-2xl px-3 py-4 sm:px-6 sm:py-6">
      <a [routerLink]="id() ? ['/services', id()] : '/services/mine'" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">arrow_back</mat-icon>{{ 'Back' | t }}
      </a>
      <h1 class="mt-2 text-2xl font-semibold text-[#032D42]">{{ (id() ? 'Edit your service' : 'Offer a service') | t }}</h1>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (!seller()) {
        <!-- Step 1: date of birth, once -->
        <form class="mt-4 space-y-4 rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:p-6" (ngSubmit)="saveSeller()" data-testid="seller-form">
          <p class="text-sm text-slate-600">{{ 'Before your first service, tell us your date of birth and country. You can offer services from 15 in Cameroon and from 18 elsewhere. Your date of birth is not shown to anyone.' | t }}</p>
          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Date of birth' | t }}
            <input type="date" name="birthDate" required [(ngModel)]="birthDate" [max]="today" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal" />
          </label>
          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Country' | t }}
            <select name="sellerCountry" required [(ngModel)]="sellerCountry" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] bg-white px-3 py-2 font-normal">
              @for (c of countries(); track c.code) { <option [value]="c.code">{{ c.label }}</option> }
            </select>
          </label>
          <p class="text-xs text-slate-500">{{ 'You cannot change these later yourself. To correct them, contact Zebron support.' | t }}</p>
          <button type="submit" [disabled]="busy() || !birthDate || !sellerCountry" class="h-10 rounded-full bg-[#007979] px-5 text-sm font-semibold text-white hover:bg-[#006666] disabled:opacity-60">{{ 'Continue' | t }}</button>
        </form>
      } @else {
        <form class="mt-4 space-y-4 rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:p-6" (ngSubmit)="save()" data-testid="service-form">
          @if (seller()?.under18) {
            <p class="rounded-xl bg-[#E5F4F4] p-3 text-sm text-[#035B5B]" data-testid="under-18-note">{{ 'As you are under 18, you can offer remote services only, and buyers contact you only through Zebron Messages. Never share your phone number or address, and tell a parent or guardian about work you take on.' | t }}</p>
          }
          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Title' | t }}
            <input name="title" required minlength="5" maxlength="120" [(ngModel)]="title" [placeholder]="'For example: I build websites for small businesses' | t" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal" />
          </label>
          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Category' | t }}
            <select name="category" required [(ngModel)]="category" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] bg-white px-3 py-2 font-normal">
              <option value="" disabled>{{ 'Choose a category' | t }}</option>
              @for (c of categories; track c.key) { <option [value]="c.key">{{ c.label | t }}</option> }
            </select>
          </label>
          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Description' | t }}
            <textarea name="description" required minlength="30" maxlength="5000" rows="7" [(ngModel)]="description" [placeholder]="'What you do, what the buyer gets, what you need from them.' | t" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal"></textarea>
          </label>

          <fieldset>
            <legend class="text-sm font-semibold text-[#032D42]">{{ 'Where you work' | t }}</legend>
            <div class="mt-1 flex flex-wrap gap-3 text-sm">
              <!-- Under 18: Remote only (radios sharing a name share one control, so the others are left out, not disabled). -->
              @for (m of modes(); track m.key) {
                <label class="inline-flex items-center gap-1">
                  <input type="radio" name="mode" [value]="m.key" [(ngModel)]="mode" />{{ m.label | t }}
                </label>
              }
            </div>
          </fieldset>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block text-sm font-semibold text-[#032D42]">{{ 'Country' | t }}
              <select name="country" required [(ngModel)]="country" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] bg-white px-3 py-2 font-normal">
                @for (c of countries(); track c.code) { <option [value]="c.code">{{ c.label }}</option> }
              </select>
            </label>
            <label class="block text-sm font-semibold text-[#032D42]">{{ (mode === 'remote' ? 'City (optional)' : 'City') | t }}
              <input name="city" maxlength="80" [required]="mode !== 'remote'" [(ngModel)]="city" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal" />
            </label>
          </div>
          <div class="grid gap-4 sm:grid-cols-3">
            <label class="block text-sm font-semibold text-[#032D42]">{{ 'Starting price' | t }}
              <input type="number" name="price" required min="0" [(ngModel)]="price" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal" />
            </label>
            <label class="block text-sm font-semibold text-[#032D42]">{{ 'Currency' | t }}
              <select name="currency" [(ngModel)]="currency" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] bg-white px-3 py-2 font-normal">
                <option value="XAF">FCFA (XAF)</option>
                <option value="USD">US dollar (USD)</option>
              </select>
            </label>
            <label class="block text-sm font-semibold text-[#032D42]">{{ 'Delivery time (days)' | t }}
              <input type="number" name="deliveryDays" required min="1" max="365" step="1" [(ngModel)]="deliveryDays" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal" />
            </label>
          </div>
          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Languages (separated by commas)' | t }}
            <input name="languages" maxlength="200" [(ngModel)]="languages" [placeholder]="'French, English'" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal" />
          </label>
          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Portfolio links (one per line, up to 6)' | t }}
            <textarea name="portfolio" rows="3" maxlength="3200" [(ngModel)]="portfolio" placeholder="https://" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal"></textarea>
          </label>
          <p class="text-xs text-slate-500">{{ 'Payment happens outside Zebron. Your service page says so and gives buyers safety advice.' | t }}</p>
          <button type="submit" [disabled]="busy()" data-testid="service-save" class="h-10 rounded-full bg-[#007979] px-5 text-sm font-semibold text-white hover:bg-[#006666] disabled:opacity-60">{{ (id() ? 'Save changes' : 'Publish') | t }}</button>
        </form>
      }
    </div>
  `,
})
export class ServiceFormComponent {
  /** The listing to edit (route /services/:id/edit); empty for a new one. */
  readonly id = input<string>('');

  private readonly service = inject(ServiceListingService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly visitorCountry = inject(CountryService).country;

  protected readonly categories = SERVICE_CATEGORIES;
  protected readonly modes = computed(() => (this.seller()?.under18 ? SERVICE_MODES.filter((m) => m.key === 'remote') : SERVICE_MODES));
  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly seller = signal<{ under18: boolean; country: string } | null>(null);
  protected readonly countries = computed(() => {
    const language = this.i18n.language();
    const collator = new Intl.Collator(language === 'fr' ? 'fr' : 'en');
    return WORLD_COUNTRY_CODES.map((code) => ({ code, label: countryName(code, language) })).sort((a, b) => collator.compare(a.label, b.label));
  });

  protected birthDate = '';
  protected sellerCountry = '';
  protected title = '';
  protected category = '';
  protected description = '';
  protected mode: ServiceMode = 'remote';
  protected country = '';
  protected city = '';
  protected price: number | null = null;
  protected currency = 'XAF';
  protected deliveryDays: number | null = 7;
  protected languages = '';
  protected portfolio = '';

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      const id = this.id();
      if (uid) void this.load(uid, id);
    });
  }

  private async load(uid: string, id: string): Promise<void> {
    this.loading.set(true);
    try {
      const [seller, listing] = await Promise.all([this.service.seller(uid), id ? this.service.get(id) : Promise.resolve(null)]);
      this.seller.set(seller);
      const home = seller?.country || this.visitorCountry() || 'CM';
      this.sellerCountry = home;
      this.country = home;
      this.currency = home === 'US' ? 'USD' : 'XAF';
      if (id && (!listing || listing.sellerId !== uid)) {
        this.toast.error(this.i18n.t('This service no longer exists.'));
        await this.router.navigate(['/services/mine']);
        return;
      }
      if (listing) {
        this.title = listing.title;
        this.category = listing.category;
        this.description = listing.description;
        this.mode = listing.mode;
        this.country = listing.country;
        this.city = listing.city;
        this.price = listing.price;
        this.currency = listing.currency;
        this.deliveryDays = listing.deliveryDays;
        this.languages = listing.languages.join(', ');
        this.portfolio = listing.portfolio.join('\n');
      }
      if (seller?.under18) this.mode = 'remote';
    } catch (error) {
      console.error('[Service form] Load failed:', error);
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected async saveSeller(): Promise<void> {
    await this.run(async () => {
      const { under18 } = await this.service.saveSeller(this.birthDate, this.sellerCountry);
      this.seller.set({ under18, country: this.sellerCountry });
      this.country = this.sellerCountry;
      this.currency = this.sellerCountry === 'US' ? 'USD' : 'XAF';
      if (under18) this.mode = 'remote';
    });
  }

  protected async save(): Promise<void> {
    await this.run(async () => {
      const id = await this.service.save({
        ...(this.id() ? { id: this.id() } : {}),
        title: this.title,
        category: this.category,
        description: this.description,
        country: this.country,
        city: this.city,
        mode: this.mode,
        price: Number(this.price ?? 0),
        currency: this.currency,
        deliveryDays: Number(this.deliveryDays ?? 0),
        languages: this.languages.split(',').map((s) => s.trim()).filter(Boolean),
        portfolio: this.portfolio.split(/\s*\n\s*/).map((s) => s.trim()).filter(Boolean),
      });
      this.toast.success(this.i18n.t(this.id() ? 'Changes saved.' : 'Your service is published.'));
      await this.router.navigate(['/services', id]);
    });
  }

  private async run(work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await work();
    } catch (error) {
      this.toast.error(this.i18n.t((error instanceof Error && error.message) || 'Something went wrong. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
