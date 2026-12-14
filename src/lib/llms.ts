import type { Catalogue } from '@/lib/catalogue';
import {
  aboutFaqs,
  CAREERS_FAQS,
  DOMESTIC_FAQS,
  EXPORT_FAQS,
  innovationFaqs,
  MANUFACTURING_FAQS,
  PARTNER_FAQS,
  productFaqs,
  profileFaqs,
  QUALITY_FAQS,
  type Faq,
} from '@/lib/faqs';
import { FORMULATION_TOTAL, FORMULATIONS } from '@/lib/formulations';
import { DOMESTIC_NETWORK, GLOBAL_NETWORK } from '@/lib/network';
import { innovationName, SITE, SITE_URL } from '@/lib/seo';

/**
 * The text of /llms.txt and /llms-full.txt (llmstxt.org): plain-text versions of the site for AI
 * assistants. Google doesn't use them. Built from the same data as the pages, so they never go out
 * of date.
 */
const NOTE = 'Medicine information here is a summary, not medical advice. Prescription medicines should be used only as directed by a doctor.';

/** The short version: key facts and links. */
export const llmsText = (catalogue: Catalogue) => [summary(catalogue), '', `Full version: ${SITE_URL}/llms-full.txt`, '', NOTE, ''].join('\n');

function summary(catalogue: Catalogue) {
  const { products, innovation } = catalogue;
  const link = (name: string, path: string, about: string) => `- [${name}](${SITE_URL}${path}): ${about}`;
  const { address: a } = SITE;

  return [
    `# ${SITE.name}`,
    '',
    `> ${SITE.legalName} is a pharmaceutical company based in Ahmedabad, Gujarat, India. It markets its own eye-care brands, manufactures medicines for other companies at a WHO-GMP certified facility, and offers thermal and field-care products.`,
    '',
    '## Key facts',
    `- Legal name: ${SITE.legalName}`,
    '- Incorporated: 10 March 2026, Ahmedabad',
    `- ${SITE.founder.title}: ${SITE.founder.name}`,
    `- Registered office: ${a.streetAddress}, ${a.addressLocality}, ${a.addressRegion} ${a.postalCode}, India`,
    '- Manufacturing: WHO-GMP certified facility, Paonta Sahib, Himachal Pradesh',
    `- Contract manufacturing: ${FORMULATION_TOTAL} approved formulations (eye drops, ointments, nasal sprays, tablets and capsules)`,
    `- Network in India: ${DOMESTIC_NETWORK.length} states. Export: appointing partners in ${GLOBAL_NETWORK.length} priority markets in Asia and Africa`,
    `- Contact: ${SITE.phone.label}, ${SITE.email}`,
    '',
    '## Medicines and nutrition',
    ...products.filter((p) => !p.seo?.noIndex).map((p) => link(p.name, `/products/${p.id}`, `${p.genericName}. ${p.summary}${isPrescription(p.schedule) ? ' Schedule H prescription drug.' : ''}`)),
    '',
    '## Thermal and field-care products',
    ...innovation.filter((p) => !p.seo?.noIndex).map((p) => link(innovationName(p), `/innovation/${p.id}`, p.description)),
    '',
    '## Company',
    link('About', '/about', 'The company, its founder and common questions'),
    link('Company profile', '/profile', 'Company details and the full product portfolio'),
    link('Quality and certifications', '/certifications', 'WHO-GMP manufacturing and batch release'),
    link('Third-party manufacturing (CDMO)', '/manufacturing', 'Dosage forms, approved formulations and how to start a project'),
    link('Channel partners', '/channel-partner', 'Distributorship in India'),
    link('Export', '/our-presence/global-network', 'Priority markets and importer partnerships'),
    link('Contact', '/contact', 'Address, phone, email and enquiry form'),
    link('Report a side effect', '/pharmacovigilance-policy', 'Drug safety reporting'),
  ].join('\n');
}

const isPrescription = (schedule: string) => /schedule h/i.test(schedule);
const answers = (faqs: Faq[]) => faqs.flatMap((f) => [`**${f.q}**`, f.a, '']);

/**
 * The full version: the summary, then every product, the questions and answers from the company
 * pages, and the approved formulations. The uses, composition and dosage of Schedule H medicines are
 * left out on purpose: on the site they sit behind the healthcare-professional question (HcpGate).
 */
export function llmsFullText(catalogue: Catalogue) {
  const products = catalogue.products.filter((p) => !p.seo?.noIndex);
  const innovation = catalogue.innovation.filter((p) => !p.seo?.noIndex);

  return [
    summary(catalogue),
    '',
    '# Products in detail',
    '',
    ...products.flatMap((p) => [
      `## ${p.name}`,
      `${SITE_URL}/products/${p.id}`,
      '',
      ...(isPrescription(p.schedule)
        ? [
            `${p.genericName}. ${p.summary}`,
            `Pack: ${p.volume}. Schedule H prescription drug: sold by retail only on the prescription of a Registered Medical Practitioner. Details for healthcare professionals are on the product page.`,
            '',
          ]
        : answers(productFaqs(p, products.filter((o) => o.categorySlug === p.categorySlug)))),
    ]),
    ...innovation.flatMap((p) => [`## ${innovationName(p)}`, `${SITE_URL}/innovation/${p.id}`, '', p.description, '', ...answers(innovationFaqs(p, catalogue.innovation))]),
    '# Questions and answers',
    '',
    ...(
      [
        ['About Revora', aboutFaqs(products)],
        ['Company profile', profileFaqs(catalogue)],
        ['Quality', QUALITY_FAQS],
        ['Manufacturing', MANUFACTURING_FAQS],
        ['Channel partners', PARTNER_FAQS],
        ['Domestic network', DOMESTIC_FAQS],
        ['Export', EXPORT_FAQS],
        ['Careers', CAREERS_FAQS],
      ] as [string, Faq[]][]
    ).flatMap(([title, faqs]) => [`## ${title}`, '', ...answers(faqs)]),
    `# Approved formulations for contract manufacturing (${FORMULATION_TOTAL})`,
    '',
    ...Object.values(FORMULATIONS)
      .flat()
      .flatMap((l) => [`## ${l.label}`, '', ...l.items.map((i) => `- ${i}`), '']),
    NOTE,
    '',
  ].join('\n');
}
