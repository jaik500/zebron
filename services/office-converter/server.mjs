import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

import { ConversionError, KINDS, MAX_INPUT_BYTES, convert } from './converter.mjs';

async function readBody(request) {
  const parts = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size > MAX_INPUT_BYTES) throw new ConversionError('presentation-too-large');
    parts.push(part);
  }
  if (!size) throw new ConversionError('unreadable');
  return Buffer.concat(parts);
}

/** POST /convert?kind=pptx with the file as the body; the answer is the PDF, or 422 { reason }. */
export function createApp(convertFile = convert) {
  return createServer(async (request, response) => {
    const answer = (status, body) => {
      response.writeHead(status, { 'content-type': 'application/json', connection: 'close' });
      response.end(JSON.stringify(body));
    };
    const url = new URL(request.url ?? '/', 'http://converter');
    if (request.method !== 'POST' || url.pathname !== '/convert') return answer(404, { reason: 'not-found' });
    const kind = url.searchParams.get('kind') ?? '';
    if (!KINDS.includes(kind)) return answer(422, { reason: 'format' });
    const started = Date.now();
    const log = (severity, message, more) =>
      console.log(JSON.stringify({ severity, message, kind, ms: Date.now() - started, ...more }));
    try {
      const pdf = await convertFile(await readBody(request), kind);
      log('INFO', 'Converted', { pdfBytes: pdf.byteLength });
      response.writeHead(200, { 'content-type': 'application/pdf' });
      // In pieces: an answer sent in one piece may be at most 32 MB on Cloud Run.
      const piece = 1024 * 1024;
      for (let at = 0; at < pdf.byteLength; at += piece) response.write(pdf.subarray(at, at + piece));
      response.end();
    } catch (error) {
      const known = error instanceof ConversionError;
      const reason = known ? error.reason : 'failed';
      log(known ? 'WARNING' : 'ERROR', 'Not converted', known ? { reason } : { reason, detail: String(error) });
      answer(known ? 422 : 500, { reason });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(Number(process.env.PORT ?? 8080));
}
