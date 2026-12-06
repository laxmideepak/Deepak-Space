import { AUTHOR, EMAIL, PROFILES, getPosts } from '../lib';

// /llms.txt (llmstxt.org): a map of the site for language models. Every link has a Markdown twin under /md/.
export async function GET() {
  const posts = await getPosts();
  const body = [
    `# ${AUTHOR}`,
    '> ML engineer on the ML4H team at the Broad Institute, predicting late-life depression and stroke from longitudinal EHR notes. Notes on what I learn at work, life, and the games I play.',
    '## Notes',
    posts.map((p) => `- [${p.data.title}](/md/posts/${p.id}.md)${p.data.description ? `: ${p.data.description}` : ''}`).join('\n'),
    '## Pages',
    ['- [Home](/md/index.md)', '- [About](/md/about.md)', '- [Try it](/md/try.md): tokenizer playground and an in-browser "can a model predict you?"'].join('\n'),
    '## Optional',
    [`- Email: ${EMAIL}`, ...PROFILES.map((p) => `- ${p.label}: ${p.href}`), '- [RSS](/rss.xml)', '- [Sitemap](/sitemap.xml)'].join('\n'),
  ].join('\n\n');
  return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
