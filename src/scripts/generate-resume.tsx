import fs from 'node:fs/promises'
import path from 'node:path'
import type { ReactNode } from 'react'
import { Fragment } from 'react'
import {
	Document,
	Font,
	Link,
	Page,
	Path,
	renderToBuffer,
	Svg,
	StyleSheet,
	Text,
	View,
} from '@react-pdf/renderer'
import { RESUME_SECTION_ORDER } from '../lib/resume'

const RESUME_PATH = path.resolve('src/data/resume/index.json')
const OUTPUT_PATH = path.resolve('public/ahmetalmaz-resume.pdf')
const FONT_DIR = path.resolve('src/lib/fonts')

Font.register({
	family: 'IBM Plex Serif',
	fonts: [
		{ src: path.join(FONT_DIR, 'IBMPlexSerif-Regular.ttf'), fontWeight: 400 },
		{
			src: path.join(FONT_DIR, 'IBMPlexSerif-Italic.ttf'),
			fontWeight: 400,
			fontStyle: 'italic',
		},
		{ src: path.join(FONT_DIR, 'IBMPlexSerif-Medium.ttf'), fontWeight: 500 },
		{ src: path.join(FONT_DIR, 'IBMPlexSerif-SemiBold.ttf'), fontWeight: 600 },
		{ src: path.join(FONT_DIR, 'IBMPlexSerif-Bold.ttf'), fontWeight: 700 },
	],
})

// Keep technical terms and names intact instead of hyphenating them.
Font.registerHyphenationCallback((word) => [word])

