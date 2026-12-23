import type { NextFunction, Request, Response } from 'express';

/**
 * Addresses that cannot be decoded (for example /%C0, sent by robots) get a
 * plain 400. Angular would otherwise throw "URI malformed" and answer 500.
 */
export function refuseBadAddress(req: Pick<Request, 'path'>, res: Pick<Response, 'status'>, next: NextFunction): void {
  try {
    decodeURIComponent(req.path);
  } catch {
    res.status(400).type('text/plain').send('This address is not valid.');
    return;
  }
  next();
}
