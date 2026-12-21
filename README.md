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

## Resume

The resume data lives in [`src/data/resume/index.json`](./src/data/resume/index.json)
and the PDF in `public/ahmetalmaz-resume.pdf` is generated from it with Node:

```bash
npm run generate:resume   # rebuild public/ahmetalmaz-resume.pdf
```

`npm run build` runs it automatically before the Astro build. The generator
([`src/scripts/generate-resume.tsx`](./src/scripts/generate-resume.tsx)) uses
`@react-pdf/renderer` and recreates the **Onyx** template from
[Reactive Resume](https://github.com/Reactive-Resume/Reactive-Resume): IBM Plex
Serif typography, the accent-ruled header with icon contacts, stacked
company/role entries, a three-column skills grid, serif section headings and
the primary accent colour from the resume metadata. It follows the canonical
section order in [`src/lib/resume.ts`](./src/lib/resume.ts) (summary, experience,
education, skills, projects, certifications, languages, publications,
volunteering, references). Each section is kept together on a single page so a
section never splits or trails onto a new page. The `/resume` page shows the
same sections in the same order.

The PDF is also built to be ATS-friendly: a single top-to-bottom text column,
standard section headings, selectable text with embedded fonts, no sidebars,
tables or text baked into images, full contact URLs (`github.com/…`,
`linkedin.com/in/…`), real link annotations, and a document language set to
`en-US`. The section order follows the common international resume convention:
summary, experience, education, skills, projects, certifications, languages,
publications, volunteering and references.

The same ~9.5–11 pt body text scale and 14 pt section headings are used across
all three A4 pages. Pages 1 and 2 fill to the bottom, while page 3 holds the
remaining supporting sections and is allowed trailing whitespace. Every section
stays whole on its page.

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
