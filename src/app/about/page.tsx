import type { Metadata } from 'next';
import { breadcrumbLd, pageLd, pageMetadata } from '@/lib/seo';
import { aboutFaqs } from '@/lib/faqs';
import { getCatalogue } from '@/lib/sanity';
import { JsonLd } from '@/components/seo/json-ld';
import { FaqSection } from '@/components/ui/faq-section';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { AboutClient } from './about-client';

export const metadata: Metadata = pageMetadata({
  title: 'About Us — New Name, Proven Experience',
  description:
    'Revora Healthcare, incorporated in Ahmedabad in 2026, brings 15+ years of pharmaceutical leadership: specialty brands, WHO-GMP manufacturing and export.',
  path: '/about',
  keywords: ['about Revora Healthcare', 'ophthalmic company Ahmedabad', 'eye care company Gujarat'],
});

const breadcrumbs = breadcrumbLd([['Home', '/'], ['About Us', '/about']]);

export default async function AboutPage() {
  const { products } = await getCatalogue();
  return (
    <div className="flex min-h-screen flex-col bg-[#F6F9FC]">
      <Navbar />
      <main id="main" tabIndex={-1} className="flex-1">
        <JsonLd data={[breadcrumbs, pageLd('AboutPage', 'About Revora Healthcare', '/about')]} />
        <AboutClient />
        <FaqSection items={aboutFaqs(products)} aside="The short answers about who we are, what we make and where to find us." />
      </main>
      <Footer />
    </div>
  );
}
