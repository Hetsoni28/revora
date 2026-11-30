'use client';

import { useState } from 'react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Intro, introSeen } from './intro';
import { LandingHero } from './hero';
import { BrandMarquee, Manifesto } from './marquee-manifesto';
import { Pillars } from './pillars';
import { Portfolio } from './portfolio';
import { BusinessAreas } from './business-areas';
import { Plant } from './plant';
import { FounderSection } from './founder';
import { ContactBand } from './contact-band';

/**
 * Revora Healthcare — landing page.
 * Section order: Intro → Hero → Brand marquee → Philosophy → Why Revora →
 * Portfolio (pinned horizontal rail) → Business areas → Plant → Leadership (Founder) → Contact → Footer.
 */
export function LandingPage() {
  // On a first visit the hero waits behind the intro, then plays its entrance as the drop's ripple
  // opens onto it (a fresh key replays it). Only animation timing depends on this, never markup,
  // so hydration is safe.
  const [hero, setHero] = useState(() => ({ key: 0, delay: introSeen() ? 0.1 : 3600 }));

  return (
    <>
      {/* replay the hero only if it was waiting for the intro (returning visitors already saw it play) */}
      <Intro onReveal={() => setHero((h) => (h.delay > 100 ? { key: h.key + 1, delay: 0 } : h))} />
      <Navbar />
      <main id="main" tabIndex={-1} className="flex flex-col overflow-x-clip">
        <LandingHero key={hero.key} startDelay={hero.delay} />
        <BrandMarquee />
        <Manifesto />
        <Pillars />
        <Portfolio />
        <BusinessAreas />
        <Plant />
        <FounderSection />
        <ContactBand />
      </main>
      <Footer />
    </>
  );
}
