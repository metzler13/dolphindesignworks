// Builds FAQPage structured data from a post's Portable Text.
// It looks for an H2 heading containing "FAQ" or "Frequently Asked Questions"; each H3 under it
// is a question and the paragraphs and list items up to the next H3 or H2 are its answer.
// Posts without such a section get no FAQ markup, so editors only need to use that heading.

type Span = { _type?: string; text?: string };
type Block = { _type?: string; style?: string; listItem?: string; children?: Span[] };

const FAQ_HEADING = /\b(faq|faqs|frequently asked questions)\b/i;

const textOf = (b: Block) =>
  (b.children ?? []).map((c) => (typeof c.text === 'string' ? c.text : '')).join('').replace(/\s+/g, ' ').trim();

export function faqSchema(content: unknown, url: string) {
  if (!Array.isArray(content)) return undefined;
  const blocks = content as Block[];
  const start = blocks.findIndex((b) => b._type === 'block' && b.style === 'h2' && FAQ_HEADING.test(textOf(b)));
  if (start < 0) return undefined;

  const items: { q: string; a: string[] }[] = [];
  for (const b of blocks.slice(start + 1)) {
    if (b._type !== 'block') continue;
    if (b.style === 'h2' || b.style === 'h1') break;
    if (b.style === 'h3') {
      const q = textOf(b);
      if (q) items.push({ q, a: [] });
      continue;
    }
    const current = items.at(-1);
    const text = textOf(b);
    if (current && text) current.a.push(b.listItem ? `• ${text}` : text);
  }

  // A closing paragraph often follows the last answer with no heading of its own. Keep only the
  // last answer's first paragraph (and any list right after it) so the conclusion isn't included.
  const last = items.at(-1);
  if (last && last.a.length > 1) {
    const keep = [last.a[0]];
    for (const line of last.a.slice(1)) {
      if (!line.startsWith('• ')) break;
      keep.push(line);
    }
    last.a = keep;
  }

  const mainEntity = items
    .filter((i) => i.a.length > 0)
    .map((i) => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: i.a.join('\n') },
    }));
  if (mainEntity.length === 0) return undefined;

  return { '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity };
}
