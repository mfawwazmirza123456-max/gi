import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

export interface BoogleSource {
  title: string;
  url: string;
  domain: string;
}

export interface BoogleQuickFact {
  label: string;
  value: string;
}

export interface BoogleSearchPayload {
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

interface LiveWebSnippet {
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

// Tracks when native googleSearch grounding tool hit a quota limit so subsequent queries
// immediately use live server web search + Gemini synthesis without delay or 429 errors.
let groundingCooldownUntil = 0;

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractDomain(urlString: string): string {
  try {
    const parsed = new URL(urlString);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

function stripHtmlTags(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanBullet(line: string): string {
  return line
    .replace(/^[-*•]\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .trim();
}

function isQuotaOrRateError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('quota') ||
    msg.includes('rate')
  );
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWikipediaResults(query: string): Promise<LiveWebSnippet[]> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=4`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'BoogleItSearch/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: { search?: Array<{ title?: string; snippet?: string }> };
    };
    const items = data?.query?.search ?? [];
    return items
      .filter((item) => typeof item.title === 'string' && item.title.length > 0)
      .map((item) => {
        const title = item.title as string;
        const pageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
        return {
          title: `${title} — Wikipedia`,
          url: pageUrl,
          domain: 'en.wikipedia.org',
          snippet: stripHtmlTags(item.snippet || ''),
        };
      });
  } catch {
    return [];
  }
}

async function fetchGoogleNewsResults(query: string): Promise<LiveWebSnippet[]> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'BoogleItSearch/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    const results: LiveWebSnippet[] = [];

    for (const block of itemMatches.slice(0, 4)) {
      const titleMatch = block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([\s\S]*?)<\/title>/);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
      const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);
      const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);

      const rawTitle = (titleMatch?.[1] || titleMatch?.[2] || '').trim();
      const link = (linkMatch?.[1] || '').trim();
      const sourceName = (sourceMatch?.[1] || 'Web News').trim();
      const pubDate = (pubDateMatch?.[1] || '').trim();

      if (rawTitle && link) {
        results.push({
          title: stripHtmlTags(rawTitle),
          url: link,
          domain: sourceName,
          snippet: pubDate ? `Published ${pubDate} via ${sourceName}` : `Source: ${sourceName}`,
        });
      }
    }
    return results;
  } catch {
    return [];
  }
}

async function fetchLiveWebSnippets(query: string): Promise<LiveWebSnippet[]> {
  const [wiki, gnews] = await Promise.all([
    fetchWikipediaResults(query),
    fetchGoogleNewsResults(query),
  ]);
  const combined = [...wiki, ...gnews];
  const seen = new Set<string>();
  const unique: LiveWebSnippet[] = [];
  for (const item of combined) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    unique.push(item);
  }
  return unique.slice(0, 6);
}

function parseBoogleSections(
  rawText: string,
  originalQuery: string
): Omit<BoogleSearchPayload, 'query' | 'sources' | 'boogleQueries' | 'searchedAt'> {
  const text = (rawText || '').trim();
  const sections: Record<string, string> = {};
  const headingRegex = /^##\s+(.+)$/gm;
  const matches: Array<{ title: string; start: number; contentStart: number }> = [];

  let match: RegExpExecArray | null;
  while ((match = headingRegex.exec(text)) !== null) {
    matches.push({
      title: match[1].trim().toLowerCase(),
      start: match.index,
      contentStart: match.index + match[0].length,
    });
  }

  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : text.length;
    const body = text.slice(current.contentStart, nextStart).trim();
    sections[current.title] = body;
  }

  const findSection = (candidates: string[]): string => {
    for (const candidate of candidates) {
      if (sections[candidate]) {
        return sections[candidate];
      }
    }
    for (const candidate of candidates) {
      for (const key of Object.keys(sections)) {
        if (key.includes(candidate)) {
          return sections[key];
        }
      }
    }
    return '';
  };

  let directAnswer = findSection(['direct answer', 'summary', 'tldr']);
  let boogleAnswer = findSection([
    "boogle's answer",
    'boogle answer',
    'answer',
    'overview',
    'explanation',
  ]);
  const keyPointsRaw = findSection(['key points', 'key takeaways', 'highlights']);
  const quickFactsRaw = findSection(['quick facts', 'facts', 'details']);
  const relatedRaw = findSection(['related searches', 'related queries', 'explore more']);

  if (!boogleAnswer && matches.length === 0) {
    boogleAnswer = text;
  }
  if (!boogleAnswer && directAnswer) {
    boogleAnswer = directAnswer;
  }
  if (!directAnswer && boogleAnswer) {
    const firstSentenceMatch = boogleAnswer.match(/^[^.!?]+[.!?](\s+[^.!?]+[.!?])?/);
    directAnswer = firstSentenceMatch
      ? firstSentenceMatch[0].trim()
      : boogleAnswer.slice(0, 220);
  }

  const keyPoints = keyPointsRaw
    .split('\n')
    .map((line) => cleanBullet(line))
    .filter((line) => line.length > 0)
    .slice(0, 7);

  const quickFacts: BoogleQuickFact[] = quickFactsRaw
    .split('\n')
    .map((line) => cleanBullet(line))
    .map((line) => {
      const colonIdx = line.indexOf(':');
      if (colonIdx <= 0) return null;
      const label = line.slice(0, colonIdx).replace(/\*\*/g, '').trim();
      const value = line.slice(colonIdx + 1).replace(/\*\*/g, '').trim();
      if (!label || !value) return null;
      return { label, value };
    })
    .filter((item): item is BoogleQuickFact => item !== null)
    .slice(0, 6);

  let relatedQueries = relatedRaw
    .split('\n')
    .map((line) => cleanBullet(line).replace(/^["']|["']$/g, '').trim())
    .filter((line) => line.length > 0)
    .slice(0, 5);

  if (relatedQueries.length === 0) {
    relatedQueries = [
      `${originalQuery} explained simply`,
      `${originalQuery} latest updates`,
      `${originalQuery} examples`,
    ];
  }

  return {
    directAnswer: directAnswer.trim(),
    boogleAnswer: boogleAnswer.trim(),
    keyPoints,
    quickFacts,
    relatedQueries,
  };
}

async function generateWithFallbackModels(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string
) {
  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  let lastErr: unknown;

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
      } catch (err) {
        lastErr = err;
        if (isQuotaOrRateError(err) && attempt === 0) {
          await sleep(400);
          continue;
        }
        break;
      }
    }
  }

  throw lastErr;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'boogle-it' });
  });

  app.post('/api/boogle', async (req: Request, res: Response) => {
    const body = req.body as {
      query?: string;
      followUpContext?: { previousQuery?: string; previousAnswer?: string };
    };
    const query = typeof body?.query === 'string' ? body.query.trim() : '';

    if (!query) {
      res.status(400).json({ error: 'Please enter a search query to Boogle It.' });
      return;
    }

    if (query.length > 2000) {
      res.status(400).json({ error: 'Search query must be 2,000 characters or fewer.' });
      return;
    }

    try {
      const ai = createGeminiClient();

      const systemInstruction = [
        'You are Boogle, a fast, accurate, friendly search engine that delivers "Boogle\'s Answer".',
        'Format your entire response using EXACTLY these Markdown headings so the search interface can display each section cleanly:',
        '',
        '## Direct Answer',
        "Write 1-2 crisp, direct sentences answering the user's query immediately.",
        '',
        "## Boogle's Answer",
        'Write 2-3 clear, well-structured paragraphs giving a comprehensive, helpful explanation.',
        '',
        '## Key Points',
        '- Bullet 1: Most important takeaway',
        '- Bullet 2: Supporting detail or statistic',
        '- Bullet 3: Practical context or nuance',
        '- Bullet 4: Additional key fact',
        '(Include 4 to 6 crisp bullets.)',
        '',
        '## Quick Facts',
        '- Fact Label: Concise factual value',
        '(Include 3 to 5 Label: Value lines for key dates, numbers, entities, or categories.)',
        '',
        '## Related Searches',
        '- Follow-up query 1',
        '- Follow-up query 2',
        '- Follow-up query 3',
        '- Follow-up query 4',
        '',
        'Keep formatting clean. Do not invent URLs inside the prose.',
      ].join('\n');

      const baseQueryText = body?.followUpContext?.previousQuery
        ? `Previous search query: "${body.followUpContext.previousQuery}"\nPrevious answer summary: "${(body.followUpContext.previousAnswer || '').slice(0, 500)}"\n\nFollow-up query: ${query}`
        : `Search query: ${query}`;

      let responseText = '';
      let sources: BoogleSource[] = [];
      let boogleQueries: string[] = [query];
      let usedNativeGrounding = false;

      // 1. Try native search grounding if not currently in cooldown
      if (Date.now() >= groundingCooldownUntil) {
        try {
          const groundedResponse = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: baseQueryText,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              tools: [{ googleSearch: {} }],
            },
          });

          responseText = groundedResponse.text ?? '';
          const groundingMeta = groundedResponse.candidates?.[0]?.groundingMetadata;
          const rawChunks = groundingMeta?.groundingChunks ?? [];
          const seenUrls = new Set<string>();

          for (const chunk of rawChunks) {
            const uri = chunk?.web?.uri;
            if (!uri || seenUrls.has(uri)) continue;
            seenUrls.add(uri);
            const domain = extractDomain(uri);
            const title = (chunk?.web?.title || domain).trim();
            sources.push({ title, url: uri, domain });
          }

          if (
            Array.isArray(groundingMeta?.webSearchQueries) &&
            groundingMeta.webSearchQueries.length > 0
          ) {
            boogleQueries = groundingMeta.webSearchQueries.filter(
              (q): q is string => typeof q === 'string' && q.trim().length > 0
            );
          }
          usedNativeGrounding = true;
        } catch (err) {
          if (isQuotaOrRateError(err)) {
            groundingCooldownUntil = Date.now() + 5 * 60 * 1000;
          } else {
            throw err;
          }
        }
      }

      // 2. Live server web search + Gemini synthesis fallback (no grounding tool quota limit)
      if (!usedNativeGrounding) {
        const liveSnippets = await fetchLiveWebSnippets(query);
        const webContextBlock =
          liveSnippets.length > 0
            ? `\n\nLive Web context:\n${liveSnippets
                .map(
                  (s, i) =>
                    `[${i + 1}] ${s.title} (${s.domain}): ${s.snippet}`
                )
                .join('\n')}`
            : '';

        const fallbackResponse = await generateWithFallbackModels(
          ai,
          `${baseQueryText}${webContextBlock}`,
          systemInstruction
        );

        responseText = fallbackResponse.text ?? '';
        sources = liveSnippets.map((s) => ({
          title: s.title,
          url: s.url,
          domain: s.domain,
        }));
      }

      if (!responseText.trim()) {
        res.status(502).json({
          error: 'Boogle received an empty search response. Please try again.',
        });
        return;
      }

      const parsed = parseBoogleSections(responseText, query);

      const payload: BoogleSearchPayload = {
        query,
        ...parsed,
        sources,
        boogleQueries,
        searchedAt: new Date().toISOString(),
      };

      res.json(payload);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unexpected error while searching with Boogle.';

      if (message.includes('GEMINI_API_KEY')) {
        res.status(500).json({
          error: 'Server Gemini API key is missing. Check Settings > Secrets.',
        });
        return;
      }
      if (
        message.includes('API_KEY_INVALID') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('403')
      ) {
        res.status(403).json({
          error:
            'Gemini API key permission error. Please check your API key in Settings > Secrets.',
        });
        return;
      }
      if (isQuotaOrRateError(err)) {
        res.status(429).json({
          error:
            'Gemini API quota limit reached. You can wait a moment or attach a billing-enabled API key in Settings > Secrets.',
        });
        return;
      }

      console.error('Boogle search error:', message);
      res.status(500).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Boogle It server running at http://localhost:${PORT}`);
  });
}

startServer();
