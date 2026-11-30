'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, stagger, useAnimate, useMotionTemplate, useMotionValue, useTransform, animate as animateValue } from 'framer-motion';
import { useLenis } from 'lenis/react';
import { expoOut } from '@/lib/easings';

export const INTRO_KEY = 'revora-intro-seen';

/** If the visitor doesn't touch the bottle, the drop falls by itself after this long (ms). */
const AUTO_MS = 6000;


/**
 * Has the intro already played in this visit (or does the visitor prefer less motion)? It plays on
 * every new visit, just not again when they come back to the homepage within the same visit.
 */
export function introSeen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(INTRO_KEY) === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

const noopSubscribe = () => () => {};
const fall = [0.55, 0, 1, 0.45] as const;
const inOut = [0.65, 0, 0.35, 1] as const;

/* The iris from the logo, laid flat in perspective: dots on an ellipse. */
const IRIS_DOTS = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2;
  return {
    cx: Math.round((160 + 118 * Math.cos(a)) * 100) / 100,
    cy: Math.round((60 + 34 * Math.sin(a)) * 100) / 100,
    // the far side of the ring sits smaller and dimmer
    r: Math.round((2.2 + 1.3 * Math.sin(a)) * 100) / 100,
    fill: i % 8 === 0 ? '#E0313A' : i % 2 ? '#94B6E5' : '#FFFFFF',
    o: Math.round((0.55 + 0.45 * Math.sin(a)) * 100) / 100,
  };
});

/**
 * Welcome sequence, "One drop" (first visit; then not again for 30 days):
 *   A dim, cinematic view of our eye-drop filling line. The logo, one line, and a Revora dropper
 *   bottle held tip-down above the iris from the logo. The visitor taps the bottle (or waits):
 *   0.00s  the bottle is squeezed
 *   0.20s  a drop gathers at the tip
 *   0.50s  it falls into the iris
 *   0.95s  ripples of iris dots run outward, and the ripple opens a window onto the homepage
 *   2.10s  the intro is gone
 * Skip any time. Visitors who prefer less motion never see it (see introSeen).
 */
