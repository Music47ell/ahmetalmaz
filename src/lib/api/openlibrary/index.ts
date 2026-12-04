import { getOpenLibraryUsername } from '../env'

type OpenLibraryEntry = {
	work: {
		title?: string
		key?: string
		author_names?: string[]
		author_keys?: string[]
		first_publish_year?: number
		cover_id?: number | null
	}
	logged_edition?: string
	logged_date?: string
}

type OpenLibraryResponse = {
	numFound?: number
	reading_log_entries?: OpenLibraryEntry[]
}

export interface ReadBook {
	title: string
	author: string
	link: string
	poster: string
	readDate: string
}

export interface OpenLibraryStats {
	totalBooks: number
	uniqueAuthors: number
	lastReadAt: string | null
}

// Open Library dates look like `2026/11/01, 17:49:13`.
const parseLoggedDate = (value: string | undefined): Date | null => {
	if (!value) return null
	const match = value.match(/^(\d{4})\/(\d{2})\/(\d{2})/)
	if (!match) return null
	const [, year, month, day] = match
	const date = new Date(`${year}-${month}-${day}T00:00:00Z`)
	return Number.isNaN(date.getTime()) ? null : date
}

const coverUrl = (coverId: number | null | undefined) =>
	coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : ''

// Open Library asks clients to identify themselves and is occasionally slow: requests
// have been measured taking over 10 seconds, and it occasionally answers 500.
const fetchWithTimeout = async (url: string) => {
	const controller = new AbortController()
	const timer = setTimeout(() => controller.abort(), 20_000)
	try {
		return await fetch(url, {
			signal: controller.signal,
			headers: { 'User-Agent': 'ahmetalmaz.com (https://ahmetalmaz.com)' },
		})
	} finally {
		clearTimeout(timer)
	}
}

const fetchEntries = async (username: string): Promise<OpenLibraryResponse> => {
	const url = `https://openlibrary.org/people/${encodeURIComponent(username)}/books/already-read.json`

	let lastError: unknown
	// One retry: a single upstream hiccup should not empty the section.
	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			const res = await fetchWithTimeout(url)
			if (res.ok) return (await res.json()) as OpenLibraryResponse
			lastError = new Error(`Open Library responded with ${res.status}`)
		} catch (error) {
			lastError = error
		}
	}
	throw lastError
}

const CACHE_TTL_MS = 10 * 60 * 1000

let cache: {
	expires: number
	entries: OpenLibraryEntry[]
} | null = null

// Shared across concurrent callers so a cold cache costs one upstream request, not two.
let inFlight: Promise<OpenLibraryEntry[]> | null = null

/**
 * Open Library is a free, donation funded service, so responses are cached in memory
 * instead of being requested on every page load. Concurrent callers share one request.
 */
const loadEntries = async (): Promise<OpenLibraryEntry[]> => {
	if (cache && cache.expires > Date.now()) return cache.entries
	if (inFlight) return inFlight

	inFlight = (async () => {
		const username = await getOpenLibraryUsername()
		if (!username) {
			throw new Error('USERNAME environment variable is not set')
		}

		const json = await fetchEntries(username)
		const entries = json.reading_log_entries ?? []
		cache = { expires: Date.now() + CACHE_TTL_MS, entries }
		return entries
	})()

	try {
		return await inFlight
	} finally {
		inFlight = null
	}
}

// Open Library does not record when a book was finished. `logged_date` is when it was
// added to the reading log, so it is the closest thing to reading order available.
const sortedEntries = async () => {
	const entries = await loadEntries()
	return [...entries].sort((a, b) => {
		const aDate = parseLoggedDate(a.logged_date)?.getTime() ?? 0
		const bDate = parseLoggedDate(b.logged_date)?.getTime() ?? 0
		if (bDate !== aDate) return bDate - aDate
		// Entries logged in the same second keep a stable, alphabetical order.
		return (a.work?.title ?? '').localeCompare(b.work?.title ?? '')
	})
}

const toBook = (entry: OpenLibraryEntry): ReadBook => {
	const work = entry.work ?? {}
	const workKey = work.key ?? ''

	return {
		// Titles are trimmed at the subtitle to keep the grid readable.
		title: (work.title ?? '').split(':')[0]?.trim() ?? '',
		author: work.author_names?.[0] ?? '',
		link: workKey ? `https://openlibrary.org${workKey}` : '',
		poster: coverUrl(work.cover_id),
		readDate: entry.logged_date ?? '',
	}
}

export const getOpenLibraryReadBooks = async (limit = 10): Promise<ReadBook[]> => {
	const entries = await sortedEntries()
	return entries.slice(0, limit).map(toBook)
}

export const getOpenLibraryStats = async (): Promise<OpenLibraryStats> => {
	const entries = await sortedEntries()

	const authors = new Set<string>()
	for (const entry of entries) {
		for (const name of entry.work?.author_names ?? []) authors.add(name)
	}

	return {
		totalBooks: entries.length,
		uniqueAuthors: authors.size,
		lastReadAt: entries[0]?.logged_date ?? null,
	}
}
