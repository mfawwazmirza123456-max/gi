import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Search, Star, X } from 'lucide-react';
import type { BoogleResult } from '../types';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (query: string) => void;
  isLoading?: boolean;
  compact?: boolean;
  placeholder?: string;
  searches: BoogleResult[];
  favourites: BoogleResult[];
  onOpenCachedResult?: (result: BoogleResult) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  onSubmit,
  isLoading = false,
  compact = false,
  placeholder = 'Ask Boogle anything — searched live on the web...',
  searches,
  favourites,
  onOpenCachedResult,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    const favSet = new Set(favourites.map((f) => f.query.toLowerCase()));
    const combined: Array<{ item: BoogleResult; isFav: boolean }> = [];
    const seen = new Set<string>();

    for (const fav of favourites) {
      const key = fav.query.toLowerCase();
      if (!seen.has(key) && (!q || key.includes(q))) {
        seen.add(key);
        combined.push({ item: fav, isFav: true });
      }
    }
    for (const s of searches) {
      const key = s.query.toLowerCase();
      if (!seen.has(key) && (!q || key.includes(q))) {
        seen.add(key);
        combined.push({ item: s, isFav: favSet.has(key) });
      }
    }
    return combined.slice(0, 6);
  }, [value, searches, favourites]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    setIsFocused(false);
    onSubmit(trimmed);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={handleFormSubmit}
        className={`flex items-center gap-2 rounded-2xl border bg-white dark:bg-slate-900 transition-all ${
          isFocused
            ? 'border-blue-600 dark:border-blue-500 ring-4 ring-blue-600/10'
            : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
        } ${compact ? 'px-3.5 py-1.5 shadow-sm' : 'px-4 py-2 shadow-sm sm:px-5 sm:py-2.5'}`}
      >
        <Search className="h-5 w-5 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder={placeholder}
          aria-label="Search query"
          className={`w-full min-w-0 bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none ${
            compact ? 'text-sm sm:text-base py-1.5' : 'text-base sm:text-lg py-1.5'
          }`}
        />

        {value.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {!compact && value.length === 0 && (
          <kbd className="hidden sm:inline-flex items-center rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
            /
          </kbd>
        )}

        <button
          type="submit"
          disabled={isLoading || !value.trim()}
          className={`inline-flex min-h-[40px] items-center justify-center rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            compact ? 'px-4 py-2 text-sm' : 'px-5 py-2.5 text-sm sm:text-base'
          }`}
        >
          {isLoading ? 'Boogling...' : 'Boogle It'}
        </button>
      </form>

      {isFocused && suggestions.length > 0 && (
        <div
          role="listbox"
          aria-label="Saved searches and favourites"
          className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg"
        >
          <div className="border-b border-slate-100 dark:border-slate-800 px-4 py-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Favourites & Recent Searches
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {suggestions.map(({ item, isFav }) => (
              <li key={item.id}>
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors">
                  <button
                    type="button"
                    onClick={() => {
                      onChange(item.query);
                      setIsFocused(false);
                      onSubmit(item.query);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {isFav ? (
                      <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                      {item.query}
                    </span>
                  </button>
                  {onOpenCachedResult && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsFocused(false);
                        onOpenCachedResult(item);
                      }}
                      className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 whitespace-nowrap shrink-0 px-2 py-1"
                    >
                      Open saved
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
