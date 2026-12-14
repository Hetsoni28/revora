import type { MetadataRoute } from 'next';
import { getCatalogue } from '@/lib/sanity';
import { SITE_URL } from '@/lib/seo';

/** Pages without a product behind them, most important first. */
const PAGES = [
  '/about',
  '/profile',
  '/manufacturing',
  '/certifications',
  '/innovation',
  '/channel-partner',
  '/contact',
  '/our-presence',
  '/our-presence/domestic-network',
  '/our-presence/global-network',
  '/philosophy',
  '/careers',
  '/pharmacovigilance-policy',
  '/privacy-policy',
  '/terms-of-use',
  '/cookie-policy',
];

/** Next.js writes image addresses into the XML as they are; a bare & makes the whole sitemap unreadable. */
const xml = (url: string) => url.replace(/&(?!amp;)/g, '&amp;');

/**
 * /sitemap.xml — every public page, products included.
 * Dates are only given where they're real (products: last edited in Studio). Google ignores a
 * sitemap's dates once they prove wrong, so the other pages simply have none.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, innovation } = await getCatalogue();
  const item = (base: string) => (p: { id: string; image: string; updatedAt?: string }) => ({
    url: `${SITE_URL}${base}/${p.id}`,
    ...(p.updatedAt && { lastModified: p.updatedAt }),
    images: [xml(p.image)],
  });

  return [
    { url: `${SITE_URL}/` },
    ...products.filter((p) => !p.seo?.noIndex).map(item('/products')),
    ...innovation.filter((p) => !p.seo?.noIndex).map(item('/innovation')),
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path}` })),
  ];
}
