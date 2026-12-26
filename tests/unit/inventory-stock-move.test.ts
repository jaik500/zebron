// The page is drawn for real, with the server platform's small DOM: no browser needed.
import '@angular/compiler';
import { NgModule, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserTestingModule } from '@angular/platform-browser/testing';
import { INITIAL_CONFIG, ServerModule, platformServer } from '@angular/platform-server';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/app/core/i18n/i18n.service', () => ({ I18nService: class {} }));
vi.mock('../../src/app/features/inventory/inventory.service', () => ({ InventoryService: class {}, requestId: () => 'request-1' }));
vi.mock('../../src/app/features/inventory/inventory-dialogs.service', () => ({ InventoryDialogs: class {} }));
vi.mock('../../src/app/features/inventory/stock/stock.service', () => ({ StockService: class {} }));

import { I18nService } from '../../src/app/core/i18n/i18n.service';
import { InventoryDialogs } from '../../src/app/features/inventory/inventory-dialogs.service';
import { InventoryService } from '../../src/app/features/inventory/inventory.service';
import { StockMoveComponent } from '../../src/app/features/inventory/stock/stock-move.component';
import { StockService } from '../../src/app/features/inventory/stock/stock.service';

const KEY = 'zb-stock-move o1';
const item = (id: string, unit: 'unit' | 'kg', more = {}) => ({
  id, name: id, unit, barcodes: [id], internalCode: '', active: true, tracksBatches: false, purchaseUnit: '', perPurchaseUnit: null, stocked: { s1: `p-${id}` }, ...more,
});
const ITEMS = [item('baguette', 'unit'), item('tomates', 'kg'), item('lait', 'unit', { tracksBatches: true, perPurchaseUnit: 12, purchaseUnit: 'carton' }), item('riz', 'kg')];

interface Line { itemId: string; qty: string; unitCost: string; expiry: string; batchNo: string; cartons: boolean }
type Page = { add(item: unknown): Promise<void>; set(patch: object): void };

let fixture: ComponentFixture<StockMoveComponent>;
let page: Page;
let store: Map<string, string>;
let productDelay: Promise<void> | null;

@NgModule({ exports: [BrowserTestingModule, ServerModule] })
class ServerTesting {}

beforeAll(() => {
  TestBed.initTestEnvironment(ServerTesting, platformServer([{ provide: INITIAL_CONFIG, useValue: { document: '<html><body></body></html>', url: 'http://localhost/' } }]));
});

/** ngModel writes to its field a moment after the page is drawn. */
async function settle(): Promise<void> {
  for (let turn = 0; turn < 3; turn++) {
    fixture.detectChanges();
    await fixture.whenStable();
  }
}
async function open(kind = 'received'): Promise<void> {
  TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { queryParamMap: new Map([['kind', kind]]) } } });
  fixture = TestBed.createComponent(StockMoveComponent);
  page = fixture.componentInstance as unknown as Page;
  await settle();
}
async function add(id: string): Promise<void> {
  await page.add(ITEMS.find((entry) => entry.id === id));
  await settle();
}

const cards = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[data-testid="move-line"]'));
const card = (id: string) => cards().find((entry) => entry.querySelector('strong')!.textContent === id)!;
const field = (id: string, name: string) => card(id).querySelector<HTMLInputElement>(name === 'qty' ? '[data-testid="move-qty"]' : name === 'expiry' ? 'input[type="date"]' : 'input[maxlength="40"]')!;
const costField = (id: string) => Array.from(card(id).querySelectorAll('label')).find((label) => label.textContent!.includes('Cost of one'))!.querySelector('input')!;
const draft = (): Line[] => JSON.parse(store.get(KEY)!).lines;

async function type(input: HTMLInputElement, value: string): Promise<void> {
  input.value = value;
  const event = input.ownerDocument.createEvent('Event');
  event.initEvent('input', true, true);
  input.dispatchEvent(event);
  await settle();
}
async function remove(id: string): Promise<void> {
  card(id).querySelector('button')!.click();
  await settle();
}

