/* eslint-disable max-len */
/**
 * Notifications of shop orders (ZEB-PLT-ARC-012): the bell and the phone.
 * No name, number or landmark is in them: the list under the bell keeps them
 * longer than the order keeps the customer's details.
 */
import {getFirestore} from "firebase-admin/firestore";
import {organizationLanguage} from "../inventory/inventory-notify";
import {sendPush} from "../push-notifications";
import type {ShopOrder} from "./shop-store";

const MANAGERS = ["org_manager", "org_admin", "org_owner"];

const money = (amount: number, language: "fr" | "en"): string =>
  `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, language === "fr" ? "\u00a0" : ",")} FCFA`;

/** Words of the reasons a shop can choose, for the customer. */
const REASON: Record<string, [string, string]> = {
  missing: ["Un produit manque", "A product is missing"],
  busy: ["La boutique a trop de commandes", "The shop has too many orders"],
  far: ["C’est trop loin", "It is too far"],
  no_answer_phone: ["La boutique n’a pas pu vous joindre", "The shop could not reach you"],
  not_accepted: ["La commande n’a pas été acceptée à la porte", "The order was not accepted at the door"],
};

/** What the customer reads at each step; null: nothing new to say. */
export function customerNotice(order: ShopOrder): {title: string; body: string} | null {
  const say = (fr: string, en: string) => (order.language === "fr" ? fr : en);
  const no = order.no;
  const why = order.words || (REASON[order.reason] ? say(...REASON[order.reason]) : "");
  const last = order.history[order.history.length - 1];
  switch (order.status) {
  case "accepted": return {title: say(`Commande ${no} acceptée`, `Order ${no} accepted`), body: say(`${order.shop.name} prépare votre commande.`, `${order.shop.name} is preparing your order.`)};
  case "refused": return {title: say(`Commande ${no} refusée`, `Order ${no} refused`), body: `${order.shop.name}${why ? `: ${why}` : ""}`};
  case "ready": return {title: say(`Commande ${no} prête`, `Order ${no} ready`), body: order.way === "pickup" ?
    say(`Vous pouvez venir la chercher chez ${order.shop.name}.`, `You can pick it up at ${order.shop.name}.`) : say("Elle part bientôt.", "It leaves soon.")};
  case "on_the_way": return {title: say(`Commande ${no} en route`, `Order ${no} on the way`), body: say("Préparez votre code à 4 chiffres et le paiement.", "Have your 4-digit code and the payment ready.")};
  case "delivered": case "picked_up": return {title: say(`Commande ${no} terminée`, `Order ${no} finished`), body: say(`Merci ! ${order.shop.name}`, `Thank you! ${order.shop.name}`)};
  case "cancelled":
    if (last?.who === "customer") return null;
    return {title: say(`Commande ${no} annulée`, `Order ${no} cancelled`), body: order.reason === "no_answer" ?
      say(`${order.shop.name} n’a pas répondu. Vous ne devez rien.`, `${order.shop.name} did not answer. You owe nothing.`) : `${order.shop.name}${why ? `: ${why}` : ""}`};
  default: return null;
  }
}

export async function tellCustomer(id: string, order: ShopOrder): Promise<void> {
  const notice = customerNotice(order);
  if (!notice || !order.customerUid) return;
  await sendPush([order.customerUid], {category: "orders", ...notice, url: `/orders/${id}`, tag: `order-${id}`});
}

async function managersOf(organizationId: string): Promise<string[]> {
  const found = await getFirestore().collection("organizationMemberships")
    .where("organizationId", "==", organizationId).where("role", "in", MANAGERS).get();
  return found.docs.filter((member) => member.get("active") === true).map((member) => String(member.get("userId")));
}

/** A new order, or one that was cancelled by the customer or by itself. */
export async function tellShop(id: string, order: ShopOrder): Promise<void> {
  const [managers, language] = await Promise.all([managersOf(order.organizationId), organizationLanguage(order.organizationId)]);
  const say = (fr: string, en: string) => (language === "fr" ? fr : en);
  const what = `${order.way === "pickup" ? say("Retrait", "Pickup") : `${say("Livraison", "Delivery")}, ${order.area}`} · ${money(order.total, language)}`;
  const notice = order.status === "sent" ? {title: say(`Nouvelle commande ${order.no}`, `New order ${order.no}`), body: `${what}. ${say("Répondez dans les 15 minutes.", "Answer within 15 minutes.")}`} :
    order.reason === "no_answer" ? {title: say(`Commande ${order.no} annulée`, `Order ${order.no} cancelled`), body: say("Personne n’a répondu en 15 minutes d’ouverture.", "Nobody answered within 15 minutes of opening hours.")} :
      {title: say(`Commande ${order.no} annulée par le client`, `Order ${order.no} cancelled by the customer`), body: what};
  await sendPush(managers, {category: "orders", ...notice, url: `/partner/org/${order.organizationId}/shop-orders?store=${order.storeId}`, tag: `shop-order-${id}`});
}
