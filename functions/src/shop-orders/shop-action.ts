/* eslint-disable max-len */
/**
 * shopAction (ZEB-PLT-ARC-012): every read and change of shop orders, because
 * no browser may touch their documents. Staging only (shopOrdersOpen).
 *
 *   page                                   everybody
 *   send, order, mine, cancel              the signed-in customer, their own orders
 *   setup, products, save, pause           managers and above of the shop
 *   orders, answer, block                  managers and above of the shop
 *   allow                                  Zebron administrators
 */
import "../firebase-admin";

import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {Data, ShopError} from "./shop-core";
import {answer, block, cancelMine, listForShop, listMine, readOne, runTimers, send} from "./shop-orders";
import {allow, listProducts, pause, saveSettings, setup, showPage} from "./shop-setup";
import {notHere, shopOrdersOpen} from "./shop-store";

type Action = (request: CallableRequest<unknown>, data: Data) => Promise<Data>;

const ACTIONS: Record<string, Action> = {
  page: (_request, data) => showPage(data),
  send, order: readOne, mine: listMine, cancel: cancelMine,
  setup, products: listProducts, save: saveSettings, pause, allow,
  orders: listForShop, answer, block,
};

/** ShopError → what the browser can translate: the id, the sentence and its values. */
function asHttpsError(error: unknown): unknown {
  if (!(error instanceof ShopError)) return error;
  const {id, template, params, details} = error;
  return new HttpsError(id.startsWith("ZORD-ACC") ? "permission-denied" : "failed-precondition", `${error.message} (${id})`, {...details, id, template, params});
}

export async function runShopAction(request: CallableRequest<unknown>): Promise<Data> {
  const data = (request.data ?? {}) as Data;
  const action = Object.prototype.hasOwnProperty.call(ACTIONS, String(data.op)) ? ACTIONS[String(data.op)] : null;
  if (!action) throw new HttpsError("invalid-argument", "Unknown action.");
  try {
    if (!shopOrdersOpen()) throw notHere();
    return await action(request, data);
  } catch (error) {
    throw asHttpsError(error);
  }
}

export const shopAction = onCall({region: "us-central1", memory: "256MiB", timeoutSeconds: 60}, runShopAction);

/** Orders without an answer, unfinished ones, and details to remove. One read when nothing is due. */
export const shopOrdersTick = onSchedule({region: "us-central1", schedule: "every 5 minutes", memory: "256MiB", timeoutSeconds: 240}, async () => {
  if (shopOrdersOpen()) await runTimers();
});
