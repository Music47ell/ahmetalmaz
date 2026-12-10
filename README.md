## Stack

- `Astro` - A fast, flexible new static site framework for the modern web.
- `TypeScript` - A typed superset of JavaScript that compiles to plain JavaScript.
- `Tailwind CSS` - A utility-first CSS framework for rapidly building custom user interfaces.

## Overview

- `assets` - Static assets such as images, favicons, and manifest files.
- `components` - Reusable components.
- `content` - Content for the blog posts and pages.
- `data` - Metadata for the site
- `layouts` - Layouts for the site.
- `lib` - Libraries for the site.
- `pages` - Pages for the site.
- `utils` - Utility functions for the site.

## Deployment

The site runs on a VPS behind a Cloudflare Tunnel, built by GitHub Actions and deployed
by [Dockhand](https://github.com/Finsys/dockhand) through its git webhook.
The stack is defined in [`compose.yaml`](./compose.yaml) and CI in
[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).

```bash
npm install      # install dependencies
npm run dev      # local dev server on :4321
npm run build    # standalone Node server in dist/server/entry.mjs
npm start        # run the production server
```

## Features

- Easy styling customization with [Tailwind](https://tailwindcss.com/)
- Lightweight
- Mobile-friendly view
- Uses [Turso](https://turso.tech/) for post views
- Automatic image optimization via [astro:assets](https://docs.astro.build/en/guides/images/#images-in-astro-files)
- Pre-configured security headers
- SEO friendly with RSS feed, sitemaps and more!

## Themes

The site ships with a theme picker in the header. Themes live in
[`src/data/themes.ts`](./src/data/themes.ts) and are the single source of truth
for the picker, the pre-paint boot script and the generated CSS.

To add a theme, append one object to the `themes` array. Only `background`,
`surface`, `text`, `primary` and `accent` are required; every other shade is
derived, and a theme can override any token with an exact value. Set
`heroEffect: false` to hide the dark WebGL hero backdrop on a theme that
already has a strong background:

```ts
{
	id: 'my-theme',
	name: 'My theme',
	scheme: 'dark',
	colors: {
		background: '#101010',
		surface: '#181818',
		text: '#f5f5f5',
		primary: '#2f855a',
		accent: '#e53e3e',
	},
}
```

The first theme (`Sage`) is the default and the no-JS fallback. Its colours are
cream `#F7F6F2`, red `#C74848`, green `#165C48` and charcoal `#24282A`. The
second theme (`Scarlet`) uses red `#C8102E` and white `#FFFFFF`. The `Dracula`
theme uses the published Dracula palette. The
`Doom` theme uses colours from the
[DOOM PLAYPAL](https://doomwiki.org/wiki/PLAYPAL). The `Mocha` theme uses the
[Catppuccin Mocha palette](https://catppuccin.com/palette/).

## Running Locally

```bash
$ git clone https://github.com/Music47ell/ahmetalmaz.git
$ cd ahmetalmaz
$ npm
$ npm run dev
```

## Cloning / Forking

Please review the [license](https://github.com/Music47ell/ahmetalmaz/blob/main/LICENSE) and remove all of my personal information (blog posts, images, etc.).
