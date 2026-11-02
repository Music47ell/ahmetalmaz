import type { APIRoute } from 'astro'
import { getOpenLibraryStats } from '../../../lib/api/openlibrary'

export const prerender = false

export const GET: APIRoute = async (context) => {
	try {
		const stats = await getOpenLibraryStats()
		return Response.json(stats, {
			headers: { 'Cache-Control': 'public, max-age=600' },
		})
	} catch (error) {
		context.logger.error(`Open Library stats failed: ${String(error)}`)
		return Response.json({ error: 'Internal error' }, { status: 500 })
	}
}
