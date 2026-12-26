import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { CLASS_ICONS, Ci, KIND_LABELS, STATUS_CLASSES, STATUS_LABELS } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { GraphNode, ItemGraph, MAP_ITEMS, MAP_LEVELS, NODE_HEIGHT, NODE_WIDTH, isItem, isTroubled, kindsOf, layoutMap, linkLabel, statusOf, treeRows, visibleKeys } from './graph-model';

const ICONS: Record<string, string> = { ...CLASS_ICONS, person: 'person', team: 'groups', project: 'folder', location: 'place' };

/**
 * The dependency map of an item (design 5.6): a drawing on tablets and
 * computers, a tree opened level by level on phones. Both use the same data
 * (graph-model.ts); filters only change what is shown and read nothing.
 */
@Component({
  selector: 'app-dependency-map',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, NgTemplateOutlet, RouterLink, TranslatePipe],
  template: `
    <section class="card p-3 sm:p-5" data-testid="dependency-map">
      <div class="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center">
        <select class="h-10 min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="type()" (ngModelChange)="type.set($event)" [attr.aria-label]="'Relationship' | t" data-testid="map-type">
          <option value="">{{ 'All relationships' | t }}</option>
          @for (item of types(); track item.id) {
            <option [value]="item.id">{{ inventory.label(item.label) }}</option>
          }
        </select>
        <select class="h-10 min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="kind()" (ngModelChange)="kind.set($event)" [attr.aria-label]="'Kind of item' | t" data-testid="map-kind">
          <option value="">{{ 'All kinds' | t }}</option>
          @for (item of kinds(); track item) {
            <option [value]="item">{{ kindLabels[item] | t }}</option>
          }
        </select>
        @if (wide()) {
          <select class="h-10 min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="levels()" (ngModelChange)="setLevels(+$event)" [attr.aria-label]="'Steps from the item' | t" data-testid="map-levels">
            @for (item of levelChoices; track item) {
              <option [value]="item">{{ (item === 1 ? '1 step' : '{count} steps') | t: { count: item } }}</option>
            }
          </select>
        }
        @if (inventory.isManager()) {
          <label class="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" class="h-4 w-4" [ngModel]="people()" (ngModelChange)="people.set($event)" />{{ 'People' | t }}</label>
        }
        <label class="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" class="h-4 w-4" [ngModel]="ended()" (ngModelChange)="setEnded($event)" />{{ 'Ended links' | t }}</label>
        @if (wide()) {
          <span class="ml-auto flex gap-1">
            <button type="button" class="btn btn-small !px-2" (click)="setZoom(zoom() / 1.25)" [attr.aria-label]="'Smaller' | t"><mat-icon>zoom_out</mat-icon></button>
            <button type="button" class="btn btn-small !px-2" (click)="setZoom(zoom() * 1.25)" [attr.aria-label]="'Larger' | t"><mat-icon>zoom_in</mat-icon></button>
            <button type="button" class="btn btn-small !px-2" (click)="fit()" [attr.aria-label]="'Fit to the page' | t"><mat-icon>fit_screen</mat-icon></button>
          </span>
        }
      </div>

      @if (error()) {
        <p class="error mt-3" role="alert">{{ error() }}</p>
      }
      @if (graph(); as map) {
        @if (map.full) {
          <p class="m-0 mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">{{ 'The map stops at {count} items. Centre it on another item to see the rest.' | t: { count: maxItems } }}</p>
        }
        @if (wide()) {
          <div #frame class="relative mt-3 max-h-[70vh] min-h-48 overflow-auto rounded-xl border border-slate-200 bg-slate-50" [class.opacity-60]="loading()" data-testid="map-graph">
            <div [style.width.px]="layout().width * zoom()" [style.height.px]="layout().height * zoom()" class="mx-auto">
              <div class="relative origin-top-left" [style.width.px]="layout().width" [style.height.px]="layout().height" [style.transform]="'scale(' + zoom() + ')'">
                <svg class="absolute inset-0 text-slate-400" [attr.width]="layout().width" [attr.height]="layout().height" aria-hidden="true">
                  <defs><marker id="map-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L8 4 L0 8 z" fill="currentColor" /></marker></defs>
                  @for (edge of layout().edges; track edge.link.id) {
                    <path [attr.d]="edge.path" fill="none" stroke="currentColor" [attr.stroke-width]="touches(edge.link) ? 2.5 : 1.25" [attr.stroke-dasharray]="edge.link.active ? null : '4 4'" marker-end="url(#map-arrow)" [class.text-brand]="touches(edge.link)" [class.text-amber-500]="edge.link.loop" />
                  }
                </svg>
                @for (edge of layout().edges; track edge.link.id) {
                  @if (layout().edges.length <= 30 || touches(edge.link)) {
                    <span class="pointer-events-none absolute max-w-24 -translate-x-1/2 -translate-y-1/2 rounded bg-slate-50 px-1 text-center text-[10px] leading-tight text-slate-600" [style.left.px]="edge.x" [style.top.px]="edge.y">{{ words(edge.link) }}</span>
                  }
                }
                @for (item of placed(); track item.node.key) {
                  <button type="button" class="absolute flex items-center gap-2 rounded-xl border-2 bg-white px-2 text-left shadow-sm" [class]="border(item.node)" [style.left.px]="item.x" [style.top.px]="item.y" [style.width.px]="nodeWidth" [style.height.px]="nodeHeight"
                    (click)="select(item.node)" [attr.aria-pressed]="selected()?.key === item.node.key" data-testid="map-node">
                    <ng-container [ngTemplateOutlet]="face" [ngTemplateOutletContext]="{ $implicit: item.node }" />
                    @if (map.more.get(item.node.key); as more) {
                      <span class="absolute -bottom-2 right-2 rounded-full bg-amber-200 px-1.5 text-[10px] font-bold text-amber-900" data-testid="map-more">{{ '+{count} more' | t: { count: more } }}</span>
                    }
                  </button>
                }
              </div>
            </div>
          </div>
          @if (selected(); as node) {
            <div class="mt-3 rounded-xl border border-slate-200 p-3"><ng-container [ngTemplateOutlet]="detail" [ngTemplateOutletContext]="{ $implicit: node }" /></div>
          } @else {
            <p class="hint mt-2">{{ 'Right: what the item depends on or uses. Left: what depends on it. Press an item for its details.' | t }}</p>
          }
        } @else {
          <ul class="m-0 mt-3 list-none p-0 text-sm" role="tree" data-testid="map-tree">
            @for (row of rows(); track row.path) {
              <li role="treeitem" [attr.aria-level]="row.depth + 1" [attr.aria-expanded]="row.opens ? row.open : null" class="border-b border-slate-100" [style.padding-left.px]="indent(row.depth)">
                <div class="flex items-center gap-1">
                  @if (row.opens) {
                    <button type="button" class="grid h-10 w-8 shrink-0 place-items-center text-slate-500" (click)="toggle(row.path, row.node.key)" [attr.aria-label]="(row.open ? 'Close {name}' : 'Open {name}') | t: { name: row.node.name }" data-testid="tree-toggle"><mat-icon>{{ row.open ? 'expand_more' : 'chevron_right' }}</mat-icon></button>
                  } @else {
                    <span class="w-8 shrink-0"></span>
                  }
                  <button type="button" class="flex min-h-12 min-w-0 flex-1 items-center gap-2 py-1 text-left" (click)="select(row.node, row.path)" data-testid="tree-node">
                    <ng-container [ngTemplateOutlet]="face" [ngTemplateOutletContext]="{ $implicit: row.node, label: row.label ? inventory.label(row.label) : '', loop: row.loop }" />
                  </button>
                </div>
                @if (row.more) {
                  <a class="block pb-2 pl-8 text-xs font-semibold text-brand hover:underline" [routerLink]="[base(), 'item', row.node.id]">{{ '+{count} more' | t: { count: row.more } }}</a>
                }
                @if (selectedPath() === row.path) {
                  <div class="mb-2 rounded-xl bg-slate-50 p-3"><ng-container [ngTemplateOutlet]="detail" [ngTemplateOutletContext]="{ $implicit: row.node }" /></div>
                }
              </li>
            }
          </ul>
        }
        @if (map.nodes.size === 1 && !loading()) {
          <p class="m-0 mt-3 text-sm text-slate-500">{{ 'No links yet. Link what this item depends on, to see later what a failure affects.' | t }}</p>
        }
      } @else if (!error()) {
        <div class="mt-3 h-48 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div>
      }
    </section>

    <ng-template #face let-node let-label="label" let-loop="loop">
      <mat-icon aria-hidden="true" class="shrink-0" [class]="isTroubled(node) ? 'text-red-700' : 'text-brand'">{{ icons[node.kind] }}</mat-icon>
      <span class="min-w-0 flex-1">
        @if (label) { <span class="block text-xs text-slate-500">{{ label }}@if (loop) { · {{ 'Loop' | t }} }</span> }
        <span class="line-clamp-3 text-xs leading-tight font-semibold break-words text-navy">{{ node.name }}</span>
        @if (isTroubled(node)) { <span class="block truncate text-[11px] font-semibold text-red-700">{{ statusLabels[statusOf(node)] | t }}</span> }
      </span>
      @if (node.ci?.tickets.open) {
        <span class="shrink-0 rounded-full bg-red-600 px-1.5 text-[11px] font-bold text-white" [attr.aria-label]="'Open tickets: {count}' | t: { count: node.ci.tickets.open }">{{ node.ci.tickets.open }}</span>
      }
    </ng-template>

    <ng-template #detail let-node>
      <div class="flex flex-wrap items-center gap-2 text-sm" data-testid="map-detail">
        <strong class="break-words">{{ node.name }}</strong>
        <span class="text-slate-500">{{ kindLabels[node.kind] | t }}</span>
        @if (node.ci) {
          <span class="pill" [class]="statusClasses[statusOf(node)]">{{ statusLabels[statusOf(node)] | t }}</span>
          <span class="text-slate-600">{{ 'Open tickets: {count}' | t: { count: node.ci.tickets.open } }}</span>
        } @else if (isItem(node.key)) {
          <span class="text-slate-600">{{ 'This item is assigned to a person. A manager can open it.' | t }}</span>
        }
      </div>
      @if (node.ci) {
        <div class="mt-2 flex flex-wrap gap-2">
          @if (node.key !== rootKey()) {
            <a class="btn btn-small" [routerLink]="[base(), 'item', node.id]" data-testid="map-open"><mat-icon>visibility</mat-icon>{{ 'Open record' | t }}</a>
            <button type="button" class="btn btn-small" (click)="centre(node)" data-testid="map-centre"><mat-icon>center_focus_strong</mat-icon>{{ 'Centre here' | t }}</button>
          }
          @if (wide() && canOpen(node)) {
            <button type="button" class="btn btn-small" (click)="expand(node)" [disabled]="loading()" data-testid="map-expand"><mat-icon>account_tree</mat-icon>{{ 'Expand' | t }}</button>
          }
          <button type="button" class="btn btn-small" (click)="impact(node)" data-testid="map-impact"><mat-icon>warning_amber</mat-icon>{{ 'What is affected' | t }}</button>
        </div>
      }
    </ng-template>
  `,
  styles: [FIELD_STYLES],
})
export class DependencyMapComponent {
  readonly ci = input.required<Ci>();
  protected readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly router = inject(Router);
  private readonly frame = viewChild<ElementRef<HTMLElement>>('frame');

