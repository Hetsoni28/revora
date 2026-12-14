import type { Product } from '@/lib/catalogue';
import { FORMULATIONS, FORMULATION_TOTAL } from '@/lib/formulations';
import { DOMESTIC_NETWORK, GLOBAL_NETWORK } from '@/lib/network';
import { SITE } from '@/lib/seo';

/**
 * Questions and answers shown on the pages (and described in their FAQ structured data).
 * Every answer is complete on its own, because search and AI assistants quote them one at a time.
 * Facts only: product answers are built from the product's Studio fields, company answers from the
 * site's own data. Don't add medical advice or claims that aren't there.
 */
export interface Faq {
  q: string;
  a: string;
}

const list = (items: readonly string[], last = 'and') =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${last} ${items.at(-1)}`;
/** "Acute and…" → "acute and…", but "CME…" and "Post-LASIK" style acronyms keep their capitals. */
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

/** `siblings`: the other brands in the same therapy area, for the "how is it different" answer. */
export function productFaqs(p: Product, siblings: Product[]): Faq[] {
  const prescription = /schedule h/i.test(p.schedule);
  const supplement = /nutraceutical|supplement/i.test(p.schedule);
  const tablet = /tablet/i.test(p.volume);
  const actives = p.composition.filter((c) => !/q\.s\.$/.test(c));
  const uses = p.indications.map(lower).join('; ');
  const others = siblings.filter((s) => s.id !== p.id);
  const faqs: (Faq | false)[] = [
    !!p.genericName && {
      q: `What is ${p.name}?`,
      a: [`${p.name} is ${p.distributed ? 'distributed by Revora Healthcare' : 'the Revora Healthcare brand of'}${p.distributed ? `: ${p.genericName}` : ` ${p.genericName}`}.`, p.summary && sentence(p.summary), p.volume && `Pack: ${p.volume}.`].filter(Boolean).join(' '),
    },
    !!uses && {
      q: `What is ${p.name} used for?`,
      a: supplement
        ? `${p.name} is a nutritional supplement, not a medicine. Its purpose: ${uses}.`
        : `${p.name} is ${prescription ? 'a prescription medicine ' : ''}indicated for: ${uses}. Your eye doctor can tell you whether it is right for you.`,
    },
    actives.length > 0 && { q: `What does ${p.name} contain?`, a: `Each ${tablet ? 'tablet' : 'ml'} of ${p.name} contains: ${actives.join('; ')}.` },
    !!p.dosage && {
      q: `How is ${p.name} used?`,
      a: `${sentence(p.dosage)} ${prescription ? 'Use it only as prescribed by your doctor.' : 'Follow the directions on the pack or your doctor’s advice.'}`,
    },
    prescription && {
      q: `Do I need a prescription for ${p.name}?`,
      a: `Yes. ${p.name} is a Schedule H prescription drug in India, so it is sold by retail only on the prescription of a Registered Medical Practitioner.`,
    },
    others.length > 0 && {
      q: `How is ${p.name} different from ${list(others.map((o) => o.name))}?`,
      a: `They contain different ingredients. ${[p, ...others].map((o) => `${o.name}: ${o.genericName}`).join('; ')}. Your eye doctor can advise which one suits you.`,
    },
    !!p.storage && { q: `How should ${p.name} be stored?`, a: sentence(p.storage) },
  ];
  return faqs.filter((f): f is Faq => !!f);
}

const OFFICE = `${SITE.address.streetAddress}, ${SITE.address.addressLocality}, ${SITE.address.addressRegion} ${SITE.address.postalCode}, India`;
const GMP = 'a WHO-GMP certified facility in Paonta Sahib, Himachal Pradesh';
const count = (k: keyof typeof FORMULATIONS) => FORMULATIONS[k].reduce((n, l) => n + l.items.length, 0);

export const aboutFaqs = (products: Product[]): Faq[] => [
  {
    q: 'What is Revora Healthcare?',
    a: 'Revora Healthcare Private Limited is a pharmaceutical company based in Ahmedabad, Gujarat, India. It markets its own eye-care brands, manufactures medicines for other companies at a WHO-GMP certified facility, and offers thermal and field-care products such as hand warmers and cooling vests.',
  },
  {
    q: 'Who founded Revora Healthcare, and when?',
    a: `Revora Healthcare was founded by ${SITE.founder.name}, its Founder & Director, who has more than fifteen years of experience in the pharmaceutical industry. The company was incorporated in Ahmedabad on 10 March 2026.`,
  },
  ...(products.length
    ? [{ q: 'Which products does Revora Healthcare make?', a: `Revora’s ${products.length} brands are ${list(products.map((p) => `${p.name} (${p.genericName})`))}.` }]
    : []),
  { q: 'Where is Revora Healthcare located?', a: `The registered office is at ${OFFICE}. Its products are made at ${GMP}.` },
  { q: 'How do I contact Revora Healthcare?', a: `Call ${SITE.phone.label} or email ${SITE.email}. You can also send a message from the contact page at revorahealthcare.com/contact.` },
];

export const MANUFACTURING_FAQS: Faq[] = [
  {
    q: 'What is third-party pharmaceutical manufacturing?',
    a: 'Third-party (or contract) manufacturing means one company’s medicines are made at another company’s licensed facility and then sold under the first company’s own brand. It lets a brand launch products without building a plant.',
  },
  {
    q: 'Which dosage forms can Revora manufacture?',
    a: `Revora offers ${FORMULATION_TOTAL} approved formulations: ${count('drops')} eye and ear drops, ${count('ointments')} ophthalmic ointments and gels, ${count('nasal')} nasal sprays and drops, and ${count('oral')} tablets and capsules.`,
  },
  { q: 'Is the manufacturing facility WHO-GMP certified?', a: `Yes. Products are made at ${GMP}, and every batch is released only after testing by the in-house quality control lab.` },
  { q: 'Can Revora make products under our own brand?', a: 'Yes. Revora manufactures under your label (third-party manufacturing) or supplies products under the Revora brand.' },
  {
    q: 'How do I start a contract manufacturing project?',
    a: `Send the enquiry form on this page, or email depot@revorahealthcare.com, with your product and volumes. The team then discusses formulation, packs and timelines, agrees commercials and a quality agreement, and starts production with QC release.`,
  },
];

export const PARTNER_FAQS: Faq[] = [
  { q: 'Who can become a Revora channel partner?', a: 'Distributors, stockists and institutional suppliers can apply to carry Revora’s range in their territory.' },
  { q: 'Which states does Revora cover?', a: `Revora’s network covers ${DOMESTIC_NETWORK.length} states and territories in India: ${list(DOMESTIC_NETWORK.map((s) => s.name))}.` },
  { q: 'How do I apply for a Revora distributorship?', a: `Fill in the application form on this page, or call ${SITE.phone.label}. The business team then talks through your territory and terms before you start.` },
];

export const QUALITY_FAQS: Faq[] = [
  {
    q: 'What is WHO-GMP certification?',
    a: 'WHO-GMP stands for World Health Organization Good Manufacturing Practice. It is a set of standards for premises, equipment, staff, hygiene, testing and records, so that medicines are consistently produced to the right quality.',
  },
  { q: 'Where are Revora products made?', a: `Revora products are made at ${GMP}.` },
  { q: 'How is each batch checked?', a: 'Every batch is tested by the in-house quality control lab and released only after it passes.' },
  { q: 'Can I get copies of the certificates?', a: `Yes. Email ${SITE.email} and ask for certificate copies.` },
];

export const EXPORT_FAQS: Faq[] = [
  {
    q: 'Which countries is Revora looking for partners in?',
    a: `Revora is appointing importers and distributors in ${GLOBAL_NETWORK.length} priority markets. Asia: ${list(GLOBAL_NETWORK.filter((c) => c.region === 'Asia').map((c) => c.name))}. Africa: ${list(GLOBAL_NETWORK.filter((c) => c.region === 'Africa').map((c) => c.name))}.`,
  },
  { q: 'Which products are available for export?', a: 'WHO-GMP formulations in four dosage forms: eye drops, ophthalmic ointments, nasal sprays, and tablets and capsules.' },
  { q: 'Does Revora help with product registration?', a: 'Yes. Revora prepares CTD-format dossiers for your market’s registration and works alongside your regulatory team.' },
  { q: 'How do I send an export enquiry?', a: 'Use the form on this page or email depot@revorahealthcare.com with your country, company and the products you need.' },
];
