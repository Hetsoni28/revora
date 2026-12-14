'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowLeft, ArrowRight, Clock, FileText, FlaskConical, ListChecks, PackageSearch, ShieldAlert, ShieldCheck, Thermometer } from 'lucide-react';
import { expoOut } from '@/lib/easings';
import type { Product, TherapyCategory } from '@/lib/catalogue';
import { productKind } from '@/lib/seo';
import { useCatalogue } from '@/components/catalogue/catalogue-context';
import { Eyebrow, FadeUp } from '@/components/ui/primitives';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/states';
import { ProductLogo, ProductLogoLink } from '@/components/offerings/product-logo';
import { BrandName } from '@/components/offerings/brand-name';
import { LazyFormularyModal as FormularyModal } from '@/components/offerings/lazy-formulary-modal';
import { HcpGate } from '@/components/offerings/hcp-gate';
import { FaqList } from '@/components/ui/faq-list';
import type { Faq } from '@/lib/faqs';

interface ProductClientProps {
  product: Product;
  category: TherapyCategory;
  faqs: Faq[];
}

/** "Moxifloxacin Hydrochloride IP eq. to Moxifloxacin 0.5% w/v" → name / equivalence / strength. */
function parseIngredient(line: string) {
  const m = line.match(/^(.*?)\s+([\d.]+%\s*w\/v)$/);
  if (m) {
    const [name, eq] = m[1].split(/\s+eq\. to\s+/);
    return { name, note: eq ? `eq. to ${eq}` : undefined, strength: m[2] };
  }
  if (/\s*q\.s\.$/.test(line)) return { name: line.replace(/\s*q\.s\.$/, ''), strength: 'q.s.', vehicle: true };
  return { name: line };
}

/** ", 240 KB · Mar 2026" — size and leaflet date for the download button. */
function piMeta({ size, updated }: { size?: number; updated?: string }) {
  const kb = size ? `${Math.max(1, Math.round(size / 1024))} KB` : '';
  const date = updated ? new Date(updated).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '';
  const parts = [kb, date].filter(Boolean).join(' · ');
  return parts ? `, ${parts}` : '';
}

/** Dose, frequency and duration inside the dosage text, so they stand out. */
const DOSE_RE = /(\d+(?:\s(?:to|or)\s\d+)?\s(?:drops?|tablets?)|\d+(?:\sto\s\d+)?\stimes daily|for (?:up to )?\d+ days|as needed)/gi;

