import { Literata } from 'next/font/google';

// The public website's display serif (design «The look»): Literata at 400 only, for the H1–H3, the doors' names and the
// numerals; everything else stays in Montserrat (src/app/layout.tsx), at 400, 500 or 600: nothing at 700 on the web.
// Self-hosted by Next at build time (no request ever goes to Google from a phone), latin subset only. One definition,
// used by the website's frame alone (PublicChrome: the (web) pages, the 404 and the administrator's preview), so the
// panel never downloads it.
export const literata = Literata({
  subsets: ['latin'],
  weight: '400',
  style: 'normal',
  variable: '--font-literata',
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
});
