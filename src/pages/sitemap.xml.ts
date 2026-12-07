import { getCollection } from 'astro:content'

import siteMetadata from '../data/siteMetadata'

// Pages that are not generated from the posts collection.
const STATIC_PAGES = [
	{ path: '/blog', priority: '0.90' },
	{ path: '/stats', priority: '0.70' },
	{ path: '/games', priority: '0.60' },
	{ path: '/resume', priority: '0.90' },
]

async function generateSitemap() {
	const content = await getCollection('posts')

	return `
    <?xml version="1.0" encoding="UTF-8"?>
    <urlset xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd" xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
    <url>
        <loc>${siteMetadata.siteUrl}</loc>
        <lastmod>${new Date().toISOString()}</lastmod>
        <priority>1.00</priority>
    </url>
    ${STATIC_PAGES.map((page) =>
			`
            <url>
                <loc>${siteMetadata.siteUrl}${page.path}</loc>
                <lastmod>${new Date().toISOString()}</lastmod>
                <priority>${page.priority}</priority>
            </url>
        `.trim(),
		).join('')}
    ${content
			.sort((a, b) => {
				return (
					new Date(b.data.published).getTime() -
					new Date(a.data.published).getTime()
				)
			})
			.map((post) => {
				return `
            <url>
                <loc>${siteMetadata.siteUrl}/blog/${post.id}</loc>
                <lastmod>${new Date(post.data.updated).toISOString()}</lastmod>
                <priority>0.80</priority>
            </url>
        `.trim()
			})
			.join('')}
    </urlset>
`.trim()
}

export async function GET() {
	return new Response(await generateSitemap(), {
		status: 200,
		headers: {
			'content-type': 'application/xml',
		},
	})
}
