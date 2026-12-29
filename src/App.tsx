import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import CirculationWeatherBackground from './components/CirculationWeatherBackground';
import TabSkeleton from './components/TabSkeleton';
import TabErrorBoundary from './components/TabErrorBoundary';
import { DEFAULT_WEATHER } from './data/defaultWeather';
import { WeatherState } from './types';
import { getThemeStyles } from './lib/theme';
import { stopAllAudio } from './lib/stopAllAudio';
import type { WhereAreWeResult } from './lib/whereAreWe';
import { runWhenIdle, runAfterFirstPaint } from './lib/deferredWork';
import { primeSpeechEngine, warmSpeechVoicesFromGesture, hydrateSavedVoiceCache } from './lib/stationSpeech';
import { EntitlementProvider, useEntitlement } from './lib/EntitlementContext';
import { FormingProvider } from './lib/forming/FormingContext';
import { GeoProvider, useGeo } from './lib/GeoContext';
import { dismissBootSplash } from './components/BootSplashFallback';
import MembershipButton from './components/MembershipButton';
import AddToHomePrompt from './components/AddToHomePrompt';
import SomaticTabView from './components/SomaticTabView';
import PrescriptionTrail from './components/PrescriptionTrail';
import ChamberIntro from './components/ChamberIntro';
import { dismissAddToHome, shouldOfferAddToHome } from './lib/addToHome';
import { initHarness } from './lib/harness';
import { unlockAudioContext } from './lib/audioEngine';
import PracticeInstrumentNav, { PracticeInstrument } from './components/PracticeInstrumentNav';
import { LiturgicalHoursRail } from './components/LiturgicalHoursHome';
import type { LiturgicalHour } from './components/LiturgicalHoursHome';

const SunIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-accent fill-current" aria-hidden>
    <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z" />
  </svg>
);

const FrequencyTherapy = lazy(() => import('./components/FrequencyTherapy'));
const LightTherapy = lazy(() => import('./components/LightTherapy'));
const ClassicalMusic = lazy(() => import('./components/ClassicalMusic'));
const SolarRay = lazy(() => import('./components/SolarRay'));
const ShinrinYoku = lazy(() => import('./components/ShinrinYoku'));
const TheTender = lazy(() => import('./components/TheTender'));
const BibleReader = lazy(() => import('./components/BibleReader'));

/** Prefetch tab chunks after navigation — never on initial paint. */
function prefetchTabWhenIdle(tab: 'therapy' | 'rhythms' | 'tender') {
  const run = () => {
    if (tab === 'therapy') {
      void import('./components/FrequencyTherapy');
      void import('./components/LightTherapy');
      void import('./components/ClassicalMusic');
    } else if (tab === 'rhythms') {
      void import('./components/SolarRay');
      void import('./components/ShinrinYoku');
    } else {
      void import('./components/TheTender');
    }
  };
  runWhenIdle(run, 4000);
}

const getThemeForNow = (): 'day' | 'night' => {
  const h = new Date().getHours();
  return h >= 6 && h < 18 ? 'day' : 'night';
};

/** Threshold — home section returned to after backgrounding. */
const THRESHOLD_TAB = 'today' as const;
type LegacyTab = 'somatic' | 'therapy' | 'rhythms' | 'tender';
type AppTab = 'today' | 'look' | 'practice' | 'history' | 'tender';

function PersistentDaymarkScope({
  weather,
  children,
}: {
  weather: WeatherState;
  children: React.ReactNode;
}) {
  const { can } = useEntitlement();

  if (!can('nascimento')) return <>{children}</>;

  return (
    <FormingProvider
      weather={weather}
      conditionsSummary={weather.fieldNote}
      active
    >
      {children}
    </FormingProvider>
  );
}

/** Legacy tab ids (prescriptions, offices, conditions) → locked IA sections. */
function sectionForLegacyTab(tab: LegacyTab): AppTab {
  switch (tab) {
    case 'somatic':
      return 'look';
    case 'therapy':
    case 'rhythms':
      return 'practice';
    default:
      return 'tender';
  }
}

async function resolvePlace(coords?: { lat: number; lon: number }): Promise<WhereAreWeResult> {
  const { whereAreWe } = await import('./lib/whereAreWe');
  return whereAreWe(new Date(), coords);
}

