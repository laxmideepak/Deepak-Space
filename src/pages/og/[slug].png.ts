import type { APIContext } from 'astro';
import { readFileSync } from 'node:fs';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { AUTHOR, SITE_NAME, getPosts, tokenCount, tokenize, type Post } from '../../lib';

// One share card per note, rendered at build: the title as tinted GPT-4o tokens, like the homepage card.
// Satori can't read woff2 or variable fonts, so src/og/ holds static TTF copies of the site's faces.
const font = (f: string) => readFileSync(`${process.cwd()}/src/og/${f}.ttf`); // build runs from the project root
const fonts = [
  { name: 'Funnel Display', data: font('funnel-display-600'), weight: 600 as const },
  { name: 'Geist', data: font('geist'), weight: 400 as const },
  { name: 'Geist Mono', data: font('geist-mono'), weight: 400 as const },
];
const TINTS = ['rgba(96,165,250,.28)', 'rgba(251,191,36,.24)', 'rgba(74,222,128,.22)', 'rgba(244,114,182,.24)'];
const BRAND = ['#60a5fa', '#fbbf24', '#4ade80'];

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (style: object, children?: unknown): Node => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });

export async function getStaticPaths() {
  return (await getPosts()).map((post) => ({ params: { slug: post.id }, props: { post } }));
}

export async function GET({ props }: APIContext) {
  const { post } = props as { post: Post };
  const { title, stage, tags } = post.data;
  const pieces = tokenize(title);
  const size = title.length > 40 ? 64 : 76;

  const tree = h({ width: 1200, height: 630, padding: '64px 72px', flexDirection: 'column', background: '#161616', color: '#ededed', fontFamily: 'Geist' }, [
    h({ alignItems: 'center', gap: 14, fontFamily: 'Funnel Display', fontSize: 26 }, [
      h({ gap: 5 }, BRAND.map((c, i) => h({ width: i ? 10 : 22, height: 22, borderRadius: 4, background: c }))),
      SITE_NAME,
    ]),
    h({ flexGrow: 1, flexDirection: 'column', justifyContent: 'center' }, [
      h({ width: 1056, flexWrap: 'wrap', fontFamily: 'Funnel Display', fontSize: size, lineHeight: 1.25, letterSpacing: '-0.02em' },
        // A token's leading space becomes the gap after the previous token, so wrapped lines start flush.
        pieces.map((p, i) => h({
          background: TINTS[i % 4], borderRadius: 6, padding: '0 3px', marginBottom: 8,
          marginRight: pieces[i + 1]?.startsWith(' ') ? size * 0.2 : 2,
        }, p.trimStart()))),
      h({ marginTop: 24, fontFamily: 'Geist Mono', fontSize: 24, color: '#a3a3a3', gap: 16 },
        [`${pieces.length} tokens in the title`, '·', tokenCount(post.body).replace(' ', ' '), '·', stage].map((t) => h({}, t))),
    ]),
    // Pinned: satori over-measures wrapped flex rows, which pushed an in-flow footer off the card.
    h({ position: 'absolute', left: 72, right: 72, bottom: 56, justifyContent: 'space-between', fontFamily: 'Geist Mono', fontSize: 22, color: '#868686' },
      [`${AUTHOR} · ${tags.join(' · ')}`, 'deepaktokenizer.vercel.app'].map((t) => h({}, t))),
  ]);

  const svg = await satori(tree as any, { width: 1200, height: 630, fonts });
  const png = new Resvg(svg).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
}
