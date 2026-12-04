import { getClientConfig } from '@/lib/client-config';
import { CHANNEL_IMAGE_ORIGIN } from './scenery';

// The latest photos of the client's YouTube channel, for the home's «En la calle» band (04/12/2026: «quiero más fotos,
// así como la original»). Read from the channel's public feed when the page is built on Vercel and again every hour;
// nothing of it is copied into the repository (D-101). CI, tests and local builds see none (CHANNEL_PHOTOS=1 turns it
// on locally). The browser loads the thumbnails from YouTube's image host.


export type ChannelPhoto = { id: string; title: string; src: string; href: string };

/** «REPORTE BERNAL 265 S5  PERIBECA TURÍSTICA» → «Peribeca turística». */
export function cleanTitle(raw: string): string {
  const t = raw.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/^\s*reporte bernal\s+\d+\s+s\d+\s*/i, '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const lower = t === t.toUpperCase() ? t.toLocaleLowerCase('es') : t;
  return lower.charAt(0).toLocaleUpperCase('es') + lower.slice(1);
}

export function parseFeed(xml: string, max: number): ChannelPhoto[] {
  const out: ChannelPhoto[] = [];
  for (const entry of xml.split('<entry>').slice(1)) {
    const id = /<yt:videoId>([\w-]{6,20})<\/yt:videoId>/.exec(entry)?.[1];
    const title = cleanTitle(/<media:title>([^<]*)<\/media:title>/.exec(entry)?.[1] ?? '');
    if (!id || !title) continue;
    out.push({ id, title, src: `${CHANNEL_IMAGE_ORIGIN}/vi/${id}/hqdefault.jpg`, href: `https://www.youtube.com/watch?v=${id}` });
    if (out.length >= max) break;
  }
  return out;
}

export async function channelPhotos(max = 6): Promise<ChannelPhoto[]> {
  if (process.env.VERCEL !== '1' && process.env.CHANNEL_PHOTOS !== '1') return [];
  if (process.env.DATABASE_URL) return [];
  const channelId = getClientConfig().web.realSite?.youtube?.channelId;
  if (!channelId) return [];
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    return parseFeed(await res.text(), max);
  } catch {
    return [];
  }
}
