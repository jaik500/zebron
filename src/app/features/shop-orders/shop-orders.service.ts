import { Injectable, inject } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { I18nService } from '../../core/i18n/i18n.service';
import { firebaseFunctions } from '../../core/services/firebase-config';
import type { Order, Shop, ShopSettings, ShortOrder, TillProduct } from './shop-model';

type Data = Record<string, unknown>;

/** A refusal in the person's language, ending in its error ID (ZEB-PLT-ERR-001). */
export class ShopFailure extends Error {
  constructor(
    message: string,
    /** "" when Zebron could not be reached: nobody knows what arrived. */
    readonly id: string,
    readonly details: Data = {},
  ) {
    super(message);
  }
}

export interface ShopSetup {
  /** A Zebron administrator: may switch orders on or off. Without a role here they see nothing else. */
  canAllow: boolean;
  allowed: boolean;
  till: boolean;
  stores: { id: string; name: string }[];
  storeId: string;
  settings: ShopSettings | null;
}

const SLOW_MS = 40_000;

/** Every read and change of shop orders goes through the function shopAction: no browser may open their documents. */
@Injectable({ providedIn: 'root' })
export class ShopOrdersService {
  private readonly i18n = inject(I18nService);

  /** A shop's page: kept one minute by the web server, so it costs next to nothing. Null: no shop here. */
  async shop(address: string): Promise<Shop | null> {
    try {
      const answer = await fetch(`/api/shop/${encodeURIComponent(address)}`, { signal: AbortSignal.timeout(SLOW_MS) });
      if (answer.status === 404) return null;
      if (answer.ok) return (await answer.json()) as Shop;
    } catch {
      // No web server (ng serve) or no connection: the function answers, or says so.
    }
    return this.freshShop(address);
  }

  /** With today's prices: the function makes the copy again when it is over 5 minutes old. */
  freshShop(address: string): Promise<Shop | null> {
    return this.call<Shop>('page', { address }).catch((error: ShopFailure) => {
      if (error.id === 'ZORD-ACC-001') return null;
      throw error;
    });
  }

  send(order: Data): Promise<{ order: Order; again: boolean }> {
    return this.call('send', order);
  }

  mine(): Promise<{ orders: ShortOrder[]; adult: boolean }> {
    return this.call('mine');
  }

  async order(orderId: string): Promise<Order> {
    return (await this.call<{ order: Order }>('order', { orderId })).order;
  }

  async cancel(orderId: string): Promise<Order> {
    return (await this.call<{ order: Order }>('cancel', { orderId })).order;
  }

  // ---------------------------------------------------------- the shop

  setup(organizationId: string, storeId = ''): Promise<ShopSetup> {
    return this.call('setup', { organizationId, storeId });
  }

  async products(organizationId: string, storeId: string): Promise<TillProduct[]> {
    return (await this.call<{ products: TillProduct[] }>('products', { organizationId, storeId })).products;
  }

  async save(organizationId: string, storeId: string, settings: Data): Promise<ShopSettings> {
    return (await this.call<{ settings: ShopSettings }>('save', { organizationId, storeId, settings })).settings;
  }

  forShop<T = { orders: Order[] }>(op: 'orders' | 'answer' | 'block' | 'pause' | 'allow', organizationId: string, storeId: string, data: Data = {}): Promise<T> {
    return this.call<T>(op, { organizationId, storeId, ...data });
  }

  private async call<T>(op: string, data: Data = {}): Promise<T> {
    try {
      return (await httpsCallable<Data, T>(firebaseFunctions, 'shopAction', { timeout: SLOW_MS })({ op, ...data })).data;
    } catch (error) {
      throw this.failure(error);
    }
  }

  private failure(error: unknown): ShopFailure {
    const { code, details } = (error ?? {}) as { code?: string; details?: Data & { id?: string; template?: string; params?: Record<string, string | number> } };
    if (details?.id && details.template) return new ShopFailure(`${this.i18n.t(details.template, details.params)} (${details.id})`, details.id, details);
    if (code === 'functions/unauthenticated') return new ShopFailure(this.i18n.t('Sign in first.'), 'signed-out');
    if (code === 'functions/permission-denied') {
      return new ShopFailure(`${this.i18n.t('Only managers, administrators and owners of the shop can do this.')} (ZORD-ACC-002)`, 'ZORD-ACC-002');
    }
    return new ShopFailure(this.i18n.t('Zebron could not be reached. Check your connection and try again.'), '');
  }
}
