import { describe, expect, it } from 'vitest';

import { UploadValidationError, validateBodyScanBytes } from './storage';

describe('validateBodyScanBytes', () => {
  it('accepts a structurally recognizable PNG and rejects spoofed or oversized files', () => {
    const png = new Uint8Array(24);
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    png.set([0x49, 0x48, 0x44, 0x52], 12);
    expect(() => validateBodyScanBytes(png, 'image/png')).not.toThrow();
    expect(() =>
      validateBodyScanBytes(new TextEncoder().encode('not an image'), 'image/png'),
    ).toThrow(UploadValidationError);
    expect(() => validateBodyScanBytes(new Uint8Array(10 * 1024 * 1024 + 1), 'image/png')).toThrow(
      /under 10 MB/,
    );
  });
});
