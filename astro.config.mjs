import { defineConfig, fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

const google = (name, cssVariable, weights, fallbacks) => ({
  provider: fontProviders.google(),
  name,
  cssVariable,
  weights,
  styles: ['normal'],
  fallbacks,
});

export default defineConfig({
  site: 'https://dev.jksongs.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [mdx(), sitemap()],
  markdown: { shikiConfig: { theme: 'github-dark-high-contrast' } },
  // Downloaded when the site is built, so visitors never contact Google
  fonts: [
    google('Bricolage Grotesque', '--font-page', ['400 800'], ['sans-serif']),
    google('Nunito', '--font-sky', ['400 800'], ['sans-serif']),
    google('Shrikhand', '--font-title', [400], ['serif']),
  ],
});
