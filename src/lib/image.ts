export const MAX_SIDE = 1600;
export const MAX_INPUT_BYTES = 15 * 1024 * 1024;
export const ALLOWED_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp'];

export type ImageProblem = 'imageRequired' | 'imageType' | 'imageSize';

export function validateImageFile(f: { type: string; size: number } | null): ImageProblem | null {
  if (!f) return 'imageRequired';
  if (!ALLOWED_TYPES.includes(f.type)) return 'imageType';
  if (f.size > MAX_INPUT_BYTES) return 'imageSize';
  return null;
}

/** Scales (width, height) down to fit inside max×max, keeping the aspect ratio. Never upscales. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Largest centred square inside a w×h picture. */
export function squareCrop(w: number, h: number): { sx: number; sy: number; size: number } {
  const size = Math.min(w, h);
  return { sx: Math.floor((w - size) / 2), sy: Math.floor((h - size) / 2), size };
}

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
  ext: string;
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

async function encode(canvas: HTMLCanvasElement): Promise<Blob> {
  let blob = await toBlob(canvas, 'image/webp', 0.82);
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', 0.85);
  if (blob && blob.size > 2.5 * 1024 * 1024) blob = (await toBlob(canvas, blob.type, 0.65)) ?? blob;
  if (!blob) throw new Error('encoding failed');
  return blob;
}

const extOf = (blob: Blob): string => (blob.type === 'image/webp' ? 'webp' : 'jpg');

/** Resizes to at most MAX_SIDE and re-encodes as WebP (JPEG where WebP is unsupported) so uploads stay small. */
export async function compressImage(file: File): Promise<CompressedImage> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await encode(canvas);
  return { blob, width, height, ext: extOf(blob) };
}

/** Centre-crops to a square and scales to at most `side` pixels: a small profile picture. */
export async function compressAvatar(file: File, side = 512): Promise<CompressedImage> {
  const bitmap = await createImageBitmap(file);
  const { sx, sy, size } = squareCrop(bitmap.width, bitmap.height);
  const out = Math.min(side, size);
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.drawImage(bitmap, sx, sy, size, size, 0, 0, out, out);
  bitmap.close();
  const blob = await encode(canvas);
  return { blob, width: out, height: out, ext: extOf(blob) };
}
