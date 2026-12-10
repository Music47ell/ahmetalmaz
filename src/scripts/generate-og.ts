import fs from 'node:fs/promises'
import path from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import matter from 'gray-matter'
import React from 'react'
import satori from 'satori'

const CONTENT_DIR = path.resolve('src/data/content')
const OG_OUTPUT_DIR = path.resolve('public/images/og')

const width = 1200
const height = 630

const colors = {
	charcoalDeep: '#191b1d',
	charcoal: '#24282a',
	cream: '#f7f6f2',
	green: '#165c48',
	redDeep: '#9a3333',
	red: '#c74848',
}

const CUSTOM_PAGES = [
	{
		slug: 'home',
		title: 'Ahmet Almaz',
		excerpt: 'Personal website, blog, and projects.',
		pubdate: '',
	},
	{
		slug: 'blog',
		title: 'Blog',
		excerpt: 'Thoughts, tutorials, and experiments.',
		pubdate: '',
	},
	{
		slug: 'stats',
		title: 'Stats',
		excerpt: 'Live numbers from the services I run.',
		pubdate: '',
	},
	{
		slug: 'games',
		title: 'Games',
		excerpt: 'A small browser arcade of tiny games.',
		pubdate: '',
	},
	{
		slug: 'resume',
		title: 'Resume',
		excerpt: 'Full Stack Developer from Türkiye.',
		pubdate: '',
	},
	{
		slug: '404',
		title: 'Page Not Found',
		excerpt: 'This page doesn’t exist.',
		pubdate: '',
	},
	{
		slug: '500',
		title: 'Server Error',
		excerpt: 'Something went wrong.',
		pubdate: '',
	},
	{
		slug: 'success',
		title: 'Payment Successful',
		excerpt: 'Thank you for supporting the site.',
		pubdate: '',
	},
]

async function getFontData() {
	const regular = await fs.readFile(
		path.resolve('src/lib/fonts/Iosevka-Regular.ttf'),
	)
	const bold = await fs.readFile(path.resolve('src/lib/fonts/Iosevka-Bold.ttf'))
	return { regular, bold }
}

function OgTemplate({
	title,
	excerpt,
	pubdate,
	domain,
}: {
	title: string
	excerpt: string
	pubdate: string
	domain: string
}) {
	return React.createElement(
		'div',
		{
			style: {
				width: '100%',
				height: '100%',
				display: 'flex',
				flexDirection: 'column',
				background: `linear-gradient(135deg, ${colors.charcoalDeep} 0%, ${colors.charcoal} 100%)`,
				fontFamily: 'Iosevka',
				color: colors.cream,
				border: `2px solid ${colors.green}`,
				boxSizing: 'border-box',
			},
		},
		React.createElement(
			'div',
			{
				style: {
					display: 'flex',
					flexDirection: 'column',
					flex: 1,
					padding: '30px',
				},
			},
			React.createElement(
				'div',
				{
					style: {
						fontSize: '72px',
						fontWeight: 'bold',
						lineHeight: 1.1,
						marginBottom: 'auto',
						textShadow: '5px 5px 10px rgba(0,0,0,0.3)',
					},
				},
				title,
			),
			React.createElement(
				'div',
				{
					style: {
						fontSize: '28px',
						lineHeight: 1.4,
						marginBottom: '10px',
						textShadow: '3px 3px 5px rgba(0,0,0,0.2)',
					},
				},
				excerpt,
			),
		),
		React.createElement('div', {
			style: {
				width: '100%',
				height: '2px',
				background: `linear-gradient(90deg, ${colors.redDeep} 0%, ${colors.red} 100%)`,
			},
		}),
		React.createElement(
			'div',
			{
				style: {
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					fontSize: '24px',
					padding: '30px',
				},
			},
			React.createElement(
				'div',
				{
					style: {
						color: colors.cream,
						textShadow: '2px 2px 5px rgba(0,0,0,0.2)',
					},
				},
				pubdate,
			),
			React.createElement(
				'div',
				{
					style: {
						color: colors.red,
						textShadow: '2px 2px 5px rgba(0,0,0,0.2)',
					},
				},
				domain,
			),
		),
	)
}

async function generateOg(
	title: string,
	excerpt: string,
	pubdate: string,
	outPath: string,
) {
	const { regular, bold } = await getFontData()

	const svg = await satori(
		React.createElement(OgTemplate, {
			title,
			excerpt,
			pubdate,
			domain: 'ahmetalmaz.com',
		}),
		{
			width,
			height,
			fonts: [
				{
					name: 'Iosevka',
					data: regular,
					weight: 400,
					style: 'normal',
				},
				{
					name: 'Iosevka',
					data: bold,
					weight: 700,
					style: 'normal',
				},
			],
		},
	)

	const resvg = new Resvg(svg)
	const png = resvg.render().asPng()

	await fs.mkdir(path.dirname(outPath), { recursive: true })
	await fs.writeFile(outPath, png)
}

async function generateContentPages() {
	const folders = await fs.readdir(CONTENT_DIR)

	for (const folder of folders) {
		const mdPath = path.join(CONTENT_DIR, folder, 'index.mdx')
		const fallbackPath = path.join(CONTENT_DIR, folder, 'index.md')

		try {
			const file = await fs
				.readFile(mdPath, 'utf-8')
				.catch(() => fs.readFile(fallbackPath, 'utf-8'))
			const { data } = matter(file)

			const title = data.title
			const excerpt = data.excerpt
			const pubdate = data.published
				? (new Date(data.published).toISOString().split('T')[0] ?? '')
				: ''

			if (!title) throw new Error('Missing title')
			if (!excerpt) throw new Error('Missing excerpt')

			// Routes use the frontmatter slug when present, so the OG image has
			// to use the same name; the folder is only a fallback.
			const pageSlug =
				typeof data.slug === 'string' && data.slug ? data.slug : folder
			const outPath = path.join(OG_OUTPUT_DIR, `${pageSlug}.png`)

			await generateOg(title, excerpt, pubdate, outPath)

			console.log(`Generated: ${folder}`)
		} catch (err) {
			throw new Error(
				`Failed for ${folder}: ${err instanceof Error ? err.message : String(err)}`,
			)
		}
	}
}

async function generateCustomPages() {
	for (const page of CUSTOM_PAGES) {
		const outPath = path.join(OG_OUTPUT_DIR, `${page.slug}.png`)

		await generateOg(page.title, page.excerpt, page.pubdate, outPath)

		console.log(`Generated custom: ${page.slug}`)
	}
}

async function main() {
	await generateContentPages()
	await generateCustomPages()
}

main().catch((err) => {
	console.error(err)
	process.exit(1)
})
