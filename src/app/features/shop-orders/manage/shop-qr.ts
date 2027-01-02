import qrcode from 'qrcode-generator';

const QUIET = 4;
const SQUARE = 16;
const TEXT = 90;

/** A PNG to print: the QR code of the shop's page with the shop's name under it, always dark on white. */
export function qrPicture(link: string, name: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(link, 'Byte');
  qr.make();
  const count = qr.getModuleCount();
  const size = (count + 2 * QUIET) * SQUARE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size + TEXT;
  const draw = canvas.getContext('2d');
  if (!draw) return '';
  draw.fillStyle = 'white';
  draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.fillStyle = 'black';
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) if (qr.isDark(row, column)) draw.fillRect((column + QUIET) * SQUARE, (row + QUIET) * SQUARE, SQUARE, SQUARE);
  }
  draw.textAlign = 'center';
  draw.font = '600 36px sans-serif';
  draw.fillText(name, size / 2, size + 8, size - 2 * SQUARE);
  draw.font = '24px sans-serif';
  draw.fillText(link.replace(/^https?:\/\//, ''), size / 2, size + 50, size - 2 * SQUARE);
  return canvas.toDataURL('image/png');
}
