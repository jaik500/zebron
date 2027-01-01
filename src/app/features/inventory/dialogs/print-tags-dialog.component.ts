import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { getBlob, ref } from 'firebase/storage';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { firebaseStorage } from '../../../core/services/firebase-storage';
import { OrganizationBrandingService } from '../../partner/branding/organization-branding';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { LAYOUTS, LabelLogo, LabelOptions, LayoutId, MAX_LABELS, barModule, drawLabel, shapesSvg, svg } from '../labels/label-drawing';
import { labelsPdf, printHtml, printPage } from '../labels/label-output';

export interface PrintTagsData {
  items: { tag: string; name: string; serial: string }[];
  reason: 'new' | 'reprint' | 'replace';
}

/** Print tags (design 5.9): the layout, the place on the sheet, what to show; as a PDF or the print dialog. */
@Component({
  selector: 'app-print-tags-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <div class="flex max-h-[90vh] flex-col" data-testid="print-tags">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
        <mat-icon class="!text-brand" aria-hidden="true">qr_code_2</mat-icon>
        <h2 class="m-0 flex-1 text-base font-semibold text-navy">{{ (data.items.length === 1 ? 'Print a tag' : 'Print tags') | t }}</h2>
        <button type="button" (click)="ref.close(printed())" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>

      <div class="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-2">
        <div class="grid grid-cols-1 content-start gap-4">
          <p class="m-0 text-sm">{{ (count() === 1 ? '1 label' : '{count} labels') | t: { count: count() } }}</p>
          <label class="field">{{ 'Paper' | t }}
            <select [ngModel]="layoutId()" (ngModelChange)="setLayout($event)" data-testid="print-layout">
              @for (item of layouts; track item.id) {
                <option [value]="item.id">{{ item.name | t }}</option>
              }
            </select>
          </label>
          @if (layoutId() === 'receipt-80') {
            <p class="m-0 rounded-md bg-amber-50 p-3 text-sm text-amber-900" data-testid="print-receipt-note">
              {{ 'Receipt paper is not sticky, and it fades with heat and light: these tags are temporary. Tape them on or put them in a clear sleeve. For equipment you keep, use A4 label sheets.' | t }}
            </p>
          }
          <label class="field">{{ 'Copies of each label' | t }}
            <input type="number" min="1" max="10" [ngModel]="copies()" (ngModelChange)="copies.set(clampCopies($event))" />
          </label>
          <fieldset class="m-0 grid gap-2 border-0 p-0 text-sm">
            <legend class="mb-1 p-0 text-[0.8125rem] font-semibold">{{ 'Show on the label' | t }}</legend>
            <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="showName()" (ngModelChange)="showName.set($event)" />{{ 'Item name' | t }}</label>
            <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="showSerial()" (ngModelChange)="showSerial.set($event)" />{{ 'Serial number' | t }}</label>
            <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="showBarcode()" (ngModelChange)="showBarcode.set($event)" />{{ 'Barcode for handheld scanners' | t }}</label>
            @if (sheet() && hasLogo()) {
              <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="showLogo()" (ngModelChange)="setLogo($event)" />{{ 'Logo of the organization' | t }}</label>
            }
          </fieldset>
          @if (longTags()) {
            <p class="hint m-0">{{ 'Some tags are too long for a readable barcode on this label. They get the QR code only.' | t }}</p>
          }
        </div>

        <div class="grid grid-cols-1 content-start gap-3">
          <div>
            <p class="m-0 text-[0.8125rem] font-semibold">{{ 'Preview' | t }}</p>
            <img [src]="preview()" class="mt-1 w-full max-w-xs rounded border border-slate-300 bg-always-white" [alt]="'Preview of one label' | t" data-testid="print-preview" />
          </div>
          @if (sheet()) {
            <div>
              <p class="m-0 text-[0.8125rem] font-semibold">{{ 'First free place on the sheet' | t }}</p>
              <p class="hint m-0">{{ 'For a sheet you have already used, choose where to start.' | t }}</p>
              <div class="mt-1 grid w-40 grid-cols-3 gap-0.5 rounded border border-slate-300 bg-always-white p-1" role="group">
                @for (place of places; track place) {
                  <button
                    type="button"
                    (click)="start.set(place)"
                    class="h-5 rounded-sm text-[10px] leading-none"
                    [style.background]="place < start() ? '#e2e8f0' : place < start() + count() ? '#007979' : '#f8fafc'"
                    [style.color]="place >= start() && place < start() + count() ? '#ffffff' : '#475569'"
                    [attr.aria-label]="'Start at place {place}' | t: { place: place + 1 }"
                    [attr.aria-pressed]="place === start()"
                  >
                    {{ place + 1 }}
                  </button>
                }
              </div>
              <p class="hint mt-1">{{ (pages() === 1 ? '1 sheet' : '{count} sheets') | t: { count: pages() } }}</p>
            </div>
          }
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 px-5 py-3">
        <p class="hint m-0 w-full">{{ (sheet() ? 'Print at 100% (actual size), without “fit to page”. Try one sheet of plain paper first.' : 'Print at 100% (actual size), without “fit to page”. Try one tag first.') | t }}</p>
        @if (error()) {
          <p class="error w-full" role="alert">{{ error() }}</p>
        }
        <span class="flex-1"></span>
        <button type="button" class="btn" (click)="make('pdf')" [disabled]="busy() || !ready()" data-testid="print-pdf"><mat-icon>picture_as_pdf</mat-icon>{{ 'Download PDF' | t }}</button>
        <button type="button" class="btn btn-main" (click)="make('print')" [disabled]="busy() || !ready()" data-testid="print-now"><mat-icon>print</mat-icon>{{ 'Print' | t }}</button>
      </div>
    </div>
  `,
  styles: [FIELD_STYLES],
})
export class PrintTagsDialogComponent {
  protected readonly data = inject<PrintTagsData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<PrintTagsDialogComponent, boolean>);
  private readonly inventory = inject(InventoryService);
  private readonly branding = inject(OrganizationBrandingService);

  private readonly defaults = this.inventory.settings()?.label;
  protected readonly layouts = Object.values(LAYOUTS);
  protected readonly layoutId = signal<LayoutId>(this.defaults && this.defaults.layout in LAYOUTS ? (this.defaults.layout as LayoutId) : 'a4-3x8');
  protected readonly start = signal(0);
  protected readonly copies = signal(1);
  protected readonly showName = signal(this.defaults?.name ?? true);
  protected readonly showSerial = signal(this.defaults?.serial ?? true);
  protected readonly showBarcode = signal(this.defaults?.barcode ?? true);
  protected readonly showLogo = signal(false);
  protected readonly hasLogo = signal(false);
  private readonly logo = signal<LabelLogo | null>(null);
  protected readonly busy = signal(false);
  protected readonly ready = signal(false);
  protected readonly printed = signal(false);
  protected readonly error = signal('');
  protected readonly places = Array.from({ length: 24 }, (_, index) => index);

  private readonly layout = computed(() => LAYOUTS[this.layoutId()]);
  /** Many labels on one sheet of paper, not a roll. */
  protected readonly sheet = computed(() => this.layout().columns * this.layout().rows > 1);
  protected readonly count = computed(() => this.data.items.length * this.copies());
  protected readonly pages = computed(() => Math.ceil((this.start() + this.count()) / 24));
  private readonly labels = computed(() => this.data.items.flatMap((item) => Array.from({ length: this.copies() }, () => ({ ...item, link: this.inventory.tagAddress(item.tag) }))));
  private readonly options = computed<LabelOptions>(() => ({
    name: this.showName(),
    serial: this.showSerial(),
    barcode: this.showBarcode(),
    logo: this.showLogo() && this.layout().text.logo ? this.logo() : null,
  }));
  protected readonly longTags = computed(
    () => this.showBarcode() && this.data.items.some((item) => !barModule(item.tag, this.layout().label.width - 2 * this.layout().bar.inset, this.layout().bar)),
  );
  protected readonly preview = computed(() => {
    const { label } = this.layout();
    const drawing = svg(label.width, label.height, shapesSvg(drawLabel(this.layout(), this.labels()[0], this.options())));
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawing)}`;
  });

  constructor() {
    void this.prepare();
  }

  private async prepare(): Promise<void> {
    const branding = await this.branding.loadBranding(this.inventory.organizationId()).catch(() => null);
    this.hasLogo.set(Boolean(branding?.logoPath));
    if (branding?.logoPath && this.defaults?.logo) await this.setLogo(true);
    this.ready.set(true);
  }

  protected setLayout(id: LayoutId): void {
    this.layoutId.set(id);
    this.start.set(0);
  }

  protected clampCopies(value: unknown): number {
    return Math.min(10, Math.max(1, Math.floor(Number(value)) || 1));
  }

  protected async setLogo(show: boolean): Promise<void> {
    this.showLogo.set(show);
    if (!show || this.logo()) return;
    try {
      const { logoPath } = await this.branding.loadBranding(this.inventory.organizationId());
      const picture = await createImageBitmap(await getBlob(ref(firebaseStorage, logoPath!)));
      const canvas = document.createElement('canvas');
      canvas.width = picture.width;
      canvas.height = picture.height;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(picture, 0, 0);
      this.logo.set({ data: canvas.toDataURL('image/png'), width: picture.width, height: picture.height });
    } catch {
      // The label is fine without it.
      this.showLogo.set(false);
      this.hasLogo.set(false);
    }
  }

  protected async make(how: 'pdf' | 'print'): Promise<void> {
    if (this.busy()) return;
    this.error.set('');
    if (this.count() > MAX_LABELS) {
      this.error.set(this.inventory.message('ZINV-TAG-005', 'At most {max} labels at a time.', { max: MAX_LABELS }));
      return;
    }
    this.busy.set(true);
    try {
      const labels = this.labels();
      try {
        if (how === 'pdf') (await labelsPdf(this.layout(), labels, this.options(), this.start())).save(labels.length === 1 ? `${labels[0].tag}.pdf` : 'tags.pdf');
        else await printHtml(printPage(this.layout(), labels, this.options(), this.start()));
      } catch (error) {
        console.error('[Inventory] Labels could not be made.', error);
        throw new Error(this.inventory.message('ZINV-TAG-005', 'The labels could not be made. Try the other button, or fewer labels.'));
      }
      // Recorded once for each opening of the dialog, whichever button is used.
      if (!this.printed()) {
        await this.inventory.call('print', { tags: this.data.items.map((item) => item.tag), layoutId: this.layoutId(), reason: this.data.reason });
        this.printed.set(true);
      }
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
