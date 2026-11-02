const siteMetadata = {
	name: 'Ahmet ALMAZ',
	description: 'Full Stack Developer from Türkiye 🇹🇷',
	username: 'Music47ell',
	instance: 'mastodon.social',
	siteUrl: 'https://ahmetalmaz.com',
	polarCheckoutUrl:
		'https://buy.polar.sh/polar_cl_zzR6AO8LWGIDhHBbqOeaKz3hQZ59Rs5TvSUmo2XtFYh',
	polarSuccessUrl: 'https://ahmetalmaz.com/success?checkout_id={CHECKOUT_ID}',
	locale: 'en-US',
	avatar: '/images/others/black-square.png',
	altAvatar: '/images/others/doomface.gif',
	// Homepage copy. Edit freely, the layout adapts to the text length.
	hero: {
		eyebrow: 'Hello — I’m Ahmet.',
		bio: 'Backend-focused full-stack developer from Türkiye. I build scalable, production-ready systems with Node.js/Bun, Redis and SQL, and I run the servers they live on: containerised deploys, CI/CD pipelines and reverse proxies on self-hosted Debian boxes. I use AI-assisted tooling to debug faster and keep engineering velocity up.',
		location: 'Türkiye',
	},
	// Pulled from the JSON Resume (src/data/resume/index.json); keep the two in sync.
	skills: [
		'TypeScript',
		'JavaScript',
		'React',
		'Vue.js',
		'Next.js',
		'Nuxt.js',
		'Astro',
		'Tailwind CSS',
		'Node.js',
		'Bun',
		'Hono',
		'Python',
		'PHP',
		'Express.js',
		'PostgreSQL',
		'MySQL',
		'Redis',
		'Turso',
		'Docker',
		'Linux',
		'GitHub Actions',
		'Cloudflare Workers',
		'Supabase',
		'Caddy',
		'NGINX',
	],
	services: [
		{
			title: 'Self-hosted infrastructure',
			description:
				'Containerised production environments on Debian: Docker Compose stacks, TLS and reverse proxies, networking and pipelines I own end to end.',
			builtWith: ['Debian', 'Docker', 'Caddy', 'GitHub Actions'],
		},
		{
			title: 'Back-end systems',
			description:
				'APIs and data layers that hold up in production, from schema design and caching strategy to typed service boundaries and error handling.',
			builtWith: ['Node.js', 'Bun', 'Hono', 'Redis'],
		},
		{
			title: 'Headless CMS architecture',
			description:
				'Decoupled content platforms with caching between the CMS and the front end, so editorial changes never slow the site down.',
			builtWith: ['Astro', 'Headless WordPress', 'Redis', 'Payload'],
		},
		{
			title: 'Real-time analytics',
			description:
				'Page-view and traffic collection that writes to your own database instead of a third-party tracker, with a cache layer in front of it.',
			builtWith: ['Turso', 'libSQL', 'Astro', 'Beacon API'],
		},
		{
			title: 'Multilingual & RTL',
			description:
				'Locale routing, right-to-left styles and fonts, and a translation pipeline that fails the build when a locale falls behind.',
			builtWith: ['i18n', 'RTL', 'Gemini', 'SEO'],
		},
		{
			title: 'Open-source contribution',
			description:
				'Translating free and open-source projects since 2018.',
			builtWith: ['Cryptomator', 'Box Box', 'Quik', 'Pano Scrobbler'],
		},
	],
	socials: [
		{ title: 'Mastodon', url: 'https://mastodon.social/@Music47ell' },
		{ title: 'GitHub', url: 'https://github.com/music47ell' },
		{ title: 'RSS Feed', url: 'https://ahmetalmaz.com/feed.xml' },
	],
	NavLinks: [
		{ title: 'Home', href: '/', activePath: /^\/$/ },
		{ title: 'Blog', href: '/blog', activePath: /^\/blog/ },
		{ title: 'Stats', href: '/stats', activePath: /^\/stats/ },
		{
			title: 'Resume',
			href: 'https://ahmetalmaz.com/ahmetalmaz-resume.pdf',
		},
	],
	social: [
		{
			img: '/images/badges/mastodon-flat.png',
			url: 'https://mastodon.social/@Music47ell',
		},
		{ img: '/images/badges/github.gif', url: 'https://github.com/music47ell' },
		{
			img: '/images/badges/rss-button.gif',
			url: 'https://ahmetalmaz.com/feed.xml',
		},
	],
	uses: [
		{ img: '/images/badges/brave.gif', url: 'https://brave.com/' },
		{ img: '/images/badges/vscode.gif', url: 'https://code.visualstudio.com/' },
		{ img: '/images/badges/navidrome.gif', url: 'https://www.navidrome.org/' },
	],
	stack: [
		{ img: '/images/badges/astro.png', url: 'https://astro.build/' },
		{ img: '/images/badges/docker.png', url: 'https://www.docker.com/' },
		{ img: '/images/badges/debian.gif', url: 'https://www.debian.org/' },
		{
			img: '/images/badges/hetzner.gif',
			url: 'https://ahmetalmaz.com/go/hetzner',
		},
	],
}

export default siteMetadata
