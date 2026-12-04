import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import node from '@astrojs/node'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, envField } from 'astro/config'
import astroExpressiveCode from 'astro-expressive-code'
import { config as loadEnv } from 'dotenv'
import type { Plugin } from 'vite'
import siteMetadata from './src/data/siteMetadata'
import { rehypeExternalUrlsFavicon } from './src/lib/rehype'
import {
	astroExpressiveCodeOptions,
	remarkMastodonToot,
	remarkReadingTime,
} from './src/lib/remark'

loadEnv({ override: true, path: '.env' })

const isDev = process.env.NODE_ENV === 'development'

// For scanners probing for secrets or WordPress admin pages.
const RICKROLL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

/**
 * Vite keeps the dependency-optimizer output in a single cache directory
 * (`node_modules/.vite/deps`) that every Astro command writes to, even though
 * they optimize React for different environments. A build replaces the cache
 * with React's *production* files, where `react/jsx-dev-runtime` exports
 * `jsxDEV = undefined`. The next dev server reuses that cache, every React
 * island imports a non-existent `jsxDEV`, and the page dies with
 * `_jsxDEV is not a function` until something forces re-optimization.
 *
 * Keying the cache by mode gives each environment its own directory, so a
 * production build can no longer poison the development server.
 */
function isolatedDepCache(): Plugin {
	return {
		name: 'isolated-dep-cache',
		config(_config, env) {
			return {
				cacheDir: `node_modules/.vite/${env.mode}`,
			}
		},
	}
}

// https://astro.build/config
export default defineConfig({
	devToolbar: {
		enabled: false,
	},

	site: siteMetadata.siteUrl,
	trailingSlash: 'never',
	output: 'server',

	env: {
		schema: {
			TURSO_DATABASE_URL: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			TURSO_AUTH_TOKEN: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			USERNAME: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			STEAM_API_KEY: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			STEAM_USER_ID: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			MONKEYTYPE_API_KEY: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			SIMKL_CLIENT_ID: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			SIMKL_USER_ID: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			SIMKL_ACCESS_TOKEN: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
			LASTFM_API_KEY: envField.string({
				context: 'server',
				access: 'secret',
				optional: true,
			}),
		},
	},

	security: {
		// Only trust X-Forwarded-Proto/Host from the tunnel in front of the container,
		// so Astro.url (and the same-origin check) sees the real public origin instead
		// of the internal host localhost:4321. Never trust a made-up origin.
		allowedDomains: [{ protocol: 'https', hostname: 'ahmetalmaz.com' }],
	},

	build: {
		format: 'directory',
	},

	prefetch: {
		defaultStrategy: 'viewport',
	},

	/**
	 * Permanent redirects for URLs that used to exist. These run on the server
	 * before rendering, so the old links keep working and stop showing up as
	 * 404s in analytics. Use `{ destination, status }` when 302/308 is needed.
	 */
	redirects: {
		// Easter eggs for scanners probing for secrets or WordPress admin pages.
		'/.env': { status: 301, destination: RICKROLL },
		'/wp-login.php': { status: 301, destination: RICKROLL },
		'/wp-admin': { status: 301, destination: RICKROLL },
		// Old category URLs -> canonical /blog/<slug>.
		'/articles/[slug]': '/blog/[slug]',
		'/category/[slug]': '/blog/[slug]',
		'/deals/[slug]': '/blog/[slug]',
		'/giveaways/[slug]': '/blog/[slug]',
		'/how-to/[slug]': '/blog/[slug]',
		'/interviews/[slug]': '/blog/[slug]',
		'/linked/[slug]': '/blog/[slug]',
		'/news/[slug]': '/blog/[slug]',
		'/polls/[slug]': '/blog/[slug]',
		'/projects/[slug]': '/blog/[slug]',
		'/reviews/[slug]': '/blog/[slug]',
		'/roundups/[slug]': '/blog/[slug]',
		// Old renamed review slugs. Exact routes win over /reviews/[slug].
		'/reviews/simple-custom-css-js-review-custom-css-wordpress-plugin':
			'/blog/how-to-add-custom-css-to-wordpress',
		'/reviews/maestral-review-exclude-node-modules-dropbox-mignore-gitignore':
			'/blog/exclude-node-modules-dropbox-mignore-gitignore',
		'/blog/maestral-review-exclude-node-modules-dropbox-mignore-gitignore':
			'/blog/exclude-node-modules-dropbox-mignore-gitignore',
		// Legacy WordPress/IIS sitemap probes.
		'/sitemap_index.xml': '/sitemap.xml',
		'/news_sitemap.xml': '/sitemap.xml',
		'/SiteMap.aspx': '/sitemap.xml',
		// Old affiliate path. The referral programme is gone, so link directly;
		// this keeps every inbound /go/hetzner link working.
		'/go/hetzner': 'https://www.hetzner.com',
	},

	vite: {
		ssr: {
			external: ['node:fs/promises', 'jsdom'],
		},
		plugins: [tailwindcss(), isolatedDepCache()],
	},

	markdown: {
		processor: unified({
			remarkPlugins: [remarkReadingTime, remarkMastodonToot],
			rehypePlugins: [rehypeExternalUrlsFavicon],
		}),
	},

	integrations: [
		astroExpressiveCode(astroExpressiveCodeOptions()),
		react(),
		mdx(),
	],

	...(isDev ? {} : { adapter: node({ mode: 'standalone' }) }),
})