// Phosphor icon paths used by Reactive Resume's Onyx template.
const ICONS = {
	envelope:
		'M 224 48 H 32 a 8 8 0 0 0 -8 8 V 192 a 16 16 0 0 0 16 16 H 216 a 16 16 0 0 0 16 -16 V 56 A 8 8 0 0 0 224 48 Z m -96 85.15 L 52.57 64 H 203.43 Z M 98.71 128 40 181.81 V 74.19 Z m 11.84 10.85 12 11.05 a 8 8 0 0 0 10.82 0 l 12 -11.05 58 53.15 H 52.57 Z M 157.29 128 216 74.18 V 181.82 Z',
	globe:
		'M 128 24 h 0 A 104 104 0 1 0 232 128 104.12 104.12 0 0 0 128 24 Z m 88 104 a 87.61 87.61 0 0 1 -3.33 24 H 174.16 a 157.44 157.44 0 0 0 0 -48 h 38.51 A 87.61 87.61 0 0 1 216 128 Z M 102 168 H 154 a 115.11 115.11 0 0 1 -26 45 A 115.27 115.27 0 0 1 102 168 Z m -3.9 -16 a 140.84 140.84 0 0 1 0 -48 h 59.88 a 140.84 140.84 0 0 1 0 48 Z M 40 128 a 87.61 87.61 0 0 1 3.33 -24 H 81.84 a 157.44 157.44 0 0 0 0 48 H 43.33 A 87.61 87.61 0 0 1 40 128 Z M 154 88 H 102 a 115.11 115.11 0 0 1 26 -45 A 115.27 115.27 0 0 1 154 88 Z m 52.33 0 H 170.71 a 135.28 135.28 0 0 0 -22.3 -45.6 A 88.29 88.29 0 0 1 206.37 88 Z M 107.59 42.4 A 135.28 135.28 0 0 0 85.29 88 H 49.63 A 88.29 88.29 0 0 1 107.59 42.4 Z M 49.63 168 H 85.29 a 135.28 135.28 0 0 0 22.3 45.6 A 88.29 88.29 0 0 1 49.63 168 Z m 98.78 45.6 a 135.28 135.28 0 0 0 22.3 -45.6 h 35.66 A 88.29 88.29 0 0 1 148.41 213.6 Z',
	'map-pin':
		'M 128 64 a 40 40 0 1 0 40 40 A 40 40 0 0 0 128 64 Z m 0 64 a 24 24 0 1 1 24 -24 A 24 24 0 0 1 128 128 Z m 0 -112 a 88.1 88.1 0 0 0 -88 88 c 0 31.4 14.51 64.68 42 96.25 a 254.19 254.19 0 0 0 41.45 38.3 8 8 0 0 0 9.18 0 A 254.19 254.19 0 0 0 174 200.25 c 27.45 -31.57 42 -64.85 42 -96.25 A 88.1 88.1 0 0 0 128 16 Z m 0 206 c -16.53 -13 -72 -60.75 -72 -118 a 72 72 0 0 1 144 0 C 200 161.23 144.53 209 128 222 Z',
	'github-logo':
		'M 208.31 75.68 A 59.78 59.78 0 0 0 202.93 28 8 8 0 0 0 196 24 a 59.75 59.75 0 0 0 -48 24 H 124 A 59.75 59.75 0 0 0 76 24 a 8 8 0 0 0 -6.93 4 59.78 59.78 0 0 0 -5.38 47.68 A 58.14 58.14 0 0 0 56 104 v 8 a 56.06 56.06 0 0 0 48.44 55.47 A 39.8 39.8 0 0 0 96 192 v 8 H 72 a 24 24 0 0 1 -24 -24 A 40 40 0 0 0 8 136 a 8 8 0 0 0 0 16 24 24 0 0 1 24 24 40 40 0 0 0 40 40 H 96 v 16 a 8 8 0 0 0 16 0 V 192 a 24 24 0 0 1 48 0 v 40 a 8 8 0 0 0 16 0 V 192 a 39.8 39.8 0 0 0 -8.44 -24.53 A 56.06 56.06 0 0 0 216 112 v -8 A 58.14 58.14 0 0 0 208.31 75.68 Z M 200 112 a 40 40 0 0 1 -40 40 H 112 a 40 40 0 0 1 -40 -40 v -8 a 41.74 41.74 0 0 1 6.9 -22.48 A 8 8 0 0 0 80 73.83 a 43.81 43.81 0 0 1 .79 -33.58 43.88 43.88 0 0 1 32.32 20.06 A 8 8 0 0 0 119.82 64 h 32.35 a 8 8 0 0 0 6.74 -3.69 43.87 43.87 0 0 1 32.32 -20.06 A 43.81 43.81 0 0 1 192 73.83 a 8.09 8.09 0 0 0 1 7.65 A 41.72 41.72 0 0 1 200 104 Z',
	'linkedin-logo':
		'M 216 24 H 40 A 16 16 0 0 0 24 40 V 216 a 16 16 0 0 0 16 16 H 216 a 16 16 0 0 0 16 -16 V 40 A 16 16 0 0 0 216 24 Z m 0 192 H 40 V 40 H 216 V 216 Z M 96 112 v 64 a 8 8 0 0 1 -16 0 V 112 a 8 8 0 0 1 16 0 Z m 88 28 v 36 a 8 8 0 0 1 -16 0 V 140 a 20 20 0 0 0 -40 0 v 36 a 8 8 0 0 1 -16 0 V 112 a 8 8 0 0 1 15.79 -1.78 A 36 36 0 0 1 184 140 Z M 100 84 A 12 12 0 1 1 88 72 12 12 0 0 1 100 84 Z',
	phone:
		'M 222.37 158.46 l -47.11 -21.11 -.13 -.06 a 16 16 0 0 0 -15.17 1.4 8.12 8.12 0 0 0 -.75 .56 L 134.87 160 c -15.42 -7.49 -31.34 -23.29 -38.83 -38.51 l 20.78 -24.71 c .2 -.25 .39 -.5 .57 -.77 a 16 16 0 0 0 1.32 -15.06 l 0 -.12 L 97.54 33.64 a 16 16 0 0 0 -16.62 -9.52 A 56.26 56.26 0 0 0 32 80 c 0 79.4 64.6 144 144 144 a 56.26 56.26 0 0 0 55.88 -48.92 A 16 16 0 0 0 222.37 158.46 Z M 176 208 A 128.14 128.14 0 0 1 48 80 40.2 40.2 0 0 1 82.87 40 a .61 .61 0 0 0 0 .12 l 21 47 L 83.2 111.86 a 6.13 6.13 0 0 0 -.57 .77 16 16 0 0 0 -1 15.7 c 9.06 18.53 27.73 37.06 46.46 46.11 a 16 16 0 0 0 15.75 -1.14 8.44 8.44 0 0 0 .74 -.56 L 168.89 152 l 47 21.05 h 0 s .08 0 .11 0 A 40.21 40.21 0 0 1 176 208 Z',
}

