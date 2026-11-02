import type { APIRoute } from 'astro'
import { getOpenLibraryReadBooks } from '../../../lib/api/openlibrary'

export const prerender = false

export const GET: APIRoute = async (context) => {
	try {
		const books = await getOpenLibraryReadBooks(10)
		return Response.json(books, {
			headers: { 'Cache-Control': 'public, max-age=600' },
		})
	} catch (error) {
		context.logger.error(`Open Library books failed: ${String(error)}`)
		return Response.json({ error: 'Internal error' }, { status: 500 })
	}
}
