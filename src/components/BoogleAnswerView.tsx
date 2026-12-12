import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileText,
  Globe,
  Search,
  Star,
} from 'lucide-react';
import type { BoogleResult, ResultFilterTab } from '../types';
import {
  downloadResultAsHtml,
  downloadResultAsMarkdown,
  formatResultMarkdown,
} from '../utils/download';

interface BoogleAnswerViewProps {
  result: BoogleResult;
  isFavourite: boolean;
  isLoading: boolean;
  onToggleFavourite: (result: BoogleResult) => void;
  onSearchQuery: (query: string, followUpContext?: { previousQuery: string; previousAnswer: string }) => void;
}

function renderInlineEmphasis(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const BoogleAnswerView: React.FC<BoogleAnswerViewProps> = ({
  result,
  isFavourite,
  isLoading,
  onToggleFavourite,
  onSearchQuery,
}) => {
  const [activeTab, setActiveTab] = useState<ResultFilterTab>('all');
  const [copied, setCopied] = useState(false);
  const [followUp, setFollowUp] = useState('');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatResultMarkdown(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUp.trim();
    if (!q || isLoading) return;
    setFollowUp('');
    onSearchQuery(q, {
      previousQuery: result.query,
      previousAnswer: result.directAnswer || result.boogleAnswer,
    });
  };

  const paragraphs = result.boogleAnswer
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const formattedDate = new Date(result.searchedAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const tabs: Array<{ id: ResultFilterTab; label: string }> = [
    { id: 'all', label: 'All Results' },
    { id: 'key-points', label: `Key Points (${result.keyPoints.length})` },
    { id: 'sources', label: `Web Sources (${result.sources.length})` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Interactive Segmented Filter Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div
          role="tablist"
          aria-label="Result sections"
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>Live Web Search</span>
          <span aria-hidden="true">·</span>
          <span>{formattedDate}</span>
          <span aria-hidden="true">·</span>
          <span>{result.sources.length} web sources</span>
        </div>
      </div>

      {/* Main 12-Column Search Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Primary Column: Boogle's Answer + Web Sources */}
        <div className="space-y-8 lg:col-span-8">
          {/* Boogle's Answer Card */}
          {(activeTab === 'all' || activeTab === 'key-points') && (
            <section
              aria-label="Boogle's Answer"
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                    Boogle&apos;s Answer
                  </p>
                  <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                    {result.query}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFavourite(result)}
                  aria-pressed={isFavourite}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    isFavourite
                      ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Star
                    className={`h-4 w-4 ${
                      isFavourite ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
                    }`}
                  />
                  <span>{isFavourite ? 'Favourited' : 'Save Favourite'}</span>
                </button>
              </div>

              {/* Direct Answer */}
              {activeTab === 'all' && result.directAnswer && (
                <div className="mt-6 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-white dark:bg-slate-950/60 p-5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Direct Summary
                  </div>
                  <p className="text-base sm:text-lg font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                    {renderInlineEmphasis(result.directAnswer)}
                  </p>
                </div>
              )}

              {/* Full Boogle's Answer Prose */}
              {activeTab === 'all' && paragraphs.length > 0 && (
                <div className="mt-6 space-y-4 text-[15px] sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 max-w-[72ch]">
                  {paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{renderInlineEmphasis(paragraph)}</p>
                  ))}
                </div>
              )}

              {/* Key Points */}
              {result.keyPoints.length > 0 && (
                <div className={activeTab === 'all' ? 'mt-8 pt-6 border-t border-slate-200 dark:border-slate-800' : 'mt-6'}>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                    Key Points
                  </h2>
                  <ol className="space-y-3">
                    {result.keyPoints.map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3.5 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300"
                      >
                        <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 pt-1 tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{renderInlineEmphasis(point)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Action Row: Copy & Download Offline */}
              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 dark:border-slate-800 pt-5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4 text-slate-500" />
                  )}
                  <span>{copied ? 'Copied Answer' : 'Copy Answer'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadResultAsMarkdown(result)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="h-4 w-4 text-slate-500" />
                  <span>Download (.md)</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadResultAsHtml(result)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4 text-slate-500" />
                  <span>Download (.html)</span>
                </button>
              </div>
            </section>
          )}

          {/* Web Search Results */}
          {(activeTab === 'all' || activeTab === 'sources') && (
            <section aria-label="Web Sources">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Web Search Results
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {result.sources.length} {result.sources.length === 1 ? 'source' : 'sources'}
                </span>
              </div>

              {result.sources.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500 dark:text-slate-400">
                  No external web links were attached to this answer. Try searching with more specific keywords to see web citations.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  {result.sources.map((source, idx) => (
                    <a
                      key={source.url}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-4 p-4 sm:p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                            {source.domain}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Result {idx + 1}</span>
                        </div>
                        <div className="mt-1 text-base font-semibold text-blue-600 group-hover:underline dark:text-blue-400">
                          {source.title}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">
                          {source.url}
                        </div>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Follow-Up Query Box */}
          <section aria-label="Ask a follow-up" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Ask Boogle a follow-up
            </h3>
            <form onSubmit={handleFollowUpSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                placeholder={`Follow up on "${result.query}"...`}
                className="flex-1 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !followUp.trim()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
              >
                <Search className="h-4 w-4" />
                <span>Boogle Follow-Up</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right Side Panel (Knowledge Panel Style) */}
        <aside className="space-y-6 lg:col-span-4">
          {/* Quick Facts */}
          {result.quickFacts.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                Quick Facts
              </h2>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.quickFacts.map((fact, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {fact.label}
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Boogle Search Queries */}
          {(result.boogleQueries ?? []).length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                Searched by Boogle
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Queries Boogle ran to verify this answer
              </p>
              <div className="space-y-2">
                {(result.boogleQueries ?? []).map((bq, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSearchQuery(bq)}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-left text-sm text-slate-700 dark:text-slate-300 hover:border-blue-300 hover:bg-blue-50/40 dark:hover:border-blue-800 dark:hover:bg-blue-950/30 transition-colors"
                  >
                    <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{bq}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Related Searches */}
          {result.relatedQueries.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                People Also Boogle
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.relatedQueries.map((rq, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSearchQuery(rq)}
                    className="flex w-full items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-left text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                  >
                    <span className="line-clamp-2">{rq}</span>
                    <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