const colors = {
	ink: '#000000',
	paper: '#ffffff',
	accent: '#e30a17',
}

const BODY_SIZE = 10.5
const HEADING_SIZE = 14
const PAGE_PADDING = 18

const styles = StyleSheet.create({
	page: {
		backgroundColor: colors.paper,
		color: colors.ink,
		fontFamily: 'IBM Plex Serif',
		fontSize: BODY_SIZE,
		lineHeight: 1.5,
		padding: PAGE_PADDING,
	},
	header: {
		borderBottomColor: colors.accent,
		borderBottomWidth: 1,
		marginBottom: 24,
		paddingBottom: 18,
	},
	name: {
		color: colors.ink,
		fontSize: HEADING_SIZE * 1.6,
		fontWeight: 600,
		letterSpacing: -0.3,
		lineHeight: 1.3,
	},
	headline: {
		color: colors.ink,
		fontSize: 10.8,
		fontWeight: 400,
		lineHeight: 1.4,
		marginTop: 2,
	},
	contactRow: {
		alignItems: 'center',
		flexDirection: 'row',
		flexWrap: 'wrap',
		marginTop: 7,
	},
	contactItem: {
		alignItems: 'center',
		flexDirection: 'row',
		marginRight: 8,
	},
	contactIcon: {
		height: 9,
		marginRight: 3,
		width: 9,
	},
	contactText: {
		color: colors.ink,
		fontSize: 9,
		lineHeight: 1.3,
		textDecoration: 'none',
	},
	contactTextPlain: {
		color: colors.ink,
		fontSize: 9,
		lineHeight: 1.3,
	},
	section: {
		marginTop: 10,
	},
	sectionSpacious: {
		marginTop: 48,
	},
	sectionHeading: {
		color: colors.ink,
		fontSize: HEADING_SIZE,
		fontWeight: 600,
		lineHeight: 1.25,
		marginBottom: 2,
	},
	summaryParagraph: {
		color: colors.ink,
		fontSize: 10.6,
		lineHeight: 1.62,
	},
	summaryParagraphSpaced: {
		marginTop: 11,
	},
	entry: {
		marginBottom: 19,
	},
	entryLast: {
		marginBottom: 0,
	},
	entryRow: {
		alignItems: 'baseline',
		flexDirection: 'row',
		justifyContent: 'space-between',
	},
	entryRowSpaced: {
		marginTop: 1,
	},
	entryTitle: {
		color: colors.ink,
		flex: 1,
		fontSize: 11,
		fontWeight: 600,
		lineHeight: 1.4,
	},
	entrySubtitle: {
		color: colors.ink,
		flex: 1,
		fontSize: 10.7,
		lineHeight: 1.4,
	},
	entryMeta: {
		color: colors.ink,
		flexShrink: 0,
		fontSize: 10,
		lineHeight: 1.4,
		marginLeft: 12,
		textAlign: 'right',
	},
	skillItem: {
		marginBottom: 12,
	},
	skillItemLast: {
		marginBottom: 0,
	},
	skillName: {
		color: colors.ink,
		fontSize: 10.6,
		fontWeight: 600,
		lineHeight: 1.3,
	},
	skillKeywords: {
		color: colors.ink,
		fontSize: 9.8,
		lineHeight: 1.42,
		marginTop: 2.5,
	},
	project: {
		marginBottom: 8,
	},
	projectLast: {
		marginBottom: 0,
	},
	projectTitle: {
		color: colors.ink,
		flex: 1,
		fontSize: 10.4,
		fontWeight: 600,
		lineHeight: 1.28,
		textDecoration: 'none',
	},
	projectLead: {
		color: colors.ink,
		fontSize: 9.6,
		fontWeight: 600,
		lineHeight: 1.35,
		marginTop: 1,
		marginBottom: 2.2,
	},
	bulletRow: {
		flexDirection: 'row',
		marginBottom: 2.2,
	},
	bulletDot: {
		color: colors.ink,
		fontSize: 10,
		lineHeight: 1.42,
		width: 10.5,
	},
	bulletText: {
		color: colors.ink,
		flex: 1,
		fontSize: 10,
		lineHeight: 1.42,
	},
	certRow: {
		marginBottom: 4,
	},
	certRowLast: {
		marginBottom: 0,
	},
	certLine: {
		color: colors.ink,
		fontSize: 9.8,
		lineHeight: 1.35,
	},
	certTitle: {
		color: colors.ink,
		fontSize: 9.8,
		fontWeight: 600,
		textDecoration: 'none',
	},
	certMeta: {
		color: colors.ink,
		fontSize: 9.2,
		fontWeight: 400,
	},
	languageLine: {
		color: colors.ink,
		fontSize: 9.8,
		lineHeight: 1.35,
	},
	languageName: {
		fontWeight: 600,
	},
	languageLevel: {
		fontWeight: 400,
	},
	publicationRow: {
		alignItems: 'baseline',
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 4,
	},
	publicationRowLast: {
		marginBottom: 0,
	},
	publicationTitle: {
		color: colors.ink,
		flex: 1,
		fontSize: 9.8,
		fontWeight: 600,
		lineHeight: 1.32,
		textDecoration: 'none',
	},
	publicationDate: {
		color: colors.ink,
		flexShrink: 0,
		fontSize: 9.2,
		lineHeight: 1.32,
		marginLeft: 12,
	},
	volunteerTitle: {
		color: colors.ink,
		flex: 1,
		fontSize: 9.8,
		fontWeight: 600,
		lineHeight: 1.3,
	},
	volunteerMeta: {
		color: colors.ink,
		flexShrink: 0,
		fontSize: 9.2,
		lineHeight: 1.3,
		marginLeft: 12,
	},
	volunteerText: {
		color: colors.ink,
		fontSize: 9.5,
		lineHeight: 1.4,
		marginTop: 2,
	},
	volunteerList: {
		marginTop: 1.5,
	},
	volunteerBulletRow: {
		flexDirection: 'row',
		marginBottom: 1.2,
	},
	volunteerBulletDot: {
		color: colors.ink,
		fontSize: 9.5,
		lineHeight: 1.4,
		width: 10,
	},
	volunteerBulletText: {
		color: colors.ink,
		flex: 1,
		fontSize: 9.5,
		lineHeight: 1.4,
	},
	volunteerOutro: {
		color: colors.ink,
		fontSize: 9.5,
		lineHeight: 1.4,
		marginTop: 1.5,
	},
	inlineLink: {
		color: colors.ink,
		textDecoration: 'underline',
	},
	referenceRow: {
		alignItems: 'baseline',
		flexDirection: 'row',
		flexWrap: 'wrap',
	},
	referenceName: {
		color: colors.ink,
		fontSize: 9.8,
		fontWeight: 600,
	},
	referenceRole: {
		color: colors.ink,
		fontSize: 9.4,
	},
	referenceLink: {
		color: colors.ink,
		fontSize: 9.4,
		marginLeft: 8,
		textDecoration: 'underline',
	},
})

