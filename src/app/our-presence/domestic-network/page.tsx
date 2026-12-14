import type { Metadata } from 'next';
import { breadcrumbLd, pageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/json-ld';
import { FaqSection } from '@/components/ui/faq-section';
import { DOMESTIC_FAQS } from '@/lib/faqs';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { DOMESTIC_NETWORK } from '@/lib/network';
import { DomesticClient } from './domestic-client';

export const metadata: Metadata = pageMetadata({
  title: 'Domestic Network — Launch States in India',
  // the number of states comes from lib/network.ts, so it stays in step with the map (the names are on the page)
  description: `Revora Healthcare’s network of doctors, hospitals, pharmacies and distributors covers ${DOMESTIC_NETWORK.length} states in India, run from Ahmedabad, Gujarat.`,
  path: '/our-presence/domestic-network',
  keywords: ['eye drops supplier India', 'ophthalmic products for hospitals', 'eye care distributor India'],
});

const breadcrumbs = breadcrumbLd([['Home', '/'], ['Our Presence', '/our-presence'], ['Domestic Network', '/our-presence/domestic-network']]);

export default function DomesticNetworkPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F6F9FC]">
      <Navbar />
      <main id="main" tabIndex={-1} className="flex-1">
        <JsonLd data={breadcrumbs} />
        <DomesticClient />
        <FaqSection items={DOMESTIC_FAQS} aside="For doctors, hospitals, pharmacies and institutions." />
      </main>
      <Footer />
    </div>
  );
}
