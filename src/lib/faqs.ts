import type { Catalogue, Product } from '@/lib/catalogue';
import { FORMULATIONS, FORMULATION_TOTAL } from '@/lib/formulations';
import type { InnovationProduct } from '@/lib/innovation-products';
import { DOMESTIC_NETWORK, GLOBAL_NETWORK } from '@/lib/network';
import { innovationName, SITE } from '@/lib/seo';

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
const lower = (s: string) => (/^(A |[A-Z][a-z])/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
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

/**
 * An innovation product: the questions written in Studio, plus answers built from its other Studio
 * fields. A built answer is left out when Studio already has a question on the same thing.
 * `siblings`: the other products in the same range.
 */
export function innovationFaqs(p: InnovationProduct, siblings: InnovationProduct[]): Faq[] {
  const name = innovationName(p);
  const asked = (about: RegExp) => p.faqs.some((f) => about.test(f.q));
  const steps = p.features.filter((f) => /^step \d/i.test(f.label));
  // a feature is a label and a value: "Heats up to" + "36°C – 42°C", "Safe &" + "Odourless", "Quick donning" ("Under 30 seconds")
  const features = p.features
    .filter((f) => !steps.includes(f) && f.label !== 'Simple')
    .map((f) => (/(&| to|lasts)$/.test(f.label) ? `${f.label} ${lower(f.value)}` : `${f.label} (${lower(f.value)})`))
    .map(lower);
  const others = siblings.filter((s) => s.id !== p.id && s.category === p.category);
  const range = `${p.category.toLowerCase()} range`;
  // a pack line that only repeats the tagline says nothing about the contents
  const inPack = p.includes?.length ? list(p.includes.map(lower)) : p.tagline.startsWith(p.pack) ? '' : p.pack;
  const built = {
    what: { q: `What is the ${name}?`, a: `The ${name} is part of Revora Healthcare’s ${range}. ${sentence(p.description)}` },
    how: steps.length > 0 && !asked(/how (do|does).*(use|work)/i) && { q: `How do I use the ${name}?`, a: `In ${steps.length} steps: ${list(steps.map((s) => lower(s.value)), 'then')}.` },
    features: features.length > 1 && { q: `What are the main features of the ${name}?`, a: `Main features of the ${name}: ${features.join('; ')}.` },
    who: p.uses.length > 0 && !asked(/who/i) && { q: `Who is the ${name} for?`, a: `It is made for: ${list(p.uses.map((u) => lower(u.label)))}.` },
    pack: !!inPack && !asked(/what (is|comes) in|how many/i) && { q: `What comes in the box?`, a: `The ${name} box contains ${sentence(lower(inPack))}` },
    range: others.length > 0 && {
      q: `Which other products are in Revora’s ${range}?`,
      a: others.map((o) => `${innovationName(o)} (${lower(o.pack)}): ${sentence(lower(o.description))}`).join(' '),
    },
    buy: { q: `How can I order the ${name}?`, a: `Call ${SITE.phone.label} or email ${SITE.email} with the quantity and your city. Distributors can apply to stock it at revorahealthcare.com/channel-partner.` },
  };
  return [built.what, ...p.faqs, built.how, built.features, built.who, built.pack, built.range, built.buy].filter((f): f is Faq => !!f);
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
  {
    q: 'Who issues a WHO-GMP certificate in India?',
    a: 'India’s drug regulatory authorities issue it after inspecting the factory. The World Health Organization writes the guidelines but does not certify factories itself.',
  },
  { q: 'Why does GMP matter for eye drops?', a: 'Eye drops go straight onto the eye, so they have to be sterile. GMP covers the clean areas, filling, testing and records that keep them that way.' },
  { q: 'Where are Revora products made?', a: `Revora products are made at ${GMP}. It is a multi-dosage facility for sterile eye drops, ointments, nasal sprays and tablets, with its own quality control lab.` },
  { q: 'How is each batch checked?', a: 'Every batch is tested by the in-house quality control lab and released only after it passes.' },
  { q: 'Can I get copies of the certificates?', a: `Yes. Email ${SITE.email} and ask for certificate copies.` },
];

export const profileFaqs = ({ products, categories, innovation }: Catalogue): Faq[] => [
  {
    q: 'What are Revora Healthcare’s lines of business?',
    a: 'Three: its India business (ophthalmic and nutrition brands, orthopaedic products it distributes, and the thermal range), manufacturing for partners under WHO-GMP, and an international business that is seeking importers and distributors in Asia and Africa.',
  },
  ...(products.length
    ? [
        {
          q: 'Which therapy areas does Revora cover?',
          a: categories
            .map((c) => ({ c, names: products.filter((p) => p.categorySlug === c.slug).map((p) => p.name) }))
            .filter((x) => x.names.length)
            .map((x) => `${x.c.shortName}: ${list(x.names)}.`)
            .join(' '),
        },
      ]
    : []),
  ...(innovation.length ? [{ q: 'What is the Revora Innovation range?', a: `Products for tough conditions rather than medicines: ${list(innovation.map(innovationName))}.` }] : []),
  { q: 'Is Revora Healthcare a registered company?', a: `Yes. ${SITE.legalName} was incorporated on 10 March 2026. Its registered office is at ${OFFICE}.` },
  { q: 'How do I get the company profile for a tender or registration?', a: `Email ${SITE.email}, ask for the company profile and say what it is for.` },
];

export const DOMESTIC_FAQS: Faq[] = [
  {
    q: 'Who does Revora supply in India?',
    a: 'Doctors, hospitals and eye clinics, pharmacies, distributors and stockists, and institutions including government and the armed forces.',
  },
  { q: 'What support do doctors get?', a: 'Product literature, samples on request and a medical representative. Samples go only to verified medical practitioners and healthcare facilities, and can be requested from any product page.' },
  { q: 'How can a hospital or eye clinic buy Revora products?', a: `Revora offers institutional supply and rate cards on request. Call ${SITE.phone.label} or email ${SITE.email}.` },
  { q: 'What does Revora offer pharmacies?', a: 'Consistent supply, easy re-ordering and packs in premium outer cartons.' },
  { q: 'Does Revora supply government tenders and defence?', a: 'Yes. Institutional buyers get key account management and the documentation needed for tenders, with products made under WHO-GMP.' },
  { q: 'What if Revora isn’t in my state yet?', a: `Distributors and stockists can apply to carry the range in a new territory at revorahealthcare.com/channel-partner. Today the network covers ${DOMESTIC_NETWORK.length} states and territories, run from Ahmedabad.` },
];

export const CAREERS_FAQS: Faq[] = [
  { q: 'Is Revora Healthcare hiring?', a: 'Revora doesn’t list fixed openings. Send your CV at any time, and the HR team will be in touch when there is a role that fits.' },
  { q: 'Which teams can I apply to?', a: 'Sales and marketing, manufacturing and QA/QC, export and international business, medical and regulatory, and accounts and administration.' },
  { q: 'Where are the jobs based?', a: 'At the head office in Ahmedabad, Gujarat, at the plant in Paonta Sahib, Himachal Pradesh, and in the field across India.' },
  { q: 'Can freshers apply?', a: 'Yes. Choose “Fresher” under experience in the application form.' },
  { q: 'How do I apply?', a: 'Fill in the form on this page and attach your CV as a PDF or Word file of up to 4 MB, or email it to hr@revorahealthcare.com.' },
  { q: 'What happens after I apply?', a: 'There are four steps: you send your CV, we have a first conversation, you meet the team, and then you join.' },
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