interface DateRange {
	start: string | null
	end: string | null
	present: boolean
	raw?: string
}

interface ResumeLink {
	url: string
	label?: string
}

interface ExperienceItem {
	hidden?: boolean
	company: string
	position: string
	location: string
	period: string
	dates: DateRange
}

interface EducationItem {
	hidden?: boolean
	school: string
	degree: string
	area: string
	location: string
	period: string
}

interface SkillGroup {
	hidden?: boolean
	name: string
	keywords: string[]
}

interface ProjectItem {
	hidden?: boolean
	name: string
	period?: string
	website: ResumeLink
	description: string
}

interface CertificationItem {
	hidden?: boolean
	title: string
	issuer: string
	date: string
	website: ResumeLink
}

interface LanguageItem {
	hidden?: boolean
	language: string
	fluency: string
}

interface PublicationItem {
	hidden?: boolean
	title: string
	date: string
	website: ResumeLink
}

interface VolunteerItem {
	hidden?: boolean
	organization: string
	location: string
	period: string
	description: string
}

interface ReferenceItem {
	hidden?: boolean
	name: string
	position: string
	website: ResumeLink
}

interface ResumeJson {
	basics: {
		name: string
		headline: string
		email?: string
		phone?: string
		location: string
		website: ResumeLink
		customFields: { icon: string; text: string; link: string }[]
	}
	summary: { hidden?: boolean; content: string }
	sections: {
		experience: { hidden?: boolean; items: ExperienceItem[] }
		education: { hidden?: boolean; items: EducationItem[] }
		skills: { hidden?: boolean; items: SkillGroup[] }
		projects: { hidden?: boolean; items: ProjectItem[] }
		certifications: { hidden?: boolean; items: CertificationItem[] }
		languages: { hidden?: boolean; items: LanguageItem[] }
		publications: { hidden?: boolean; items: PublicationItem[] }
		volunteer: { hidden?: boolean; items: VolunteerItem[] }
		references: { hidden?: boolean; items: ReferenceItem[] }
	}
	metadata?: {
		template?: string
		design?: {
			colors?: { primary?: string; text?: string; background?: string }
		}
		typography?: {
			body?: { fontSize?: number; lineHeight?: number }
			heading?: { fontSize?: number; lineHeight?: number }
		}
		page?: {
			hideLinkUnderline?: boolean
		}
	}
}