export function ProductClient({ product, category, faqs }: ProductClientProps) {
  const reduce = useReducedMotion();
  const [modalOpen, setModalOpen] = useState(false);

  const { products } = useCatalogue();
  const all = products.some((p) => p.id === product.id) ? products : [product];
  const idx = all.findIndex((p) => p.id === product.id);
  const prev = all[(idx - 1 + all.length) % all.length];
  const next = all[(idx + 1) % all.length];
  const others = all.filter((p) => p.id !== product.id);
  const sameArea = others.filter((p) => p.categorySlug === category.slug);
  const related = (sameArea.length ? sameArea : others).slice(0, 3);
  const isRx = /schedule/i.test(product.schedule);
  // FSSAI nutraceuticals (e.g. REVOPT) get "product info" wording and their own statutory line
  const isNutra = !isRx && /supplement|nutraceutical|fssai/i.test(product.schedule);
  const infoLabel = isNutra ? 'Product info' : 'Prescribing info';
  const [supply] = product.schedule.split(' — ');
  const perUnit = /tablet/i.test(product.volume) ? 'Each tablet contains' : 'Each ml contains';

  // Hero CTAs out of view → show the mobile sticky bar…
  const ctaRef = useRef<HTMLDivElement>(null);
  const ctaVisible = useInView(ctaRef, { margin: '0px 0px -10% 0px' });
  // …and tuck it away at the end of the page so it never covers the footer.
  const endRef = useRef<HTMLElement>(null);
  const atEnd = useInView(endRef, { margin: '100000px 0px 0px 0px' });

  return (
    <>
      {/* ── hero ── */}
      <section className="relative isolate overflow-hidden px-5 pb-16 pt-36 tablet:px-8 tablet:pb-24 tablet:pt-44 desktop:pt-52">
        <div aria-hidden className="absolute -left-40 top-20 -z-10 h-155 w-155 rounded-full opacity-[0.12] blur-3xl" style={{ background: product.color }} />
        <div className="mx-auto max-w-330">
          <Breadcrumb
            items={[
              { label: 'Home', href: '/' },
              { label: 'Portfolio', href: '/profile#portfolio' },
              { label: category.shortName },
              { label: product.name },
            ]}
          />

          <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-center gap-10 tablet:gap-12 tablet-lg:grid-cols-2 desktop:gap-16">
            <ZoomStage product={product} reduce={!!reduce} />

            <div>
              {/* the hero shows at once, with no entrance animation: QR scans land here, often before scripts load */}
              <p
                className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-revora-slate-muted"
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span className="h-2 w-2 rounded-full" style={{ background: product.color }} />
                  {category.shortName}
                </span>
                <span aria-hidden>·</span>
                <span className="whitespace-nowrap" style={{ color: product.color }}>{product.badge}</span>
              </p>
              <h1
                className="mt-4 font-heading text-[clamp(2.8rem,6vw,5rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-revora-slate"
              >
                {/* the brand name in its own logo colours */}
                <BrandName product={product} />
                {/* the generic name belongs to the H1: it's what doctors and pharmacists search for */}
                <span className="sr-only"> — </span>
                <span className="mt-4 block font-heading text-[clamp(1.1rem,1.8vw,1.3rem)] font-semibold leading-snug tracking-normal text-revora-cobalt">{product.genericName}</span>
              </h1>
              {product.distributed && (
                <p className="mt-3 inline-flex rounded-full bg-revora-sky px-3 py-1 font-sans text-[12px] font-semibold uppercase tracking-[0.12em] text-revora-cobalt">
                  Distributed by Revora
                </p>
              )}
              <div>
                <p className="mt-4 max-w-lg font-sans text-[16.5px] leading-[1.7] text-revora-slate-light">{product.summary}</p>
              </div>

              <div>
                <dl className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-[18px] border border-revora-cobalt/10 bg-revora-cobalt/10">
                  {[
                    { label: 'Pack', value: product.volume },
                    { label: 'Supply', value: supply },
                  ].map((f) => (
                    <div key={f.label} className="bg-white px-5 py-4">
                      <dt className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-revora-slate-muted">{f.label}</dt>
                      <dd className="mt-1 font-sans text-[14.5px] font-semibold leading-snug text-revora-slate">{f.value}</dd>
                    </div>
                  ))}
                </dl>
                <p
                  className={`mt-3 flex items-start gap-2.5 font-sans text-[13px] leading-[1.55] ${isRx ? 'text-revora-crimson-dark' : 'text-revora-cobalt-dark'}`}
                >
                  {isRx ? <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />}
                  <span>
                    {/* the same statutory wording on every Schedule H product */}
                    {isRx
                      ? 'Schedule H Prescription Drug – Caution: Not to be sold by retail without the prescription of a Registered Medical Practitioner.'
                      : isNutra
                        ? `Nutraceutical. Not for medicinal use.${product.fssaiLicence ? ` FSSAI Lic. No. ${product.fssaiLicence}` : ''}`
                        : product.schedule}
                    {isRx && productKind(product) !== 'tablets' && <span className="mt-1 block">For topical ophthalmic use only.</span>}
                  </span>
                </p>
              </div>

              <div>
                <div ref={ctaRef} className="mt-8 flex flex-wrap items-center gap-3">
                  <Button onClick={() => setModalOpen(true)} arrow="up-right" magnetic>Request samples</Button>
                  {product.prescribingInfo ? (
                    <Button href={product.prescribingInfo.url} variant="outline" icon={<FileText />}>
                      {infoLabel} <span className="font-normal opacity-70">(PDF{piMeta(product.prescribingInfo)})</span>
                    </Button>
                  ) : (
                    <Button onClick={() => setModalOpen(true)} variant="outline" icon={<FileText />}>Request {infoLabel.toLowerCase()}</Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── details ── */}
      <section className="bg-white px-5 py-14 tablet:px-8 tablet:py-20">
        <div className="mx-auto max-w-330">
          <Eyebrow>Product details</Eyebrow>
          <div className="mt-8 grid gap-5 tablet-lg:grid-cols-2">
            <DetailCard icon={FlaskConical} title="Composition" kicker={perUnit} color={product.color}>
              <ul>
                {product.composition.map((line) => {
                  const ing = parseIngredient(line);
                  return (
                    <li key={line} className="flex items-baseline gap-3 border-b border-dashed border-revora-cobalt/15 py-3 last:border-b-0 last:pb-0">
                      <span className="min-w-0">
                        <span className={`block font-sans text-[15px] font-semibold leading-snug ${ing.vehicle ? 'text-revora-slate-light' : 'text-revora-slate'}`}>{ing.name}</span>
                        {ing.note && <span className="mt-0.5 block font-sans text-[12.5px] text-revora-slate-muted">{ing.note}</span>}
                      </span>
                      {ing.strength && (
                        <>
                          <span aria-hidden className="min-w-4 flex-1 border-b border-dotted border-revora-cobalt/25" />
                          <span className="shrink-0 font-mono text-[14px] font-semibold" style={{ color: ing.vehicle ? undefined : product.color }}>{ing.strength}</span>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </DetailCard>

            <DetailCard icon={ListChecks} title="Uses" kicker="Indicated for" color={product.color}>
              <ul className="space-y-3">
                {product.indications.map((ind) => (
                  <li key={ind} className="flex gap-3 font-sans text-[15px] font-medium leading-[1.55] text-revora-slate">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: product.color }} />
                    {ind}
                  </li>
                ))}
              </ul>
            </DetailCard>

            <DetailCard icon={Clock} title="How to use" kicker="As directed by the doctor" color={product.color}>
              <p className="font-sans text-[15.5px] leading-[1.7] text-revora-slate">
                {product.dosage.split(DOSE_RE).map((part, i) =>
                  i % 2 ? (
                    <b key={i} className="whitespace-nowrap font-bold" style={{ color: product.color }}>
                      {part}
                    </b>
                  ) : (
                    part
                  )
                )}
              </p>
            </DetailCard>

            <DetailCard icon={Thermometer} title="Storage" kicker="Keep it right" color={product.color}>
              <p className="font-sans text-[15.5px] leading-[1.7] text-revora-slate">{product.storage}</p>
            </DetailCard>
          </div>
        </div>
      </section>

      {/* ── questions and answers ── */}
      {faqs.length > 0 && (
        <section id="faq" className="scroll-mt-28 px-5 pt-14 tablet:px-8 tablet:pt-20">
          <div className="mx-auto grid max-w-330 grid-cols-[minmax(0,1fr)] gap-8 tablet-lg:grid-cols-[0.8fr_1.2fr] tablet-lg:gap-16">
            <div>
              <Eyebrow>FAQs</Eyebrow>
              <h2 className="mt-5 font-heading text-[clamp(1.8rem,3.4vw,2.7rem)] font-extrabold leading-[1.05] tracking-[-0.02em] text-revora-slate">Questions about {product.name}</h2>
            </div>
            <FaqList items={faqs} />
          </div>
        </section>
      )}

      {/* ── more products ── */}
      <section className="px-5 py-14 tablet:px-8 tablet:py-20">
        <div className="mx-auto max-w-330">
          <Eyebrow>{sameArea.length ? `More in ${category.shortName}` : 'More from Revora'}</Eyebrow>
          {related.length ? (
            <div className="mt-8 grid grid-cols-1 items-center gap-8 tablet:grid-cols-3">
              {related.map((p, i) => (
                <FadeUp key={p.id} delay={i * 0.08}>
                  <ProductLogoLink product={p} eager={false} className="h-30 w-full tablet:h-35" />
                </FadeUp>
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <EmptyState icon={PackageSearch} title="More products coming soon" text="Our portfolio is growing — see everything we make today." action={<Button href="/profile#portfolio" variant="outline">Full portfolio</Button>} />
            </div>
          )}

          {/* prev / next */}
          <nav ref={endRef} aria-label="Browse products" className="mt-14 grid gap-4 border-t border-revora-cobalt/10 pt-10 tablet:grid-cols-2">
            {[
              { p: prev, dir: 'Previous', Icon: ArrowLeft },
              { p: next, dir: 'Next', Icon: ArrowRight },
            ].map(({ p, dir, Icon }) => (
              <Link
                key={dir}
                href={`/products/${p.id}`}
                className={`group flex items-center gap-4 rounded-[20px] border border-revora-cobalt/10 bg-white p-4 transition-shadow duration-500 hover:shadow-[0_20px_40px_-24px_rgba(11,74,143,0.45)] ${
                  dir === 'Next' ? 'tablet:flex-row-reverse tablet:text-right' : ''
                }`}
              >
                <ProductLogo product={p} link={false} eager={false} sizes="120px" className="h-16 w-28 shrink-0 rounded-2xl border border-revora-cobalt/10" />
                <span className="flex-1">
                  <span className="flex items-center gap-1.5 font-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-revora-slate-muted tablet:inline-flex">
                    {dir === 'Previous' && <Icon className="h-3.5 w-3.5" />}
                    {dir} product
                    {dir === 'Next' && <Icon className="h-3.5 w-3.5" />}
                  </span>
                  <span className="mt-1 block font-heading text-[18px] font-extrabold">
                    <BrandName product={p} />
                  </span>
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* ── mobile sticky CTA ── */}
      <AnimatePresence>
        {!ctaVisible && !atEnd && !modalOpen && (
          <motion.div
            initial={{ y: '120%' }}
            animate={{ y: 0 }}
            exit={{ y: '120%' }}
            transition={{ duration: 0.5, ease: expoOut }}
            className="fixed inset-x-3 bottom-3 z-80 flex items-center justify-between gap-3 rounded-2xl border border-revora-cobalt/10 bg-white/95 p-3 pl-5 shadow-[0_20px_50px_-20px_rgba(11,74,143,0.45)] backdrop-blur desktop:hidden"
          >
            <span className="min-w-0">
              <span className="block truncate font-heading text-[16px] font-extrabold">
                <BrandName product={product} />
              </span>
              <span className="block truncate font-sans text-[12px] text-revora-slate-muted">{product.volume}</span>
            </span>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="shrink-0 rounded-full bg-revora-cobalt px-5 py-3 font-sans text-[14px] font-semibold text-white"
            >
              Request samples
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <FormularyModal isOpen={modalOpen} onClose={() => setModalOpen(false)} product={product} categoryName={category.title} />
      {isRx && <HcpGate />}
    </>
  );
}

function DetailCard({ icon: Icon, title, kicker, color, children }: { icon: typeof Clock; title: string; kicker: string; color: string; children: React.ReactNode }) {
  return (
    <FadeUp className="h-full">
      <div className="h-full rounded-3xl border border-revora-cobalt/10 bg-[#F6F9FC] p-6 tablet:p-8">
        <div className="flex items-center gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white shadow-sm" style={{ color }}>
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-revora-slate-muted">{kicker}</p>
            <h2 className="font-heading text-[1.3rem] font-extrabold leading-tight text-revora-slate">{title}</h2>
          </div>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </FadeUp>
  );
}

/** Product photo that reveals with a wipe and magnifies under the cursor. */
const HOVER_ZOOM = 1.8;
const TAP_ZOOM = 2.2;

/**
 * Mouse: zooms while the pointer is over the photo, magnifying the spot under it.
 * Touch: tap to zoom in, drag to look around, tap again to zoom out (the page doesn't scroll while zoomed).
 * Keyboard: Enter or Space toggles the zoom.
 */
function useZoom(reduce: boolean) {
  const ox = useMotionValue(0.5);
  const oy = useMotionValue(0.5);
  // with reduced motion the zoom still works, it just snaps instead of easing
  const scale = useSpring(1, reduce ? { stiffness: 2000, damping: 100 } : { stiffness: 200, damping: 26 });
  const [zoomed, setZoomed] = useState(false);
  const tap = useRef<{ x: number; y: number } | null>(null);

  const aim = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    ox.set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    oy.set(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
  };
  const zoom = (on: boolean, level = TAP_ZOOM) => {
    setZoomed(on);
    scale.set(on ? level : 1);
    if (!on) {
      ox.set(0.5);
      oy.set(0.5);
    }
  };

  const handlers = {
    onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'touch') {
        aim(e);
        zoom(true, HOVER_ZOOM);
      }
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'touch') {
        aim(e);
        // the pointer may already be over the photo when the page loads, so moving starts the zoom too
        if (!zoomed) zoom(true, HOVER_ZOOM);
      } else if (zoomed) aim(e);
    },
    onPointerLeave: (e: React.PointerEvent<HTMLElement>) => {
      // touch pointers "leave" after every tap, so only a mouse leaving ends the zoom
      if (e.pointerType !== 'touch') zoom(false);
    },
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'touch') tap.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'touch' || !tap.current) return;
      const moved = Math.hypot(e.clientX - tap.current.x, e.clientY - tap.current.y);
      tap.current = null;
      if (moved > 10) return; // a drag, not a tap
      if (zoomed) zoom(false);
      else {
        aim(e);
        zoom(true);
      }
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        zoom(!zoomed);
      } else if (e.key === 'Escape' && zoomed) zoom(false);
    },
    onBlur: () => zoomed && zoom(false),
  };

  return { ox, oy, scale, zoomed, handlers };
}

function ZoomStage({ product, reduce }: { product: Product; reduce: boolean }) {
  const { ox, oy, scale, zoomed, handlers } = useZoom(reduce);

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-pressed={zoomed}
      aria-label={`${zoomed ? 'Zoom out of' : 'Zoom into'} the ${product.name} pack photo`}
      {...handlers}
      // while zoomed on a phone, a drag pans the photo instead of scrolling the page
      style={{ touchAction: zoomed ? 'none' : 'pan-y' }}
      data-lenis-prevent={zoomed ? '' : undefined}
      className={`relative mx-auto aspect-square w-full max-w-140 select-none overflow-hidden rounded-3xl bg-white shadow-[0_40px_80px_-40px_rgba(11,74,143,0.45)] outline-none focus-visible:ring-4 focus-visible:ring-revora-cobalt/40 tablet:rounded-4xl tablet-lg:max-w-none ${
        zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
      }`}
    >
      <motion.div className="pointer-events-none absolute inset-0" style={{ scale, originX: ox, originY: oy }}>
        <Image
          src={product.image}
          alt={`${product.name} (${product.genericName}) — ${product.volume} pack`}
          fill
          loading="eager" fetchPriority="high"
          draggable={false}
          sizes="(max-width: 1023px) min(100vw, 560px), 50vw"
          className="object-cover"
        />
      </motion.div>
      <span
        aria-hidden
        className={`pointer-events-none absolute bottom-4 left-4 rounded-full bg-white/90 px-3.5 py-1.5 font-sans text-[12px] font-semibold text-revora-slate-light shadow-sm backdrop-blur transition-opacity duration-300 tablet:bottom-5 tablet:left-5 ${
          zoomed ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <span className="[@media(hover:none)]:hidden">Hover to zoom</span>
        <span className="hidden [@media(hover:none)]:inline">Tap to zoom</span>
      </span>
      {zoomed && (
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-revora-slate/80 px-3.5 py-1.5 font-sans text-[12px] font-semibold text-white backdrop-blur [@media(hover:hover)]:hidden"
        >
          Drag to look around · tap to close
        </span>
      )}
    </motion.div>
  );
}
