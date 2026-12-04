// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import sitemap from '@astrojs/sitemap';

import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  site: 'https://k4birlabs.github.io',

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      tsconfigPaths: true,
    },
  },

  markdown: {
    shikiConfig: {
      // Single dark theme, matching the hero code panel
      // (see src/components/home/Hero.astro).
      theme: 'catppuccin-mocha',
    },
  },

  integrations: [sitemap()],

  adapter: vercel({
    webAnalytics: {
      enabled: true,
    },
  }),
});