import type { BoogleResult } from '../types';

function slugifyFilename(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'boogle-answer'
  );
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatResultMarkdown(result: BoogleResult): string {
  const lines: string[] = [
    `# Boogle's Answer: ${result.query}`,
    `Searched on ${new Date(result.searchedAt).toLocaleString()}`,
    '',
    '## Direct Answer',
    result.directAnswer,
    '',
    "## Boogle's Answer",
    result.boogleAnswer,
    '',
  ];

  if (result.keyPoints.length > 0) {
    lines.push('## Key Points');
    result.keyPoints.forEach((pt, idx) => {
      lines.push(`${idx + 1}. ${pt}`);
    });
    lines.push('');
  }

  if (result.quickFacts.length > 0) {
    lines.push('## Quick Facts');
    result.quickFacts.forEach((fact) => {
      lines.push(`- **${fact.label}:** ${fact.value}`);
    });
    lines.push('');
  }

  if (result.sources.length > 0) {
    lines.push('## Web Sources');
    result.sources.forEach((src) => {
      lines.push(`- [${src.title}](${src.url}) (${src.domain})`);
    });
    lines.push('');
  }

  return lines.join('\n');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadResultAsMarkdown(result: BoogleResult): void {
  const md = formatResultMarkdown(result);
  triggerDownload(md, `boogle-${slugifyFilename(result.query)}.md`, 'text/markdown;charset=utf-8');
}

export function downloadResultAsHtml(result: BoogleResult): void {
  const keyPointsHtml = result.keyPoints
    .map((pt) => `<li>${escapeHtml(pt)}</li>`)
    .join('\n');

  const factsHtml = result.quickFacts
    .map(
      (f) =>
        `<div class="fact"><strong>${escapeHtml(f.label)}</strong><span>${escapeHtml(f.value)}</span></div>`
    )
    .join('\n');

  const sourcesHtml = result.sources
    .map(
      (s) =>
        `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.title)}</a> <small>(${escapeHtml(s.domain)})</small></li>`
    )
    .join('\n');

  const paragraphsHtml = result.boogleAnswer
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p.trim())}</p>`)
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Boogle's Answer: ${escapeHtml(result.query)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; max-width: 780px; margin: 40px auto; padding: 0 20px; color: #0f172a; line-height: 1.65; }
    .brand { font-weight: 800; font-size: 20px; letter-spacing: -0.02em; margin-bottom: 16px; }
    .meta { color: #64748b; font-size: 13px; margin-bottom: 24px; }
    .direct { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; font-size: 17px; font-weight: 500; margin-bottom: 24px; }
    h1 { font-size: 28px; margin: 0 0 8px; }
    h2 { font-size: 18px; margin: 28px 0 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    .fact { display: flex; justify-content: space-between; gap: 16px; padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
    ul, ol { padding-left: 20px; }
    li { margin-bottom: 8px; }
    a { color: #2563eb; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="brand"><span style="color:#2563EB">B</span><span style="color:#DC2626">o</span><span style="color:#EAB308">o</span><span style="color:#2563EB">g</span><span style="color:#16A34A">l</span><span style="color:#DC2626">e</span> It</div>
  <h1>${escapeHtml(result.query)}</h1>
  <div class="meta">Boogle's Answer · Saved ${escapeHtml(new Date(result.searchedAt).toLocaleString())}</div>
  <div class="direct">${escapeHtml(result.directAnswer)}</div>
  <h2>Boogle's Answer</h2>
  ${paragraphsHtml}
  ${result.keyPoints.length > 0 ? `<h2>Key Points</h2><ol>${keyPointsHtml}</ol>` : ''}
  ${result.quickFacts.length > 0 ? `<h2>Quick Facts</h2>${factsHtml}` : ''}
  ${result.sources.length > 0 ? `<h2>Sources</h2><ul>${sourcesHtml}</ul>` : ''}
</body>
</html>`;

  triggerDownload(html, `boogle-${slugifyFilename(result.query)}.html`, 'text/html;charset=utf-8');
}

export function downloadCollectionAsMarkdown(items: BoogleResult[], title: string): void {
  const header = `# Boogle It — ${title}\nExported on ${new Date().toLocaleString()} · ${items.length} saved items\n\n---\n\n`;
  const body = items.map((item) => formatResultMarkdown(item)).join('\n---\n\n');
  triggerDownload(header + body, `boogle-${slugifyFilename(title)}.md`, 'text/markdown;charset=utf-8');
}