function decodeEntities(input: string): string {
	return input
		.replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
			String.fromCodePoint(Number.parseInt(hex, 16)),
		)
		.replace(/&#(\d+);/g, (_, dec: string) =>
			String.fromCodePoint(Number.parseInt(dec, 10)),
		)
		.replace(/&nbsp;/gi, ' ')
		.replace(/&amp;/gi, '&')
		.replace(/&lt;/gi, '<')
		.replace(/&gt;/gi, '>')
		.replace(/&quot;/gi, '"')
		.replace(/&#39;|&apos;/gi, "'")
}

function stripTags(html: string): string {
	return decodeEntities(
		html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' '),
	)
		.replace(/\s+/g, ' ')
		.trim()
}

function visible<T extends { hidden?: boolean }>(items: T[]): T[] {
	return items.filter((item) => !item.hidden)
}

function prettyUrl(url: string): string {
	return url
		.replace(/^https?:\/\//i, '')
		.replace(/^www\./i, '')
		.replace(/\/+$/, '')
}

function summaryParagraphs(content: string): string[] {
	return [...content.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
		.map((match) => stripTags(match[1] ?? ''))
		.filter(Boolean)
}

function parseProjectDescription(description: string): {
	lead: string
	bullets: string[]
} {
	let lead = ''
	const bullets: string[] = []

	for (const match of description.matchAll(
		/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi,
	)) {
		const tag = (match[1] ?? '').toLowerCase()
		const text = stripTags(match[2] ?? '')
		if (!text) continue
		if (tag === 'li') bullets.push(text)
		else if (!lead) lead = text
	}

	if (!lead && bullets.length === 0) {
		const text = stripTags(description)
		if (text) bullets.push(text)
	}

	return { lead, bullets }
}

function parseVolunteerDescription(description: string): {
	intro: string
	items: { text: string; href?: string | undefined }[]
	outro: string
} {
	const [beforeList = '', afterList = ''] = description.split(/<ul\b/i)
	const [listSource = '', outroSource = ''] = afterList.split(/<\/ul>/i)
	const intro = stripTags(beforeList)
	const outro = stripTags(outroSource)
	const items = [...listSource.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)]
		.map((match) => {
			const inner = match[1] ?? ''
			const anchor = inner.match(
				/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i,
			)
			return {
				text: stripTags(inner),
				href: anchor ? decodeEntities(anchor[1] ?? '') : undefined,
			}
		})
		.filter((item) => item.text)

	// Fallback for descriptions without a semantic list: keep any links inline.
	if (items.length === 0) {
		const links = [
			...description.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi),
		].map((match) => ({
			href: decodeEntities(match[1] ?? ''),
			text: stripTags(match[2] ?? ''),
		}))
		if (links.length > 0) {
			return { intro, items: links, outro }
		}
	}

	return { intro, items, outro }
}

function Icon({ name }: { name: keyof typeof ICONS }) {
	return (
		<Svg style={styles.contactIcon} viewBox="0 0 256 256">
			<Path d={ICONS[name]} fill={colors.accent} />
		</Svg>
	)
}

function Section({
	title,
	children,
	first = false,
	spacious = false,
}: {
	title: string
	children: ReactNode
	first?: boolean
	spacious?: boolean
}) {
	return (
		<View
			wrap={false}
			style={[
				styles.section,
				spacious ? styles.sectionSpacious : undefined,
				first ? { marginTop: 0 } : undefined,
			]}
		>
			<Text style={styles.sectionHeading}>{title}</Text>
			{children}
		</View>
	)
}

