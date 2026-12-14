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
  // On a first visit the hero sits behind the intro and replays its entrance (a fresh key) as the
  // drop's ripple opens onto it. Returning visitors see it play once, at first paint.
  const [hero, setHero] = useState(() => ({ key: 0, replay: !introSeen() }));

  return (
    <>
      {/* replay the hero only if it was waiting for the intro (returning visitors already saw it play) */}
      <Intro onReveal={() => setHero((h) => (h.replay ? { key: h.key + 1, replay: false } : h))} />
      <Navbar />
      <main id="main" tabIndex={-1} className="flex flex-col overflow-x-clip">
        <LandingHero key={hero.key} />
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
