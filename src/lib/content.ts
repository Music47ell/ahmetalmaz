import type { CollectionEntry } from 'astro:content'

export interface ResumeItem {
	id: string
	hidden?: boolean
}

export interface ResumeProject {
	name: string
	description: string
	website: { url: string }
}

export interface ResumeExperience {
	company: string
	position: string
	location: string
	period: string
	dates: { start: string; end: string | null; present: boolean }
}

export interface ResumeSkillGroup {
	name: string
	keywords: string[]
}

export interface ResumeData {
	basics: {
		name: string
		headline: string
		email: string
		location: string
		customFields: { text: string; link: string }[]
	}
	summary: { content: string }
	sections: {
		experience: { items: ResumeExperience[] }
		education: { items: { school: string; area: string }[] }
		projects: { items: ResumeProject[] }
		skills: { items: ResumeSkillGroup[] }
		languages: { items: { language: string; fluency: string }[] }
		certifications: {
			items: { title: string; issuer: string; date: string; website: { url: string } }[]
		}
	}
}

/** Markdown front matter is indented differently from the resume, so flatten. */
const cleanFrontMatter = (excerpt?: string) => excerpt?.replace(/\s+/g, ' ').trim()

/** A short, readable version of an excerpt for compact list items. */
export const clampText = (text: string | undefined, max: number) => {
	const value = cleanFrontMatter(text)
	if (!value) return ''
	if (value.length <= max) return value
	const cut = value.slice(0, max)
	const lastSpace = cut.lastIndexOf(' ')
	return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max).trim()}…`
}

export const postPath = (post: CollectionEntry<'posts'>) =>
	`/blog/${post.data.slug}`
