import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Largest file accepted. Cloud Run takes requests of at most 32 MB. */
export const MAX_INPUT_BYTES = 30 * 1024 * 1024;
/** Largest PDF returned: the limit of a file in My documents. */
export const MAX_OUTPUT_BYTES = 50 * 1024 * 1024;
export const KINDS = ['ppt', 'pptx'];
const TIMEOUT_MS = 110_000;

export class ConversionError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

const item = (name, value) =>
  `<item oor:path="/org.openoffice.Office.Common/Security/Scripting"><prop oor:name="${name}" oor:op="fuse"><value>${value}</value></prop></item>`;

/** LibreOffice settings: no macros, and nothing fetched from links inside the presentation. */
const SETTINGS = `<?xml version="1.0" encoding="UTF-8"?>
<oor:items xmlns:oor="http://openoffice.org/2001/registry" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
${item('MacroSecurityLevel', 3)}
${item('DisableMacrosExecution', true)}
${item('BlockUntrustedRefererLinks', true)}
${item('DisableActiveContent', true)}
</oor:items>
`;

/** Runs a program and stops it, with everything it started, when it takes too long. */
export function run(command, args, timeoutMs = TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const group = process.platform !== 'win32';
    const child = spawn(command, args, { stdio: 'ignore', detached: group });
    const timer = setTimeout(() => {
      try {
        if (group) process.kill(-child.pid, 'SIGKILL');
        else child.kill('SIGKILL');
      } catch {
        // Already gone.
      }
      reject(new ConversionError('timeout'));
    }, timeoutMs);
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new ConversionError('unreadable'));
    });
  });
}

/** One presentation to PDF, in a folder of its own that is always removed. */
export async function convert(bytes, kind, runProgram = run) {
  if (!KINDS.includes(kind)) throw new ConversionError('format');
  const folder = await mkdtemp(join(tmpdir(), 'convert-'));
  try {
    const profile = join(folder, 'profile');
    await mkdir(join(profile, 'user'), { recursive: true });
    await writeFile(join(profile, 'user', 'registrymodifications.xcu'), SETTINGS);
    const input = join(folder, `slides.${kind}`);
    await writeFile(input, bytes);
    await runProgram('soffice', [
      `-env:UserInstallation=${pathToFileURL(profile).href}`,
      '--headless',
      '--norestore',
      '--nolockcheck',
      '--nodefault',
      '--convert-to',
      'pdf:impress_pdf_Export',
      '--outdir',
      folder,
      input,
    ]);
    // LibreOffice also ends with 0 when it could not open the file: then there is no PDF.
    const pdf = await readFile(join(folder, 'slides.pdf')).catch(() => null);
    if (!pdf || pdf.subarray(0, 5).toString('latin1') !== '%PDF-') throw new ConversionError('unreadable');
    if (pdf.byteLength > MAX_OUTPUT_BYTES) throw new ConversionError('pdf-too-large');
    return pdf;
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
