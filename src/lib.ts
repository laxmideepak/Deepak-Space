import { getCollection, type CollectionEntry } from 'astro:content';
import { Tiktoken } from 'js-tiktoken/lite';
import o200k_base from 'js-tiktoken/ranks/o200k_base';

export type Post = CollectionEntry<'posts'>;

export const TAGS = ['learnings', 'thoughts'] as const;

export const SITE_NAME = 'Deepak’s Tokenizer';
export const AUTHOR = 'Deepak Nelapatla';
export const EMAIL = 'nelapatladeepak@gmail.com';
// Profiles shown in the footer, the model card and the Person JSON-LD. Add LinkedIn/Scholar here.
export const PROFILES: { label: string; href: string }[] = [
  { label: 'github', href: 'https://github.com/laxmideepak' },
];

const lastTouched = (p: Post) => (p.data.tended ?? p.data.planted).getTime();

export async function getPosts() {
  return (await getCollection('posts')).sort((a, b) => lastTouched(b) - lastTouched(a));
}

// Tags with at least one note: nav, 404 and sitemap skip empty ones (the tag page itself still builds).
export async function liveTags() {
  const posts = await getPosts();
  return TAGS.filter((t) => posts.some((p) => p.data.tags.includes(t)));
}

export const fmt = (d: Date) =>
  d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// Machine-readable date for <time datetime>, in UTC to match fmt.
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

// Same tokenizer as GPT-4o. Runs at build time only, nothing ships to the browser.
const enc = new Tiktoken(o200k_base);

export const tokenize = (text: string) => enc.encode(text).map((t) => enc.decode([t]));

// The words people read: no figures, HTML or Markdown syntax.
export function plainText(markdown = '') {
  return markdown
    .replace(/<figure[\s\S]*?<\/figure>/g, '')
    .replace(/^```.*$/gm, '') // code fence lines
    .replace(/<\/?[a-z][a-z0-9-]*(?:\s[^>]*)?\/?>/gi, '') // real tags only, so "p < 0.05" survives
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // links and images keep their text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*`]|(?<![A-Za-z0-9])_+|_+(?![A-Za-z0-9])/g, '') // emphasis, but keep snake_case
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const tokensIn = (markdown = '') => enc.encode(plainText(markdown)).length;

export function tokenCount(text = '') {
  const n = tokensIn(text);
  // Non-breaking space so "1.2k tokens" never splits across lines.
  return n < 1000 ? `${n}\u00a0tokens` : `${(n / 1000).toFixed(1)}k\u00a0tokens`;
}

// Visible text of an .astro page's source (for search and the markdown versions).
export function pageText(src: string) {
  let s = src
    .replace(/^---[\s\S]*?---/, '') // frontmatter
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  // ponytail: drops Astro {expressions} wholesale, so computed text (counts, lists) isn't searchable
  while (/\{[^{}]*\}/.test(s)) s = s.replace(/\{[^{}]*\}/g, '');
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n[\s]*/g, '\n')
    .trim();
}