function Summary({ paragraphs }: { paragraphs: string[] }) {
	if (paragraphs.length === 0) return null

	return (
		<Section title="Summary" first>
			{paragraphs.map((paragraph, index) => (
				<Text
					key={paragraph}
					style={
						index === 0
							? styles.summaryParagraph
							: [styles.summaryParagraph, styles.summaryParagraphSpaced]
					}
				>
					{paragraph}
				</Text>
			))}
		</Section>
	)
}

function Experience({ items }: { items: ExperienceItem[] }) {
	if (items.length === 0) return null

	return (
		<Section title="Experience" spacious>
			{items.map((item, index) => (
				<View
					key={`${item.company}-${item.position}-${item.period}`}
					wrap={false}
					style={
						index === items.length - 1
							? [styles.entry, styles.entryLast]
							: styles.entry
					}
				>
					<View style={styles.entryRow}>
						<Text style={styles.entryTitle}>{item.company}</Text>
						{item.location ? (
							<Text style={styles.entryMeta}>{item.location}</Text>
						) : null}
					</View>
					<View style={[styles.entryRow, styles.entryRowSpaced]}>
						<Text style={styles.entrySubtitle}>{item.position}</Text>
						{item.period ? (
							<Text style={styles.entryMeta}>{item.period}</Text>
						) : null}
					</View>
				</View>
			))}
		</Section>
	)
}

function Education({ items }: { items: EducationItem[] }) {
	if (items.length === 0) return null

	return (
		<Section title="Education" spacious>
			{items.map((item, index) => {
				const subtitle = [item.degree, item.area].filter(Boolean).join(', ')
				return (
					<View
						key={`${item.school}-${item.area}`}
						wrap={false}
						style={
							index === items.length - 1
								? [styles.entry, styles.entryLast]
								: styles.entry
						}
					>
						<View style={styles.entryRow}>
							<Text style={styles.entryTitle}>{item.school}</Text>
							{item.location || item.period ? (
								<Text style={styles.entryMeta}>
									{[item.location, item.period].filter(Boolean).join(' · ')}
								</Text>
							) : null}
						</View>
						{subtitle ? (
							<View style={[styles.entryRow, styles.entryRowSpaced]}>
								<Text style={styles.entrySubtitle}>{subtitle}</Text>
							</View>
						) : null}
					</View>
				)
			})}
		</Section>
	)
}

function Skills({ items }: { items: SkillGroup[] }) {
	if (items.length === 0) return null

	return (
		<Section title="Skills" spacious>
			{items.map((group, index) => (
				<View
					key={group.name}
					wrap={false}
					style={
						index === items.length - 1
							? [styles.skillItem, styles.skillItemLast]
							: styles.skillItem
					}
				>
					<Text style={styles.skillName}>{group.name}</Text>
					<Text style={styles.skillKeywords}>{group.keywords.join(', ')}</Text>
				</View>
			))}
		</Section>
	)
}

function Projects({ items }: { items: ProjectItem[] }) {
	if (items.length === 0) return null

	return (
		<Section title="Projects">
			{items.map((item, index) => {
				const { lead, bullets } = parseProjectDescription(item.description)
				const url = item.website?.url
				const title = url ? (
					<Link src={url} style={styles.projectTitle}>
						{item.name.trim()}
					</Link>
				) : (
					<Text style={styles.projectTitle}>{item.name.trim()}</Text>
				)
				return (
					<View
						key={item.name}
						wrap={false}
						style={
							index === items.length - 1
								? [styles.project, styles.projectLast]
								: styles.project
						}
					>
						<View style={styles.entryRow}>
							{title}
							{item.period ? (
								<Text style={styles.entryMeta}>{item.period}</Text>
							) : null}
						</View>
						{lead ? <Text style={styles.projectLead}>{lead}</Text> : null}
						<View>
							{bullets.map((bullet) => (
								<View key={bullet} style={styles.bulletRow} wrap={false}>
									<Text style={styles.bulletDot}>•</Text>
									<Text style={styles.bulletText}>{bullet}</Text>
								</View>
							))}
						</View>
					</View>
				)
			})}
		</Section>
	)
}

