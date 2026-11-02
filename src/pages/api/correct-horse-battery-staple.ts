import type { APIRoute } from 'astro'
import { insertPageView } from '../../lib/api/analytics'
import { parsePageViewPayload } from '../../lib/api/analytics/payload'

export const prerender = false

const noStore = { 'Cache-Control': 'no-store' } as const

export const POST: APIRoute = async (context) => {
	let body: unknown
	try {
		body = await context.request.json()
	} catch {
		return Response.json(
			{ error: 'Invalid JSON body' },
			{ status: 400, headers: noStore },
		)
	}

	let payload: ReturnType<typeof parsePageViewPayload>
	try {
		payload = parsePageViewPayload(body)
	} catch {
		return Response.json(
			{ error: 'Invalid page view' },
			{ status: 400, headers: noStore },
		)
	}

	try {
		await insertPageView(context, payload)
		return Response.json({ ok: true }, { headers: noStore })
	} catch (error) {
		if (error instanceof Error && error.message === 'bad origin') {
			return Response.json(
				{ error: 'Forbidden' },
				{ status: 403, headers: noStore },
			)
		}
		// Never leak database or internal details to the client.
		context.logger.error(`page view insert failed: ${String(error)}`)
		return Response.json(
			{ error: 'Internal error' },
			{ status: 500, headers: noStore },
		)
	}
}
