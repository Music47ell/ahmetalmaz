const siteMetadata = {
	name: 'Ahmet ALMAZ',
	tagline: 'Full Stack Developer',
	description: 'Full Stack Developer from Türkiye 🇹🇷',
	username: 'Music47ell',
	siteUrl: 'https://ahmetalmaz.com',
	bmcUrl: 'https://buymeacoffee.com/music47ell',
	locale: 'en-US',
	avatar: '/images/emblems/black-square.png',
	altAvatar: '/images/emblems/doomface.gif',
	themeEmblems: {
		sage: '/images/emblems/star.svg',
		scarlet: '/images/emblems/crescent_star.svg',
		dracula: '/images/emblems/Dracula.svg',
		mocha: '/images/emblems/Catppuccin.webp',
	},
	// Homepage copy. Edit freely, the layout adapts to the text length.
	hero: {
		eyebrow: 'Hello — I’m Ahmet.',
		bio: 'Backend-focused full-stack developer from Türkiye. I build scalable, production-ready systems with Node.js, Redis and SQL, and I run the servers they live on: containerised deploys, CI/CD pipelines and reverse proxies on self-hosted Debian boxes. I use AI-assisted tooling to debug faster and keep engineering velocity up.',
		location: 'Türkiye',
	},
	// Skills are not duplicated here: the grouped list and the marquee both read
	// from the JSON Resume (src/data/resume/index.json).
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
			description: 'Translating free and open-source projects since 2018.',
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
		{ title: 'Games', href: '/games', activePath: /^\/games/ },
		{
			title: 'Resume',
			href: '/resume',
			activePath: /^\/resume/,
		},
	],
}

export default siteMetadata