function Certifications({ items }: { items: CertificationItem[] }) {
	if (items.length === 0) return null

	return (
		<Section title="Certifications">
			{items.map((item, index) => {
				const url = item.website?.url
				return (
					<View
						key={`${item.title}-${item.issuer}`}
						wrap={false}
						style={
							index === items.length - 1
								? [styles.certRow, styles.certRowLast]
								: styles.certRow
						}
					>
						<Text style={styles.certLine}>
							{url ? (
								<Link src={url} style={styles.certTitle}>
									{item.title}
								</Link>
							) : (
								<Text style={styles.certTitle}>{item.title}</Text>
							)}
							<Text style={styles.certMeta}>
								{' — '}
								{item.issuer}
								{item.date ? ` · ${item.date}` : ''}
							</Text>
						</Text>
					</View>
				)
			})}
		</Section>
	)
}

function Languages({ items }: { items: LanguageItem[] }) {
	if (items.length === 0) return null

	return (
		<Section title="Languages">
			<Text style={styles.languageLine}>
				{items.map((item, index) => (
					<Text key={item.language}>
						{index > 0 ? '  ·  ' : ''}
						<Text style={styles.languageName}>{item.language}</Text>
						<Text style={styles.languageLevel}> — {item.fluency}</Text>
					</Text>
				))}
			</Text>
		</Section>
	)
}

function Publications({ items }: { items: PublicationItem[] }) {
	if (items.length === 0) return null

	return (
		<Section title="Publications">
			{items.map((item, index) => {
				const url = item.website?.url
				const title = url ? (
					<Link src={url} style={styles.publicationTitle}>
						{item.title}
					</Link>
				) : (
					<Text style={styles.publicationTitle}>{item.title}</Text>
				)
				return (
					<View
						key={item.title}
						wrap={false}
						style={
							index === items.length - 1
								? [styles.publicationRow, styles.publicationRowLast]
								: styles.publicationRow
						}
					>
						{title}
						<Text style={styles.publicationDate}>{item.date}</Text>
					</View>
				)
			})}
		</Section>
	)
}

function Volunteering({ items }: { items: VolunteerItem[] }) {
	if (items.length === 0) return null

	return (
		<Section title="Volunteering">
			{items.map((item) => {
				const {
					intro,
					items: listItems,
					outro,
				} = parseVolunteerDescription(item.description)
				const meta = [item.location, item.period].filter(Boolean).join(' · ')
				const hasList = listItems.length > 0 && intro && outro
				return (
					<View key={`${item.organization}-${item.period}`} wrap={false}>
						<View style={styles.entryRow}>
							<Text style={styles.volunteerTitle}>{item.organization}</Text>
							{meta ? <Text style={styles.volunteerMeta}>{meta}</Text> : null}
						</View>
						{hasList ? (
							<>
								<Text style={styles.volunteerText}>{intro}</Text>
								<View style={styles.volunteerList}>
									{listItems.map((entry, index) => (
										<View
											key={`${entry.text}-${index}`}
											wrap={false}
											style={styles.volunteerBulletRow}
										>
											<Text style={styles.volunteerBulletDot}>•</Text>
											{entry.href ? (
												<Link
													src={entry.href}
													style={styles.volunteerBulletText}
												>
													{entry.text}
												</Link>
											) : (
												<Text style={styles.volunteerBulletText}>
													{entry.text}
												</Text>
											)}
										</View>
									))}
								</View>
								<Text style={styles.volunteerOutro}>{outro}</Text>
							</>
						) : (
							<Text style={styles.volunteerText}>
								{intro}
								{listItems.map((entry, index) => (
									<Text key={`${entry.text}-${index}`}>
										{index > 0 || intro ? ' ' : ''}
										{entry.href ? (
											<Link src={entry.href} style={styles.inlineLink}>
												{entry.text}
											</Link>
										) : (
											entry.text
										)}
										{index < listItems.length - 1 ? ', ' : '.'}
									</Text>
								))}
								{outro ? ` ${outro}` : ''}
							</Text>
						)}
					</View>
				)
			})}
		</Section>
	)
}

