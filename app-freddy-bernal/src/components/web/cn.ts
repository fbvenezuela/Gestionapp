import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The website's class combiner: the panel's (src/lib/cn.ts) does not know the web's type scale (globals.css «Web»), so
// it would take «text-w-h2» for a colour and drop it next to «text-w-ink». This one knows the sizes and the controls'
// corner. Server components only (the web's client components combine plain strings: tests/unit/web-chrome-render).
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['w-hero', 'w-h1', 'w-h2', 'w-h3', 'w-num', 'w-lead', 'w-body', 'w-eyebrow'],
      radius: ['w-control'],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