  protected readonly icons = ICONS;
  protected readonly kindLabels = KIND_LABELS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusClasses = STATUS_CLASSES;
  protected readonly isItem = isItem;
  protected readonly isTroubled = isTroubled;
  protected readonly statusOf = statusOf;
  protected readonly nodeWidth = NODE_WIDTH;
  protected readonly nodeHeight = NODE_HEIGHT;
  protected readonly maxItems = MAP_ITEMS;
  protected readonly levelChoices = Array.from({ length: MAP_LEVELS }, (_, index) => index + 1);
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly rootKey = computed(() => `ci_${this.ci().id}`);

  /** The graph grows in place; each change is shown by setting it again. */
  protected readonly graph = signal<ItemGraph | null>(null, { equal: () => false });
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly type = signal('');
  protected readonly kind = signal('');
  protected readonly people = signal(true);
  protected readonly ended = signal(false);
  protected readonly levels = signal(2);
  protected readonly zoom = signal(1);
  protected readonly wide = signal(true);
  protected readonly selected = signal<GraphNode | null>(null);
  protected readonly selectedPath = signal('');
  private readonly openPaths = signal<ReadonlySet<string>>(new Set());

  /** Only relationships that are on the map. */
  protected readonly types = computed(() => {
    const used = new Set([...(this.graph()?.links.values() ?? [])].map((link) => link.type));
    return this.inventory.relationshipTypes().filter((type) => used.has(type.id));
  });
  protected readonly kinds = computed(() => (this.graph() ? kindsOf(this.graph()!) : []));
  private readonly visible = computed(() => (this.graph() ? visibleKeys(this.graph()!, { type: this.type(), kind: this.kind(), people: this.people() }) : new Set<string>()));
  protected readonly layout = computed(() => (this.graph() ? layoutMap(this.graph()!, this.visible(), this.type()) : { width: 0, height: 0, places: new Map(), edges: [] }));
  protected readonly placed = computed(() => {
    const graph = this.graph();
    return graph ? [...this.layout().places].map(([key, place]) => ({ node: graph.nodes.get(key)!, ...place })) : [];
  });
  protected readonly rows = computed(() => (this.graph() ? treeRows(this.graph()!, this.visible(), this.openPaths(), this.inventory.relationshipTypes(), this.type()) : []));

