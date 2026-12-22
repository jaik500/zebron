import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
  MatButtonModule,
} from '@angular/material/button';

import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
  MatDialogState,
} from '@angular/material/dialog';

/** Optional starting text, e.g. when sharing a Knowledge Center article. */
export interface CommunityPostComposerData {
  title?: string;
  content?: string;
  tags?: string[];
  /** Open with the poll section ready (the feed's Poll button). */
  withPoll?: boolean;
  /** The feed's Photo or Resource button: open the photo chooser or the resource picker at once. */
  startWith?: 'photo' | 'resource';
  /** Open with Post as set to this company (organization id), from the company page's Manage page menu. */
  postAs?: string;
}

import {
  MatFormFieldModule,
} from '@angular/material/form-field';

import {
  MatIconModule,
} from '@angular/material/icon';

import {
  MatInputModule,
} from '@angular/material/input';

import {
  MatProgressSpinnerModule,
} from '@angular/material/progress-spinner';

import {
  MatSelectModule,
} from '@angular/material/select';

import { HotToastService } from '@ngxpert/hot-toast';

import { CommunityPostAuthor, PostCompany } from '../../models/community-post.model';
import { defaultTopicId } from '../../general-topic';
import { CommunityStore } from '../../store/community.store';

import { CommunityUserService } from '../../services/community-user.service';

import { LoggerService } from '../../../../core/services/logger.service';
import { AuthService } from '../../../../core/services/auth.service';
import { PollEditorComponent } from '../../../../shared/polls/poll-editor.component';
import { PollDraft, emptyPollDraft, pollDraftProblems } from '../../../../shared/polls/poll.model';
import { PollService } from '../../../../shared/polls/poll.service';
import { CommunityPostService } from '../../services/community-post.service';
import { CommunityScopeService } from '../../services/community-scope.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CompanyFollowService } from '../../../companies/company-page.service';
import { CommunityPostImage, CommunityPostResource } from '../../models/community-post.model';
import { CommunityPostImageService } from '../post-attachments/community-post-image.service';
import { CommunityOutboxService, isConnectionError } from '../../services/community-outbox.service';
import { isDeviceOffline } from '../../../../core/services/pending-writes.service';
import { PostResourceCardComponent } from '../post-attachments/post-resource-card.component';
import { fitsBigText } from '../post-attachments/big-text-styles';
import { PostLookComponent } from '../post-attachments/post-look.component';
import { TextFormatToolbarComponent } from '../../../../shared/text-format/text-format-toolbar.component';
import { ResourcePickerDialogComponent } from '../post-attachments/resource-picker-dialog.component';
import { MAX_POST_IMAGES, POST_IMAGE_ALT_MAX, POST_IMAGE_TYPES } from '../post-attachments/post-attachments';
import { PhotoEdits, noEdits } from '../post-attachments/photo-edit';
import type { PhotoEditorData, PhotoEditorResult } from '../post-attachments/photo-editor-dialog.component';
import { I18nService } from '../../../../core/i18n/i18n.service';

/** A photo picked in the composer, shrunk and waiting to be uploaded on Publish. */
interface DraftPhoto {
  key: number;
  /** The picked file: edits always start from it. */
  file: File;
  edits: PhotoEdits;
  /** Size of the shrunk photo without edits; an edited one is never larger. */
  uneditedBytes: number;
  blob: Blob;
  width: number;
  height: number;
  previewUrl: string;
  alt: string;
}


