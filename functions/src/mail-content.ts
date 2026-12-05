import { HttpsError } from "firebase-functions/v2/https";
import sanitizeHtml from "sanitize-html";

/**
 * Formatted text and attachments for emails written in Zebron's mail
 * composer (MailComposerComponent, src/app/features/admin/pages/contact/
 * shared/mail-popups.ts).
 *
 * Used by sendContactReply, sendNewContactMessage (index.ts) and
 * sendOrganizationMailboxEmail (organization-mailbox.ts).
 */

/** Total size of the attached files, before base64 (the callable request limit is 10 MB). */
export const MAX_ATTACHMENT_BYTES = 7 * 1024 * 1024;
export const MAX_ATTACHMENTS = 5;
export const MAX_HTML_LENGTH = 100_000;

/** Files mail services refuse or that run on the recipient's computer. */
const BLOCKED_EXTENSIONS = /\.(exe|bat|cmd|com|cpl|dll|js|jse|msi|msp|scr|vbs|vbe|wsf|wsh|ps1|jar|apk|app|lnk|reg|hta)$/i;

/**
 * The composer's HTML, limited to simple formatting: paragraphs, line
 * breaks, bold, italic, underline, strike, lists, quotes, headings, links
 * (http, https, mailto) and text colour. Everything else is removed.
 * Returns "" when nothing is left.
 */
export function cleanEmailHtml(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  if (value.length > MAX_HTML_LENGTH) {
    throw new HttpsError("invalid-argument", "The formatted message is too long.");
  }
  const html = sanitizeHtml(value, {
    allowedTags: ["p", "div", "br", "b", "strong", "i", "em", "u", "s", "strike",
      "ul", "ol", "li", "blockquote", "h1", "h2", "h3", "a", "span", "font"],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      span: ["style"],
      font: ["color"],
      div: ["style"],
      p: ["style"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedStyles: {
      "*": {
        "color": [/^#[0-9a-f]{3,8}$/i, /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/i],
        "text-align": [/^(left|right|center)$/],
      },
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }),
    },
  }).trim();
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).trim() ? html : "";
}

/** The HTML email Zebron sends: the message in a simple, readable wrapper. */
export function emailDocument(html: string): string {
  return `<!doctype html><html><body style="margin:0;padding:0">` +
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1e293b">${html}</div>` +
    "</body></html>";
}

export interface OutgoingAttachment {
  filename: string;
  /** Base64. */
  content: string;
}

/** Checks the composer's files ({ filename, content (base64) }[]) for sending through Resend. */
export function cleanAttachments(value: unknown): OutgoingAttachment[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new HttpsError("invalid-argument", "Invalid attachments.");
  }
  if (value.length > MAX_ATTACHMENTS) {
    throw new HttpsError("invalid-argument", `You can attach at most ${MAX_ATTACHMENTS} files.`);
  }

  let total = 0;
  return value.map((item) => {
    const file = (item ?? {}) as Record<string, unknown>;
    const filename = (typeof file.filename === "string" ? file.filename : "")
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
      .trim()
      .slice(0, 150);
    const content = typeof file.content === "string" ? file.content : "";

    if (!filename || !content || !/^[A-Za-z0-9+/]+={0,2}$/.test(content)) {
      throw new HttpsError("invalid-argument", "An attachment could not be read. Remove it and attach it again.");
    }
    if (BLOCKED_EXTENSIONS.test(filename)) {
      throw new HttpsError("invalid-argument", `"${filename}" can't be sent: this type of file is blocked by email services.`);
    }

    total += Math.floor((content.length * 3) / 4);
    if (total > MAX_ATTACHMENT_BYTES) {
      throw new HttpsError("invalid-argument", "Attachments can be at most 7 MB in total.");
    }
    return { filename, content };
  });
}
