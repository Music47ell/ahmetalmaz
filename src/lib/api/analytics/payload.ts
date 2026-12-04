export interface PageViewPayload {
	title: string
	slug: string
	referrer: string
	status: number
}

const MAX_TITLE = 512
const MAX_SLUG = 256
const MAX_REFERRER = 1024

const SITE_HOSTS = ['ahmetalmaz.com', 'www.ahmetalmaz.com']

// A slug is always a same-site path such as `/blog/my-post`: it must start with a
// slash, never with a protocol-relative `//`, and may only contain characters that
// survive `new URL(path).pathname === path`.
const isSitePath = (value: string) =>
	value === '/' ||
	(value.startsWith('/') &&
		!value.startsWith('//') &&
		new URL(value, 'https://ahmetalmaz.com').origin ===
			'https://ahmetalmaz.com' &&
		new URL(value, 'https://ahmetalmaz.com').pathname === value)

// The browser reports the site itself as the referrer on navigations between our own
// pages; only external referrers are worth storing.
const normalizeReferrer = (value: string) => {
	if (!value) return ''
	try {
		return SITE_HOSTS.includes(new URL(value).host) ? '' : value
	} catch {
		return ''
	}
}

export const parsePageViewPayload = (input: unknown): PageViewPayload => {
	if (typeof input !== 'object' || input === null || Array.isArray(input)) {
		throw new Error('invalid payload')
	}

	const { title, slug, referrer, status } = input as Record<string, unknown>

	if (typeof slug !== 'string' || slug.length === 0 || slug.length > MAX_SLUG) {
		throw new Error('invalid slug')
	}
	if (!isSitePath(slug)) throw new Error('invalid slug')

	if (title !== undefined && typeof title !== 'string')
		throw new Error('invalid title')

	if (
		referrer !== undefined &&
		(typeof referrer !== 'string' || referrer.length > MAX_REFERRER)
	) {
		throw new Error('invalid referrer')
	}

	// The browser reports the status of the page it recorded, which lets the
	// stats query keep 404/500 hits out of the normal page totals.
	const httpStatus =
		typeof status === 'number' &&
		Number.isInteger(status) &&
		status >= 100 &&
		status <= 599
			? status
			: 200

	return {
		title: (title ?? '').slice(0, MAX_TITLE),
		slug,
		referrer: normalizeReferrer((referrer ?? '').slice(0, MAX_REFERRER)),
		status: httpStatus,
	}
}
