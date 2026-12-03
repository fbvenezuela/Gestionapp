import sharp from 'sharp';

// The demo's «Foto del después» (03/12/2026): an INVENTED picture made here, never a real photo: a drawn road (grass,
// a grey road with its centre line, a sky) and the words «Después (demo)», a little different for each case. No faces,
// plates or house numbers, of course. Re-encoded as the app does (a JPEG without metadata).

export async function demoAfterPhoto(seed: number): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const w = 960;
  const h = 600;
  const curve = 380 + (seed % 5) * 40;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="lightsteelblue"/>
  <rect y="220" width="${w}" height="${h - 220}" fill="olivedrab"/>
  <path d="M ${curve - 60} 220 L ${curve + 60} 220 L ${w - 80} ${h} L 80 ${h} Z" fill="dimgray"/>
  <path d="M ${curve} 230 L ${w / 2} ${h}" stroke="khaki" stroke-width="10" stroke-dasharray="40 30"/>
  <rect x="24" y="24" width="300" height="64" fill="white"/>
  <text x="44" y="68" font-family="sans-serif" font-size="34" fill="black">Después (demo)</text>
</svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer({ resolveWithObject: true });
  return { bytes: new Uint8Array(data), width: info.width, height: info.height };
}