export function Intro({ onReveal }: { onReveal?: () => void }) {
  // The server (and hydration) always renders the intro; the client snapshot then drops it
  // straight away if it has already played (CSS also hides it before scripts run).
  const seen = useSyncExternalStore(noopSubscribe, introSeen, () => false);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const show = !seen && !done;
  const lenis = useLenis();
  const [scope, animate] = useAnimate();
  const pupilRef = useRef<HTMLDivElement>(null);
  const revealed = useRef(false);

  // the window onto the site: a hole that grows from where the drop lands
  const holeR = useMotionValue(-2);
  const holeX = useMotionValue(50);
  const holeY = useMotionValue(70);
  const mask = useMotionTemplate`radial-gradient(circle at ${holeX}px ${holeY}px, transparent ${holeR}px, #000 calc(${holeR}px + 1.5px))`;

  const remember = () => {
    try {
      window.sessionStorage.setItem(INTRO_KEY, '1');
      // clear the old 30-day marker from earlier versions
      window.localStorage.removeItem(INTRO_KEY);
    } catch {
      /* storage unavailable: the intro simply plays again next time */
    }
  };

  const reveal = useCallback(() => {
    if (revealed.current) return;
    revealed.current = true;
    onReveal?.();
  }, [onReveal]);

  const skip = useCallback(() => {
    remember();
    reveal();
    setDone(true);
  }, [reveal]);

  // on a tap the bottle is squeezed and the drop gathers at the tip, both driven by one pressure value
  const pressure = useMotionValue(0);
  const squeezeX = useTransform(pressure, [0, 1], [1, 1.07]);
  const squeezeY = useTransform(pressure, [0, 1], [1, 0.955]);
  const dropScale = useTransform(pressure, [0, 0.15, 1], [0, 0.3, 1]);
  const dropOpacity = useTransform(pressure, [0, 0.08], [0, 1]);

  const release = useCallback(async () => {
    if (started || !scope.current) return;
    setStarted(true);
    // (remembered only at the end: the "seen" check re-runs on every render and would pull the
    // intro away mid-animation)

    // where the drop lands, in screen pixels
    const p = pupilRef.current?.getBoundingClientRect();
    const landX = p ? p.left + p.width / 2 : window.innerWidth / 2;
    const landY = p ? p.top + p.height / 2 : window.innerHeight * 0.75;
    const tip = scope.current.querySelector('.od-tip')?.getBoundingClientRect();
    const drop = tip ? landY - (tip.top + tip.height / 2) : 160;
    holeX.set(landX);
    holeY.set(landY);
    const far = Math.hypot(Math.max(landX, window.innerWidth - landX), Math.max(landY, window.innerHeight - landY));

    animate('.od-hint', { opacity: 0 }, { duration: 0.25 });
    // squeeze: the drop gathers at the tip
    await animateValue(pressure, 1, { duration: 0.55, ease: inOut });
    await animate('.od-drop', { y: [0, drop], scaleY: [1, 1.28] }, { duration: 0.42, ease: fall });

    // impact
    animate('.od-drop', { opacity: 0, scaleX: 2.2, scaleY: 0.3 }, { duration: 0.12 });
    animate('.od-pupil', { scale: [1, 1.35, 1] }, { duration: 0.5, ease: expoOut });
    animate('.od-ring', { scale: [0.2, 3.6], opacity: [0.95, 0] }, { duration: 1.25, ease: expoOut, delay: stagger(0.11) });
    animate('.od-iris', { scale: [1, 2.6], opacity: [1, 0] }, { duration: 1.1, ease: expoOut, delay: 0.05 });
    animate('.od-copy', { opacity: 0, y: -14 }, { duration: 0.45, ease: expoOut });
    animate('.od-bottle-wrap', { opacity: 0, y: -24 }, { duration: 0.5, ease: expoOut });

    reveal();
    await animateValue(holeR, far + 40, { duration: 1.15, delay: 0.12, ease: inOut });
    remember();
    setDone(true);
  }, [started, scope, animate, holeR, holeX, holeY, reveal, pressure]);

  // however the intro goes away, the page behind it always gets its entrance
  useEffect(() => {
    if (!show) reveal();
  }, [show, reveal]);

  // nobody tapped: let the drop fall by itself
  useEffect(() => {
    if (!show || started) return;
    const t = window.setTimeout(release, AUTO_MS);
    return () => window.clearTimeout(t);
  }, [show, started, release]);

  // hold the page still while the intro is up
  useEffect(() => {
    if (!show) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [show, lenis]);

  // Escape skips
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, skip]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro"
          ref={scope}
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to Revora Healthcare"
          className="intro-curtain fixed inset-0 z-200 overflow-hidden bg-[#041A33] text-white"
          style={{ maskImage: mask, WebkitMaskImage: mask }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* the filling line, dim and slowly drifting, like an opening shot */}
          <motion.div aria-hidden className="absolute inset-0" initial={{ scale: 1.12 }} animate={{ scale: 1.02 }} transition={{ duration: 9, ease: 'linear' }}>
            {/* a plain background (98 KB WebP): as an <Image> it measured 0 px wide whenever the intro was hidden, which Next.js flags */}
            <div className="absolute inset-0 bg-[url('/images/photos/eye-drop-filling-line.webp')] bg-cover bg-[position:70%_50%] opacity-[0.32] saturate-[0.7]" />
          </motion.div>
          <div aria-hidden className="absolute inset-0 bg-linear-to-b from-[#041A33]/85 via-[#041A33]/70 to-[#041A33]/95" />
          {/* a soft pool of light where the drop will fall */}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[70%] bg-[radial-gradient(ellipse_42%_55%_at_50%_78%,rgba(148,182,229,0.22),transparent_70%)]" />
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_45%,rgba(2,10,22,0.75)_100%)]" />

          <div className="relative flex h-full flex-col items-center px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))]">
            <motion.div className="od-copy flex flex-col items-center text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: expoOut, delay: 0.15 }}>
              <Image src="/images/site/logo-light.png" alt="Revora" width={875} height={226} priority className="h-8 w-auto tablet:h-10" />
              <p className="mt-[clamp(1rem,4.5vh,3.5rem)] font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55 tablet:text-[11px] tablet:tracking-[0.32em] [@media(max-height:700px)]:hidden">Ophthalmology · Manufacturing · Export</p>
              <h2 className="mt-4 max-w-3xl font-heading text-[clamp(2rem,5.4vw,4.1rem)] [@media(max-height:720px)]:text-[clamp(1.75rem,6.4vh,3rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">
                Healthcare, <span className="text-revora-cobalt-pale">beyond</span> the cure.
              </h2>
              <p className="mt-4 max-w-md font-sans text-[15px] leading-relaxed text-white/60 tablet:text-[16px] [@media(max-height:720px)]:hidden">Made with care in our WHO-GMP facility, for every eye we look after.</p>
            </motion.div>

            {/* the bottle, held tip-down above the eye */}
            <div className="relative mt-auto flex w-full flex-1 flex-col items-center justify-end">
              <motion.div className="od-bottle-wrap relative" initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: expoOut, delay: 0.45 }}>
                <motion.div animate={started ? { y: 0 } : { y: [0, -6, 0] }} transition={started ? { duration: 0.3 } : { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 1.6 }}>
                  <motion.button
                    type="button"
                    onClick={release}
                    disabled={started}
                    aria-label="Release a drop and enter the site"
                    style={{ scaleX: squeezeX, scaleY: squeezeY }}
                    className="od-bottle group relative block origin-bottom cursor-pointer select-none rounded-2xl outline-offset-8"
                  >
                    <DropperBottle />
                    <span aria-hidden className="od-tip absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2" />
                  </motion.button>
                </motion.div>
                {/* the drop gathers at the tip as the bottle is squeezed */}
                <motion.span
                  aria-hidden
                  style={{ scale: dropScale, opacity: dropOpacity }}
                  className="od-drop pointer-events-none absolute left-1/2 top-full -ml-1.75 block h-4.5 w-3.5 origin-top rounded-[50%_50%_50%_50%/38%_38%_62%_62%] bg-[radial-gradient(circle_at_35%_30%,#FFFFFF_0%,#CFE3F8_30%,#7FB0E6_70%,#4B86C9_100%)] shadow-[0_0_12px_rgba(207,227,248,0.6)]"
                />
              </motion.div>

              {/* the eye: our iris, flat on the surface */}
              <motion.div
                className="relative mt-[clamp(2.25rem,9vh,6.5rem)] h-30 w-80 max-w-[88vw]"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.4, ease: expoOut, delay: 0.7 }}
              >
                <svg viewBox="0 0 320 120" className="od-iris absolute inset-0 h-full w-full overflow-visible" aria-hidden>
                  {IRIS_DOTS.map((d, i) => (
                    <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill={d.fill} opacity={d.o} />
                  ))}
                </svg>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    aria-hidden
                    className="od-ring absolute left-1/2 top-1/2 -ml-15 -mt-4.25 block h-8.5 w-30 rounded-[50%] border border-revora-cobalt-pale/80 opacity-0"
                  />
                ))}
                <div ref={pupilRef} aria-hidden className="od-pupil absolute left-1/2 top-1/2 -ml-8.5 -mt-2.5 h-5 w-17 rounded-[50%] bg-[radial-gradient(ellipse_at_45%_35%,#2E73C2_0%,#0B4A8F_55%,#062B55_100%)] shadow-[0_0_30px_rgba(46,115,194,0.55)]" />
              </motion.div>

              <motion.p
                className="od-hint mt-5 flex items-center gap-2.5 font-sans text-[13px] tracking-[0.04em] text-white/55"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 1.5 }}
              >
                <span className="relative flex h-2 w-2" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-revora-cobalt-pale opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-revora-cobalt-pale" />
                </span>
                Tap the bottle to begin
              </motion.p>
            </div>
          </div>

          {/* print-proof details: crop marks and the small label lines of carton artwork */}
          <motion.div aria-hidden className="od-copy pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, delay: 0.9 }}>
            {(['left-4 top-4 border-l border-t', 'right-4 top-4 border-r border-t', 'bottom-4 left-4 border-b border-l', 'bottom-4 right-4 border-b border-r'] as const).map((pos) => (
              <span key={pos} className={`absolute size-4 border-white/25 tablet:size-5 ${pos}`} />
            ))}
            <p className="absolute left-10 top-6 hidden font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35 tablet:block">Revora Healthcare Pvt. Ltd. — Ahmedabad</p>
            <p className="absolute bottom-6 left-10 hidden font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35 tablet:block">No. 01 — One drop</p>
            <p className="absolute bottom-6 right-10 hidden font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35 tablet:block">Est. 2026 · WHO-GMP manufacturing</p>
          </motion.div>

          <button
            type="button"
            onClick={skip}
            className="absolute right-4 top-4 rounded-full px-4 py-2 font-sans text-[12px] font-semibold uppercase tracking-[0.18em] text-white/50 transition-colors hover:bg-white/10 hover:text-white tablet:right-6 tablet:top-6"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** A Revora eye-drop bottle drawn tip-down: translucent body, liquid, navy label with the tick. */
