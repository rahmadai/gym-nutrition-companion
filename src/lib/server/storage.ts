import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const acceptedBodyScanTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const maxBodyScanBytes = 10 * 1024 * 1024;

export class UploadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UploadValidationError';
  }
}

function storageRoot() {
  return process.env.UPLOAD_DIR?.trim() || path.join(process.cwd(), '.data', 'uploads');
}

function hasImageSignature(bytes: Uint8Array, mimeType: string) {
  if (mimeType === 'image/jpeg')
    return (
      bytes.length >= 4 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff &&
      bytes.at(-2) === 0xff &&
      bytes.at(-1) === 0xd9
    );
  if (mimeType === 'image/png') {
    return (
      bytes.length >= 24 &&
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
        (value, index) => bytes[index] === value,
      ) &&
      String.fromCharCode(...bytes.slice(12, 16)) === 'IHDR'
    );
  }
  return (
    bytes.length >= 20 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP' &&
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true) + 8 <=
      bytes.byteLength
  );
}

export function validateBodyScanBytes(bytes: Uint8Array, mimeType: string) {
  if (!acceptedBodyScanTypes.includes(mimeType as (typeof acceptedBodyScanTypes)[number])) {
    throw new UploadValidationError('Please choose a JPEG, PNG, or WebP image.');
  }
  if (bytes.byteLength === 0) throw new UploadValidationError('The selected image is empty.');
  if (bytes.byteLength > maxBodyScanBytes) {
    throw new UploadValidationError('That image is too large. Please choose one under 10 MB.');
  }
  if (!hasImageSignature(bytes, mimeType)) {
    throw new UploadValidationError('This file does not appear to be a valid image.');
  }
}

export async function storeBodyScan(bytes: Uint8Array, mimeType: string) {
  validateBodyScanBytes(bytes, mimeType);
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/png' ? 'png' : 'webp';
  const storageKey = `${randomUUID()}.${extension}`;
  await mkdir(storageRoot(), { recursive: true, mode: 0o700 });
  await writeFile(path.join(/* turbopackIgnore: true */ storageRoot(), storageKey), bytes, {
    mode: 0o600,
  });
  return storageKey;
}

export async function readBodyScan(storageKey: string) {
  if (storageKey.includes('/') || storageKey.includes('\\') || storageKey.includes('..')) {
    throw new Error('Invalid storage key');
  }
  return readFile(path.join(/* turbopackIgnore: true */ storageRoot(), storageKey));
}

export const acceptedMealPhotoTypes = acceptedBodyScanTypes;
export const maxMealPhotoBytes = maxBodyScanBytes;
export const validateMealPhotoBytes = validateBodyScanBytes;
export const storeMealPhoto = storeBodyScan;
export const readMealPhoto = readBodyScan;
