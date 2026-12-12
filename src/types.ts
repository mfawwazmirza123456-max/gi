export interface BoogleSource {
  title: string;
  url: string;
  domain: string;
}

export interface BoogleQuickFact {
  label: string;
  value: string;
}

export interface BoogleResult {
  id: string;
  query: string;
  directAnswer: string;
  boogleAnswer: string;
  keyPoints: string[];
  quickFacts: BoogleQuickFact[];
  relatedQueries: string[];
  sources: BoogleSource[];
  boogleQueries: string[];
  searchedAt: string;
}

export type BoogleView = 'home' | 'results' | 'searches' | 'favourites';
export type ResultFilterTab = 'all' | 'key-points' | 'sources';
