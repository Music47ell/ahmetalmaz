import type { APIRoute } from 'astro'
import { slugViewsResponse } from '@/lib/api/slugViews'

export const prerender = false

// Legacy shape kept for old links: /api/analytics/slug/%2Fblog%2Fmy-post
export const GET: APIRoute = (context) =>
	slugViewsResponse(context, context.params.slug ?? null)
