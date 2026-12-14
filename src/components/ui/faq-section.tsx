import { JsonLd } from '@/components/seo/json-ld';
import { FadeUp } from '@/components/ui/primitives';
import { SectionHeading } from '@/components/ui/section-heading';
import { FaqList } from '@/components/ui/faq-list';
import type { Faq } from '@/lib/faqs';
import { faqLd } from '@/lib/seo';

/** A page's questions and answers, with the matching FAQ structured data. */
export function FaqSection({ items, aside, white = true }: { items: Faq[]; aside: string; white?: boolean }) {
  if (!items.length) return null;
  return (
    <section id="faq" className={`scroll-mt-28 px-5 py-14 tablet:px-8 tablet:py-20 ${white ? 'bg-white' : ''}`}>
      <JsonLd data={faqLd(items)} />
      <div className="mx-auto grid max-w-330 grid-cols-[minmax(0,1fr)] gap-10 tablet-lg:grid-cols-[0.8fr_1.2fr] tablet-lg:gap-16">
        <div>
          <SectionHeading eyebrow="FAQs" lines={['Questions,', 'answered.']} highlight={{ 'answered.': 'text-revora-cobalt' }} />
          <FadeUp delay={0.15}>
            <p className="mt-5 max-w-sm font-sans text-[15px] leading-[1.7] text-revora-slate-light">{aside}</p>
          </FadeUp>
        </div>
        <FadeUp delay={0.1}>
          <FaqList items={items} />
        </FadeUp>
      </div>
    </section>
  );
}
