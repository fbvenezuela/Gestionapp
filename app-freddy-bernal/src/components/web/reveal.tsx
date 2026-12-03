'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// The website's only motion (the new look, 03/12/2026): the blocks (data-w-block, ui.tsx <Band>) that start BELOW the
// first screen fade up 24 px once, when they first come into view. Nothing on the first screen moves; nothing moves
// with «reducir movimiento»; without JavaScript (or IntersectionObserver) the page is whole, since nothing is hidden
// until this runs: the hidden state is only data-reveal="wait" (globals.css), set here. About 1 KB, no library.

export function Reveal() {
  const pathname = usePathname();
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fold = window.innerHeight;
    const blocks = Array.from(document.querySelectorAll<HTMLElement>('[data-w-block]')).filter((el) => !el.dataset.reveal && el.getBoundingClientRect().top > fold);
    if (!blocks.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          (e.target as HTMLElement).dataset.reveal = 'in';
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    for (const el of blocks) {
      el.dataset.reveal = 'wait';
      io.observe(el);
    }
    return () => {
      io.disconnect();
      for (const el of blocks) if (el.dataset.reveal === 'wait') delete el.dataset.reveal;
    };
  }, [pathname]);
  return null;
}