function References({ items }: { items: ReferenceItem[] }) {
	if (items.length === 0) return null

	return (
		<Section title="References">
			{items.map((item) => {
				const url = item.website?.url
				return (
					<View key={item.name} wrap={false} style={styles.referenceRow}>
						<Text style={styles.referenceName}>{item.name}</Text>
						{item.position ? (
							<Text style={styles.referenceRole}> — {item.position}</Text>
						) : null}
						{url ? (
							<Link src={url} style={styles.referenceLink}>
								{prettyUrl(url)}
							</Link>
						) : null}
					</View>
				)
			})}
		</Section>
	)
}

function ResumeDocument({ resume }: { resume: ResumeJson }) {
	const { basics, summary, sections } = resume
	const paragraphs = summaryParagraphs(summary.content)
	const experience = visible(sections.experience.items)
	const education = visible(sections.education.items)
	const skills = visible(sections.skills.items)
	const projects = visible(sections.projects.items)
	const certifications = visible(sections.certifications.items)
	const languages = visible(sections.languages.items)
	const publications = visible(sections.publications.items)
	const volunteer = visible(sections.volunteer.items)
	const references = visible(sections.references.items)

	const contactItems: {
		icon: keyof typeof ICONS
		text: string
		href?: string
	}[] = []
	if (basics.email) {
		contactItems.push({
			icon: 'envelope',
			text: basics.email,
			href: `mailto:${basics.email}`,
		})
	}
	if (basics.phone) {
		contactItems.push({
			icon: 'phone',
			text: basics.phone,
			href: `tel:${basics.phone}`,
		})
	}
	if (basics.location) {
		contactItems.push({ icon: 'map-pin', text: basics.location })
	}
	if (basics.website?.url) {
		contactItems.push({
			icon: 'globe',
			text: basics.website.label || prettyUrl(basics.website.url),
			href: basics.website.url,
		})
	}
	for (const field of basics.customFields ?? []) {
		if (!field.link) continue
		const icon =
			field.icon in ICONS ? (field.icon as keyof typeof ICONS) : 'globe'
		const text =
			icon === 'github-logo' && field.text
				? `github.com/${field.text}`
				: icon === 'linkedin-logo' && field.text
					? `linkedin.com/in/${field.text}`
					: field.text || prettyUrl(field.link)
		contactItems.push({ icon, text, href: field.link })
	}

	const sectionNodes: Record<(typeof RESUME_SECTION_ORDER)[number], ReactNode> =
		{
			summary: <Summary paragraphs={paragraphs} />,
			experience: <Experience items={experience} />,
			education: <Education items={education} />,
			skills: <Skills items={skills} />,
			projects: <Projects items={projects} />,
			certifications: <Certifications items={certifications} />,
			languages: <Languages items={languages} />,
			publications: <Publications items={publications} />,
			volunteer: <Volunteering items={volunteer} />,
			references: <References items={references} />,
		}

	return (
		<Document
			title={`${basics.name} — Resume`}
			author={basics.name}
			subject={`${basics.headline} Resume`}
			keywords={[
				basics.headline,
				basics.location,
				...skills.map((group) => group.name),
			].join(', ')}
			creator="ahmetalmaz.com"
			language="en-US"
		>
			<Page size="A4" style={styles.page}>
				<View wrap={false} style={styles.header}>
					<Text style={styles.name}>{basics.name}</Text>
					<Text style={styles.headline}>{basics.headline}</Text>
					<View style={styles.contactRow}>
						{contactItems.map((item) => (
							<View
								key={`${item.icon}-${item.text}`}
								style={styles.contactItem}
							>
								<Icon name={item.icon} />
								{item.href ? (
									<Link src={item.href} style={styles.contactText}>
										{item.text}
									</Link>
								) : (
									<Text style={styles.contactTextPlain}>{item.text}</Text>
								)}
							</View>
						))}
					</View>
				</View>

				{RESUME_SECTION_ORDER.map((key) => (
					<Fragment key={key}>{sectionNodes[key]}</Fragment>
				))}
			</Page>
		</Document>
	)
}

async function main() {
	const raw = await fs.readFile(RESUME_PATH, 'utf-8')
	const resume = JSON.parse(raw) as ResumeJson

	const buffer = await renderToBuffer(<ResumeDocument resume={resume} />)
	await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true })
	await fs.writeFile(OUTPUT_PATH, buffer)
	console.log(
		`Generated Onyx resume PDF: ${path.relative(process.cwd(), OUTPUT_PATH)}`,
	)
}

main().catch((err) => {
	console.error(err)
	process.exit(1)
})