function AppBody() {
  const [currentTheme, setCurrentTheme] = useState<'day' | 'night'>('day');
  const [manualOverride, setManualOverride] = useState(false);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>(THRESHOLD_TAB);
  const [activeWeather, setActiveWeather] = useState<WeatherState>(DEFAULT_WEATHER);
  const [place, setPlace] = useState<WhereAreWeResult | null>(null);
  const [showAddToHome, setShowAddToHome] = useState(false);
  const [practiceInstrument, setPracticeInstrument] = useState<PracticeInstrument>('circadian');
  const [bibleHour, setBibleHour] = useState<LiturgicalHour | null>(null);
  const { geo } = useGeo();

  const refreshPlace = useCallback(() => {
    if (!geo) return;
    void resolvePlace({ lat: geo.lat, lon: geo.lon }).then(setPlace);
  }, [geo]);

  const transitionToTab = useCallback((id: AppTab) => {
    stopAllAudio();
    setActiveTab(id);
  }, []);

  const navigateLegacyTab = useCallback(
    (tab: LegacyTab) => {
      transitionToTab(sectionForLegacyTab(tab));
    },
    [transitionToTab],
  );

  const continueDaymarkWithBreath = useCallback(() => {
    setPracticeInstrument('breath');
    transitionToTab('practice');
    window.requestAnimationFrame(() => {
      document.getElementById('practice-active-instrument')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }, [transitionToTab]);

  const openBible = useCallback((hour: LiturgicalHour) => setBibleHour(hour), []);

  useEffect(() => {
    dismissBootSplash();
    void initHarness();
  }, []);

  useEffect(() => {
    let timeoutId: number | undefined;
    runAfterFirstPaint(() => {
      if (!shouldOfferAddToHome()) return;
      timeoutId = window.setTimeout(() => setShowAddToHome(true), 500);
    });
    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, []);

  const handleDismissAddToHome = useCallback(() => {
    dismissAddToHome();
    setShowAddToHome(false);
  }, []);

  useEffect(() => {
    runAfterFirstPaint(() => {
      void hydrateSavedVoiceCache();
    });
  }, []);

  useEffect(() => {
    const prime = () => {
      warmSpeechVoicesFromGesture();
      primeSpeechEngine();
      void unlockAudioContext();
    };
    window.addEventListener('pointerdown', prime, { once: true, passive: true });
    window.addEventListener('touchstart', prime, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', prime);
      window.removeEventListener('touchstart', prime);
    };
  }, []);

  useEffect(() => {
    runAfterFirstPaint(refreshPlace);
  }, [refreshPlace]);

  useEffect(() => {
    if (activeTab === THRESHOLD_TAB) return;
    refreshPlace();
  }, [activeTab, refreshPlace]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stopAllAudio();
        return;
      }
      refreshPlace();
      setActiveTab(THRESHOLD_TAB);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [refreshPlace]);

  useEffect(() => {
    setCurrentTime(new Date());
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeString = currentTime?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) ?? '--:--';
  const dateString = currentTime?.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) ?? '---';

  const toggleTheme = () => {
    setManualOverride(true);
    setCurrentTheme(prev => prev === 'night' ? 'day' : 'night');
  };

  useEffect(() => {
    if (manualOverride) return;
    setCurrentTheme(getThemeForNow());
    const id = setInterval(() => setCurrentTheme(getThemeForNow()), 60_000);
    return () => clearInterval(id);
  }, [manualOverride]);

  const handleStateChange = useCallback((state: WeatherState, _coords: [number, number][]) => {
    setActiveWeather(state);
  }, []);

  const isNight = currentTheme === 'night';
  const themeStyles = getThemeStyles(currentTheme);

  return (
    <div
      className={`hw-sfumato-shell min-h-screen w-full flex flex-col ${themeStyles.bg} ${themeStyles.text} theme-transition relative overflow-x-hidden`}
      id="app-root-container"
      data-active-office={place?.activeOffice ?? 'none'}
      data-office-state={place?.officeState ?? 'none'}
    >
      <CirculationWeatherBackground
        theme={currentTheme}
        intensity={activeTab === 'practice' || activeTab === 'tender' ? 'alive' : 'quiet'}
      />

      {showAddToHome && (
        <AddToHomePrompt
          currentTheme={currentTheme}
          themeStyles={themeStyles}
          onDismiss={handleDismissAddToHome}
        />
      )}

      {bibleHour && (
        <Suspense fallback={<TabSkeleton isNight={isNight} />}>
          <BibleReader
            open
            currentTheme={currentTheme}
            liturgicalHour={bibleHour}
            onClose={() => setBibleHour(null)}
          />
        </Suspense>
      )}

      <div className="relative z-10 flex flex-col flex-1 w-full max-w-5xl mx-auto px-6 md:px-10 lg:px-12">

        {/* Header */}
        <header
          className={`w-full py-6 sm:py-8 md:py-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 border-b ${themeStyles.border}`}
          id="app-header"
        >
          <a href="/" className="font-sans text-base underline underline-offset-4 py-2 sm:order-last sm:shrink-0">
            Back to the sky
          </a>
          <div className="flex items-center justify-between gap-3 w-full sm:hidden">
            <span className="hw-eyebrow tracking-[0.2em] opacity-40 shrink-0">human weather</span>
            <div className="flex items-center gap-2 shrink-0">
              <div className={`flex flex-col items-end ${themeStyles.textMuted}`}>
                <span className="font-mono text-[10px] font-medium tracking-wider leading-none">{timeString}</span>
                <span className="font-mono text-[10px] opacity-45 leading-none mt-1">{dateString}</span>
              </div>
              <button
                type="button"
                id="theme-toggle-btn-mobile"
                onClick={toggleTheme}
                className={`hw-pressable flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-sans font-medium tracking-wide transition-all cursor-pointer ${themeStyles.border} ${themeStyles.cardBg}`}
              >
                {isNight ? (
                  <span className="flex items-center gap-1 text-accent">
                    <MoonIcon /> Night
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-accent">
                    <SunIcon /> Day
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col text-left w-full min-w-0 sm:max-w-md sm:flex-1">
            <span className="hidden sm:block hw-eyebrow tracking-[0.25em] opacity-40 mb-3">human weather</span>
            <h1 className="font-serif text-4xl md:text-5xl font-medium tracking-tight leading-[1.1]">
              Human <span className="italic text-accent">Weather</span>
            </h1>
            <p className="font-sans text-lg md:text-xl italic opacity-70 mt-3 sm:mt-4 leading-relaxed max-w-prose">
              What is your weather right now?
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-2 sm:gap-3 shrink-0">
            <MembershipButton isNight={isNight} themeStyles={themeStyles} />
            <div className={`flex flex-col items-end px-3 border-r ${themeStyles.border}`}>
              <span className="font-mono text-xs font-medium tracking-wider leading-none">{timeString}</span>
              <span className="hw-meta opacity-45 leading-none mt-1">{dateString}</span>
            </div>
            <button
              type="button"
              id="theme-toggle-btn"
              onClick={toggleTheme}
              className={`hw-pressable flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-sans font-medium tracking-wide transition-all cursor-pointer ${themeStyles.border} ${themeStyles.cardBg}`}
            >
              {isNight ? (
                <span className="flex items-center gap-1.5 text-accent">
                  <MoonIcon /> Night
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-accent">
                  <SunIcon /> Day
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Navigation */}
        <nav className="w-full mt-8 md:mt-10" id="app-navigation-bar">
          <div role="tablist" aria-label="Human Weather sections" className={`flex flex-wrap gap-1 p-1 rounded-2xl border ${themeStyles.border} ${isNight ? 'bg-black/15' : 'bg-white/50'}`}>
            {([
              ['today', 'Today'],
              ['look', 'Look'],
              ['practice', 'Practice'],
              ['history', 'History'],
              ['tender', 'Tender'],
            ] as const).map(([id, label]) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                aria-controls="app-main-view"
                key={id}
                id={`tab-${id}-btn`}
                onClick={() => {
                  if (id === 'tender') void import('./components/TheTender');
                  else if (id === 'practice' && id !== activeTab) {
                    prefetchTabWhenIdle('therapy');
                    prefetchTabWhenIdle('rhythms');
                  }
                  transitionToTab(id);
                }}
                className={`hw-pressable flex-1 min-w-[calc(33.333%-6px)] sm:min-w-0 px-4 py-3.5 rounded-xl text-sm font-sans font-medium tracking-wide border transition-colors cursor-pointer ${
                  activeTab === id ? themeStyles.tabActive : themeStyles.tabInactive
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </nav>

        <LiturgicalHoursRail currentTheme={currentTheme} onOpen={openBible} />

        {/* Main views */}
        <main className="flex-1 w-full py-10 md:py-12 min-w-0" id="app-main-view">
          <PersistentDaymarkScope weather={activeWeather}>
            <PrescriptionTrail
              activeTab={activeTab === 'practice' ? 'therapy' : activeTab === 'tender' ? 'tender' : 'somatic'}
              activeWeather={activeWeather}
              currentTheme={currentTheme}
              onReturnStation={() => transitionToTab(THRESHOLD_TAB)}
            />

            {(activeTab === 'today' || activeTab === 'look' || activeTab === 'history') && (
              <SomaticTabView
                key={`station-${activeTab}`}
                section={activeTab}
                currentTheme={currentTheme}
                activeWeather={activeWeather}
                themeStyles={themeStyles}
                isNight={isNight}
                place={place}
                onStateChange={handleStateChange}
                onNavigateTab={navigateLegacyTab}
                onContinueToBreath={continueDaymarkWithBreath}
                onOpenBible={openBible}
              />
            )}

            {activeTab === 'practice' && (
              <SomaticTabView
                key="station-practice"
                section="practice"
                currentTheme={currentTheme}
                activeWeather={activeWeather}
                themeStyles={themeStyles}
                isNight={isNight}
                place={place}
                onStateChange={handleStateChange}
                onNavigateTab={navigateLegacyTab}
                onOpenBible={openBible}
                showPracticeBreathwork={practiceInstrument === 'breath'}
                practiceHeader={
                  <PracticeInstrumentNav
                    selected={practiceInstrument}
                    onSelect={instrument => {
                      stopAllAudio();
                      setPracticeInstrument(instrument);
                      window.requestAnimationFrame(() => {
                        document.getElementById('practice-active-instrument')?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      });
                    }}
                    currentTheme={currentTheme}
                  />
                }
              >
                {practiceInstrument !== 'breath' ? (
                  <div id="practice-active-instrument" className="hw-view-enter scroll-mt-6">
                    <Suspense fallback={<TabSkeleton isNight={isNight} />}>
                      <TabErrorBoundary isNight={isNight}>
                        {practiceInstrument === 'tones' ? (
                          <FrequencyTherapy currentTheme={currentTheme} />
                        ) : practiceInstrument === 'light' ? (
                          <LightTherapy currentTheme={currentTheme} />
                        ) : practiceInstrument === 'classical' ? (
                          <ClassicalMusic currentTheme={currentTheme} />
                        ) : practiceInstrument === 'nature' ? (
                          <ShinrinYoku currentTheme={currentTheme} />
                        ) : (
                          <SolarRay currentTheme={currentTheme} isActive />
                        )}
                      </TabErrorBoundary>
                    </Suspense>
                  </div>
                ) : null}
              </SomaticTabView>
            )}

            {activeTab === 'tender' && (
              <div
                key="tender-view"
                className="hw-view-enter w-full flex flex-col gap-8"
              >
                <ChamberIntro chamber="tender" currentTheme={currentTheme} />
                <Suspense fallback={<TabSkeleton isNight={isNight} />}>
                  <TabErrorBoundary isNight={isNight}>
                    <TheTender currentTheme={currentTheme} />
                  </TabErrorBoundary>
                </Suspense>
              </div>
            )}
          </PersistentDaymarkScope>
        </main>

        {/* Footer */}
        <footer className={`w-full py-10 md:py-12 border-t ${themeStyles.border} mt-6`} id="app-footer">
          <div className="max-w-sm mx-auto text-center mb-8 px-4">
            <p className="font-serif text-base italic opacity-50 mb-1">With gratitude</p>
            <p className="font-serif text-lg md:text-xl italic leading-snug opacity-75">
              Listen to your body's weather with curiosity and care.
            </p>
          </div>

          <div className={`flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-mono tracking-widest uppercase ${themeStyles.textMuted}`}>
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <span>Human Weather © 2026 · Weathergram™ Studio</span>
              <span className="opacity-50 mt-1.5 normal-case tracking-normal font-sans text-sm italic">An instrument for noticing. Not medical advice.</span>
            </div>
            <div className="flex flex-wrap gap-4 opacity-80">
              <a href="https://humanweather.app" className="hover:text-accent transition-colors">humanweather.app</a>
              <span>·</span>
              <a href="https://www.instagram.com/jpmbxp/" target="_blank" rel="noopener noreferrer">@jpmbxp</a>
              <a href="https://www.instagram.com/humanweathersocial/" target="_blank" rel="noopener noreferrer">@humanweathersocial</a>
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}

export default function App() {
  return (
    <EntitlementProvider>
      <GeoProvider>
        <AppBody />
      </GeoProvider>
    </EntitlementProvider>
  );
}
