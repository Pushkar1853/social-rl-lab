import { useCallback, useState } from 'react';
import { Masthead } from './sections/Masthead';
import { HeroSection } from './sections/HeroSection';
import { ResearchIntroSection } from './sections/ResearchIntroSection';
import { BaselineSection } from './sections/BaselineSection';
import { SpotlightSection } from './sections/SpotlightSection';
import { ResponseExplorer } from './explorer/ResponseExplorer';
import { ProgrammeSection } from './sections/ProgrammeSection';
import { FooterSection } from './sections/FooterSection';

export function App() {
  // Default explorer record to 01-canberra
  const [selectedRecordId, setSelectedRecordId] = useState<string>('01-canberra');
  const [filterResetKey, setFilterResetKey] = useState<number>(0);

  const handleInspectCanberra = useCallback(() => {
    setFilterResetKey((k) => k + 1);
    setSelectedRecordId('01-canberra');
    const el = document.getElementById('explorer');
    if (el) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, []);

  return (
    <>
      <Masthead />
      <main>
        <HeroSection />
        <ResearchIntroSection />
        <BaselineSection />
        <SpotlightSection onInspectCanberra={handleInspectCanberra} />
        <ResponseExplorer
          selectedId={selectedRecordId}
          onSelectId={setSelectedRecordId}
          filterResetKey={filterResetKey}
        />
        <ProgrammeSection />
      </main>
      <FooterSection />
    </>
  );
}