  constructor() {
    if (typeof window !== 'undefined') {
      const query = window.matchMedia('(min-width: 768px)');
      const follow = () => this.wide.set(query.matches);
      follow();
      query.addEventListener('change', follow);
      inject(DestroyRef).onDestroy(() => query.removeEventListener('change', follow));
    }
    effect(() => {
      this.ci();
      untracked(() => void this.load());
    });
    // Fitted when a drawing appears, not each time it grows.
    effect(() => {
      if (this.frame()) untracked(() => this.fit());
    });
  }

  private async load(): Promise<void> {
    const ci = this.ci();
    this.selected.set(null);
    this.selectedPath.set('');
    this.openPaths.set(new Set([this.rootKey()]));
    await this.work(async () => {
      await this.inventory.loadRelationshipTypes();
      const graph = new ItemGraph(this.inventory.graph, ci, this.ended());
      // On a phone the rest is read as branches are opened.
      await graph.grow(this.wide() ? this.levels() : 1);
      if (ci !== this.ci()) return;
      this.graph.set(graph);
      this.fit();
    });
  }

  private async work(job: () => Promise<void>): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await job();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected setLevels(levels: number): void {
    const more = levels > this.levels();
    this.levels.set(levels);
    const graph = this.graph();
    // What was read stays; fewer steps starts again.
    if (more && graph) void this.work(async () => { await graph.grow(levels); this.graph.set(graph); this.fit(); });
    else void this.load();
  }

