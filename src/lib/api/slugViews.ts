import type { APIContext } from 'astro'
import { getSlugViews } from './analytics'

/**
 * Shared handler for the page-view counter endpoint.
 *
 * `rawPath` is the browser's `window.location.pathname`, passed as a query parameter so
 * the router never decodes an encoded `/blog/<post>` into a different route.
 */
export const slugViewsResponse = async (
	context: APIContext,
	rawPath: string | null,
) => {
	let path = rawPath ?? ''
	try {
		path = decodeURIComponent(path)
	} catch {
		// Keep the raw value; validation below rejects anything unusable.
	}

	if (path.length === 0 || path.length > 256 || !path.startsWith('/')) {
		return Response.json({ error: 'Invalid path' }, { status: 400 })
	}

	try {
		return Response.json(await getSlugViews(path), {
			headers: { 'Cache-Control': 'no-store' },
		})
	} catch (error) {
		context.logger.error(`slug views lookup failed: ${String(error)}`)
		return Response.json({ error: 'Internal error' }, { status: 500 })
	}
}
