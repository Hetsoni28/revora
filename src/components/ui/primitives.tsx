'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useReducedMotion,
  animate,
} from 'framer-motion';
import { useLenis } from 'lenis/react';
import { expoOut } from '@/lib/easings';

/* ─────────────────────────────────────────────────────────────
   SplitWords — each word rises out of its own masked line.
   ───────────────────────────────────────────────────────────── */
export function SplitWords({
  text,
  className,
  wordClassName,
  delay = 0,
  stagger = 0.08,
  highlight = {},
  trigger = 'view',
}: {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  /** word (exact, punctuation included) → extra className */
  highlight?: Record<string, string>;
  /** 'view' plays on viewport entry, 'mount' plays immediately */
  trigger?: 'view' | 'mount';
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const reduce = useReducedMotion();
  const words = text.split(' ');

  return (
    // The words themselves are the text (no hidden copy), so the heading reads once, cleanly.
    <span ref={ref} className={className}>
      {words.map((w, i) => (
        <span
          key={i}
          // room on every side, cancelled by negative margins so spacing is unchanged: tight tracking never clips the
          // last letter or punctuation, and the bottom fits descenders (g, p, y, j) in both heading fonts
          className="inline-block overflow-hidden align-bottom -mx-[0.06em] mb-[-0.25em] px-[0.06em] pb-[0.25em]"
        >
          {trigger === 'mount' ? (
            // top of the page: plain CSS, so the headline doesn't wait for scripts
            <span className={`rise-word inline-block ${wordClassName ?? ''} ${highlight[w] ?? ''}`} style={{ animationDelay: `${(delay + i * stagger).toFixed(2)}s` }}>
              {w}
            </span>
          ) : (
            <motion.span
              data-reveal
              className={`inline-block will-change-transform ${wordClassName ?? ''} ${highlight[w] ?? ''}`}
              // starts fully below the (taller) box, so no part of the word shows before it rises
              initial={reduce ? false : { y: '135%', rotate: 4 }}
              // reduced motion is only known after hydration, so words may already sit hidden: show them at once
              animate={inView || reduce ? { y: '0%', rotate: 0 } : undefined}
              transition={reduce ? { duration: 0 } : { duration: 1, ease: expoOut, delay: delay + i * stagger }}
            >
              {w}
            </motion.span>
          )}
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────
   FadeUp — simple viewport reveal.
   ───────────────────────────────────────────────────────────── */
export function FadeUp({
  children,
  delay = 0,
  y = 32,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      data-reveal
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 0.9, ease: expoOut, delay }}
    >
      {children}
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────
   HeroRise — the same entrance for content at the top of a page. Plain
   CSS: it plays at first paint instead of waiting for scripts.
   ───────────────────────────────────────────────────────────── */
export function HeroRise({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <div className={`rise ${className ?? ''}`} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Magnetic — pulls its child slightly toward the cursor.
   ───────────────────────────────────────────────────────────── */
export function Magnetic({
  children,
  strength = 0.35,
  className,
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });

  return (
    <motion.div
      ref={ref}
      className={`inline-block ${className ?? ''}`}
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** Is this element on screen and actually visible (not inside something still faded out)? */
function isShowing(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= window.innerHeight) return false;
  for (let n: HTMLElement | null = el; n; n = n.parentElement) if (parseFloat(getComputedStyle(n).opacity) < 0.05) return false;
  return true;
}

/* ─────────────────────────────────────────────────────────────
   Counter — counts up once when visible. The real number is in the
   HTML (search engines, slow phones and no-JS visitors see it); the
   count-up only plays when the number hasn't been seen yet.
   ───────────────────────────────────────────────────────────── */
export function Counter({ to, duration = 1.8 }: { to: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const reduce = useReducedMotion();
  const [val, setVal] = useState(to);
  const [armed, setArmed] = useState(false);

  // after hydration: arm the count-up only if the number isn't on show yet (below the fold or still fading in)
  useEffect(() => {
    if (reduce || !ref.current || isShowing(ref.current)) return;
    const id = requestAnimationFrame(() => {
      setVal(0);
      setArmed(true);
    });
    return () => cancelAnimationFrame(id);
  }, [reduce]);

  useEffect(() => {
    if (!armed || !inView) return;
    const controls = animate(0, to, {
      duration,
      ease: expoOut,
      onUpdate: (v) => setVal(Math.round(v)),
    });
    return () => controls.stop();
  }, [armed, inView, to, duration]);

  return <span ref={ref}>{val}</span>;
}

/* ─────────────────────────────────────────────────────────────
   Eyebrow — small uppercase label with the brand tick.
   ───────────────────────────────────────────────────────────── */
export function Eyebrow({
  children,
  tone = 'dark',
}: {
  children: React.ReactNode;
  tone?: 'dark' | 'light';
}) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] ${
        tone === 'dark' ? 'text-revora-cobalt' : 'text-white/70'
      }`}
    >
      <Tick className="h-3 w-3.5 text-revora-crimson" />
      {children}
    </span>
  );
}

/** The red "v-tick" from the Revora wordmark, as a reusable glyph. */
export function Tick({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 22" className={className} aria-hidden fill="currentColor">
      <path d="M0 9.5 L7.5 7 L11 15.5 L24.5 0 L28 0 L12 22 Z" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   AnchorLink — client-side link that smooth-scrolls through Lenis
   when the target section is on the current page ("#plant", or
   "/#plant" while on the homepage); otherwise navigates normally.
   ───────────────────────────────────────────────────────────── */
export function AnchorLink({
  href,
  onClick,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const lenis = useLenis();
  const pathname = usePathname();
  return (
    <Link
      href={href}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        const hash = href.startsWith('#')
          ? href
          : href.startsWith('/#') && pathname === '/'
            ? href.slice(1)
            : null;
        if (hash && lenis) {
          e.preventDefault();
          // land just below the fixed navbar, whatever its height on this screen
          const nav = document.querySelector('header')?.getBoundingClientRect().bottom ?? 90;
          lenis.scrollTo(hash, { offset: -nav, duration: 1.4, force: true });
        }
      }}
    />
  );
}