/** What the person sees is what would be saved. */
function expectShown(): void {
  const lines = draft();
  expect(cards().map((entry) => entry.querySelector('strong')!.textContent)).toEqual(lines.map((line) => line.itemId));
  for (const line of lines) {
    expect(field(line.itemId, 'qty').value, `quantity of ${line.itemId}`).toBe(line.qty);
    if (JSON.parse(store.get(KEY)!).kind !== 'received') continue;
    expect(costField(line.itemId).value, `cost of ${line.itemId}`).toBe(line.unitCost);
    if (line.itemId !== 'lait') continue;
    expect(field('lait', 'expiry').value).toBe(line.expiry);
    expect(field('lait', 'batchNo').value).toBe(line.batchNo);
  }
}

beforeEach(() => {
  store = new Map();
  productDelay = null;
  vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value), removeItem: (key: string) => store.delete(key) });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: I18nService, useValue: { t: (text: string) => text, language: () => 'fr' } },
      { provide: HotToastService, useValue: { info: vi.fn(), success: vi.fn() } },
      { provide: InventoryDialogs, useValue: {} },
      { provide: InventoryService, useValue: { isManager: () => true, organizationId: () => 'o1', locations: () => [{ id: 's1', name: 'Shop' }, { id: 's2', name: 'Warehouse' }], loadLists: async () => undefined, scanned: signal(null), explain: String, message: (_id: string, text: string) => text } },
      { provide: StockService, useValue: { item: async (id: string) => ITEMS.find((entry) => entry.id === id), product: async (_store: string, id: string) => { await productDelay; return { id, stock: 5, batches: [] }; } } },
    ],
  });
});
afterEach(() => {
  TestBed.resetTestingModule();
  vi.unstubAllGlobals();
});

describe('the lines of a stock movement', () => {
  it('keeps showing the quantity of a line when another is added', async () => {
    await open();
    await add('baguette');
    expect(field('baguette', 'qty').value).toBe('1');
    await add('tomates');
    expect(draft().map((line) => line.qty)).toEqual(['', '1']);
    expectShown();
    await add('lait');
    expectShown();
  });

  it('shows what the draft holds while lines are changed, added and removed', async () => {
    await open();
    for (const id of ['baguette', 'tomates', 'lait']) await add(id);
    await type(field('tomates', 'qty'), '2.5');
    await type(field('baguette', 'qty'), '40');
    await type(costField('baguette'), '125');
    await type(field('lait', 'expiry'), '2027-01-31');
    await type(field('lait', 'batchNo'), 'L7');
    expect(draft()).toMatchObject([{ itemId: 'lait', qty: '1', expiry: '2027-01-31', batchNo: 'L7' }, { itemId: 'tomates', qty: '2.5', unitCost: '' }, { itemId: 'baguette', qty: '40', unitCost: '125' }]);
    expectShown();
    await add('riz');
    expectShown();
    await remove('tomates');
    expect(draft().map((line) => line.itemId)).toEqual(['riz', 'lait', 'baguette']);
    expectShown();
    // After a removal each field still changes its own line.
    await type(field('baguette', 'qty'), '41');
    await type(field('riz', 'qty'), '3');
    expect(draft().map((line) => line.qty)).toEqual(['3', '1', '41']);
    expectShown();
    // Scanned again: one more, seen at once.
    await add('baguette');
    expect(draft()[2].qty).toBe('42');
    expectShown();
    await add('tomates');
    expectShown();
  });

  it.each(['transfer', 'damaged', 'returned', 'adjusted'])('does the same for: %s', async (kind) => {
    await open(kind);
    for (const id of ['baguette', 'tomates', 'lait']) await add(id);
    expectShown();
    await type(field('baguette', 'qty'), '7');
    await remove('lait');
    expectShown();
    expect(draft().map((line) => line.qty)).toEqual(['', '7']);
  });

  it('has an item once, also when it is added twice before its stock is read', async () => {
    await open();
    let ready = () => {};
    productDelay = new Promise((resolve) => (ready = resolve));
    const both = [page.add(ITEMS[0]), page.add(ITEMS[0])];
    ready();
    await Promise.all(both);
    await settle();
    expect(draft()).toMatchObject([{ itemId: 'baguette', qty: '2' }]);
    expectShown();
  });
});
