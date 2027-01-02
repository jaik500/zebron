/* eslint-disable max-len */
/** The emails about a subscription, in the organization's language (ZEB-PLT-ARC-010). */
import {PriceCurrency} from "./pricing-core";
import {lastDayOn, money} from "./subscriptions-core";

export type SubscriptionEmailKind = "invoice" | "reminder" | "due" | "paused" | "receipt" | "payment-cancelled";

export interface SubscriptionEmail {
  kind: SubscriptionEmailKind;
  language: "en" | "fr";
  organizationName: string;
  /** The package, in both languages. */
  packageName: { en: string; fr: string };
  currency: PriceCurrency;
  total: number;
  invoiceNumber: string;
  dueOn: string;
  receiptNumber?: string;
  paidUntil?: string | null;
  reason?: string;
  /** How to pay, as Zebron's administrators wrote it. */
  howToPay: { en: string; fr: string };
  link: string;
}

export function longDay(day: string, language: "en" | "fr"): string {
  return new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-US", {timeZone: "UTC", dateStyle: "long"}).format(new Date(`${day}T00:00:00Z`));
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function buildSubscriptionEmail(email: SubscriptionEmail): { subject: string; text: string; html: string } {
  const fr = email.language === "fr";
  const day = (value: string): string => longDay(value, email.language);
  const amount = money(email.total, email.currency, email.language);
  const name = email.packageName[email.language];
  const invoice = email.invoiceNumber;
  const extra = day(lastDayOn(email.dueOn));
  const ask = email.howToPay[email.language];
  const pay = ask ? [fr ? `Comment payer :\n${ask}` : `How to pay:\n${ask}`] : [];
  const mention = fr ? `Indiquez le numéro ${invoice} avec votre paiement.` : `Give the number ${invoice} with your payment.`;
  const keep = fr ? `Sans paiement, les applications payantes restent actives jusqu'au ${extra}, puis elles sont mises en pause. Vos données ne sont jamais supprimées pour un retard de paiement.` :
    `Without payment, the paid applications stay on until ${extra}, then they are paused. Your data is never deleted because of a late payment.`;

  const message: Record<SubscriptionEmailKind, { subject: string; lines: string[] }> = {
    "invoice": {
      subject: fr ? `Facture ${invoice} : ${amount}` : `Invoice ${invoice}: ${amount}`,
      lines: fr ?
        [`Voici la facture ${invoice} de ${email.organizationName} pour ${name} : ${amount}, à payer au plus tard le ${day(email.dueOn)}.`, mention, ...pay, keep] :
        [`Here is invoice ${invoice} for ${email.organizationName}, ${name}: ${amount}, to pay by ${day(email.dueOn)}.`, mention, ...pay, keep],
    },
    "reminder": {
      subject: fr ? `Rappel : facture ${invoice} à payer le ${day(email.dueOn)}` : `Reminder: invoice ${invoice} is due on ${day(email.dueOn)}`,
      lines: fr ?
        [`La facture ${invoice} de ${email.organizationName} (${name}, ${amount}) est à payer au plus tard le ${day(email.dueOn)}.`, mention, ...pay, keep] :
        [`Invoice ${invoice} for ${email.organizationName} (${name}, ${amount}) is to be paid by ${day(email.dueOn)}.`, mention, ...pay, keep],
    },
    "due": {
      subject: fr ? `Facture ${invoice} : dernier jour de paiement le ${day(email.dueOn)}` : `Invoice ${invoice}: payment day is ${day(email.dueOn)}`,
      lines: fr ?
        [`Nous n'avons pas encore enregistré le paiement de la facture ${invoice} de ${email.organizationName} (${name}, ${amount}), à payer le ${day(email.dueOn)}.`, "Si vous venez de payer, vous n'avez rien à faire : vous recevrez votre reçu dès que Zebron l'aura enregistré.", mention, ...pay, keep] :
        [`We have not recorded a payment yet for invoice ${invoice} for ${email.organizationName} (${name}, ${amount}), to be paid on ${day(email.dueOn)}.`, "If you have just paid, there is nothing to do: your receipt comes as soon as Zebron has recorded it.", mention, ...pay, keep],
    },
    "paused": {
      subject: fr ? `Applications en pause : facture ${invoice} non payée` : `Applications paused: invoice ${invoice} is not paid`,
      lines: fr ?
        [`La facture ${invoice} de ${email.organizationName} (${name}, ${amount}) n'a pas été payée. Les applications de cette formule sont en pause.`, "Toutes vos données sont conservées. Les applications reviennent dès que Zebron enregistre votre paiement, et votre nouvelle période commence ce jour-là.", mention, ...pay] :
        [`Invoice ${invoice} for ${email.organizationName} (${name}, ${amount}) was not paid. The applications of this package are paused.`, "All your data is kept. The applications come back as soon as Zebron records your payment, and your new period starts on the day you pay.", mention, ...pay],
    },
    "receipt": {
      subject: fr ? `Reçu ${email.receiptNumber} : merci pour votre paiement` : `Receipt ${email.receiptNumber}: thank you for your payment`,
      lines: fr ?
        [`Zebron a bien reçu ${amount} pour la facture ${invoice} de ${email.organizationName} (${name}).`, `Votre abonnement est payé jusqu'au ${day(email.paidUntil ?? email.dueOn)}.`, `Reçu numéro ${email.receiptNumber}. Vous pouvez le télécharger dans Contrat et facturation.`] :
        [`Zebron has received ${amount} for invoice ${invoice} for ${email.organizationName} (${name}).`, `Your subscription is paid until ${day(email.paidUntil ?? email.dueOn)}.`, `Receipt number ${email.receiptNumber}. You can download it in Contract & Billing.`],
    },
    "payment-cancelled": {
      subject: fr ? `Reçu ${email.receiptNumber} annulé` : `Receipt ${email.receiptNumber} is cancelled`,
      lines: fr ?
        [`Zebron a annulé le reçu ${email.receiptNumber} de ${email.organizationName}.`, `Raison : ${email.reason ?? ""}`, `La facture ${invoice} (${name}, ${amount}) est de nouveau à payer, au plus tard le ${day(email.dueOn)}.`, mention, ...pay, keep] :
        [`Zebron has cancelled receipt ${email.receiptNumber} for ${email.organizationName}.`, `Reason: ${email.reason ?? ""}`, `Invoice ${invoice} (${name}, ${amount}) is to be paid again, by ${day(email.dueOn)}.`, mention, ...pay, keep],
    },
  };

  const {subject, lines} = message[email.kind];
  const open = fr ? "Ouvrir Contrat et facturation" : "Open Contract & Billing";
  const hello = fr ? "Bonjour," : "Hello,";
  return {
    subject: `[${email.organizationName}] ${subject}`,
    text: [hello, ...lines, `${open}${fr ? " :" : ":"}\n${email.link}`, "Zebron"].join("\n\n"),
    html: [hello, ...lines].map((line) => `<p>${escapeHtml(line).replace(/\n/g, "<br>")}</p>`).join("") +
      `<p><a href="${escapeHtml(email.link)}">${escapeHtml(open)}</a></p><p>Zebron</p>`,
  };
}
