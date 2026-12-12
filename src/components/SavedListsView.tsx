import React, { useMemo, useState } from 'react';
import {
  Clock,
  Download,
  ExternalLink,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { BoogleResult } from '../types';
import { downloadCollectionAsMarkdown, downloadResultAsMarkdown } from '../utils/download';

interface SavedListsViewProps {
  mode: 'searches' | 'favourites';
  items: BoogleResult[];
  favourites: BoogleResult[];
  onOpenSaved: (result: BoogleResult) => void;
  onReSearch: (query: string) => void;
  onToggleFavourite: (result: BoogleResult) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onGoHome: () => void;
}

export const SavedListsView: React.FC<SavedListsViewProps> = ({
  mode,
  items,
  favourites,
  onOpenSaved,
  onReSearch,
  onToggleFavourite,
  onRemoveItem,
  onClearAll,
  onGoHome,
}) => {
  const [filterText, setFilterText] = useState('');

  const favQueries = useMemo(
    () => new Set(favourites.map((f) => f.query.trim().toLowerCase())),
    [favourites]
  );

  const filteredItems = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.query.toLowerCase().includes(q) ||
        item.directAnswer.toLowerCase().includes(q) ||
        item.keyPoints.some((kp) => kp.toLowerCase().includes(q))
    );
  }, [items, filterText]);

  const title = mode === 'favourites' ? 'Favourites' : 'Recent Searches';
  const subtitle =
    mode === 'favourites'
      ? 'Starred Boogle queries and saved answers available anytime, even offline.'
      : 'Your recent Boogle searches with cached answers ready to reopen or re-search.';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => downloadCollectionAsMarkdown(items, title)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export All (.md)</span>
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear All</span>
            </button>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="mt-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={`Filter ${title.toLowerCase()}...`}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500">
            {mode === 'favourites' ? <Star className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            {mode === 'favourites' ? 'No favourites saved yet' : 'No recent searches yet'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {mode === 'favourites'
              ? 'Search anything on Boogle It and click "Save Favourite" on Boogle\'s Answer to keep it here for offline reading.'
              : 'Run your first query on Boogle It to see your search history and cached Boogle answers here.'}
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Search className="h-4 w-4" />
            <span>Start Searching</span>
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No saved entries match &ldquo;{filterText}&rdquo;.
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {filteredItems.map((item) => {
            const starred = favQueries.has(item.query.trim().toLowerCase());
            const dateLabel = new Date(item.searchedAt).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            });

            return (
              <li
                key={item.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors first:rounded-t-2xl last:rounded-b-2xl"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onOpenSaved(item)}
                    className="text-left text-base sm:text-lg font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400 transition-colors"
                  >
                    {item.query}
                  </button>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                    {item.directAnswer}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{dateLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.keyPoints.length} key points</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.sources.length} sources</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSaved(item)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>View Answer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onReSearch(item.query)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>Refresh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavourite(item)}
                    aria-label={starred ? 'Remove from favourites' : 'Add to favourites'}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        starred ? 'fill-amber-400 text-amber-500' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadResultAsMarkdown(item)}
                    aria-label="Download answer as Markdown"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label="Delete item"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 hover:border-red-200 dark:hover:text-red-400 dark:hover:border-red-900 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
