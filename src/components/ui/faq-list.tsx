'use client';

import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { expoOut } from '@/lib/easings';
import type { Faq } from '@/lib/faqs';

/**
 * Accordion of questions. Every answer is always in the HTML (closed ones are only collapsed), so
 * search engines and AI assistants can read them all without clicking.
 */
export function FaqList({ items }: { items: Faq[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  const uid = useId();
  return (
    <ul className="divide-y divide-revora-cobalt/10 rounded-[24px] border border-revora-cobalt/10 bg-white">
      {items.map((f, i) => {
        const on = open === i;
        return (
          <li key={f.q}>
            <h3>
              <button
                type="button"
                id={`${uid}-q${i}`}
                onClick={() => setOpen(on ? null : i)}
                aria-expanded={on}
                aria-controls={`${uid}-a${i}`}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left tablet:px-8"
              >
                <span className="font-heading text-[1.05rem] font-bold text-revora-slate tablet:text-[1.15rem]">{f.q}</span>
                <span aria-hidden className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-all duration-500 ${on ? 'rotate-45 bg-revora-cobalt text-white' : 'bg-revora-sky text-revora-cobalt'}`}>
                  <Plus className="h-4 w-4" />
                </span>
              </button>
            </h3>
            <motion.div
              id={`${uid}-a${i}`}
              role="region"
              aria-labelledby={`${uid}-q${i}`}
              // collapsed answers can't be tabbed into or read out
              inert={!on}
              initial={false}
              animate={{ height: on ? 'auto' : 0, opacity: on ? 1 : 0 }}
              transition={{ duration: reduce ? 0 : 0.45, ease: expoOut }}
              className="overflow-hidden"
            >
              <p className="px-6 pb-6 font-sans text-[15.5px] leading-[1.7] text-revora-slate-light tablet:px-8">{f.a}</p>
            </motion.div>
          </li>
        );
      })}
    </ul>
  );
}
