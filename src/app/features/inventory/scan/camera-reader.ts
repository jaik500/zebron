/**
 * Reads QR codes and barcodes from the camera (ZEB-INV-ARC-001, 8.5): the
 * browser's own BarcodeDetector where it exists (Chrome on Android), else
 * zxing-wasm (MIT), loaded only then and from Zebron itself.
 */

const NATIVE_FORMATS = ['qr_code', 'code_128', 'ean_13', 'ean_8', 'upc_a', 'upc_e'];

interface Detector {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
interface DetectorClass {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats(): Promise<string[]>;
}

type Read = (video: HTMLVideoElement) => Promise<string>;

async function nativeReader(): Promise<Read | null> {
  const Native = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  if (!Native) return null;
  try {
    const formats = await Native.getSupportedFormats();
    // Without both kinds of tag codes the library is better.
    if (!formats.includes('qr_code') || !formats.includes('code_128')) return null;
    const detector = new Native({ formats: NATIVE_FORMATS.filter((format) => formats.includes(format)) });
    return async (video) => (await detector.detect(video))[0]?.rawValue ?? '';
  } catch {
    return null;
  }
}

async function libraryReader(): Promise<Read> {
  const { prepareZXingModule, readBarcodes } = await import('zxing-wasm/reader');
  prepareZXingModule({ overrides: { locateFile: (file: string, prefix: string) => (file.endsWith('.wasm') ? '/scanner/zxing_reader.wasm' : prefix + file) } });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  return async (video) => {
    if (!context || !video.videoWidth) return '';
    const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const found = await readBarcodes(context.getImageData(0, 0, canvas.width, canvas.height), {
      formats: ['QRCode', 'Code128', 'EAN-13', 'EAN-8', 'UPC-A', 'UPC-E'],
      maxNumberOfSymbols: 1,
      tryHarder: true,
    });
    return found.find((item) => item.isValid)?.text ?? '';
  };
}

export const createReader = async (): Promise<Read> => (await nativeReader()) ?? libraryReader();