  protected setEnded(ended: boolean): void {
    this.ended.set(ended);
    void this.load();
  }

  protected expand(node: GraphNode): void {
    const graph = this.graph();
    if (graph) void this.work(async () => { await graph.open([node.key]); this.graph.set(graph); });
  }

  protected canOpen(node: GraphNode): boolean {
    return this.graph()?.canOpen(node.key) === true;
  }

  protected toggle(path: string, key: string): void {
    const open = new Set(this.openPaths());
    if (!open.delete(path)) open.add(path);
    this.openPaths.set(open);
    const graph = this.graph();
    if (open.has(path) && graph && !graph.opened.has(key)) void this.work(async () => { await graph.open([key]); this.graph.set(graph); });
  }

  protected select(node: GraphNode, path = ''): void {
    const same = path ? this.selectedPath() === path : this.selected()?.key === node.key;
    this.selected.set(same ? null : node);
    this.selectedPath.set(same ? '' : path);
  }

  protected centre(node: GraphNode): void {
    void this.router.navigate([this.base(), 'item', node.id], { queryParams: { tab: 'map' } });
  }

  protected impact(node: GraphNode): void {
    if (node.ci) void this.dialogs.impact(node.ci);
  }

  protected touches(link: { fromKey: string; toKey: string }): boolean {
    const key = this.selected()?.key;
    return key === link.fromKey || key === link.toKey;
  }

  protected words(link: Parameters<typeof linkLabel>[0]): string {
    return this.inventory.label(linkLabel(link, link.fromKey, this.inventory.relationshipTypes()));
  }

  protected border(node: GraphNode): string {
    if (this.selected()?.key === node.key) return 'border-brand ring-2 ring-brand/30';
    return isTroubled(node) ? 'border-red-400' : node.key === this.rootKey() ? 'border-brand' : 'border-slate-300';
  }

  /** The first steps are indented; deeper ones share the last place, so phones never scroll sideways. */
  protected indent(depth: number): number {
    return Math.min(depth, 6) * 14;
  }

  protected setZoom(zoom: number): void {
    this.zoom.set(Math.min(1.5, Math.max(0.3, zoom)));
  }

  protected fit(): void {
    const room = this.frame()?.nativeElement.clientWidth ?? 0;
    if (room && this.layout().width) this.zoom.set(Math.min(1, Math.max(0.5, (room - 4) / this.layout().width)));
  }
}
