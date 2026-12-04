import type { APIContext } from 'astro'
import { ensureSchema, getDb } from '../db'
import type { PageViewPayload } from './payload'

const removeTrailingSlash = (v: string) =>
	v === '/' ? '/' : v.replace(/\/+$/, '')

/**
 * Astro's `security.checkOrigin` already rejects a POST whose `Origin` is not exactly
 * the page's own origin, so the endpoint only ever receives first-party requests.
 * Re-check here so the guarantee does not depend on a single config flag.
 */
const isSameOriginRequest = (request: Request, siteUrl: URL): boolean => {
	const origin = request.headers.get('origin')
	// `sendBeacon`/`fetch(keepalive)` always send `Origin`; a request without one is
	// not a browser navigation and must prove itself with a same-host referrer.
	if (origin === null) {
		const referer = request.headers.get('referer')
		if (referer === null) return false
		try {
			return new URL(referer).origin === siteUrl.origin
		} catch {
			return false
		}
	}
	try {
		return new URL(origin).origin === siteUrl.origin
	} catch {
		return false
	}
}

/**
 * Cloudflare adds a `cf` object to the request. The Node adapter's Request type
 * does not include it, so narrow it here.
 */
type CloudflareRequest = Request & {
	cf?: {
		country?: string
		city?: string
		latitude?: string | number
		longitude?: string | number
	}
}

export async function insertPageView(
	context: APIContext,
	payload: PageViewPayload,
): Promise<void> {
	if (
		!isSameOriginRequest(context.request, context.site ?? new URL(context.url))
	) {
		throw new Error('bad origin')
	}

	const cf = (context.request as CloudflareRequest).cf ?? {}
	const hdr = (k: string) => context.request.headers.get(k)
	// Cloudflare/Tunnel headers are user controlled, so sanitize them before use.
	const country = String(cf.country ?? hdr('cf-ipcountry') ?? 'Unknown')
		.toUpperCase()
		.replace(/[^A-Z]/g, '')
		.slice(0, 2)
	const city =
		String(cf.city ?? hdr('cf-ipcity') ?? 'Unknown').replace(
			/[^a-zA-Z ]/g,
			' ',
		) || 'Unknown'
	const flag = /^[A-Z]{2}$/.test(country)
		? [...country]
				.map((c) => String.fromCodePoint(127397 + c.charCodeAt(0)))
				.join('')
		: 'Unknown'
	const lat = Number.parseFloat(
		String(cf.latitude ?? hdr('cf-iplatitude') ?? ''),
	)
	const lng = Number.parseFloat(
		String(cf.longitude ?? hdr('cf-iplongitude') ?? ''),
	)
	const latitude = Number.isFinite(lat) && Math.abs(lat) <= 90 ? lat : null
	const longitude = Number.isFinite(lng) && Math.abs(lng) <= 180 ? lng : null

	const db = await getDb()
	await ensureSchema()
	await db.execute({
		sql: `INSERT INTO analytics (timestamp, title, slug, referrer, status, flag, country, city, latitude, longitude)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		args: [
			Date.now(),
			payload.title.slice(0, 512),
			removeTrailingSlash(payload.slug).slice(0, 256),
			payload.referrer.slice(0, 1024),
			payload.status,
			flag,
			String(country).slice(0, 64),
			city.slice(0, 128),
			latitude,
			longitude,
		],
	})
}

const since30d = () => Date.now() - 30 * 24 * 60 * 60 * 1000

export async function getPageViewStats() {
	const db = await getDb()
	await ensureSchema()
	const since = since30d()

	const totalAllTime = await db.execute({
		sql: `SELECT COUNT(*) AS c FROM analytics WHERE status = 200 AND slug != '' AND slug != '/'`,
	})

	const total = await db.execute({
		sql: `SELECT COUNT(*) AS c FROM analytics WHERE timestamp >= ? AND status = 200 AND slug != '' AND slug != '/'`,
		args: [since],
	})

	const slugs = await db.execute({
		sql: `SELECT slug, MAX(title) AS title, COUNT(*) AS total FROM analytics
			WHERE timestamp >= ? AND status = 200 AND slug != '' AND slug != '/'
			GROUP BY slug ORDER BY total DESC LIMIT 10`,
		args: [since],
	})

	const countries = await db.execute({
		sql: `SELECT country AS name, MIN(flag) AS flag, COUNT(*) AS total FROM analytics
			WHERE timestamp >= ? AND status = 200 AND slug != '' AND slug != '/'
			GROUP BY country ORDER BY total DESC LIMIT 10`,
		args: [since],
	})

	return {
		totalViews: Number(totalAllTime.rows[0]?.c ?? 0),
		monthlyVisitors: Number(total.rows[0]?.c ?? 0),
		monthlySlugs: slugs.rows.map((r) => ({
			slug: String(r.slug),
			title: String(r.title ?? ''),
			total: Number(r.total),
		})),
		monthlyCountries: countries.rows.map((r) => ({
			flag: String(r.flag ?? '\u{1F30D}'),
			country: String(r.name),
			total: Number(r.total),
		})),
	}
}

export async function getSlugViews(slug: string) {
	const db = await getDb()
	await ensureSchema()
	let path: string
	try {
		path = decodeURIComponent(slug)
	} catch {
		path = slug
	}
	if (!path.startsWith('/')) {
		path = `/${path}`
	}
	path = removeTrailingSlash(path)
	const res = await db.execute({
		sql: `SELECT COUNT(*) AS c FROM analytics WHERE slug = ? AND status = 200`,
		args: [path],
	})
	return { path, count: Number(res.rows[0]?.c ?? 0) }
}

export interface CityViews {
	city: string
	country: string
	latitude: number
	longitude: number
	total: number
}

export async function getCityViews(): Promise<CityViews[]> {
	const db = await getDb()
	await ensureSchema()
	const res = await db.execute({
		sql: `SELECT city, MAX(country) AS country, AVG(latitude) AS latitude,
			AVG(longitude) AS longitude, COUNT(*) AS total
			FROM analytics
			WHERE status = 200 AND slug != '' AND slug != '/' AND latitude IS NOT NULL AND longitude IS NOT NULL
			GROUP BY city ORDER BY total DESC`,
	})
	return res.rows.map((r) => ({
		city: String(r.city),
		country: String(r.country),
		latitude: Number(r.latitude) || 0,
		longitude: Number(r.longitude) || 0,
		total: Number(r.total) || 0,
	}))
}
