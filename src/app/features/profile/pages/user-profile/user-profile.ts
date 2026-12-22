import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { HotToastService } from '@ngxpert/hot-toast';
import { sendPasswordResetEmail } from 'firebase/auth';

import { firebaseAuth } from '../../../../core/services/firebase-config';
import { Organization } from '../../../../core/models/organization.model';
import { OrganizationMembership } from '../../../../core/models/organization-membership.model';
import { OrganizationMembershipRepository } from '../../../../core/repositories/firestore/organization-membership.repository';
import {
  ORGANIZATION_REPOSITORY,
  OrganizationRepository,
} from '../../../../core/repositories/organization.repository';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { countryChoices } from '../../../../core/country/world';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { AppearanceSettingsComponent } from '../../../../shared/components/appearance/appearance-settings.component';

import { AuthService } from '../../../../core/services/auth.service';
import { PageTitleService } from '../../../../core/services/page-title.service';

import { CommunityFollowStore } from '../../../community/store/community-follow.store';
import { CommunityUser } from '../../../community/models/community-user.model';
import { ProfileLearningComponent } from '../../profile-learning.component';
import { PROFILE_PHOTO_TYPES, ProfilePhotoService } from '../../profile-photo.service';

@Component({
  selector: 'app-user-profile',

  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    ProfileLearningComponent,
    AppearanceSettingsComponent,
    TranslatePipe,
  ],

  styles: [
    `
      :host .tax-field {
        display: block;
        width: 100%;
      }

      :host .tax-field .mat-mdc-form-field-subscript-wrapper {
        min-height: 0;
      }
    `,
  ],

  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <!-- =========================================================
           Profile header: the same full-width teal band as the
           Knowledge Center, Learning and organization pages
           ========================================================= -->
      <header class="border-b border-white/10 bg-gradient-to-r from-brand via-brand-via to-brand-end text-white">
        <div
          class="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-1
           sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"
        >
          <!-- Profile identity -->
          <div class="flex min-w-0 items-center gap-3">
            <!-- Avatar: the photo (or initials) with a camera button to change it -->
            <div class="relative shrink-0">
              <div
                class="flex h-16 w-16 items-center justify-center overflow-hidden
             rounded-full bg-always-white/15
             text-xl font-bold text-white
             ring-2 ring-white/20"
              >
                @if (authService.user()?.photoUrl; as photo) {
                  <img [src]="photo" [alt]="'Your profile photo' | t" class="h-full w-full object-cover" referrerpolicy="no-referrer" />
                } @else if (authService.user(); as user) {
                  {{ initials(user.preferredName || user.displayName || user.email) }}
                } @else {
                  ?
                }
                @if (photoBusy()) {
                  <span class="absolute inset-0 flex items-center justify-center rounded-full bg-black/40" aria-hidden="true">
                    <span class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                  </span>
                }
              </div>
              @if (authService.user()) {
                <button
                  type="button"
                  (click)="photoMenuOpen.set(!photoMenuOpen())"
                  [disabled]="photoBusy()"
                  [attr.aria-expanded]="photoMenuOpen()"
                  [attr.aria-label]="'Change profile photo' | t"
                  [title]="'Change profile photo' | t"
                  class="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-navy shadow ring-2 ring-navy/10 transition hover:bg-gray-100 disabled:opacity-60"
                >
                  <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">photo_camera</mat-icon>
                </button>
                @if (photoMenuOpen()) {
                  <div class="absolute left-0 top-full z-20 mt-2 w-56 rounded-xl border border-gray-200 bg-white p-1.5 text-sm shadow-lg">
                    <label class="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 font-medium text-gray-800 hover:bg-gray-50">
                      <mat-icon class="!h-[18px] !w-[18px] !text-[18px] text-brand" aria-hidden="true">upload</mat-icon>
                      {{ (authService.user()?.photoUrl ? 'Replace photo' : 'Upload photo') | t }}
                      <input type="file" class="sr-only" [accept]="photoTypes" (change)="onPhotoPicked($event)" />
                    </label>
                    @if (authService.user()?.photoUrl) {
                      <button type="button" (click)="removePhoto()" class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-medium text-rose-700 hover:bg-rose-50">
                        <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">delete</mat-icon>
                        {{ 'Remove photo' | t }}
                      </button>
                    }
                    <p class="px-3 pb-1 pt-1 text-xs text-gray-500">{{ 'PNG, JPEG or WebP, up to 5 MB. Cropped to a square.' | t }}</p>
                  </div>
                }
              }
            </div>

            <!-- Name + email -->
            <div class="min-w-0 flex-1">
              <!-- Back to resources -->

              @if (authService.user(); as user) {
                <h1
                  class="mt-1 truncate text-2xl font-bold
               tracking-tight text-white
               sm:text-xl"
                >
                  {{ user.firstName }} {{ user.lastName }}
                </h1>

                <p
                  class="mt-1 truncate
               text-sm text-white"
                >
                  {{ user.email }}
                </p>
              }
            </div>

            <!-- Mobile Save icon -->
            <button
              type="button"
              (click)="saveProfile()"
              [disabled]="saving()"
              [attr.aria-label]="'Save profile' | t"
              [title]="'Save profile' | t"
              class="inline-flex shrink-0
           items-center justify-center
           rounded-lg
           bg-transparent
           p-2
           text-[#7CC242]
           transition
           hover:bg-always-white/10
           hover:text-[#8ED957]
           focus:outline-none
           focus:ring-2
           focus:ring-[#7CC242]/50
           disabled:cursor-not-allowed
           disabled:opacity-50
           sm:hidden"
            >
              <mat-icon class="!m-0 !h-6 !w-6 !text-[24px]" aria-hidden="true"> save </mat-icon>
            </button>
          </div>

          <!-- =========================================================
Header actions
Desktop: Home + Save
Mobile: Save icon only
========================================================= -->
          <div
            class=" flex w-full items-center justify-end gap-2
         sm:w-auto"
          >
            <!-- My learning -->
            <a
              routerLink="/courses"
              class="hidden sm:inline-flex shrink-0
           items-center justify-center
           gap-2 rounded-lg
           border border-white/30
           bg-always-white/5 px-4 py-2.5
           text-sm font-semibold
           text-white
           transition hover:bg-always-white/20
           focus:outline-none
           focus:ring-2
           focus:ring-white/40"
            >
              {{ 'My learning' | t }}
            </a>

            <!-- Home - desktop only -->
            <a
              routerLink="/"
              class="hidden sm:inline-flex shrink-0
           items-center justify-center
           gap-2 rounded-lg
           border border-white/30
           bg-always-white/5 px-4 py-2.5
           text-sm font-semibold
           text-white
           transition hover:bg-always-white/20
           focus:outline-none
           focus:ring-2
           focus:ring-white/40"
            >
              <span aria-hidden="true">⌂</span>
              {{ 'Home' | t }}
            </a>
            <button
              type="button"
              (click)="saveProfile()"
              [disabled]="saving()"
              class="hidden sm:inline-flex shrink-0
           items-center justify-center
           gap-2 rounded-lg
           border border-white/30
           bg-always-white/5 px-4 py-2.5
           text-sm font-semibold
           text-white
           transition hover:bg-always-white/20
           focus:outline-none
           focus:ring-2
           focus:ring-white/40"
            >
              @if (saving()) {
                {{ 'Saving...' | t }}
              } @else {
                {{ 'Save' | t }}
              }
            </button>
          </div>
        </div>
      </header>

    <!-- Phones: content runs wall to wall; from tablets up it sits in rounded cards. -->
    <main class="mx-auto max-w-7xl sm:px-6 sm:py-2 lg:px-8">

      <!-- =========================================================
           Loading state
           ========================================================= -->
      @if (authService.isLoading()) {
        <section
          class="border-b border-gray-200 bg-white p-8
                 sm:mt-6 sm:rounded-2xl sm:border sm:shadow-sm"
        >
          <div class="flex items-center gap-3">
            <div
              class="h-5 w-5 animate-spin
                     rounded-full border-2
                     border-gray-300
                     border-t-brand"
            ></div>

            <p class="text-sm text-gray-500">{{ 'Loading your profile...' | t }}</p>
          </div>
        </section>
      }

      <!-- =========================================================
           Profile workspace
           ========================================================= -->
      @if (!authService.isLoading() && authService.user(); as user) {
        <section class="overflow-hidden border-b border-gray-200 bg-white sm:mt-6 sm:rounded-2xl sm:border sm:shadow-sm">
          <!-- =======================================================
               Horizontal profile tabs
               ======================================================= -->
          <div class="border-b border-gray-200 bg-white px-4 sm:px-6">
            <nav class="-mb-px flex overflow-x-auto [scrollbar-width:none]" [attr.aria-label]="'Profile sections' | t">
              <button
                type="button"
                (click)="setActiveTab('personal')"
                [attr.aria-selected]="activeTab() === 'personal'"
                [class.border-brand]="activeTab() === 'personal'"
                [class.text-navy]="activeTab() === 'personal'"
                [class.bg-brand-soft]="activeTab() === 'personal'"
                [class.border-transparent]="activeTab() !== 'personal'"
                [class.text-gray-500]="activeTab() !== 'personal'"
                class="whitespace-nowrap border-b-2 px-4 py-4 text-sm font-semibold transition hover:text-navy focus:outline-none focus:ring-2 focus:ring-brand/20 sm:px-5"
              >
                {{ 'Personal Info' | t }}
              </button>

              @if (authService.user()) {
                <button
                  type="button"
                  (click)="setActiveTab('learning')"
                  [attr.aria-selected]="activeTab() === 'learning'"
                  [class.border-brand]="activeTab() === 'learning'"
                  [class.text-navy]="activeTab() === 'learning'"
                  [class.bg-brand-soft]="activeTab() === 'learning'"
                  [class.border-transparent]="activeTab() !== 'learning'"
                  [class.text-gray-500]="activeTab() !== 'learning'"
                  class="whitespace-nowrap border-b-2 px-4 py-4 text-sm font-semibold transition hover:text-navy focus:outline-none focus:ring-2 focus:ring-brand/20 sm:px-5"
                >
                  {{ 'Learning' | t }}
                </button>
              }

              @if (
                !communityFollowStore.loadingFollowers() &&
                communityFollowStore.followersCount() > 0
              ) {
                <button
                  type="button"
                  role="tab"
                  (click)="setActiveTab('followers')"
                  [attr.aria-selected]="activeTab() === 'followers'"
                  [class.border-brand]="activeTab() === 'followers'"
                  [class.bg-brand-soft]="activeTab() === 'followers'"
                  [class.border-transparent]="activeTab() !== 'followers'"
                  [class.text-gray-500]="activeTab() !== 'followers'"
                  class="whitespace-nowrap border-b-2 px-4 py-4 text-sm font-semibold transition hover:text-navy focus:outline-none focus:ring-2 focus:ring-brand/20 sm:px-5"
                >
                  {{ 'Followers' | t }}
                  <span class="ml-1 text-xs font-bold">
                    {{ communityFollowStore.followersCount() }}
                  </span>
                </button>
              }

              @if (
                !communityFollowStore.loadingFollowing() &&
                communityFollowStore.followingCount() > 0
              ) {
                <button
                  type="button"
                  role="tab"
                  (click)="setActiveTab('following')"
                  [attr.aria-selected]="activeTab() === 'following'"
                  [class.border-brand]="activeTab() === 'following'"
                  [class.text-navy]="activeTab() === 'following'"
                  [class.bg-brand-soft]="activeTab() === 'following'"
                  [class.border-transparent]="activeTab() !== 'following'"
                  [class.text-gray-500]="activeTab() !== 'following'"
                  class="whitespace-nowrap border-b-2 px-4 py-4 text-sm font-semibold transition hover:text-navy focus:outline-none focus:ring-2 focus:ring-brand/20 sm:px-5"
                >
                  {{ 'Following' | t }}
                  <span class="ml-1 text-xs font-bold">
                    {{ communityFollowStore.followingCount() }}
                  </span>
                </button>
              }

              @if (hasOrganizationMembership()) {
                <button
                  type="button"
                  (click)="setActiveTab('organizations')"
                  [attr.aria-selected]="activeTab() === 'organizations'"
                  [class.border-brand]="activeTab() === 'organizations'"
                  [class.text-navy]="activeTab() === 'organizations'"
                  [class.bg-brand-soft]="activeTab() === 'organizations'"
                  [class.border-transparent]="activeTab() !== 'organizations'"
                  [class.text-gray-500]="activeTab() !== 'organizations'"
                  class="whitespace-nowrap border-b-2 px-4 py-4 text-sm font-semibold transition hover:text-navy focus:outline-none focus:ring-2 focus:ring-brand/20 sm:px-5"
                >
                  {{ 'My Organizations' | t }}
                  <span class="ml-1 text-xs font-bold">{{ organizations().length }}</span>
                </button>
              }

              <button
                type="button"
                (click)="setActiveTab('settings')"
                [attr.aria-selected]="activeTab() === 'settings'"
                [class.border-brand]="activeTab() === 'settings'"
                [class.text-navy]="activeTab() === 'settings'"
                [class.bg-brand-soft]="activeTab() === 'settings'"
                [class.border-transparent]="activeTab() !== 'settings'"
                [class.text-gray-500]="activeTab() !== 'settings'"
                class="whitespace-nowrap border-b-2 px-4 py-4 text-sm font-semibold transition hover:text-navy focus:outline-none focus:ring-2 focus:ring-brand/20 sm:px-5"
              >
                {{ 'Settings' | t }}
              </button>
            </nav>
          </div>

          <!-- =======================================================
               Personal Info
               ======================================================= -->
          @if (activeTab() === 'personal') {
            <div class="p-0">
              <section
                class="overflow-hidden bg-white
                   sm:rounded-2xl sm:border sm:border-gray-200 sm:shadow-sm"
              >
                <!-- Section heading -->
                <div
                  class="border-b border-gray-200
                     bg-gray-50/60 px-6 py-2 sm:px-8 sm:py-4"
                >
                  <p
                    class="text-xs font-semibold
                       uppercase tracking-wide
                       text-brand"
                  >
                    {{ 'Personal information' | t }}
                  </p>

                  <h2
                    class=" text-xl font-semibold
                       text-navy"
                  >
                    {{ 'Account details' | t }}
                  </h2>

                  <p
                    class="mt-2 text-sm leading-6
                       text-gray-500"
                  >
                    {{ 'Keep your Zebron profile information up to date. Optional fields can be left blank.' | t }}
                  </p>
                </div>

                <!-- ===================================================
                 Profile form
                 =================================================== -->
                <form class="space-y-7 p-6 sm:p-8" (ngSubmit)="saveProfile()">
                  <!-- =================================================
                   Display name
                   ================================================= -->
                  <div>
                    <mat-form-field appearance="outline" class="tax-field w-full">
                      <mat-label>{{ 'Display name' | t }}</mat-label>
                      <input
                        matInput
                        id="displayName"
                        name="displayName"
                        type="text"
                        [(ngModel)]="displayName"
                        required
                        autocomplete="name"
                        [placeholder]="'Your name' | t"
                        class="block w-full"
                      />
                    </mat-form-field>

                    <p
                      class="mt-1.5 text-xs
                         text-gray-500"
                    >
                      {{ 'This name will be displayed throughout your Zebron account.' | t }}
                    </p>
                  </div>

                  <!-- =================================================
                   First and last name
                   ================================================= -->
                  <div
                    class="grid gap-6
                       sm:grid-cols-2"
                  >
                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'First name' | t }}</mat-label>
                        <input
                          matInput
                          id="firstName"
                          name="firstName"
                          type="text"
                          [(ngModel)]="firstName"
                          autocomplete="given-name"
                          [placeholder]="'First name' | t"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>

                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'Last name' | t }}</mat-label>
                        <input
                          matInput
                          id="lastName"
                          name="lastName"
                          type="text"
                          [(ngModel)]="lastName"
                          autocomplete="family-name"
                          [placeholder]="'Last name' | t"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>
                  </div>

                  <!-- =================================================
                   Preferred name and phone
                   ================================================= -->
                  <div
                    class="grid gap-6
                       sm:grid-cols-2"
                  >
                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'Preferred name (optional)' | t }}</mat-label>
                        <input
                          matInput
                          id="preferredName"
                          name="preferredName"
                          type="text"
                          [(ngModel)]="preferredName"
                          [placeholder]="'What should we call you?' | t"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>

                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'Phone number (optional)' | t }}</mat-label>
                        <input
                          matInput
                          id="phone"
                          name="phone"
                          type="tel"
                          [(ngModel)]="phone"
                          autocomplete="tel"
                          placeholder="(555) 555-5555"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>
                  </div>

                  <!-- =================================================
                   Email
                   ================================================= -->
                  <div>
                    <mat-form-field appearance="outline" class="tax-field w-full">
                      <mat-label>{{ 'Email address' | t }}</mat-label>
                      <input
                        matInput
                        id="email"
                        name="email"
                        type="email"
                        [value]="user.email"
                        disabled
                        class="block w-full"
                      />
                    </mat-form-field>

                    <p
                      class="mt-1.5 text-xs
                         text-gray-500"
                    >
                      {{ 'Your email address is managed through your authentication account.' | t }}
                    </p>
                  </div>

                  <!-- =================================================
                   Location heading
                   ================================================= -->
                  <div
                    class="border-t border-gray-200
                       pt-7"
                  >
                    <h3
                      class="text-base font-semibold
                         text-navy"
                    >
                      {{ 'Location' | t }}
                    </h3>

                    <p class="mt-1 text-sm text-gray-500">{{ 'Location information is optional.' | t }}</p>
                  </div>

                  <!-- =================================================
                   Country information
                   ================================================= -->
                  <div
                    class="grid gap-6
                       sm:grid-cols-2"
                  >
                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'Country of origin' | t }}</mat-label>
                        <input
                          matInput
                          id="countryOfOrigin"
                          name="countryOfOrigin"
                          type="text"
                          [(ngModel)]="countryOfOrigin"
                          [placeholder]="'Country of origin' | t"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>

                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'Current country' | t }}</mat-label>
                        <!-- A list of every country (the English name is saved, as before), so
                             RondConnect's People page can list and filter by it. An older typed
                             value that isn't in the list stays as its own choice. -->
                        <select
                          matNativeControl
                          id="currentCountry"
                          name="currentCountry"
                          [(ngModel)]="currentCountry"
                          class="block w-full"
                        >
                          <option value="">—</option>
                          @if (currentCountry && !isListedCountry(currentCountry)) {
                            <option [value]="currentCountry">{{ currentCountry }}</option>
                          }
                          @for (choice of countryChoices(); track choice.value) {
                            <option [value]="choice.value">{{ choice.label | t }}</option>
                          }
                        </select>
                      </mat-form-field>
                    </div>
                  </div>

                  <!-- =================================================
                   City and state
                   ================================================= -->
                  <div
                    class="grid gap-6
                       sm:grid-cols-2"
                  >
                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'City' | t }}</mat-label>
                        <input
                          matInput
                          id="city"
                          name="city"
                          type="text"
                          [(ngModel)]="city"
                          autocomplete="address-level2"
                          [placeholder]="'City' | t"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>

                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'State / Province' | t }}</mat-label>
                        <input
                          matInput
                          id="state"
                          name="state"
                          type="text"
                          [(ngModel)]="state"
                          autocomplete="address-level1"
                          [placeholder]="'State or province' | t"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>
                  </div>

                  <!-- =================================================
                   Postal code and language
                   ================================================= -->
                  <div
                    class="grid gap-6
                       sm:grid-cols-2"
                  >
                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'ZIP / Postal code' | t }}</mat-label>
                        <input
                          matInput
                          id="postalCode"
                          name="postalCode"
                          type="text"
                          [(ngModel)]="postalCode"
                          autocomplete="postal-code"
                          [placeholder]="'ZIP or postal code' | t"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>

                    <div>
                      <mat-form-field appearance="outline" class="tax-field w-full">
                        <mat-label>{{ 'Preferred language' | t }}</mat-label>
                        <input
                          matInput
                          id="preferredLanguage"
                          name="preferredLanguage"
                          type="text"
                          [(ngModel)]="preferredLanguage"
                          [placeholder]="'English, French, etc.' | t"
                          class="block w-full"
                        />
                      </mat-form-field>
                    </div>
                  </div>

                  <!-- =================================================
                   About me
                   ================================================= -->
                  <div
                    class="border-t border-gray-200
                       pt-7"
                  >
                    <mat-form-field appearance="outline" class="tax-field w-full">
                      <mat-label>{{ 'About me (optional)' | t }}</mat-label>
                      <textarea
                        matInput
                        id="bio"
                        name="bio"
                        rows="4"
                        [(ngModel)]="bio"
                        maxlength="500"
                        [placeholder]="'Tell us a little about yourself...' | t"
                        class="block w-full"
                      ></textarea>
                    </mat-form-field>

                    <p
                      class="mt-1.5 text-xs
                         text-gray-500"
                    >
                      {{ 'Maximum 500 characters.' | t }}
                    </p>
                  </div>

                  <!-- =================================================
                   Website
                   ================================================= -->
                  <div>
                    <mat-form-field appearance="outline" class="tax-field w-full">
                      <mat-label>{{ 'Website / LinkedIn (optional)' | t }}</mat-label>
                      <input
                        matInput
                        id="website"
                        name="website"
                        type="url"
                        [(ngModel)]="website"
                        autocomplete="url"
                        placeholder="https://example.com"
                        class="block w-full"
                      />
                    </mat-form-field>
                  </div>

                  <!-- =================================================
 Account role
 ================================================= -->
                  <div
                    class="border-t border-gray-200
     pt-7"
                  >
                    <mat-form-field appearance="outline" class="tax-field w-full">
                      <mat-label>{{ 'Platform role' | t }}</mat-label>
                      <input
                        matInput
                        id="platformRole"
                        name="platformRole"
                        type="text"
                        [value]="user.platformRole || 'Standard User'"
                        disabled
                        class="block w-full"
                      />
                    </mat-form-field>

                    <p
                      class="mt-1.5 text-xs
       text-gray-500"
                    >
                      {{ 'Platform roles are managed by Zebron administrators.' | t }}
                    </p>
                  </div>

                  <!-- =================================================
                   Error
                   ================================================= -->
                  @if (error()) {
                    <div
                      role="alert"
                      class="rounded-lg border
                         border-red-200
                         bg-red-50 px-4 py-3
                         text-sm text-red-700"
                    >
                      {{ error() }}
                    </div>
                  }

                  <!-- =================================================
                   Save button
                   ================================================= -->
                  <div
                    class="flex items-center
                       justify-end
                       border-t border-gray-200
                       pt-6"
                  >
                    <button
                      type="button"
                      (click)="saveProfile()"
                      [disabled]="saving()"
                      class="rounded-lg
                         bg-navy
                         px-5 py-2.5
                         text-sm font-semibold
                         text-white
                         transition
                         hover:bg-navy/90
                         focus:outline-none
                         focus:ring-2
                         focus:ring-navy/20
                         disabled:cursor-not-allowed
                         disabled:opacity-50"
                    >
                      @if (saving()) {
                        {{ 'Saving...' | t }}
                      } @else {
                        {{ 'Save changes' | t }}
                      }
                    </button>
                  </div>
                </form>
              </section>
            </div>
          }

          <!-- =======================================================
               Learning: courses, certificates, certifications,
               career path and test results (ProfileLearningComponent)
               ======================================================= -->
          @if (activeTab() === 'learning') {
            <app-profile-learning />
          }

          <!-- =======================================================
               Followers
               ======================================================= -->

          @if (activeTab() === 'followers') {
            <div class="p-6 sm:p-8">
              <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wide text-brand">
                    {{ 'Community' | t }}
                  </p>
                  <h2 class="mt-1 text-2xl font-semibold tracking-tight text-navy">
                    {{ 'Followers' | t }}
                  </h2>
                  <p class="mt-2 text-sm leading-6 text-gray-500">
                    {{ 'People who follow your community activity.' | t }}
                  </p>
                </div>
                <span
                  class="inline-flex w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"
                >
                  {{ '{0} followers' | t: [communityFollowStore.followersCount()] }}
                </span>
              </div>

              @if (communityFollowStore.loadingFollowers()) {
                <div
                  class="mt-6 flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-5"
                >
                  <div
                    class="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-brand"
                  ></div>
                  <p class="text-sm text-gray-500">{{ 'Loading followers...' | t }}</p>
                </div>
              } @else if (communityFollowStore.followerUsers().length === 0) {
                <div
                  class="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center"
                >
                  <div class="text-3xl" aria-hidden="true">👥</div>
                  <h3 class="mt-3 text-base font-semibold text-navy">{{ 'No followers yet' | t }}</h3>
                  <p class="mt-1 text-sm text-gray-500">
                    {{ 'When people follow you, they will appear here.' | t }}
                  </p>
                </div>
              } @else {
                <div class="mt-6 grid gap-3 sm:grid-cols-2">
                  @for (user of communityFollowStore.followerUsers(); track user.id) {
                    <a
                      [routerLink]="['/community/users', user.id]"
                      class="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-brand/40 hover:bg-gray-50"
                    >
                      @if (user.photoUrl) {
                        <img
                          [src]="user.photoUrl"
                          [alt]="communityUserName(user)"
                          class="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-gray-200"
                        />
                      } @else {
                        <div
                          class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white"
                        >
                          {{ initials(communityUserName(user)) }}
                        </div>
                      }
                      <div class="min-w-0 flex-1">
                        <p
                          class="truncate text-sm font-semibold text-navy group-hover:text-brand"
                        >
                          {{ communityUserName(user) }}
                        </p>
                        @if (communityUserLocation(user); as location) {
                          <p class="mt-1 truncate text-xs text-gray-500">{{ location }}</p>
                        } @else if (user.bio) {
                          <p class="mt-1 line-clamp-1 text-xs text-gray-500">{{ user.bio }}</p>
                        }
                      </div>
                      <span
                        class="text-lg text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-brand"
                        aria-hidden="true"
                        >→</span
                      >
                    </a>
                  }
                </div>
              }
            </div>
          }

          <!-- =======================================================
               Following
               ======================================================= -->
          @if (activeTab() === 'following') {
            <div class="p-6 sm:p-8">
              <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wide text-brand">
                    {{ 'Community' | t }}
                  </p>
                  <h2 class="mt-1 text-2xl font-semibold tracking-tight text-navy">
                    {{ 'Following' | t }}
                  </h2>
                  <p class="mt-2 text-sm leading-6 text-gray-500">{{ 'People you follow on Zebron.' | t }}</p>
                </div>
                <span
                  class="inline-flex w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"
                >
                  {{ '{0} following' | t: [communityFollowStore.followingCount()] }}
                </span>
              </div>

              @if (communityFollowStore.loadingFollowing()) {
                <div
                  class="mt-6 flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-5"
                >
                  <div
                    class="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-brand"
                  ></div>
                  <p class="text-sm text-gray-500">{{ 'Loading following...' | t }}</p>
                </div>
              } @else if (communityFollowStore.followingUsers().length === 0) {
                <div
                  class="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center"
                >
                  <div class="text-3xl" aria-hidden="true">🔎</div>
                  <h3 class="mt-3 text-base font-semibold text-navy">
                    {{ 'You are not following anyone yet' | t }}
                  </h3>
                  <p class="mt-1 text-sm text-gray-500">
                    {{ 'Discover community members and follow people whose activity interests you.' | t }}
                  </p>
                  <a
                    routerLink="/community"
                    class="mt-4 inline-flex rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy/90"
                    >{{ 'Explore Community' | t }}</a
                  >
                </div>
              } @else {
                <div class="mt-6 grid gap-3 sm:grid-cols-2">
                  @for (user of communityFollowStore.followingUsers(); track user.id) {
                    <a
                      [routerLink]="['/community/users', user.id]"
                      class="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-brand/40 hover:bg-gray-50"
                    >
                      @if (user.photoUrl) {
                        <img
                          [src]="user.photoUrl"
                          [alt]="communityUserName(user)"
                          class="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-gray-200"
                        />
                      } @else {
                        <div
                          class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white"
                        >
                          {{ initials(communityUserName(user)) }}
                        </div>
                      }
                      <div class="min-w-0 flex-1">
                        <p
                          class="truncate text-sm font-semibold text-navy group-hover:text-brand"
                        >
                          {{ communityUserName(user) }}
                        </p>
                        @if (communityUserLocation(user); as location) {
                          <p class="mt-1 truncate text-xs text-gray-500">{{ location }}</p>
                        } @else if (user.bio) {
                          <p class="mt-1 line-clamp-1 text-xs text-gray-500">{{ user.bio }}</p>
                        }
                      </div>
                      <span
                        class="text-lg text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-brand"
                        aria-hidden="true"
                        >→</span
                      >
                    </a>
                  }
                </div>
              }
            </div>
          }

          <!-- =======================================================
                My Organizations
                ======================================================= -->
          @if (activeTab() === 'organizations' && hasOrganizationMembership()) {
            <div class="p-6 sm:p-8">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wide text-brand">
                    {{ 'Organizations' | t }}
                  </p>
                  <h2 class="mt-1 text-2xl font-semibold tracking-tight text-navy">
                    {{ 'My Organizations' | t }}
                  </h2>
                  <p class="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                    {{ 'View the organizations you belong to, your role in each organization, and membership status.' | t }}
                  </p>
                </div>
                <span
                  class="inline-flex w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"
                >
                  {{ organizations().length }}
                  {{ (organizations().length === 1 ? 'organization' : 'organizations') | t }}
                </span>
              </div>

              @if (loadingOrganizations()) {
                <div
                  class="mt-6 flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-5"
                >
                  <div
                    class="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-brand"
                  ></div>
                  <p class="text-sm text-gray-500">{{ 'Loading your organizations...' | t }}</p>
                </div>
              } @else if (organizationError()) {
                <div
                  class="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
                  role="alert"
                >
                  {{ organizationError() }}
                  <button
                    type="button"
                    (click)="loadOrganizationData()"
                    class="ml-2 font-semibold underline"
                  >
                    {{ 'Try again' | t }}
                  </button>
                </div>
              } @else if (organizations().length === 0) {
                <div
                  class="mt-6 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center"
                >
                  <div class="text-3xl" aria-hidden="true">🏢</div>
                  <h3 class="mt-3 text-base font-semibold text-navy">
                    {{ 'No organizations found' | t }}
                  </h3>
                  <p class="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-500">
                    {{ 'When you join an organization, its name, your assigned role, and your membership status will appear here.' | t }}
                  </p>
                </div>
              } @else {
                <div class="mt-6 grid gap-4 lg:grid-cols-2">
                  @for (entry of organizations(); track entry.membership.id) {
                    <article
                      class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-brand/40"
                    >
                      <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                          <h3 class="break-words text-base font-semibold text-navy">
                            {{
                              organizationName(entry.organization, entry.membership.organizationId)
                            }}
                          </h3>
                          <p class="mt-1 break-all text-xs text-gray-500">
                            {{ 'ID: {0}' | t: [entry.membership.organizationId] }}
                          </p>
                        </div>
                        <span
                          class="inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                          [ngClass]="
                            entry.membership.active
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-700'
                          "
                        >
                          {{ (entry.membership.active ? 'Active membership' : 'Inactive membership') | t }}
                        </span>
                      </div>

                      <dl class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div class="rounded-xl bg-gray-50 p-3">
                          <dt class="text-xs font-medium uppercase tracking-wide text-gray-500">
                            {{ 'Your role' | t }}
                          </dt>
                          <dd class="mt-1 text-sm font-semibold text-gray-800">
                            {{ organizationRoleLabel(entry.membership.role) }}
                          </dd>
                        </div>
                        <div class="rounded-xl bg-gray-50 p-3">
                          <dt class="text-xs font-medium uppercase tracking-wide text-gray-500">
                            {{ 'Organization status' | t }}
                          </dt>
                          <dd class="mt-1 text-sm font-semibold text-gray-800">
                            {{ organizationStatus(entry.organization) }}
                          </dd>
                        </div>
                      </dl>

                      @if (entry.membership.active && entry.organization) {
                        <div class="mt-5">
                          <a
                            [routerLink]="[
                              '/partner/org',
                              entry.membership.organizationId,
                              'dashboard',
                            ]"
                            class="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-light"
                          >
                            {{ 'Open organization workspace' | t }} <span aria-hidden="true">→</span>
                          </a>
                        </div>
                      }
                    </article>
                  }
                </div>
              }
            </div>
          }

          <!-- =======================================================
               Settings
               ======================================================= -->
          @if (activeTab() === 'settings') {
            <div class="p-6 sm:p-8">
              <div class="max-w-3xl">
                <p class="text-xs font-semibold uppercase tracking-wide text-brand">{{ 'Settings' | t }}</p>
                <h2 class="mt-1 text-2xl font-semibold tracking-tight text-navy">
                  {{ 'Account settings' | t }}
                </h2>
                <p class="mt-2 text-sm leading-6 text-gray-500">
                  {{ 'Manage your account security, session, and other profile preferences.' | t }}
                </p>
              </div>

              <section class="mt-8 max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm" aria-labelledby="appearance-title">
                <h2 id="appearance-title" class="text-xl font-semibold text-navy">{{ 'Appearance' | t }}</h2>
                <p class="mb-4 mt-1 text-sm leading-6 text-gray-500">{{ 'Choose how Zebron looks. Your choice follows you to your other devices.' | t }}</p>
                <app-appearance-settings />
              </section>

              <div class="mt-8 max-w-3xl">
                <aside
                  class="h-fit overflow-hidden
                   rounded-2xl
                   border border-gray-200
                   bg-white shadow-sm"
                >
                  <!-- Account heading -->
                  <div
                    class="border-b border-gray-200
                     bg-gray-50/60 p-6"
                  >
                    <p
                      class="text-xs font-semibold
                       uppercase tracking-wide
                       text-brand"
                    >
                      {{ 'Account' | t }}
                    </p>

                    <h2
                      class="mt-1 text-xl font-semibold
                       text-navy"
                    >
                      {{ 'Account actions' | t }}
                    </h2>

                    <p
                      class="mt-2 text-sm leading-6
                       text-gray-500"
                    >
                      {{ 'Manage your Zebron account.' | t }}
                    </p>
                  </div>

                  <!-- Account options -->
                  <div class="divide-y divide-gray-200">
                    <!-- Support tickets -->
                    <div class="p-6">
                      <p class="text-sm font-semibold text-gray-900">{{ 'Support tickets' | t }}</p>
                      <p class="mt-1 text-sm leading-6 text-gray-500">
                        {{ 'Follow the issues and requests you\\'ve sent to Zebron, or open a new one.' | t }}
                      </p>
                      <div class="mt-4 flex flex-col gap-2 sm:flex-row">
                        <a
                          routerLink="/support"
                          [queryParams]="{ tab: 'mine' }"
                          class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-brand/30"
                        >
                          <mat-icon class="!h-5 !w-5 !text-xl">confirmation_number</mat-icon>
                          {{ 'My tickets' | t }}
                        </a>
                        <a
                          routerLink="/support"
                          class="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand/20"
                        >
                          <mat-icon class="!h-5 !w-5 !text-xl">add</mat-icon>
                          {{ 'New request' | t }}
                        </a>
                      </div>
                    </div>

                    <!-- Change password -->
                    <div class="p-6">
                      <p
                        class="text-sm font-semibold
                         text-gray-900"
                      >
                        {{ 'Password' | t }}
                      </p>

                      <p
                        class="mt-1 text-sm leading-6
                         text-gray-500"
                      >
                        {{ 'Update your account password.' | t }}
                      </p>

                      <button
                        type="button"
                        (click)="changePassword()"
                        class="mt-4 w-full
                         rounded-lg
                         border border-gray-300
                         bg-white px-4 py-2.5
                         text-sm font-semibold
                         text-gray-700
                         transition
                         hover:bg-gray-50
                         focus:outline-none
                         focus:ring-2
                         focus:ring-brand/20"
                      >
                        {{ 'Change password' | t }}
                      </button>
                    </div>

                    <!-- Sign out -->
                    <div class="p-6">
                      <p
                        class="text-sm font-semibold
                         text-gray-900"
                      >
                        {{ 'Sign out' | t }}
                      </p>

                      <p
                        class="mt-1 text-sm leading-6
                         text-gray-500"
                      >
                        {{ 'End your current Zebron session.' | t }}
                      </p>

                      <button
                        type="button"
                        (click)="signOut()"
                        [disabled]="signingOut()"
                        class="mt-4 w-full
                         rounded-lg
                         border border-gray-300
                         bg-white px-4 py-2.5
                         text-sm font-semibold
                         text-gray-700
                         transition
                         hover:bg-gray-50
                         focus:outline-none
                         focus:ring-2
                         focus:ring-brand/20
                         disabled:cursor-not-allowed
                         disabled:opacity-50"
                      >
                        @if (signingOut()) {
                          {{ 'Signing out...' | t }}
                        } @else {
                          {{ 'Sign out' | t }}
                        }
                      </button>
                    </div>

                    <!-- Delete account -->
                    <div class="p-6">
                      <p
                        class="text-sm font-semibold
                         text-red-700"
                      >
                        {{ 'Delete account' | t }}
                      </p>

                      <p
                        class="mt-1 text-sm leading-6
                         text-gray-500"
                      >
                        {{ 'Permanently remove your Zebron account.' | t }}
                      </p>

                      <button
                        type="button"
                        (click)="deleteAccount()"
                        class="mt-4 w-full
                         rounded-lg
                         border border-red-200
                         bg-white px-4 py-2.5
                         text-sm font-semibold
                         text-red-700
                         transition
                         hover:bg-red-50
                         focus:outline-none
                         focus:ring-2
                         focus:ring-red-500/20"
                      >
                        {{ 'Delete account' | t }}
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          }
        </section>
      }

      <!-- =========================================================
           No authenticated profile
           ========================================================= -->
      @if (!authService.isLoading() && !authService.user()) {
        <section
          class="border-b border-gray-200 bg-white p-8 text-center
                 sm:mt-6 sm:rounded-2xl sm:border sm:shadow-sm"
        >
          <h2
            class="text-lg font-semibold
                   text-navy"
          >
            {{ 'Profile unavailable' | t }}
          </h2>

          <p class="mt-2 text-sm text-gray-600">{{ 'Please sign in to view your profile.' | t }}</p>

          <a
            routerLink="/login"
            class="mt-5 inline-flex
                   rounded-lg bg-navy
                   px-5 py-2.5 text-sm
                   font-semibold text-white
                   transition
                   hover:bg-navy/90"
          >
            {{ 'Sign in' | t }}
          </a>
        </section>
      }
    </main>
    </div>
  `,
})
export class UserProfileComponent implements OnInit {
  // =============================================================
  // Services
  // =============================================================

  protected readonly authService = inject(AuthService);

  protected readonly communityFollowStore = inject(CommunityFollowStore);

  private readonly membershipRepository = inject(OrganizationMembershipRepository);
  private readonly organizationRepository: OrganizationRepository = inject(ORGANIZATION_REPOSITORY);

  private readonly router = inject(Router);

  protected readonly toast = inject(HotToastService);

  readonly pageTitleService = inject(PageTitleService);

  // =============================================================
  // Required profile information
  // =============================================================

  protected displayName = '';

  // =============================================================
  // Optional personal information
  // =============================================================

  protected firstName = '';
  protected lastName = '';
  protected preferredName = '';
  protected phone = '';

  // =============================================================
  // Optional location information
  // =============================================================

  protected countryOfOrigin = '';
  protected currentCountry = '';

  /** Every country for the Current country list, in the reader's language. */
  protected readonly countryChoices = computed(() => countryChoices(this.i18nForCountries.language()));
  private readonly i18nForCountries = inject(I18nService);

  protected isListedCountry(value: string): boolean {
    return this.countryChoices().some((choice) => choice.value === value);
  }
  protected city = '';
  protected state = '';
  protected postalCode = '';

  // =============================================================
  // Optional preferences
  // =============================================================

  protected preferredLanguage = '';

  // =============================================================
  // Optional profile information
  // =============================================================

  protected bio = '';
  protected website = '';

  // =============================================================
  // UI state
  // =============================================================

  protected readonly saving = signal(false);

  protected readonly signingOut = signal(false);

  protected readonly error = signal<string | null>(null);

  protected readonly loadingOrganizations = signal(false);
  protected readonly organizationError = signal<string | null>(null);
  protected readonly organizations = signal<
    Array<{ membership: OrganizationMembership; organization: Organization | null }>
  >([]);
  protected readonly hasOrganizationMembership = signal(false);

  // Controls the additional navigation menu.
  protected readonly showMoreMenu = signal(false);

  // Controls the active profile tab. Personal Info is the default view.
  protected readonly activeTab = signal<
    'personal' | 'learning' | 'followers' | 'following' | 'organizations' | 'settings'
  >(initialTab(inject(ActivatedRoute).snapshot.queryParamMap.get('tab')));

  // ---------- Profile photo ----------
  private readonly profilePhoto = inject(ProfilePhotoService);
  protected readonly photoTypes = PROFILE_PHOTO_TYPES.join(',');
  protected readonly photoBusy = signal(false);
  protected readonly photoMenuOpen = signal(false);

  protected async onPhotoPicked(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    this.photoMenuOpen.set(false);
    if (!file) return;
    this.photoBusy.set(true);
    try {
      await this.profilePhoto.upload(file);
      this.toast.success('Profile photo updated.');
    } catch (error) {
      const message = error instanceof Error && /PNG|5 MB|browser|loaded/.test(error.message)
        ? error.message
        : 'Your photo could not be uploaded. Try again.';
      this.toast.error(message);
    } finally {
      this.photoBusy.set(false);
    }
  }

  protected async removePhoto(): Promise<void> {
    this.photoMenuOpen.set(false);
    this.photoBusy.set(true);
    try {
      await this.profilePhoto.remove();
      this.toast.success('Profile photo removed.');
    } catch {
      this.toast.error('Your photo could not be removed. Try again.');
    } finally {
      this.photoBusy.set(false);
    }
  }

  /** The form is filled once per signed-in person, as soon as their profile loads. */
  private filledForUserId: string | null = null;

  constructor() {
    this.pageTitleService.setTitle('My Profile');

    // The profile often loads after this page opens (a refresh, a direct
    // link). Fill the form when it arrives; filling only in ngOnInit left
    // the form empty, and saving it then erased the person's details.
    effect(() => {
      const user = this.authService.user();
      if (!user || user.id === this.filledForUserId) {
        return;
      }
      this.filledForUserId = user.id;
      untracked(() => this.fillForm());
    });
  }

  // =============================================================
  // Initialize profile form
  // =============================================================

  ngOnInit(): void {
    // The form is filled by the effect in the constructor.
  }

  private fillForm(): void {
    const user = this.authService.user();

    if (!user) {
      return;
    }

    // Required profile information.
    this.displayName = user.displayName ?? '';

    // Optional personal information.
    this.firstName = user.firstName ?? '';

    this.lastName = user.lastName ?? '';

    this.preferredName = user.preferredName ?? '';

    this.phone = user.phone ?? '';

    // Optional location information.
    this.countryOfOrigin = user.countryOfOrigin ?? '';

    this.currentCountry = user.currentCountry ?? '';

    this.city = user.city ?? '';

    this.state = user.state ?? '';

    this.postalCode = user.postalCode ?? '';

    // Optional preferences.
    this.preferredLanguage = user.preferredLanguage ?? '';

    // Optional profile information.
    this.bio = user.bio ?? '';

    this.website = user.website ?? '';

    void this.loadFollowData(user.id);
    void this.loadOrganizationData();
  }

  // =============================================================
  // Load community follow data
  // =============================================================

  private async loadFollowData(userId: string): Promise<void> {
    if (!userId) {
      return;
    }

    await Promise.all([
      this.communityFollowStore.loadFollowers(userId),
      this.communityFollowStore.loadFollowing(userId),
    ]);
  }

  // =============================================================
  // Organization memberships and course-enrollment visibility
  // =============================================================

  protected async loadOrganizationData(): Promise<void> {
    const user = this.authService.user();
    if (!user?.id) {
      this.organizations.set([]);
      this.hasOrganizationMembership.set(false);
      return;
    }

    this.loadingOrganizations.set(true);
    this.organizationError.set(null);

    try {
      const memberships = await this.membershipRepository.getMembershipsForUser(user.id);

      const activeMemberships = memberships.filter((membership) => membership.active);
      const entries = await Promise.all(
        activeMemberships.map(async (membership) => {
          try {
            const organization = await this.organizationRepository.getOrganization(
              membership.organizationId,
            );
            return { membership, organization };
          } catch {
            return { membership, organization: null };
          }
        }),
      );

      entries.sort((a, b) =>
        this.organizationName(a.organization, a.membership.organizationId).localeCompare(
          this.organizationName(b.organization, b.membership.organizationId),
        ),
      );

      this.organizations.set(entries);
      this.hasOrganizationMembership.set(activeMemberships.length > 0);

      if (!activeMemberships.length && this.activeTab() === 'organizations') {
        this.activeTab.set('personal');
      }
    } catch (error: unknown) {
      this.organizations.set([]);
      this.hasOrganizationMembership.set(false);
      this.organizationError.set(
        error instanceof Error ? error.message : 'Unable to load your organization memberships.',
      );
    } finally {
      this.loadingOrganizations.set(false);
    }
  }

  protected organizationName(organization: Organization | null, fallbackId: string): string {
    if (!organization) {
      return 'Organization details unavailable';
    }

    const value = organization as Organization & {
      name?: unknown;
      organizationName?: unknown;
    };

    if (typeof value.name === 'string' && value.name.trim()) {
      return value.name.trim();
    }
    if (typeof value.organizationName === 'string' && value.organizationName.trim()) {
      return value.organizationName.trim();
    }
    return fallbackId;
  }

  protected organizationRoleLabel(role: string | undefined): string {
    const labels: Record<string, string> = {
      org_owner: 'Organization Owner',
      org_admin: 'Organization Admin',
      org_manager: 'Organization Manager',
      org_staff: 'Organization Staff',
      org_member: 'Organization Member',
      owner: 'Organization Owner',
      admin: 'Organization Admin',
      manager: 'Organization Manager',
      staff: 'Organization Staff',
      member: 'Organization Member',
    };
    return role ? (labels[role] ?? role) : 'Not assigned';
  }

  protected organizationStatus(organization: Organization | null): string {
    if (!organization) {
      return 'Unavailable';
    }
    const status = (organization as Organization & { status?: string }).status;
    if (!status) {
      return 'Unknown';
    }
    return status.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  // =============================================================
  // Community user helpers
  // =============================================================

  protected communityUserName(user: CommunityUser): string {
    return user.preferredName?.trim() || user.displayName || 'Zebron User';
  }

  protected communityUserLocation(user: CommunityUser): string {
    return [user.city, user.state, user.currentCountry]
      .map((value) => value?.trim())
      .filter(Boolean)
      .join(', ');
  }

  // =============================================================
  // Save profile
  // =============================================================

  /**
   * Save the user's profile information.
   *
   * Display name is required.
   * All other profile fields are optional.
   */
  protected async saveProfile(): Promise<void> {
    if (this.saving()) {
      return;
    }

    const name = this.displayName.trim();

    if (!name) {
      this.error.set('Display name is required.');

      return;
    }

    this.saving.set(true);
    this.error.set(null);

    try {
      await this.authService.updateUserProfile({
        displayName: name,

        firstName: this.firstName,

        lastName: this.lastName,

        preferredName: this.preferredName,

        phone: this.phone,

        countryOfOrigin: this.countryOfOrigin,

        currentCountry: this.currentCountry,

        city: this.city,

        state: this.state,

        postalCode: this.postalCode,

        preferredLanguage: this.preferredLanguage,

        bio: this.bio,

        website: this.website,

        // Keep the current photo: leaving it out saved an empty address and
        // erased uploaded and Google photos on every save.
        photoUrl: this.authService.user()?.photoUrl ?? '',
      });

      this.toast.success('Profile updated successfully.');
    } catch (error: any) {
      console.error('Failed to update profile:', error);

      const message = error?.message || 'Unable to update your profile. Please try again.';

      this.error.set(message);

      this.toast.error(message);
    } finally {
      this.saving.set(false);
    }
  }

  // =============================================================
  // Change password
  // =============================================================

  /**
   * Initiate a password change.
   *
   * The actual Firebase password reset flow will
   * be connected here next.
   */
  protected async changePassword(): Promise<void> {
    const user = this.authService.user();

    if (!user?.email) {
      this.toast.error('Unable to determine your account email.');

      return;
    }

    try {
      await sendPasswordResetEmail(firebaseAuth, user.email);
      this.toast.success(`We sent a link to ${user.email} to set a new password.`);
    } catch (error) {
      console.error('Failed to send the password reset email:', error);
      this.toast.error('The password reset email could not be sent. Try again later.');
    }
  }

  // =============================================================
  // Sign out
  // =============================================================

  /**
   * Sign the user out and return to login.
   */
  protected async signOut(): Promise<void> {
    if (this.signingOut()) {
      return;
    }

    this.signingOut.set(true);

    try {
      await this.authService.logout();

      this.toast.success('You have been signed out.');

      await this.router.navigateByUrl('/login');
    } catch (error) {
      console.error('Failed to sign out:', error);

      this.toast.error('Unable to sign out. Please try again.');
    } finally {
      this.signingOut.set(false);
    }
  }

  // =============================================================
  // Delete account
  // =============================================================

  /**
   * Account deletion will be implemented with
   * an explicit confirmation flow.
   */
  protected deleteAccount(): void {
    this.toast.error('Account deletion is not available yet.');
  }

  // =============================================================
  // Avatar initials
  // =============================================================

  /**
   * Generate initials for the profile avatar.
   */
  protected initials(value: string | null | undefined): string {
    if (!value) {
      return '?';
    }

    const parts = value.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }

    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /**
   * Switch between the four profile workspace tabs.
   */
  protected setActiveTab(
    tab: 'personal' | 'learning' | 'followers' | 'following' | 'organizations' | 'settings',
  ): void {
    this.activeTab.set(tab);
  }

  /**
   * Toggle the additional navigation menu.
   */
  protected toggleMoreMenu(): void {
    this.showMoreMenu.update((visible) => !visible);
  }

  /**
   * Close the additional navigation menu.
   */
  protected closeMoreMenu(): void {
    this.showMoreMenu.set(false);
  }
}

/** Profile tabs a link can open with ?tab=…; anything else opens Personal Info. */
function initialTab(value: string | null): 'personal' | 'learning' | 'followers' | 'following' | 'organizations' | 'settings' {
  return value === 'learning' || value === 'settings' || value === 'organizations' || value === 'followers' || value === 'following'
    ? value
    : 'personal';
}
