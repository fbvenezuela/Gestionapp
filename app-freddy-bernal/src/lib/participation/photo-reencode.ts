import 'server-only';
import sharp from 'sharp';
import { ATTACHMENT_LIMITS, sniffAttachment } from './files';

// Every photo a citizen sends is re-encoded on the server (decision 7 of 03/12/2026), whatever the browser already did:
// decoded by sharp (within a pixel limit, so a small file claiming a huge picture is refused before it is decoded),
// turned upright, at most 1,600 px on its longest side and written again as a new JPEG. Nothing of the original file
// survives: no metadata chunk (GPS, camera, date, XMP, IPTC, comments, ICC), no trailing bytes, no second image. A file
// that does not decode as a photo is refused. The browser re-encodes too (src/components/participation/files-client.ts);
// this is the server's own guarantee.

export const PHOTO_MAX_SIDE = 1600;
export const PHOTO_QUALITY = 82;

export type Reencoded = { ok: true; bytes: Uint8Array; width: number; height: number } | { ok: false; error: string };

export const NOT_A_PHOTO = 'Ese archivo no es una foto que se pueda abrir. Envíe una foto JPG, PNG o WebP.';

export async function reencodePhoto(raw: Uint8Array): Promise<Reencoded> {
  const kind = sniffAttachment(raw);
  if (!kind || kind.kind !== 'image') return { ok: false, error: NOT_A_PHOTO };
  try {
    const { data, info } = await sharp(raw, { limitInputPixels: ATTACHMENT_LIMITS.maxPixels, failOn: 'error', animated: false })
      .rotate()
      .resize({ width: PHOTO_MAX_SIDE, height: PHOTO_MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: { r: 255, g: 255, b: 255 } })
      .jpeg({ quality: PHOTO_QUALITY })
      .toBuffer({ resolveWithObject: true });
    return { ok: true, bytes: new Uint8Array(data), width: info.width, height: info.height };
  } catch {
    return { ok: false, error: NOT_A_PHOTO };
  }
}