@Component({
  selector: 'app-community-post-composer',
  standalone: true,

  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    PollEditorComponent,
    PostResourceCardComponent,
    PostLookComponent,
    TextFormatToolbarComponent,
    TranslatePipe,
  ],

  template: `
    <div
      class="flex max-h-[85vh]
             flex-col
             overflow-hidden
             bg-white"
    >

      <!-- ====================================================== -->
      <!-- ZEBRON HEADER -->
      <!-- ====================================================== -->

      <div
        class="relative overflow-hidden
               bg-gradient-to-r
               from-brand
               via-brand-via
               to-brand-end
               px-5 py-3.5
               text-white"
      >

        <!-- Subtle Zebron decorative circles -->

        <div
          class="pointer-events-none
                 absolute
                 -right-8
                 -top-10
                 h-32
                 w-32
                 rounded-full
                 border-[18px]
                 border-white/10"
        ></div>

        <div
          class="pointer-events-none
                 absolute
                 -right-1
                 -top-5
                 h-20
                 w-20
                 rounded-full
                 border-[10px]
                 border-white/5"
        ></div>

        <!-- Header content -->

        <div
          class="relative
                 flex
                 items-center
                 justify-between"
        >

          <div class="min-w-0">

            <h2
              class="text-lg
                     font-semibold
                     leading-tight
                     tracking-tight
                     text-white"
            >
              {{ 'Create a post' | t }}
            </h2>

            <p
              class="mt-0.5
                     text-xs
                     text-white"
            >
              {{ 'Share something with the Zebron community' | t }}
            </p>

          </div>

          <!-- Close -->

          <button
            mat-icon-button
            type="button"
            [attr.aria-label]="'Close' | t"
            class="!ml-3
                   !h-9
                   !w-9
                   !shrink-0
                   !text-white
                   hover:!bg-always-white/10"
            (click)="close()"
          >
            <mat-icon class="!text-[21px]">
              close
            </mat-icon>
          </button>

        </div>
      </div>


      <!-- ====================================================== -->
      <!-- FORM -->
      <!-- ====================================================== -->

      <div
        class="overflow-y-auto
               px-5
               py-3.5"
      >

        <div
          class="flex
                 flex-col
                 gap-2.5"
        >

          <!-- Post as a company (network plan 2b): administrators only. -->
          @if (companies().length) {
            <mat-form-field appearance="outline" class="compact-field w-full" data-testid="composer-post-as">
              <mat-label>{{ 'Post as' | t }}</mat-label>
              <mat-select [(ngModel)]="postAs" name="postAs">
                <mat-option value="">{{ 'Myself' | t }}</mat-option>
                @for (company of companies(); track company.id) {
                  <mat-option [value]="company.id">{{ company.name }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          }

          <!-- ================================================== -->
          <!-- TOPIC -->
          <!-- ================================================== -->

          <mat-form-field
            appearance="outline"
            class="compact-field w-full"
          >

            <mat-label>
              {{ 'Topic' | t }}
            </mat-label>

            <mat-select
              [(ngModel)]="topicId"
              required
              [placeholder]="'Select a topic' | t"
            >

              @for (
                topic of store.topics();
                track topic.id
              ) {

                <mat-option [value]="topic.id">
                  {{ topic.name }}
                </mat-option>

              }

            </mat-select>

          </mat-form-field>


          <!-- ================================================== -->
          <!-- TITLE -->
          <!-- ================================================== -->

          <mat-form-field
            appearance="outline"
            class="compact-field w-full"
          >

            <mat-label>
              {{ 'Title' | t }}
            </mat-label>

            <input
              matInput
              [(ngModel)]="title"
              required
              [maxlength]="titleLimit"
              [placeholder]="'What would you like to discuss?' | t"
            />

            <mat-hint align="end">
              {{ title.length }}/{{ titleLimit }}
            </mat-hint>

          </mat-form-field>


          <!-- ================================================== -->
          <!-- CONTENT -->
          <!-- ================================================== -->

          <!--
            floatLabel="always" is intentional.

            It keeps the label inside the Material outline
            notch and prevents the textarea border from
            crossing through "What's on your mind?".
          -->

          <app-text-format-toolbar #formatTools [field]="postBox" class="-mb-1.5 block" />

          <mat-form-field
            appearance="outline"
            floatLabel="always"
            class="compact-field
                   compact-content-field
                   w-full"
          >

            <mat-label>
              {{ 'What\\'s on your mind?' | t }}
            </mat-label>

            <textarea
              #postBox
              matInput
              (keydown)="formatTools.shortcut($event)"
              [(ngModel)]="content"
              required
              rows="4"
              [maxlength]="contentLimit"
              [placeholder]="'Share your question, experience, advice, or idea...' | t"
            ></textarea>

            <mat-hint align="end">
              {{ content.length }}/{{ contentLimit }}
            </mat-hint>

          </mat-form-field>


          <!-- ================================================== -->
          <!-- HOW IT LOOKS: big text (colours, occasions) and a preview -->
          <!-- ================================================== -->

          <app-post-look
            [text]="content"
            [hasPhotos]="photos().length > 0"
            [(styleKey)]="textStyle"
          />


          <!-- ================================================== -->
          <!-- PHOTOS AND RESOURCE (optional) -->
          <!-- ================================================== -->

          <input
            #photoInput
            type="file"
            class="hidden"
            multiple
            [accept]="photoTypes"
            (change)="addPhotos($event)"
          />

          @if (photos().length) {
            <section class="min-w-0" aria-label="Photos">
              <ul class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                @for (photo of photos(); track photo.key; let index = $index) {
                  <li class="min-w-0">
                    <div class="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      <img [src]="photo.previewUrl" alt="" class="aspect-square w-full object-contain" />
                      <button
                        type="button"
                        (click)="removePhoto(photo.key)"
                        class="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                        [attr.aria-label]="'Remove photo {0}' | t: [index + 1]"
                      >
                        <mat-icon class="!h-4 !w-4 !text-[16px]">close</mat-icon>
                      </button>
                      <button
                        type="button"
                        (click)="editPhoto(photo.key)"
                        [disabled]="saving()"
                        class="absolute bottom-1 left-1 inline-flex h-8 items-center gap-1 rounded-full bg-black/60 px-2.5 text-xs font-semibold text-always-white hover:bg-black/80"
                        [attr.aria-label]="'Edit photo {0}' | t: [index + 1]"
                        data-testid="edit-photo"
                      >
                        <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">crop_rotate</mat-icon>
                        {{ 'Edit' | t }}
                      </button>
                    </div>
                    <input
                      type="text"
                      [value]="photo.alt"
                      (input)="setAlt(photo.key, $any($event.target).value)"
                      [attr.maxlength]="altMax"
                      [placeholder]="'Describe it (alt text)' | t"
                      [attr.aria-label]="'Description of photo {0} for screen readers' | t: [index + 1]"
                      class="mt-1 h-8 w-full rounded-md border border-slate-300 px-2 text-xs outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                  </li>
                }
              </ul>
            </section>
          }

          @if (preparingPhotos()) {
            <p class="flex items-center gap-2 text-xs text-slate-500" role="status">
              <mat-spinner diameter="14"></mat-spinner>
              {{ 'Preparing photos…' | t }}
            </p>
          }

          @if (resource(); as shared) {
            <app-post-resource-card
              [resource]="shared"
              [removable]="true"
              (remove)="resource.set(null)"
            />
          }

          <div class="flex flex-wrap items-center gap-1">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="photos().length >= maxPhotos || saving() || preparingPhotos()"
              (click)="choosePhotos()"
            >
              <mat-icon class="!h-5 !w-5 !text-xl !leading-none">image</mat-icon>
              {{ (photos().length ? 'Add more photos' : 'Add photos') | t }}
              <span class="text-xs font-normal text-slate-500">({{ photos().length }}/{{ maxPhotos }})</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-50"
              [disabled]="saving()"
              (click)="openResourcePicker()"
            >
              <mat-icon class="!h-5 !w-5 !text-xl !leading-none">link</mat-icon>
              {{ (resource() ? 'Change resource' : 'Share a resource') | t }}
            </button>
          </div>


          <!-- ================================================== -->
          <!-- POLL (optional) -->
          <!-- ================================================== -->

          @if (pollDraft(); as draft) {
            <section
              class="min-w-0 rounded-xl border border-brand/30 bg-brand-soft/40 p-3"
              [attr.aria-label]="'Poll' | t"
            >
              <div class="mb-3 flex items-center justify-between gap-2">
                <span class="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <mat-icon class="!h-5 !w-5 !text-xl !leading-none !text-brand">poll</mat-icon>
                  {{ 'Poll' | t }}
                </span>
                <button
                  type="button"
                  class="text-sm font-semibold text-slate-500 hover:text-rose-700 hover:underline"
                  (click)="pollDraft.set(null)"
                >
                  {{ 'Remove poll' | t }}
                </button>
              </div>
              <app-poll-editor
                [draft]="draft"
                (draftChange)="pollDraft.set($event)"
              />
              <p class="mt-2 text-xs text-slate-500">
                {{ 'Votes are private. People see the totals after they vote, and everyone sees them once the poll closes.' | t }}
              </p>
            </section>
          } @else {
            <button
              type="button"
              class="inline-flex items-center gap-1.5 self-start rounded-lg px-2 py-1 text-sm font-semibold text-brand hover:bg-brand-soft"
              (click)="addPoll()"
            >
              <mat-icon class="!h-5 !w-5 !text-xl !leading-none">poll</mat-icon>
              {{ 'Add a poll' | t }}
            </button>
          }


          <!-- ================================================== -->
          <!-- TAGS -->
          <!-- ================================================== -->

          <mat-form-field
            appearance="outline"
            class="compact-field w-full"
          >

            <mat-label>
              {{ 'Tags' | t }}
            </mat-label>

            <input
              matInput
              [(ngModel)]="tagsText"
              [placeholder]="'jobs, career, employment' | t"
            />

            <mat-hint>
              {{ 'Separate tags with commas' | t }}
            </mat-hint>

          </mat-form-field>


          <!-- ================================================== -->
          <!-- ERROR -->
          <!-- ================================================== -->

          @if (store.error()) {

            <div
              class="flex
                     items-start
                     gap-2
                     rounded-lg
                     border
                     border-red-200
                     bg-red-50
                     px-3
                     py-2
                     text-xs
                     text-red-700"
            >

              <mat-icon
                class="!mt-0.5
                       !h-4
                       !w-4
                       !text-[18px]"
              >
                error_outline
              </mat-icon>

              <span>
                {{ store.error() }}
              </span>

            </div>

          }

        </div>

      </div>


      <!-- ====================================================== -->
      <!-- FOOTER -->
      <!-- ====================================================== -->

      <div
        class="flex
               flex-wrap
               items-center
               justify-end
               gap-2
               border-t
               border-slate-200
               bg-white
               px-5
               py-2.5"
      >

        <!-- What is still needed before Publish works (Publish stays disabled until then). -->
        @if (!saving() && missingText(); as missing) {
          <p
            id="composer-missing"
            class="mr-auto text-xs text-slate-500"
            role="status"
          >
            {{ missing }}
          </p>
        }

        <!-- Cancel -->

        <button
          mat-button
          type="button"
          [disabled]="saving()"
          class="!text-brand"
          (click)="close()"
        >
          {{ 'Cancel' | t }}
        </button>


        <!-- Publish -->

        <button
          mat-flat-button
          type="button"
          [disabled]="saving() || !!missingText()"
          [attr.aria-describedby]="missingText() ? 'composer-missing' : null"
          class="!rounded-full
                 !bg-brand
                 !px-5
                 !text-white
                 hover:!bg-brand-dark
                 disabled:!bg-slate-200
                 disabled:!text-slate-400"
          (click)="publish()"
        >

          @if (saving()) {

            <span
              class="flex
                     items-center
                     gap-2"
            >

              <mat-spinner
                diameter="16"
              ></mat-spinner>

              {{ 'Publishing...' | t }}

            </span>

          } @else {

            <span
              class="flex
                     items-center
                     gap-2"
            >

              <mat-icon class="!text-[18px]">
                send
              </mat-icon>

              {{ 'Publish' | t }}

            </span>

          }

        </button>

      </div>

    </div>
  `,

  styles: [
    `
      /* ==========================================================
         HOST
         ========================================================== */

      :host {
        display: block;
      }


      /* ==========================================================
         COMPACT MATERIAL FIELDS
         ========================================================== */

      .compact-field {
        margin-bottom: 0;
      }


      /*
       * Keep the Material hint/counter area compact.
       */

      .compact-field
        ::ng-deep
        .mat-mdc-form-field-subscript-wrapper {
        min-height: 18px;
      }


      /*
       * Make the single-line controls compact without
       * interfering with Material's floating-label behavior.
       */

      .compact-field
        ::ng-deep
        .mat-mdc-text-field-wrapper {
        min-height: 48px;
      }


      /*
       * Textarea field.
       *
       * We intentionally DO NOT set the Material container
       * height to "auto".
       *
       * This allows Angular Material to correctly calculate
       * the floating-label notch.
       */

      .compact-content-field
        ::ng-deep
        .mat-mdc-text-field-wrapper {
        min-height: 118px;
      }


      /*
       * Actual textarea size.
       */

      .compact-content-field textarea {
        min-height: 78px;
        max-height: 150px;
        resize: vertical;
      }


      /*
       * Keep the textarea label above the border.
       */

      .compact-content-field
        ::ng-deep
        .mdc-floating-label {
        background: transparent;
      }


      /*
       * Compact Material form-field spacing.
       */

      .compact-field
        ::ng-deep
        .mat-mdc-form-field-infix {
        min-height: 46px;
        padding-top: 10px;
        padding-bottom: 6px;
      }


      /*
       * Textarea gets enough vertical room while
       * retaining the compact appearance.
       */

      .compact-content-field
        ::ng-deep
        .mat-mdc-form-field-infix {
        min-height: 108px;
        padding-top: 12px;
        padding-bottom: 6px;
      }


      /*
       * Loading spinner.
       */

      mat-spinner {
        display: inline-block;
      }


      /* ==========================================================
         SMALL SCREENS
         ========================================================== */

      @media (max-width: 640px) {

        .compact-content-field
          ::ng-deep
          .mat-mdc-text-field-wrapper {
          min-height: 108px;
        }

        .compact-content-field textarea {
          min-height: 68px;
        }

        .compact-content-field
          ::ng-deep
          .mat-mdc-form-field-infix {
          min-height: 98px;
        }

      }
    `,
  ],

  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommunityPostComposerComponent implements AfterViewInit {

  // ============================================================
  // DEPENDENCIES
  // ============================================================

  readonly store = inject(CommunityStore);

  private readonly logger =
    inject(LoggerService);

  private readonly authService =
    inject(AuthService);

  /** Posts with photos made offline wait here until they can be sent. */
  private readonly outbox =
    inject(CommunityOutboxService);

  private readonly toast =
    inject(HotToastService);

  private readonly communityUserService =
    inject(CommunityUserService);

  private readonly dialogRef =
    inject(
      MatDialogRef<CommunityPostComposerComponent>,
    );


  // ============================================================
  // FORM STATE
  // ============================================================

  private readonly startingText =
    inject<CommunityPostComposerData | null>(MAT_DIALOG_DATA, { optional: true });

  title = (this.startingText?.title ?? '').slice(0, 200);

  content = (this.startingText?.content ?? '').slice(0, 10000);

  /** Starts as General (general-topic.ts); the person can choose another. */
  topicId = '';

  /** Big text style key (BIG_TEXT_STYLES), or null for normal text. */
  textStyle: string | null = null;

  /** The same limits as editing a post and as firestore.rules (communityPosts). */
  readonly titleLimit = 200;
  readonly contentLimit = 10000;

  /**
   * What is still needed before the post can be published, in one
   * sentence ("Choose a topic and add a title to publish."), or '' when
   * everything required is there: a topic, a title and the post text.
   */
  missingText(): string {
    const missing = [
      !this.topicId ? 'choose a topic' : '',
      !this.title.trim() ? 'add a title' : '',
      !this.content.trim() ? 'write your post' : '',
    ].filter(Boolean);
    if (!missing.length) return '';
    const list =
      missing.length === 1
        ? missing[0]
        : `${missing.slice(0, -1).join(', ')} and ${missing[missing.length - 1]}`;
    return `${list.charAt(0).toUpperCase()}${list.slice(1)} to publish.`;
  }

  tagsText = (this.startingText?.tags ?? []).join(', ');


  // ============================================================
  // SAVE STATE
  // ============================================================

  readonly saving = signal(false);

  // ============================================================
  // POLL
  // ============================================================

  private readonly pollService = inject(PollService);
  private readonly postService = inject(CommunityPostService);
  private readonly scope = inject(CommunityScopeService);

  /** null = no poll on this post. */
  readonly pollDraft = signal<PollDraft | null>(
    this.startingText?.withPoll ? emptyPollDraft() : null,
  );

  addPoll(): void {
    this.pollDraft.set(emptyPollDraft());
  }

  // ============================================================
  // PHOTOS AND RESOURCE
  // ============================================================

  private readonly imageService = inject(CommunityPostImageService);
  private readonly dialog = inject(MatDialog);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly photoInput = viewChild<ElementRef<HTMLInputElement>>('photoInput');

  readonly photoTypes = POST_IMAGE_TYPES.join(',');
  readonly maxPhotos = MAX_POST_IMAGES;
  readonly altMax = POST_IMAGE_ALT_MAX;
  readonly photos = signal<DraftPhoto[]>([]);
  readonly preparingPhotos = signal(false);
  private openingEditor = false;
  private readonly i18n = inject(I18nService);
  readonly resource = signal<CommunityPostResource | null>(null);
  private photoKey = 0;

  /** Companies this person may post as (public feed only). */
  readonly companies = signal<PostCompany[]>([]);
  /** '' = as themselves; otherwise a company id. */
  postAs = '';

  constructor() {
    // Topics may still be loading when the composer opens.
    effect(() => {
      const general = defaultTopicId(this.store.topics());
      if (general && !this.topicId) {
        this.topicId = general;
        this.changeDetector.markForCheck();
      }
    });
    // Public posts only: not in an organization's or a community's feed.
    if (!this.scope.organizationId() && !this.scope.communityId()) {
      void inject(CompanyFollowService).companiesToPostAs().then((companies) => {
        this.companies.set(companies);
        const wanted = this.startingText?.postAs;
        if (wanted && companies.some((company) => company.id === wanted)) this.postAs = wanted;
      });
    }
    // Free the photo previews when the composer closes.
    inject(DestroyRef).onDestroy(() => this.photos().forEach((photo) => URL.revokeObjectURL(photo.previewUrl)));
  }

  ngAfterViewInit(): void {
    // Opened from the feed's Photo or Resource button.
    if (this.startingText?.startWith === 'photo') {
      this.choosePhotos();
    } else if (this.startingText?.startWith === 'resource') {
      setTimeout(() => this.openResourcePicker());
    }
  }

  /** The chosen company, if any. */
  private postCompany(): PostCompany | null {
    return this.companies().find((company) => company.id === this.postAs) ?? null;
  }

  choosePhotos(): void {
    this.photoInput()?.nativeElement.click();
  }

  async addPhotos(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    const room = this.maxPhotos - this.photos().length;
    if (!files.length || room <= 0) return;
    if (files.length > room) {
      this.toast.info(`Only ${this.maxPhotos} photos fit in one post; the first ${room} were added.`);
    }
    this.preparingPhotos.set(true);
    try {
      for (const file of files.slice(0, room)) {
        try {
          const prepared = await this.imageService.prepare(file);
          this.photos.update((list) => [
            ...list,
            { ...prepared, key: ++this.photoKey, alt: '', file, edits: noEdits(), uneditedBytes: prepared.blob.size },
          ]);
        } catch (error) {
          this.toast.error(error instanceof Error ? `${file.name}: ${error.message}` : `${file.name} could not be added.`);
        }
      }
    } finally {
      this.preparingPhotos.set(false);
    }
  }

  removePhoto(key: number): void {
    const photo = this.photos().find((item) => item.key === key);
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    this.photos.update((list) => list.filter((item) => item.key !== key));
  }

  /** Crop, rotate, flip, brightness and contrast. The editor is downloaded on first use. */
  async editPhoto(key: number): Promise<void> {
    const photo = this.photos().find((item) => item.key === key);
    if (!photo || this.openingEditor) return;
    this.openingEditor = true;
    try {
      const { PhotoEditorDialogComponent } = await import('../post-attachments/photo-editor-dialog.component');
      if (this.dialogRef.getState() !== MatDialogState.OPEN) return; // the post form was closed meanwhile
      this.dialog
        .open<InstanceType<typeof PhotoEditorDialogComponent>, PhotoEditorData, PhotoEditorResult>(PhotoEditorDialogComponent, {
          data: { file: photo.file, edits: photo.edits, maxBytes: photo.uneditedBytes },
          width: '40rem',
          maxWidth: 'calc(100vw - 1rem)',
          maxHeight: 'calc(100dvh - 1rem)',
          autoFocus: 'dialog',
          disableClose: true, // a drag that ends outside must not lose the edits; Cancel and Esc close it
        })
        .afterClosed()
        .subscribe((result) => {
          if (!result) return;
          URL.revokeObjectURL(photo.previewUrl);
          this.photos.update((list) => list.map((item) => (item.key === key ? { ...item, ...result } : item)));
        });
    } catch {
      this.toast.error(this.i18n.t('The photo editor could not be opened. Check your connection and try again.'));
    } finally {
      this.openingEditor = false;
    }
  }

  setAlt(key: number, alt: string): void {
    this.photos.update((list) => list.map((item) => (item.key === key ? { ...item, alt: alt.slice(0, this.altMax) } : item)));
  }

  openResourcePicker(): void {
    this.dialog
      .open(ResourcePickerDialogComponent, {
        data: { organizationId: this.scope.organizationId() },
        width: '36rem',
        maxWidth: 'calc(100vw - 2rem)',
        autoFocus: 'dialog',
      })
      .afterClosed()
      .subscribe((picked: CommunityPostResource | undefined) => {
        if (!picked) return;
        this.resource.set(picked);
        // A resource shared on its own: start the title from it.
        if (!this.title.trim()) {
          this.title = picked.title.slice(0, this.titleLimit);
        }
        this.changeDetector.markForCheck();
      });
  }



  // ============================================================
  // PUBLISH
  // ============================================================

  async publish(): Promise<void> {

    const title =
      this.title.trim();

    const content =
      this.content.trim();

    const topicId =
      this.topicId.trim();


    // ----------------------------------------------------------
    // Basic validation
    // ----------------------------------------------------------

    if (!title || !content || !topicId) {
      return;
    }


    // ----------------------------------------------------------
    // Find selected topic
    // ----------------------------------------------------------

    const topic =
      this.store
        .topics()
        .find(
          (item) =>
            item.id === topicId,
        );


    this.saving.set(true);

    // Photos uploaded during this attempt (removed again if the post isn't created).
    let uploadedImages: CommunityPostImage[] = [];

    try {

      // --------------------------------------------------------
      // Get authenticated user
      // --------------------------------------------------------

      const firebaseUser =
        this.authService.firebaseUser();

      const currentUser =
        this.authService.user();

      const userId =
        currentUser?.id ??
        firebaseUser?.uid ??
        '';


      if (!userId) {

        this.toast.error(
          'You must be signed in to create a post.',
        );

        return;
      }


      // --------------------------------------------------------
      // Load the user's Community profile
      //
      // This gives the post author snapshot access to:
      // - name
      // - photo
      // - bio
      // - country of origin
      // - current country
      // - city
      // - state
      // - website
      // --------------------------------------------------------

      const communityUser =
        await this.communityUserService
          .getUserById(userId);


      if (!communityUser) {

        this.toast.error(
          'Unable to load your Community profile.',
        );

        return;
      }


      // --------------------------------------------------------
      // Build the author snapshot
      // --------------------------------------------------------

      const author: CommunityPostAuthor = {

        id: communityUser.id,

        displayName:
          communityUser.displayName ||
          'Zebron User',


        ...(communityUser.photoUrl
          ? {
              photoUrl:
                communityUser.photoUrl,
            }
          : {}),


        ...(communityUser.firstName
          ? {
              firstName:
                communityUser.firstName,
            }
          : {}),


       ...(communityUser.lastName
  ? {
      lastName:
        communityUser.lastName,
    }
  : {}),


        ...(communityUser.preferredName
          ? {
              preferredName:
                communityUser.preferredName,
            }
          : {}),


        ...(communityUser.bio
          ? {
              bio:
                communityUser.bio,
            }
          : {}),


        ...(communityUser.countryOfOrigin
          ? {
              countryOfOrigin:
                communityUser.countryOfOrigin,
            }
          : {}),


        ...(communityUser.currentCountry
          ? {
              currentCountry:
                communityUser.currentCountry,
            }
          : {}),


        ...(communityUser.city
          ? {
              city:
                communityUser.city,
            }
          : {}),


        ...(communityUser.state
          ? {
              state:
                communityUser.state,
            }
          : {}),


        ...(communityUser.website
          ? {
              website:
                communityUser.website,
            }
          : {}),
      };


      // --------------------------------------------------------
      // Parse tags
      // --------------------------------------------------------

      const tags =
        this.tagsText
          .split(',')
          .map(
            (tag) =>
              tag.trim(),
          )
          .filter(Boolean)
          .filter(
            (tag, index, values) =>
              values.indexOf(tag) === index,
          );


      // --------------------------------------------------------
      // Create post
      // --------------------------------------------------------

      // --------------------------------------------------------
      // Poll (optional): created first, for a post id chosen now,
      // so the post can point at it (Firestore rules check both).
      // --------------------------------------------------------

      const pollDraft = this.pollDraft();
      let newPostId: string | undefined;
      let pollId: string | undefined;

      // Photos are stored under the post's id, so it is chosen now.
      const photos = this.photos();
      if (photos.length) {
        newPostId = this.postService.newPostId();
      }

      if (pollDraft) {
        const problems = pollDraftProblems(pollDraft);

        if (problems.length) {
          this.toast.error(`Poll: ${problems[0]}`);
          return;
        }

        newPostId ??= this.postService.newPostId();
        pollId = await this.pollService.create(
          {
            type: 'community',
            organizationId: this.postService.postScope(),
            parentId: newPostId,
          },
          pollDraft,
          {
            status: 'open',
            resultsVisibility: 'afterVote',
            createdBy: firebaseUser?.uid ?? communityUser.id,
            createdByName: author.displayName,
          },
        );
      }

      // Photos: uploaded now, under the post's id (storage.rules). With no
      // connection the whole post is kept on this device and sent when the
      // connection returns (CommunityOutboxService).
      if (photos.length && newPostId) {
        try {
          if (isDeviceOffline()) {
            throw Object.assign(new Error('No connection.'), { code: 'unavailable' });
          }
          uploadedImages = await this.imageService.upload(
            firebaseUser?.uid ?? communityUser.id,
            newPostId,
            photos,
          );
        } catch (error) {
          // A company post is never queued (the queue posts as the person),
          // nor a community or group post (the queue posts publicly).
          if (!isConnectionError(error) || !this.outbox.available || this.postCompany() || this.scope.communityId()) throw error;

          await this.outbox.queue({
            id: newPostId,
            uid: firebaseUser?.uid ?? communityUser.id,
            title,
            content,
            topicId,
            ...(topic?.name ? { topicName: topic.name } : {}),
            tags,
            authorId: communityUser.id,
            author,
            ...(pollId ? { pollId } : {}),
            ...(this.resource() ? { resource: this.resource()! } : {}),
            photos: photos.map(({ blob, width, height, alt }) => ({ blob, width, height, alt })),
          });

          this.toast.info(
            'No connection: your post is saved on this device and will be sent when you are back online.',
          );
          this.dialogRef.close(newPostId);
          return;
        }
      }

      const postId =
        await this.store.createPost({

          title,

          content,

          topicId,

          topicName:
            topic?.name,

          tags,

          authorId:
            communityUser.id,

          author,

          ...(newPostId
            ? { id: newPostId }
            : {}),

          ...(pollId
            ? { pollId }
            : {}),

          ...(uploadedImages.length
            ? { images: uploadedImages }
            : {}),

          ...(this.resource()
            ? { resource: this.resource()! }
            : {}),

          ...(this.textStyle && fitsBigText(this.content, photos.length > 0)
            ? { textStyle: this.textStyle }
            : {}),

          ...(this.postCompany()
            ? { company: this.postCompany()! }
            : {}),

        });

      // The post was refused: remove its poll so no orphan is left behind.
      if (!postId && pollId) {
        await this.pollService.remove(pollId).catch(() => undefined);
      }

      // Same for its photos.
      if (!postId && uploadedImages.length) {
        await this.imageService.remove(uploadedImages);
        uploadedImages = [];
      }


      // --------------------------------------------------------
      // Close dialog after successful creation
      // --------------------------------------------------------

      if (postId) {

        this.dialogRef.close(
          postId,
        );

      }

    } catch (error) {

      if (uploadedImages.length) {
        await this.imageService.remove(uploadedImages);
      }

      this.logger.error(
        'Failed to publish community post',

        error instanceof Error
          ? error.message
          : String(error),
      );

      this.toast.error(
        'Failed to publish your post. Please try again.',
      );

    } finally {

      this.saving.set(false);

    }
  }


  // ============================================================
  // CLOSE
  // ============================================================

  close(): void {

    this.dialogRef.close();

  }
}