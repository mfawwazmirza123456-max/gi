import { useCallback, useEffect, useState } from 'react';
import type { BoogleResult } from '../types';

const SEARCHES_KEY = 'boogle_it_searches_v1';
const FAVOURITES_KEY = 'boogle_it_favourites_v1';
const THEME_KEY = 'boogle_it_theme_v1';
const MAX_SEARCH_HISTORY = 200;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function useBoogleStorage() {
  const [searches, setSearches] = useState<BoogleResult[]>(() =>
    readStorage<BoogleResult[]>(SEARCHES_KEY, [])
  );
  const [favourites, setFavourites] = useState<BoogleResult[]>(() =>
    readStorage<BoogleResult[]>(FAVOURITES_KEY, [])
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = readStorage<'light' | 'dark' | null>(THEME_KEY, null);
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    writeStorage(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const addSearch = useCallback((result: BoogleResult) => {
    setSearches((prev) => {
      const normalized = result.query.trim().toLowerCase();
      const filtered = prev.filter((item) => item.query.trim().toLowerCase() !== normalized);
      const next = [result, ...filtered].slice(0, MAX_SEARCH_HISTORY);
      writeStorage(SEARCHES_KEY, next);
      return next;
    });
  }, []);

  const removeSearch = useCallback((id: string) => {
    setSearches((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeStorage(SEARCHES_KEY, next);
      return next;
    });
  }, []);

  const clearSearches = useCallback(() => {
    setSearches([]);
    writeStorage(SEARCHES_KEY, []);
  }, []);

  const isFavourite = useCallback(
    (query: string) => {
      const normalized = query.trim().toLowerCase();
      return favourites.some((item) => item.query.trim().toLowerCase() === normalized);
    },
    [favourites]
  );

  const toggleFavourite = useCallback((result: BoogleResult) => {
    setFavourites((prev) => {
      const normalized = result.query.trim().toLowerCase();
      const exists = prev.some((item) => item.query.trim().toLowerCase() === normalized);
      const next = exists
        ? prev.filter((item) => item.query.trim().toLowerCase() !== normalized)
        : [result, ...prev];
      writeStorage(FAVOURITES_KEY, next);
      return next;
    });
  }, []);

  const removeFavourite = useCallback((id: string) => {
    setFavourites((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeStorage(FAVOURITES_KEY, next);
      return next;
    });
  }, []);

  const clearFavourites = useCallback(() => {
    setFavourites([]);
    writeStorage(FAVOURITES_KEY, []);
  }, []);

  return {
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
  };
}
