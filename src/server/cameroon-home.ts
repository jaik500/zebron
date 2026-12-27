import { readFile } from 'node:fs/promises';
import type { NextFunction, Request, Response } from 'express';

/**
 * The home page (/) for a visitor in Cameroon: the empty shell the browser
 * fills in (index.csr.html). The browser then sends them to /cm, or keeps the
 * global page if they chose it (cameroonFrontDoorGuard), so they never see the
 * global page first. Everyone else goes on to the page rendered by the server.
 * If the shell can't be read they get that page too: a glimpse of the global
 * page is better than an error.
 */
export function cameroonHome(
  shellPath: string,
  countryOf: (req: Request) => string | null,
  withCountry: (html: string, country: 'CM') => string,
): (req: Request, res: Response, next: NextFunction) => Promise<void> {
  let shell: string | null = null;
  return async (req, res, next) => {
    if (countryOf(req) !== 'CM') return next();
    try {
      shell ??= await readFile(shellPath, 'utf8');
    } catch (error) {
      console.error('Home page shell not read:', error instanceof Error ? error.message : String(error));
      return next();
    }
    res.setHeader('Cache-Control', 'private, no-cache');
    res.type('html').send(withCountry(shell, 'CM'));
  };
}
