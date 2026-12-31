/* eslint-disable max-len */

/**
 * Links in the help assistant's sources.
 *
 * Articles and posts are reduced to plain text before they are searched,
 * sent to the model and shown in the chat. These helpers do that without
 * losing the addresses: a link stays as [name](address), a plain address
 * stays as written, and a text is never cut in the middle of an address
 * (half an address is a wrong address).
 *
 * Only http, https, mailto and tel addresses and Zebron's own paths are
 * kept. The chat window checks them again (text-format.ts on the website)
 * and only links an address in an answer when a source contains it.
 */

/** An address, with one level of brackets allowed inside (Wikipedia pages). */
const ADDRESS = String.raw`(?:https?:\/\/|mailto:|tel:|\/(?![\/\\]))[^\s()<>"\\]*(?:\([^\s()<>"\\]*\)[^\s()<>"\\]*)*`;
const SAFE_ADDRESS = new RegExp(`^${ADDRESS}$`, "i");
const NAMED_LINK = String.raw`\[[^\[\]\n]{1,200}\]\(${ADDRESS}\)`;
const NAMED_LINK_FIRST = new RegExp(`^${NAMED_LINK}`, "i");

/** What the clean-up must not touch: named links, web addresses, email addresses and paths. */
const KEEP = new RegExp(
  `(${NAMED_LINK}` +
    String.raw`|https?:\/\/[^\s<>"|` + "`" + String.raw`]+` +
    String.raw`|(?<![\w.%+-])[\w.%+-]{1,64}@[\w-]+(?:\.[\w-]+)+` +
    String.raw`|(?<![\w/])\/[a-z][\w-]*(?:\/[\w-]+)*)`,
  "gi",
);

const YOUTUBE = /^https:\/\/(?:(?:www\.|m\.)?youtube\.com|youtu\.be)\//i;

/**
 * The address of a button (Website, Apply) as the chat can open it: a web
 * address, or an email address or phone number for jobs that take
 * applications that way. Any other kind of address is left out.
 */
export function buttonAddress(value: string): string | null {
  const url = value.trim().replace(/^https?:\/\/(?=(?:mailto|tel):)/i, "");
  if (!url) return null;
  if (/^(?:https?:\/\/|mailto:|tel:)/i.test(url)) return url;
  if (/^[\w.%+-]{1,64}@[\w-]+(?:\.[\w-]+)+$/.test(url)) return `mailto:${url}`;
  // "example.org:8080" has a port; "javascript:" and the like are not web addresses.
  return /^[a-z][a-z\d+.-]*:(?!\d)/i.test(url) ? null : `https://${url}`;
}

/** "Apply: address", or "Apply by email: name@example.org" without the prepared subject. */
export function applyLine(address: string | null): string {
  if (!address) return "";
  const contact = /^(mailto|tel):([^?]*)/i.exec(address);
  if (!contact) return `Apply: ${address}.`;
  return `Apply by ${contact[1].toLowerCase() === "tel" ? "phone" : "email"}: ${contact[2]}.`;
}

/** [name](address), or only the name when the address is not one the chat may open. */
export function namedLink(label: string, address: string): string {
  const name = label.replace(/<[^<>]*>/g, " ").replace(/[[\]*`]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  const target = address.trim();
  if (!SAFE_ADDRESS.test(target)) return name;
  return name ? `[${name}](${target})` : target;
}

/**
 * Article text without its formatting marks and pictures, but with its links.
 * The patterns have limits so that a long broken text cannot keep them busy.
 */
export function plainTextWithLinks(text: string): string {
  const linked = text
    // A video is shown as a link to it; other pictures are left out.
    .replace(/!\[([^\]]{0,500})\]\(([^\s)]{0,2000})[^)]{0,500}\)/g, (_match, label: string, address: string) => YOUTUBE.test(address) ? ` ${namedLink(label || "Video", address)} ` : " ")
    .replace(/<a\s([^<>]{0,2000})>([^<]{0,500}(?:<(?!\/a)[^<]{0,500}){0,10})<\/a\s*>/gi, (_match, attributes: string, label: string) =>
      namedLink(label, (/\bhref\s*=\s*["']([^"']*)["']/i.exec(attributes)?.[1] ?? "").replace(/&amp;/g, "&")))
    .replace(/<((?:https?:\/\/|mailto:)[^\s<>]+)>/gi, "$1")
    .replace(/<[^<>]+>/g, " ")
    .replace(/\[([^[\]\n]{1,500})\]\(\s*([^\s()]*(?:\([^\s()]*\)[^\s()]*)*)(?:\s+"[^"]*")?\s*\)/g, (_match, label: string, address: string) => namedLink(label, address));

  return linked
    .split(KEEP)
    // Every second piece is a link or an address.
    .map((piece, index) => index % 2 ? piece.replace(/[*_~]+$/, "") : piece.replace(/[#*_`>|~]+/g, " "))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/** The first `max` characters, never ending inside a link, an address or a number. */
export function cutText(text: string, max: number): string {
  if (text.length <= max) return text;
  let cut = text.slice(0, max);

  const open = cut.lastIndexOf("[");
  const link = open === -1 ? null : NAMED_LINK_FIRST.exec(text.slice(open, open + 2500));
  if (link && open + link[0].length > max) {
    cut = cut.slice(0, open);
  } else if (/\S/.test(text[max])) {
    const last = cut.slice(Math.max(cut.lastIndexOf(" "), cut.lastIndexOf("\n")) + 1);
    // "/", "." and "@" for addresses; digits for phone numbers.
    if (/[/.@\d]/.test(last)) cut = cut.slice(0, cut.length - last.length);
  }
  return cut.trimEnd();
}

/** The text without its addresses, for the search: "https" and "www" are not words to match. */
export function withoutAddresses(text: string): string {
  return text.replace(/\]\([^\s()]*(?:\([^\s()]*\)[^\s()]*)*\)/g, "] ").replace(/https?:\/\/\S+/gi, " ");
}
