import { FORMULATION_TOTAL } from '@/lib/formulations';
import { DOMESTIC_NETWORK, GLOBAL_NETWORK } from '@/lib/network';
import { getCatalogue } from '@/lib/sanity';
import { innovationName, SITE, SITE_URL } from '@/lib/seo';

/**
 * GET /llms.txt — a plain-text summary of the company and its pages for AI assistants (llmstxt.org).
 * Google doesn't use this file; it is here for other assistants. Built from the same data as the
 * pages, so it never goes out of date.
 */
export async function GET() {
  const { products, innovation } = await getCatalogue();
  const link = (name: string, path: string, about: string) => `- [${name}](${SITE_URL}${path}): ${about}`;
  const { address: a } = SITE;

  const text = [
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
    ...products.filter((p) => !p.seo?.noIndex).map((p) => link(p.name, `/products/${p.id}`, `${p.genericName}. ${p.summary}${/schedule h/i.test(p.schedule) ? ' Schedule H prescription drug.' : ''}`)),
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
    '',
    'Medicine information here is a summary, not medical advice. Prescription medicines should be used only as directed by a doctor.',
    '',
  ].join('\n');

  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
