import React, { useCallback, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Download,
  Moon,
  Search,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import { BoogleAnswerView } from './components/BoogleAnswerView';
import { BoogleLogo } from './components/BoogleLogo';
import { InstallModal } from './components/InstallModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SavedListsView } from './components/SavedListsView';
import { SearchBar } from './components/SearchBar';
import { TopBar } from './components/TopBar';
import { useBoogleStorage } from './hooks/useBoogleStorage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import type { BoogleResult, BoogleView } from './types';

const LUCKY_QUERIES = [
  'Why do octopuses have three hearts?',
  'How does the James Webb Space Telescope see back in time?',
  'What caused the Bronze Age collapse?',
  'How do noise-canceling headphones work?',
  'What is the deepest known point in the ocean and what lives there?',
  'How do bees communicate through the waggle dance?',
];

const STARTER_QUERIES = [
  'How do quantum computers work?',
  'Best places to visit in Kyoto',
  'Latest breakthroughs in solar energy',
  'How to brew pour-over coffee',
];

export default function App() {
  const {
    searches,
    favourites,
    theme,
    toggleTheme,
    addSearch,
    removeSearch,
    clearSearches,
    isFavourite,
    toggleFavourite,
    removeFavourite,
    clearFavourites,
  } = useBoogleStorage();

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const [view, setView] = useState<BoogleView>('home');
  const [queryInput, setQueryInput] = useState('');
  const [activeResult, setActiveResult] = useState<BoogleResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const runSearch = useCallback(
    async (
      rawQuery: string,
      followUpContext?: { previousQuery: string; previousAnswer: string }
    ) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return;

      setQueryInput(trimmed);
      setView('results');
      setErrorMsg(null);

      if (!navigator.onLine) {
        const cached =
          favourites.find((f) => f.query.toLowerCase() === trimmed.toLowerCase()) ||
          searches.find((s) => s.query.toLowerCase() === trimmed.toLowerCase());
        if (cached) {
          setActiveResult(cached);
          return;
        }
        setErrorMsg(
          'You are currently offline. Live Boogle searches require a connection, or you can open any saved item from Favourites or Searches.'
        );
        return;
      }

      setIsLoading(true);
      try {
        const response = await fetch('/api/boogle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: trimmed,
            followUpContext,
          }),
        });

        const data = (await response.json()) as BoogleResult & { error?: string };
        if (!response.ok) {
          throw new Error(data?.error || `Search failed with status ${response.status}`);
        }

        const resultWithId: BoogleResult = {
          ...data,
          id:
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        };

        setActiveResult(resultWithId);
        addSearch(resultWithId);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to complete your Boogle search right now.';
        setErrorMsg(message);
      } finally {
        setIsLoading(false);
      }
    },
    [addSearch, favourites, searches]
  );

  const handleOpenSaved = useCallback((result: BoogleResult) => {
    setQueryInput(result.query);
    setActiveResult(result);
    setErrorMsg(null);
    setView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFeelingBoogly = () => {
    const randomQuery =
      LUCKY_QUERIES[Math.floor(Math.random() * LUCKY_QUERIES.length)];
    runSearch(randomQuery);
  };

  const handleOpenInstall = async () => {
    if (isInstallable && !isInstalled) {
      const accepted = await install();
      if (accepted) return;
    }
    setInstallModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 pb-16 md:pb-0">
      <TopBar
        activeView={view}
        hasActiveResult={!!activeResult || isLoading}
        searchesCount={searches.length}
        favouritesCount={favourites.length}
        isInstalled={isInstalled}
        onNavigate={(nextView) => {
          setView(nextView);
          if (nextView === 'home') {
            setErrorMsg(null);
          }
        }}
        onOpenInstall={handleOpenInstall}
      />

      {/* Persistent Results Search Toolbar */}
      {view === 'results' && (
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <SearchBar
                value={queryInput}
                onChange={setQueryInput}
                onSubmit={(q) => runSearch(q)}
                isLoading={isLoading}
                compact
                searches={searches}
                favourites={favourites}
                onOpenCachedResult={handleOpenSaved}
              />
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* HOME VIEW */}
        {view === 'home' && (
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <BoogleLogo size="hero" />
              <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-400 [text-wrap:balance]">
                Search anything on Boogle and get{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-200">
                  Boogle&apos;s Answer
                </span>{' '}
                with structured key points, facts, and saved offline access.
              </p>

              <div className="mt-8">
                <SearchBar
                  value={queryInput}
                  onChange={setQueryInput}
                  onSubmit={(q) => runSearch(q)}
                  isLoading={isLoading}
                  searches={searches}
                  favourites={favourites}
                  onOpenCachedResult={handleOpenSaved}
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleFeelingBoogly}
                  disabled={isLoading}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <span>I&apos;m Feeling Boogly</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenInstall}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors whitespace-nowrap"
                >
                  <Download className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span>{isInstalled ? 'Export Saved' : 'Install App'}</span>
                </button>
              </div>

              {/* Starter Queries */}
              <div className="mt-8">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                  Try asking Boogle
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {STARTER_QUERIES.map((sq) => (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => runSearch(sq)}
                      className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 hover:border-blue-300 hover:text-blue-600 dark:hover:border-blue-700 dark:hover:text-blue-400 transition-colors"
                    >
                      {sq}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 2-Column Favourites & Recent Searches Hub */}
            <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Favourites Panel */}
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-6">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Favourites
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('favourites')}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 whitespace-nowrap tabular-nums"
                  >
                    View all ({favourites.length})
                  </button>
                </div>

                {favourites.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    Star any Boogle&apos;s Answer to keep it pinned here for quick lookup and offline reading.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200/80 dark:divide-slate-800">
                    {favourites.slice(0, 4).map((fav) => (
                      <li key={fav.id} className="py-3 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => handleOpenSaved(fav)}
                          className="group block w-full text-left"
                        >
                          <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400 truncate">
                            {fav.query}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                            {fav.directAnswer}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Recent Searches Panel */}
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-6">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-500" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Recent Searches
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('searches')}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 whitespace-nowrap tabular-nums"
                  >
                    View all ({searches.length})
                  </button>
                </div>

                {searches.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    Your recent Boogle queries appear here with their full cached answers and key points.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200/80 dark:divide-slate-800">
                    {searches.slice(0, 4).map((item) => (
                      <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => handleOpenSaved(item)}
                          className="group block w-full text-left"
                        >
                          <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400 truncate">
                            {item.query}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                            {item.directAnswer}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}

        {/* RESULTS VIEW */}
        {view === 'results' && (
          <>
            {isLoading && (
              <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  <div className="space-y-6 lg:col-span-8">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-6 sm:p-8">
                      <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        Boogling the web &amp; preparing Boogle&apos;s Answer...
                      </div>
                      <div className="mt-2 h-7 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
                      <div className="mt-6 h-20 w-full rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
                      <div className="mt-6 space-y-3">
                        <div className="h-4 w-full rounded bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
                        <div className="h-4 w-11/12 rounded bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
                        <div className="h-4 w-4/5 rounded bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-6 lg:col-span-4">
                    <div className="h-48 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 animate-pulse" />
                    <div className="h-40 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 animate-pulse" />
                  </div>
                </div>
              </div>
            )}

            {!isLoading && errorMsg && (
              <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
                <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-base font-bold text-red-900 dark:text-red-200">
                        Boogle couldn&apos;t complete that search
                      </h2>
                      <p className="mt-1 text-sm text-red-800 dark:text-red-300">
                        {errorMsg}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => runSearch(queryInput)}
                          disabled={!isOnline}
                          className="min-h-[38px] rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          Try Again
                        </button>
                        <button
                          type="button"
                          onClick={() => setView('favourites')}
                          className="min-h-[38px] rounded-lg border border-red-200 dark:border-red-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50"
                        >
                          Open Saved Favourites
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {!isLoading && !errorMsg && activeResult && (
              <BoogleAnswerView
                result={activeResult}
                isFavourite={isFavourite(activeResult.query)}
                isLoading={isLoading}
                onToggleFavourite={toggleFavourite}
                onSearchQuery={(q, ctx) => runSearch(q, ctx)}
              />
            )}
          </>
        )}

        {/* SEARCHES HISTORY VIEW */}
        {view === 'searches' && (
          <SavedListsView
            mode="searches"
            items={searches}
            favourites={favourites}
            onOpenSaved={handleOpenSaved}
            onReSearch={(q) => runSearch(q)}
            onToggleFavourite={toggleFavourite}
            onRemoveItem={removeSearch}
            onClearAll={clearSearches}
            onGoHome={() => setView('home')}
          />
        )}

        {/* FAVOURITES VIEW */}
        {view === 'favourites' && (
          <SavedListsView
            mode="favourites"
            items={favourites}
            favourites={favourites}
            onOpenSaved={handleOpenSaved}
            onReSearch={(q) => runSearch(q)}
            onToggleFavourite={toggleFavourite}
            onRemoveItem={removeFavourite}
            onClearAll={clearFavourites}
            onGoHome={() => setView('home')}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Boogle It</span>
            <span aria-hidden="true">·</span>
            <span>Web-grounded answers &amp; offline-ready PWA</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark Mode</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light Mode</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (<= 15% mobile viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-14 grid-cols-4 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setView('home')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            view === 'home'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Search className="h-4 w-4" />
          <span>Search</span>
        </button>

        <button
          type="button"
          disabled={!activeResult}
          onClick={() => setView('results')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            !activeResult
              ? 'text-slate-300 dark:text-slate-700'
              : view === 'results'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Answer</span>
        </button>

        <button
          type="button"
          onClick={() => setView('searches')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium tabular-nums ${
            view === 'searches'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Searches ({searches.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setView('favourites')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium tabular-nums ${
            view === 'favourites'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Star className="h-4 w-4" />
          <span>Favourites ({favourites.length})</span>
        </button>
      </nav>

      <OfflineIndicator />

      <InstallModal
        isOpen={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstall={install}
        favourites={favourites}
        searches={searches}
      />
    </div>
  );
}
