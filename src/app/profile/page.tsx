import type { Metadata } from 'next';
import { breadcrumbLd, pageMetadata, productListLd } from '@/lib/seo';
import { getCatalogue } from '@/lib/sanity';
import { JsonLd } from '@/components/seo/json-ld';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { ProfileClient } from './profile-client';

export const metadata: Metadata = pageMetadata({
  title: 'Company Profile & Product Portfolio',
  description:
    'Revora Healthcare Private Limited at a glance: registered office in Ahmedabad, WHO-GMP manufacturing and the full product list.',
  path: '/profile',
  keywords: ['Revora Healthcare company profile', 'Revora Healthcare Ahmedabad', 'ophthalmic product list'],
});

const breadcrumbs = breadcrumbLd([['Home', '/'], ['About Us', '/about'], ['Profile', '/profile']]);

export default async function ProfilePage() {
  const { products } = await getCatalogue();
  return (
    <div className="flex min-h-screen flex-col bg-[#F6F9FC]">
      <Navbar />
      <main id="main" tabIndex={-1} className="flex-1">
        <JsonLd data={[breadcrumbs, productListLd('Revora Healthcare product portfolio', products.map((p) => ({ name: p.name, path: `/products/${p.id}` })))]} />
        <ProfileClient />
      </main>
      <Footer />
    </div>
  );
}
