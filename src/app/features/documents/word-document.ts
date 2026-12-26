/**
 * My documents: a Word file (.docx) as HTML, not sanitized yet.
 *
 * mammoth is a CommonJS package: in the built site a dynamic import() puts
 * its functions under `default`, while other loaders put them on the module
 * itself. Accept both. Tested in tests/unit/word-document.test.ts with a
 * real bundle, because the difference only shows once the site is built.
 */
export async function wordToHtml(data: ArrayBuffer): Promise<string> {
  const loaded = (await import('mammoth')) as unknown as Mammoth & { default?: Mammoth };
  const mammoth = loaded.default ?? loaded;
  return (await mammoth.convertToHtml({ arrayBuffer: data })).value;
}

interface Mammoth {
  convertToHtml(input: { arrayBuffer: ArrayBuffer }): Promise<{ value: string }>;
}