function DropperBottle() {
  return (
    <svg viewBox="0 0 120 250" className="h-[clamp(100px,21vh,205px)] w-auto drop-shadow-[0_24px_30px_rgba(0,0,0,0.45)]" aria-hidden>
      <defs>
        <linearGradient id="od-body" x1="0" x2="1">
          <stop offset="0" stopColor="#F4F8FC" />
          <stop offset="0.18" stopColor="#FFFFFF" />
          <stop offset="0.55" stopColor="#DCE7F2" />
          <stop offset="1" stopColor="#AFC3D9" />
        </linearGradient>
        <linearGradient id="od-liquid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CFE3F8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#8DB7E6" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="od-nozzle" x1="0" x2="1">
          <stop offset="0" stopColor="#E9F0F7" />
          <stop offset="0.35" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#B9CADC" />
        </linearGradient>
        <clipPath id="od-clip">
          <path d="M30 18 Q30 4 44 4 H76 Q90 4 90 18 V178 Q90 196 72 198 H48 Q30 196 30 178 Z" />
        </clipPath>
      </defs>
      {/* body (base at the top, since the bottle is held upside down) */}
      <path d="M30 18 Q30 4 44 4 H76 Q90 4 90 18 V178 Q90 196 72 198 H48 Q30 196 30 178 Z" fill="url(#od-body)" />
      <g clipPath="url(#od-clip)">
        {/* the liquid has run down towards the tip */}
        <rect x="28" y="96" width="64" height="104" fill="url(#od-liquid)" />
        <path d="M28 96 Q60 90 92 96" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.5" fill="none" />
        {/* label */}
        <rect x="28" y="40" width="64" height="74" fill="#0B4A8F" />
        <rect x="28" y="108" width="64" height="6" fill="#D7262E" />
        <path d="M51 66 L55.5 64.6 L57.6 69.6 L65.7 60.4 L67.8 60.4 L58.2 73.4 Z" fill="#E0313A" />
        <text x="60" y="88" textAnchor="middle" fontFamily="var(--font-heading), Poppins, sans-serif" fontWeight="700" fontSize="11" fill="#FFFFFF" letterSpacing="0.3">
          revora
        </text>
        <text x="60" y="99" textAnchor="middle" fontFamily="var(--font-sans), sans-serif" fontWeight="600" fontSize="5" fill="#94B6E5" letterSpacing="1.4">
          EYE DROPS
        </text>
        {/* light catching the plastic */}
        <rect x="35" y="10" width="5" height="180" rx="2.5" fill="#FFFFFF" opacity="0.55" />
      </g>
      {/* edges of the translucent plastic */}
      <path d="M30 18 Q30 4 44 4 H76 Q90 4 90 18 V178 Q90 196 72 198 H48 Q30 196 30 178 Z" fill="none" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="0.8" />
      <rect x="82" y="14" width="3" height="170" rx="1.5" fill="#7F97B3" opacity="0.35" />
      {/* ribbed collar and the dropper nozzle */}
      <rect x="40" y="196" width="40" height="12" rx="3" fill="url(#od-nozzle)" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line key={i} x1={44 + i * 5.3} y1="198" x2={44 + i * 5.3} y2="206" stroke="#9FB4CB" strokeWidth="0.7" opacity="0.8" />
      ))}
      <path d="M46 208 H74 L66 238 Q60 247 54 238 Z" fill="url(#od-nozzle)" />
      <path d="M50 210 L56 236" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      <path d="M57 238 Q60 244 63 238" stroke="#9FB4CB" strokeWidth="1" fill="none" />
    </svg>
  );
}
