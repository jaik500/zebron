/**
 * WhatsApp links (wa.me): free, no API. Opening one starts WhatsApp (app or
 * web) with the message written; the person picks a contact or group, or
 * the number given, and presses Send there.
 */

/** A message to share: WhatsApp asks whom to send it to (a contact or a group). */
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** A message to one number (digits with country code). */
export function whatsappToUrl(digits: string, text: string): string {
  return `https://wa.me/${digits.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

/** The link that opens an organization invitation (the same one the invitation email holds). */
export function invitationAcceptUrl(invitationId: string): string {
  const origin = typeof location === 'undefined' ? 'https://zebron.org' : location.origin;
  return `${origin}/organization/invitations/accept?invitationId=${encodeURIComponent(invitationId)}`;
}
