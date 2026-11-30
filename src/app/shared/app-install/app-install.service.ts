import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { InstallHelpDialogComponent, InstallHelpKind } from './install-help-dialog.component';

/** The browser's install prompt (Chrome, Edge, Samsung Internet; not in TypeScript's DOM types). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** What the page installs while an app is in use (see installable-apps.ts). */
export interface InstallableAppLink {
  /** /apps/{organizationId}/{key}/manifest.webmanifest */
  manifestUrl: string;
  /** Shown on iPhone / iPad home screens and in the help dialog. */
  name: string;
  /** Title bar color (the organization's accent). */
  themeColor: string;
  /** The square app icon, or null for Zebron's. */
  iconUrl: string | null;
}

/**
 * Installs an organization's own app instead of the whole Zebron platform.
 *
 *   private readonly install = inject(AppInstallService);
 *   // while the page is open:
 *   const restore = this.install.use({ manifestUrl, name, themeColor, iconUrl });
 *   // on leaving: restore();
 *   // from a button or menu item:
 *   this.install.install();
 *
 * use() points the page's <link rel="manifest">, theme color and iPhone home
 * screen title and icon at that app, so the browser offers that app, not
 * Zebron. install() opens the browser's install prompt when there is one,
 * and otherwise a short dialog with the steps for this browser (iPhone and
 * iPad have no prompt: Share → Add to Home Screen).
 */
/** Display modes of an installed app (no browser address bar or back button). */
const INSTALLED_DISPLAY_MODES = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'] as const;

@Injectable({ providedIn: 'root' })
export class AppInstallService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly dialog = inject(MatDialog);

  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private current: InstallableAppLink | null = null;

  /** The browser has an install prompt ready for the current app. */
  readonly canPrompt = signal(false);
  /** Running as an installed app (no browser address bar). */
  readonly runningInstalled = signal(false);

  constructor() {
    if (!this.browser) return;
    const view = this.document.defaultView;
    if (!view) return;
    // Installed app or browser tab, kept current: Chrome's "Open in app" or
    // installing from the tab can change it while the page is open. The
    // <html class="zb-installed"> mark shows the global back arrows (.zb-global-back).
    const modes = INSTALLED_DISPLAY_MODES.map((mode) => view.matchMedia?.(`(display-mode: ${mode})`)).filter((query): query is MediaQueryList => !!query);
    const update = () => {
      const installed =
        modes.some((query) => query.matches) ||
        (view.navigator as Navigator & { standalone?: boolean }).standalone === true;
      this.runningInstalled.set(installed);
      this.document.documentElement.classList.toggle('zb-installed', installed);
    };
    update();
    modes.forEach((query) => query.addEventListener?.('change', update));
    view.addEventListener('beforeinstallprompt', (event) => {
      // Only take over the prompt while an organization app is in use; the
      // rest of Zebron keeps the browser's own install offer.
      if (!this.current) return;
      event.preventDefault();
      this.deferredPrompt = event as BeforeInstallPromptEvent;
      this.canPrompt.set(true);
    });
    view.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.canPrompt.set(false);
    });
  }

  /** Points the page at this app; returns a function that puts Zebron's back. */
  use(app: InstallableAppLink): () => void {
    if (!this.browser) return () => undefined;
    const head = this.document.head;
    const saved = [
      this.swap(head, 'link[rel="manifest"]', 'href', app.manifestUrl, () => this.link('manifest')),
      this.swap(head, 'meta[name="theme-color"]', 'content', app.themeColor, () => this.meta('theme-color')),
      this.swap(head, 'meta[name="apple-mobile-web-app-title"]', 'content', app.name, () => this.meta('apple-mobile-web-app-title')),
      this.swap(head, 'link[rel="apple-touch-icon"]', 'href', app.iconUrl ?? '/icons/apple-touch-icon.png', () => this.link('apple-touch-icon')),
    ];
    this.current = app;
    // A prompt kept from the previous manifest would install the wrong app.
    this.deferredPrompt = null;
    this.canPrompt.set(false);

    return () => {
      if (this.current !== app) return; // Another page took over already.
      saved.forEach((restore) => restore());
      this.current = null;
      this.deferredPrompt = null;
      this.canPrompt.set(false);
    };
  }

  /** Install button or menu item: the browser's prompt, or the steps for this browser. */
  async install(): Promise<void> {
    const app = this.current;
    if (!app) return;
    if (this.deferredPrompt) {
      const prompt = this.deferredPrompt;
      this.deferredPrompt = null;
      this.canPrompt.set(false);
      await prompt.prompt();
      await prompt.userChoice.catch(() => undefined);
      return;
    }
    this.dialog.open(InstallHelpDialogComponent, {
      data: { name: app.name, kind: this.helpKind() },
      width: '28rem',
      maxWidth: 'calc(100vw - 2rem)',
      autoFocus: 'dialog',
    });
  }

  private helpKind(): InstallHelpKind {
    if (this.runningInstalled()) return 'installed';
    const agent = this.document.defaultView?.navigator.userAgent ?? '';
    const iPad = /Macintosh/.test(agent) && (this.document.defaultView?.navigator.maxTouchPoints ?? 0) > 1;
    if (/iPhone|iPad|iPod/.test(agent) || iPad) return 'ios';
    if (/Firefox\//.test(agent)) return 'firefox';
    if (/Version\/[\d.]+.*Safari\//.test(agent)) return 'safari-mac';
    return 'menu';
  }

  /** Sets an attribute on the existing tag (or a new one); returns how to put it back. */
  private swap(head: HTMLElement, selector: string, attribute: string, value: string, create: () => HTMLElement): () => void {
    let element = head.querySelector<HTMLElement>(selector);
    const added = !element;
    if (!element) {
      element = create();
      head.appendChild(element);
    }
    const previous = element.getAttribute(attribute);
    element.setAttribute(attribute, value);
    const target = element;
    return () => {
      if (added) {
        target.remove();
      } else if (previous === null) {
        target.removeAttribute(attribute);
      } else {
        target.setAttribute(attribute, previous);
      }
    };
  }

  private link(rel: string): HTMLElement {
    const element = this.document.createElement('link');
    element.rel = rel;
    return element;
  }

  private meta(name: string): HTMLElement {
    const element = this.document.createElement('meta');
    element.name = name;
    return element;
  }
}
